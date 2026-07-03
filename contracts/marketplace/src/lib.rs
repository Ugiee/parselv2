#![no_std]

//! Parsel — a fractional real-estate marketplace.
//!
//! Each property is listed with a fixed number of shares and a price per share.
//! Investors buy shares by paying the pUSD token (a cross-contract `transfer`
//! into this contract). Rental income is deposited in pUSD and distributed to
//! shareholders pro-rata using an accumulator ("masterchef") model, so claims
//! stay O(1) no matter how many holders a property has.

use soroban_sdk::{
    contract, contracterror, contractimpl, contracttype, symbol_short, token, Address, Env, String,
};

const DAY_IN_LEDGERS: u32 = 17_280;
const INSTANCE_BUMP: u32 = 30 * DAY_IN_LEDGERS;
const INSTANCE_THRESHOLD: u32 = INSTANCE_BUMP - DAY_IN_LEDGERS;
const ENTRY_BUMP: u32 = 60 * DAY_IN_LEDGERS;
const ENTRY_THRESHOLD: u32 = ENTRY_BUMP - DAY_IN_LEDGERS;

// Fixed-point scale for the income-per-share accumulator.
const PRECISION: i128 = 1_000_000_000_000;

#[contracttype]
#[derive(Clone)]
pub struct Config {
    pub token: Address,
    pub admin: Address,
}

#[contracttype]
#[derive(Clone)]
pub struct Property {
    pub id: u32,
    pub name: String,
    pub price_per_share: i128,
    pub total_shares: i128,
    pub shares_sold: i128,
    pub acc_income_per_share: i128,
    pub income_deposited: i128,
}

#[contracttype]
#[derive(Clone)]
pub struct Holding {
    pub shares: i128,
    pub reward_debt: i128,
    pub claimable: i128,
}

#[contracttype]
pub enum DataKey {
    Config,
    PropertyCount,
    Property(u32),
    Holding(u32, Address),
}

#[contracterror]
#[derive(Copy, Clone, Debug, Eq, PartialEq, PartialOrd, Ord)]
#[repr(u32)]
pub enum Error {
    NotInitialized = 1,
    AlreadyInitialized = 2,
    NotAuthorized = 3,
    PropertyNotFound = 4,
    InvalidAmount = 5,
    NotEnoughShares = 6,
    NothingToClaim = 7,
    NoSharesSold = 8,
}

#[contract]
pub struct Marketplace;

#[contractimpl]
impl Marketplace {
    /// Configure the marketplace with the payment token and an admin that can
    /// list properties.
    pub fn initialize(env: Env, token: Address, admin: Address) -> Result<(), Error> {
        if env.storage().instance().has(&DataKey::Config) {
            return Err(Error::AlreadyInitialized);
        }
        env.storage()
            .instance()
            .set(&DataKey::Config, &Config { token, admin });
        env.storage().instance().set(&DataKey::PropertyCount, &0u32);
        bump_instance(&env);
        Ok(())
    }

    /// List a new property. Admin only. Returns the new property id.
    pub fn add_property(
        env: Env,
        name: String,
        price_per_share: i128,
        total_shares: i128,
    ) -> Result<u32, Error> {
        let cfg = read_config(&env)?;
        cfg.admin.require_auth();
        if price_per_share <= 0 || total_shares <= 0 {
            return Err(Error::InvalidAmount);
        }
        let id = read_count(&env);
        let property = Property {
            id,
            name,
            price_per_share,
            total_shares,
            shares_sold: 0,
            acc_income_per_share: 0,
            income_deposited: 0,
        };
        write_property(&env, &property);
        set_count(&env, id + 1);
        bump_instance(&env);
        env.events()
            .publish((symbol_short!("list"), id), total_shares);
        Ok(id)
    }

    /// Buy `shares` of a property, paying `shares × price_per_share` in pUSD.
    pub fn buy_shares(
        env: Env,
        buyer: Address,
        property_id: u32,
        shares: i128,
    ) -> Result<i128, Error> {
        buyer.require_auth();
        if shares <= 0 {
            return Err(Error::InvalidAmount);
        }
        let cfg = read_config(&env)?;
        let mut property = read_property(&env, property_id)?;
        if property.shares_sold + shares > property.total_shares {
            return Err(Error::NotEnoughShares);
        }

        let cost = shares * property.price_per_share;
        token::Client::new(&env, &cfg.token).transfer(
            &buyer,
            &env.current_contract_address(),
            &cost,
        );

        let acc = property.acc_income_per_share;
        let mut holding = read_holding(&env, property_id, &buyer);
        holding.claimable += holding.shares * acc / PRECISION - holding.reward_debt;
        holding.shares += shares;
        holding.reward_debt = holding.shares * acc / PRECISION;
        write_holding(&env, property_id, &buyer, &holding);

        property.shares_sold += shares;
        write_property(&env, &property);
        bump_instance(&env);

        env.events()
            .publish((symbol_short!("buy"), buyer), (property_id, shares));
        Ok(holding.shares)
    }

    /// Deposit `amount` of pUSD rental income for a property, split across its
    /// current shareholders. Anyone (e.g. the sponsor) can fund income.
    pub fn deposit_income(
        env: Env,
        from: Address,
        property_id: u32,
        amount: i128,
    ) -> Result<(), Error> {
        from.require_auth();
        if amount <= 0 {
            return Err(Error::InvalidAmount);
        }
        let cfg = read_config(&env)?;
        let mut property = read_property(&env, property_id)?;
        if property.shares_sold <= 0 {
            return Err(Error::NoSharesSold);
        }

        token::Client::new(&env, &cfg.token).transfer(
            &from,
            &env.current_contract_address(),
            &amount,
        );

        property.acc_income_per_share += amount * PRECISION / property.shares_sold;
        property.income_deposited += amount;
        write_property(&env, &property);
        bump_instance(&env);

        env.events()
            .publish((symbol_short!("income"), from), (property_id, amount));
        Ok(())
    }

    /// Claim accrued rental income for a property.
    pub fn claim_income(env: Env, user: Address, property_id: u32) -> Result<i128, Error> {
        user.require_auth();
        let cfg = read_config(&env)?;
        let property = read_property(&env, property_id)?;

        let acc = property.acc_income_per_share;
        let mut holding = read_holding(&env, property_id, &user);
        holding.claimable += holding.shares * acc / PRECISION - holding.reward_debt;
        holding.reward_debt = holding.shares * acc / PRECISION;

        let owed = holding.claimable;
        if owed <= 0 {
            return Err(Error::NothingToClaim);
        }
        holding.claimable = 0;
        write_holding(&env, property_id, &user, &holding);

        token::Client::new(&env, &cfg.token).transfer(
            &env.current_contract_address(),
            &user,
            &owed,
        );
        bump_instance(&env);

        env.events()
            .publish((symbol_short!("claim"), user), (property_id, owed));
        Ok(owed)
    }

    // -------- views --------

    /// Live claimable income for `user` on a property.
    pub fn pending_income(env: Env, property_id: u32, user: Address) -> i128 {
        match read_property_opt(&env, property_id) {
            Some(property) => {
                let holding = read_holding(&env, property_id, &user);
                holding.claimable + holding.shares * property.acc_income_per_share / PRECISION
                    - holding.reward_debt
            }
            None => 0,
        }
    }

    pub fn get_property(env: Env, property_id: u32) -> Result<Property, Error> {
        read_property(&env, property_id)
    }

    pub fn get_holding(env: Env, property_id: u32, user: Address) -> Holding {
        read_holding(&env, property_id, &user)
    }

    pub fn property_count(env: Env) -> u32 {
        read_count(&env)
    }

    pub fn get_config(env: Env) -> Result<Config, Error> {
        read_config(&env)
    }
}

// ---------------------------------------------------------------------------
// internals
// ---------------------------------------------------------------------------

fn bump_instance(env: &Env) {
    env.storage()
        .instance()
        .extend_ttl(INSTANCE_THRESHOLD, INSTANCE_BUMP);
}

fn read_config(env: &Env) -> Result<Config, Error> {
    env.storage()
        .instance()
        .get(&DataKey::Config)
        .ok_or(Error::NotInitialized)
}

fn read_count(env: &Env) -> u32 {
    env.storage()
        .instance()
        .get(&DataKey::PropertyCount)
        .unwrap_or(0)
}

fn set_count(env: &Env, count: u32) {
    env.storage().instance().set(&DataKey::PropertyCount, &count);
}

fn read_property(env: &Env, id: u32) -> Result<Property, Error> {
    read_property_opt(env, id).ok_or(Error::PropertyNotFound)
}

fn read_property_opt(env: &Env, id: u32) -> Option<Property> {
    let key = DataKey::Property(id);
    if let Some(property) = env.storage().persistent().get::<DataKey, Property>(&key) {
        env.storage()
            .persistent()
            .extend_ttl(&key, ENTRY_THRESHOLD, ENTRY_BUMP);
        Some(property)
    } else {
        None
    }
}

fn write_property(env: &Env, property: &Property) {
    let key = DataKey::Property(property.id);
    env.storage().persistent().set(&key, property);
    env.storage()
        .persistent()
        .extend_ttl(&key, ENTRY_THRESHOLD, ENTRY_BUMP);
}

fn read_holding(env: &Env, property_id: u32, user: &Address) -> Holding {
    let key = DataKey::Holding(property_id, user.clone());
    if let Some(holding) = env.storage().persistent().get::<DataKey, Holding>(&key) {
        env.storage()
            .persistent()
            .extend_ttl(&key, ENTRY_THRESHOLD, ENTRY_BUMP);
        holding
    } else {
        Holding {
            shares: 0,
            reward_debt: 0,
            claimable: 0,
        }
    }
}

fn write_holding(env: &Env, property_id: u32, user: &Address, holding: &Holding) {
    let key = DataKey::Holding(property_id, user.clone());
    env.storage().persistent().set(&key, holding);
    env.storage()
        .persistent()
        .extend_ttl(&key, ENTRY_THRESHOLD, ENTRY_BUMP);
}

mod test;

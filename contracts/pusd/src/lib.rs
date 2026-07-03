#![no_std]

//! pUSD — a self-contained fungible token implementing the core SEP-41
//! interface (balance, transfer, approve/allowance, transfer_from, burn) plus
//! an admin-gated `mint` and a public, rate-limited testnet `faucet`. Kept
//! dependency-free and standard so other contracts (e.g. the Parsel
//! marketplace) can call it through the built-in `soroban_sdk::token::Client`.

use soroban_sdk::{contract, contractimpl, contracttype, symbol_short, Address, Env, String};

const DAY_IN_LEDGERS: u32 = 17_280;
const INSTANCE_BUMP: u32 = 7 * DAY_IN_LEDGERS;
const INSTANCE_THRESHOLD: u32 = INSTANCE_BUMP - DAY_IN_LEDGERS;
const BALANCE_BUMP: u32 = 30 * DAY_IN_LEDGERS;
const BALANCE_THRESHOLD: u32 = BALANCE_BUMP - DAY_IN_LEDGERS;

// Public faucet: 1,000 pUSD (7 decimals) per claim, at most once per hour.
const FAUCET_AMOUNT: i128 = 10_000_000_000;
const FAUCET_COOLDOWN: u64 = 3_600;

#[derive(Clone)]
#[contracttype]
pub struct AllowanceKey {
    pub from: Address,
    pub spender: Address,
}

#[derive(Clone)]
#[contracttype]
pub struct AllowanceValue {
    pub amount: i128,
    pub expiration_ledger: u32,
}

#[contracttype]
pub enum DataKey {
    Admin,
    Decimal,
    Name,
    Symbol,
    Balance(Address),
    Allowance(AllowanceKey),
    FaucetClaim(Address),
}

#[contract]
pub struct Token;

#[contractimpl]
impl Token {
    /// One-time setup: sets the admin (the only account allowed to mint) and
    /// the token metadata.
    pub fn initialize(e: Env, admin: Address, decimal: u32, name: String, symbol: String) {
        if e.storage().instance().has(&DataKey::Admin) {
            panic!("already initialized");
        }
        if decimal > 18 {
            panic!("decimal must not be greater than 18");
        }
        e.storage().instance().set(&DataKey::Admin, &admin);
        e.storage().instance().set(&DataKey::Decimal, &decimal);
        e.storage().instance().set(&DataKey::Name, &name);
        e.storage().instance().set(&DataKey::Symbol, &symbol);
    }

    /// Create `amount` new tokens and credit them to `to`. Admin only.
    pub fn mint(e: Env, to: Address, amount: i128) {
        check_nonnegative(amount);
        let admin = read_admin(&e);
        admin.require_auth();
        bump_instance(&e);
        receive_balance(&e, to.clone(), amount);
        e.events().publish((symbol_short!("mint"), to), amount);
    }

    /// Public testnet faucet: mints a fixed amount of pUSD to `to`, rate-limited
    /// to once per hour per address. The recipient must sign, so each claim is a
    /// real wallet interaction.
    pub fn faucet(e: Env, to: Address) {
        to.require_auth();
        let now = e.ledger().timestamp();
        let key = DataKey::FaucetClaim(to.clone());
        let last: u64 = e.storage().temporary().get(&key).unwrap_or(0);
        if last != 0 && now < last + FAUCET_COOLDOWN {
            panic!("faucet cooldown active");
        }
        bump_instance(&e);
        receive_balance(&e, to.clone(), FAUCET_AMOUNT);
        e.storage().temporary().set(&key, &now);
        e.storage()
            .temporary()
            .extend_ttl(&key, DAY_IN_LEDGERS, DAY_IN_LEDGERS);
        e.events().publish((symbol_short!("faucet"), to), FAUCET_AMOUNT);
    }

    /// Hand over admin rights (used to make the staking pool a minter, etc.).
    pub fn set_admin(e: Env, new_admin: Address) {
        let admin = read_admin(&e);
        admin.require_auth();
        bump_instance(&e);
        e.storage().instance().set(&DataKey::Admin, &new_admin);
        e.events()
            .publish((symbol_short!("set_admin"), admin), new_admin);
    }

    pub fn balance(e: Env, id: Address) -> i128 {
        bump_instance(&e);
        read_balance(&e, id)
    }

    pub fn allowance(e: Env, from: Address, spender: Address) -> i128 {
        bump_instance(&e);
        read_allowance(&e, from, spender).amount
    }

    pub fn approve(e: Env, from: Address, spender: Address, amount: i128, expiration_ledger: u32) {
        from.require_auth();
        check_nonnegative(amount);
        bump_instance(&e);
        write_allowance(&e, from.clone(), spender.clone(), amount, expiration_ledger);
        e.events().publish(
            (symbol_short!("approve"), from, spender),
            (amount, expiration_ledger),
        );
    }

    pub fn transfer(e: Env, from: Address, to: Address, amount: i128) {
        from.require_auth();
        check_nonnegative(amount);
        bump_instance(&e);
        spend_balance(&e, from.clone(), amount);
        receive_balance(&e, to.clone(), amount);
        e.events()
            .publish((symbol_short!("transfer"), from, to), amount);
    }

    pub fn transfer_from(e: Env, spender: Address, from: Address, to: Address, amount: i128) {
        spender.require_auth();
        check_nonnegative(amount);
        bump_instance(&e);
        spend_allowance(&e, from.clone(), spender, amount);
        spend_balance(&e, from.clone(), amount);
        receive_balance(&e, to.clone(), amount);
        e.events()
            .publish((symbol_short!("transfer"), from, to), amount);
    }

    pub fn burn(e: Env, from: Address, amount: i128) {
        from.require_auth();
        check_nonnegative(amount);
        bump_instance(&e);
        spend_balance(&e, from.clone(), amount);
        e.events().publish((symbol_short!("burn"), from), amount);
    }

    pub fn burn_from(e: Env, spender: Address, from: Address, amount: i128) {
        spender.require_auth();
        check_nonnegative(amount);
        bump_instance(&e);
        spend_allowance(&e, from.clone(), spender, amount);
        spend_balance(&e, from.clone(), amount);
        e.events().publish((symbol_short!("burn"), from), amount);
    }

    pub fn decimals(e: Env) -> u32 {
        e.storage().instance().get(&DataKey::Decimal).unwrap_or(0)
    }

    pub fn name(e: Env) -> String {
        e.storage()
            .instance()
            .get(&DataKey::Name)
            .unwrap_or_else(|| String::from_str(&e, ""))
    }

    pub fn symbol(e: Env) -> String {
        e.storage()
            .instance()
            .get(&DataKey::Symbol)
            .unwrap_or_else(|| String::from_str(&e, ""))
    }
}

// ---------------------------------------------------------------------------
// helpers
// ---------------------------------------------------------------------------

fn check_nonnegative(amount: i128) {
    if amount < 0 {
        panic!("negative amount is not allowed");
    }
}

fn bump_instance(e: &Env) {
    e.storage()
        .instance()
        .extend_ttl(INSTANCE_THRESHOLD, INSTANCE_BUMP);
}

fn read_admin(e: &Env) -> Address {
    e.storage()
        .instance()
        .get(&DataKey::Admin)
        .unwrap_or_else(|| panic!("not initialized"))
}

fn read_balance(e: &Env, addr: Address) -> i128 {
    let key = DataKey::Balance(addr);
    if let Some(balance) = e.storage().persistent().get::<DataKey, i128>(&key) {
        e.storage()
            .persistent()
            .extend_ttl(&key, BALANCE_THRESHOLD, BALANCE_BUMP);
        balance
    } else {
        0
    }
}

fn write_balance(e: &Env, addr: Address, amount: i128) {
    let key = DataKey::Balance(addr);
    e.storage().persistent().set(&key, &amount);
    e.storage()
        .persistent()
        .extend_ttl(&key, BALANCE_THRESHOLD, BALANCE_BUMP);
}

fn receive_balance(e: &Env, addr: Address, amount: i128) {
    let balance = read_balance(e, addr.clone());
    write_balance(e, addr, balance + amount);
}

fn spend_balance(e: &Env, addr: Address, amount: i128) {
    let balance = read_balance(e, addr.clone());
    if balance < amount {
        panic!("insufficient balance");
    }
    write_balance(e, addr, balance - amount);
}

fn read_allowance(e: &Env, from: Address, spender: Address) -> AllowanceValue {
    let key = DataKey::Allowance(AllowanceKey { from, spender });
    if let Some(allowance) = e.storage().temporary().get::<DataKey, AllowanceValue>(&key) {
        if allowance.expiration_ledger < e.ledger().sequence() {
            AllowanceValue {
                amount: 0,
                expiration_ledger: allowance.expiration_ledger,
            }
        } else {
            allowance
        }
    } else {
        AllowanceValue {
            amount: 0,
            expiration_ledger: 0,
        }
    }
}

fn write_allowance(
    e: &Env,
    from: Address,
    spender: Address,
    amount: i128,
    expiration_ledger: u32,
) {
    if amount > 0 && expiration_ledger < e.ledger().sequence() {
        panic!("expiration_ledger is in the past while amount > 0");
    }
    let key = DataKey::Allowance(AllowanceKey { from, spender });
    e.storage().temporary().set(
        &key,
        &AllowanceValue {
            amount,
            expiration_ledger,
        },
    );
    if amount > 0 {
        let live_for = expiration_ledger - e.ledger().sequence();
        e.storage().temporary().extend_ttl(&key, live_for, live_for);
    }
}

fn spend_allowance(e: &Env, from: Address, spender: Address, amount: i128) {
    let allowance = read_allowance(e, from.clone(), spender.clone());
    if allowance.amount < amount {
        panic!("insufficient allowance");
    }
    if amount > 0 {
        write_allowance(
            e,
            from,
            spender,
            allowance.amount - amount,
            allowance.expiration_ledger,
        );
    }
}

mod test;

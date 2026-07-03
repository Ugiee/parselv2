#![cfg(test)]

use super::*;
use soroban_sdk::testutils::Address as _;
use soroban_sdk::{token, Address, Env, String};

fn create_token<'a>(
    e: &Env,
    admin: &Address,
) -> (token::Client<'a>, token::StellarAssetClient<'a>) {
    let sac = e.register_stellar_asset_contract_v2(admin.clone());
    (
        token::Client::new(e, &sac.address()),
        token::StellarAssetClient::new(e, &sac.address()),
    )
}

fn create_marketplace<'a>(e: &Env, token: &Address, admin: &Address) -> MarketplaceClient<'a> {
    let client = MarketplaceClient::new(e, &e.register(Marketplace, ()));
    client.initialize(token, admin);
    client
}

fn villa(e: &Env) -> String {
    String::from_str(e, "Beachfront Villa")
}

#[test]
fn add_and_read_property() {
    let e = Env::default();
    e.mock_all_auths();
    let admin = Address::generate(&e);
    let (token, _) = create_token(&e, &admin);
    let market = create_marketplace(&e, &token.address, &admin);

    let id = market.add_property(&villa(&e), &10, &100);
    assert_eq!(id, 0);
    assert_eq!(market.property_count(), 1);

    let p = market.get_property(&0);
    assert_eq!(p.price_per_share, 10);
    assert_eq!(p.total_shares, 100);
    assert_eq!(p.shares_sold, 0);
}

#[test]
fn buy_shares_moves_tokens_and_records_holding() {
    let e = Env::default();
    e.mock_all_auths();
    let admin = Address::generate(&e);
    let (token, token_admin) = create_token(&e, &admin);
    let alice = Address::generate(&e);
    token_admin.mint(&alice, &10_000);

    let market = create_marketplace(&e, &token.address, &admin);
    market.add_property(&villa(&e), &10, &100);

    // Buy 30 shares at 10 each = 300 pUSD.
    assert_eq!(market.buy_shares(&alice, &0, &30), 30);
    assert_eq!(token.balance(&alice), 9_700);
    assert_eq!(token.balance(&market.address), 300);
    assert_eq!(market.get_holding(&0, &alice).shares, 30);
    assert_eq!(market.get_property(&0).shares_sold, 30);
}

#[test]
fn cannot_buy_more_than_available() {
    let e = Env::default();
    e.mock_all_auths();
    let admin = Address::generate(&e);
    let (token, token_admin) = create_token(&e, &admin);
    let alice = Address::generate(&e);
    token_admin.mint(&alice, &1_000_000);

    let market = create_marketplace(&e, &token.address, &admin);
    market.add_property(&villa(&e), &10, &100);

    assert_eq!(
        market.try_buy_shares(&alice, &0, &101),
        Err(Ok(Error::NotEnoughShares))
    );
}

#[test]
fn income_is_distributed_pro_rata() {
    let e = Env::default();
    e.mock_all_auths();
    let admin = Address::generate(&e);
    let (token, token_admin) = create_token(&e, &admin);
    let alice = Address::generate(&e);
    let bob = Address::generate(&e);
    let sponsor = Address::generate(&e);
    token_admin.mint(&alice, &10_000);
    token_admin.mint(&bob, &10_000);
    token_admin.mint(&sponsor, &10_000);

    let market = create_marketplace(&e, &token.address, &admin);
    market.add_property(&villa(&e), &10, &100);

    market.buy_shares(&alice, &0, &30); // 30 shares
    market.buy_shares(&bob, &0, &10); //   10 shares  → 40 sold

    // Sponsor deposits 400 pUSD of rent, split across the 40 sold shares.
    market.deposit_income(&sponsor, &0, &400);

    // 30/40 → 300, 10/40 → 100.
    assert_eq!(market.pending_income(&0, &alice), 300);
    assert_eq!(market.pending_income(&0, &bob), 100);

    assert_eq!(market.claim_income(&alice, &0), 300);
    assert_eq!(token.balance(&alice), 10_000 - 300 + 300);
    assert_eq!(market.pending_income(&0, &alice), 0);

    assert_eq!(market.claim_income(&bob, &0), 100);
}

#[test]
fn late_buyer_does_not_receive_past_income() {
    let e = Env::default();
    e.mock_all_auths();
    let admin = Address::generate(&e);
    let (token, token_admin) = create_token(&e, &admin);
    let alice = Address::generate(&e);
    let carol = Address::generate(&e);
    let sponsor = Address::generate(&e);
    token_admin.mint(&alice, &10_000);
    token_admin.mint(&carol, &10_000);
    token_admin.mint(&sponsor, &10_000);

    let market = create_marketplace(&e, &token.address, &admin);
    market.add_property(&villa(&e), &10, &100);

    market.buy_shares(&alice, &0, &40); // 40 sold
    market.deposit_income(&sponsor, &0, &400); // acc distributes to alice only

    // Carol buys AFTER the first income deposit → owes nothing yet.
    market.buy_shares(&carol, &0, &20); // 60 sold
    assert_eq!(market.pending_income(&0, &carol), 0);
    assert_eq!(market.pending_income(&0, &alice), 400);

    // Second deposit of 600 across 60 shares → alice +? , carol +200.
    market.deposit_income(&sponsor, &0, &600);
    assert_eq!(market.pending_income(&0, &carol), 200); // 20/60 * 600
    assert_eq!(market.pending_income(&0, &alice), 400 + 400); // 40/60 * 600 = 400
}

#[test]
fn claim_without_income_fails() {
    let e = Env::default();
    e.mock_all_auths();
    let admin = Address::generate(&e);
    let (token, token_admin) = create_token(&e, &admin);
    let alice = Address::generate(&e);
    token_admin.mint(&alice, &10_000);

    let market = create_marketplace(&e, &token.address, &admin);
    market.add_property(&villa(&e), &10, &100);
    market.buy_shares(&alice, &0, &10);

    assert_eq!(
        market.try_claim_income(&alice, &0),
        Err(Ok(Error::NothingToClaim))
    );
}

#[test]
fn deposit_income_without_holders_fails() {
    let e = Env::default();
    e.mock_all_auths();
    let admin = Address::generate(&e);
    let (token, token_admin) = create_token(&e, &admin);
    let sponsor = Address::generate(&e);
    token_admin.mint(&sponsor, &10_000);

    let market = create_marketplace(&e, &token.address, &admin);
    market.add_property(&villa(&e), &10, &100);

    assert_eq!(
        market.try_deposit_income(&sponsor, &0, &100),
        Err(Ok(Error::NoSharesSold))
    );
}

#[test]
fn invalid_inputs_are_rejected() {
    let e = Env::default();
    e.mock_all_auths();
    let admin = Address::generate(&e);
    let (token, _) = create_token(&e, &admin);
    let alice = Address::generate(&e);

    let market = create_marketplace(&e, &token.address, &admin);
    assert_eq!(
        market.try_add_property(&villa(&e), &0, &100),
        Err(Ok(Error::InvalidAmount))
    );
    market.add_property(&villa(&e), &10, &100);
    assert_eq!(
        market.try_buy_shares(&alice, &0, &0),
        Err(Ok(Error::InvalidAmount))
    );
    assert_eq!(
        market.try_get_property(&99),
        Err(Ok(Error::PropertyNotFound))
    );
}

#[test]
fn double_initialize_fails() {
    let e = Env::default();
    e.mock_all_auths();
    let admin = Address::generate(&e);
    let (token, _) = create_token(&e, &admin);
    let market = create_marketplace(&e, &token.address, &admin);
    assert_eq!(
        market.try_initialize(&token.address, &admin),
        Err(Ok(Error::AlreadyInitialized))
    );
}

#[test]
fn calls_before_initialize_fail() {
    let e = Env::default();
    e.mock_all_auths();
    let alice = Address::generate(&e);
    let market = MarketplaceClient::new(&e, &e.register(Marketplace, ()));

    assert_eq!(market.try_get_config(), Err(Ok(Error::NotInitialized)));
    assert_eq!(
        market.try_buy_shares(&alice, &0, &1),
        Err(Ok(Error::NotInitialized))
    );
}

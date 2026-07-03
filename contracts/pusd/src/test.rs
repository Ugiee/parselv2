#![cfg(test)]

use super::*;
use soroban_sdk::testutils::{Address as _, Ledger};
use soroban_sdk::{Address, Env, String};

fn setup<'a>(e: &Env) -> (TokenClient<'a>, Address) {
    let admin = Address::generate(e);
    let client = TokenClient::new(e, &e.register(Token, ()));
    client.initialize(
        &admin,
        &7u32,
        &String::from_str(e, "Parsel USD"),
        &String::from_str(e, "pUSD"),
    );
    (client, admin)
}

#[test]
fn initialize_sets_metadata() {
    let e = Env::default();
    e.mock_all_auths();
    let (client, _admin) = setup(&e);
    assert_eq!(client.decimals(), 7);
    assert_eq!(client.name(), String::from_str(&e, "Parsel USD"));
    assert_eq!(client.symbol(), String::from_str(&e, "pUSD"));
}

#[test]
fn mint_and_balance() {
    let e = Env::default();
    e.mock_all_auths();
    let (client, _admin) = setup(&e);
    let user = Address::generate(&e);
    client.mint(&user, &1000);
    assert_eq!(client.balance(&user), 1000);
}

#[test]
fn transfer_moves_balance() {
    let e = Env::default();
    e.mock_all_auths();
    let (client, _admin) = setup(&e);
    let a = Address::generate(&e);
    let b = Address::generate(&e);
    client.mint(&a, &1000);
    client.transfer(&a, &b, &400);
    assert_eq!(client.balance(&a), 600);
    assert_eq!(client.balance(&b), 400);
}

#[test]
fn approve_allowance_and_transfer_from() {
    let e = Env::default();
    e.mock_all_auths();
    let (client, _admin) = setup(&e);
    let owner = Address::generate(&e);
    let spender = Address::generate(&e);
    let to = Address::generate(&e);
    client.mint(&owner, &1000);

    let expiry = e.ledger().sequence() + 1000;
    client.approve(&owner, &spender, &500, &expiry);
    assert_eq!(client.allowance(&owner, &spender), 500);

    client.transfer_from(&spender, &owner, &to, &300);
    assert_eq!(client.balance(&owner), 700);
    assert_eq!(client.balance(&to), 300);
    assert_eq!(client.allowance(&owner, &spender), 200);
}

#[test]
fn burn_reduces_balance() {
    let e = Env::default();
    e.mock_all_auths();
    let (client, _admin) = setup(&e);
    let user = Address::generate(&e);
    client.mint(&user, &1000);
    client.burn(&user, &250);
    assert_eq!(client.balance(&user), 750);
}

#[test]
fn set_admin_transfers_mint_rights() {
    let e = Env::default();
    e.mock_all_auths();
    let (client, _admin) = setup(&e);
    let new_admin = Address::generate(&e);
    let user = Address::generate(&e);
    client.set_admin(&new_admin);
    // The new admin can mint (auth is mocked, but this exercises the admin read).
    client.mint(&user, &10);
    assert_eq!(client.balance(&user), 10);
}

#[test]
#[should_panic]
fn transfer_more_than_balance_panics() {
    let e = Env::default();
    e.mock_all_auths();
    let (client, _admin) = setup(&e);
    let a = Address::generate(&e);
    let b = Address::generate(&e);
    client.mint(&a, &100);
    client.transfer(&a, &b, &101);
}

#[test]
#[should_panic]
fn mint_negative_panics() {
    let e = Env::default();
    e.mock_all_auths();
    let (client, _admin) = setup(&e);
    let a = Address::generate(&e);
    client.mint(&a, &-1);
}

#[test]
#[should_panic]
fn double_initialize_panics() {
    let e = Env::default();
    e.mock_all_auths();
    let (client, admin) = setup(&e);
    client.initialize(
        &admin,
        &7u32,
        &String::from_str(&e, "Parsel USD"),
        &String::from_str(&e, "pUSD"),
    );
}

#[test]
fn faucet_mints_fixed_amount() {
    let e = Env::default();
    e.mock_all_auths();
    e.ledger().with_mut(|li| li.timestamp = 1000);
    let (client, _admin) = setup(&e);
    let user = Address::generate(&e);
    client.faucet(&user);
    assert_eq!(client.balance(&user), FAUCET_AMOUNT);
}

#[test]
#[should_panic]
fn faucet_respects_cooldown() {
    let e = Env::default();
    e.mock_all_auths();
    e.ledger().with_mut(|li| li.timestamp = 1000);
    let (client, _admin) = setup(&e);
    let user = Address::generate(&e);
    client.faucet(&user);
    // Second claim within the cooldown window must fail.
    client.faucet(&user);
}

#[test]
fn faucet_allowed_again_after_cooldown() {
    let e = Env::default();
    e.mock_all_auths();
    e.ledger().with_mut(|li| li.timestamp = 1000);
    let (client, _admin) = setup(&e);
    let user = Address::generate(&e);
    client.faucet(&user);
    e.ledger().with_mut(|li| li.timestamp = 1000 + 3_600);
    client.faucet(&user);
    assert_eq!(client.balance(&user), FAUCET_AMOUNT * 2);
}

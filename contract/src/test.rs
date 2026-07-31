#![cfg(test)]

use super::*;
use soroban_sdk::{testutils::Address as _, Env};

fn setup(env: &Env) -> (LivePollClient<'static>, Address) {
    let contract_id = env.register(LivePoll, ());
    let client = LivePollClient::new(env, &contract_id);
    let admin = Address::generate(env);
    let question = String::from_str(env, "What's your favorite Stellar wallet?");
    let options = Vec::from_array(
        env,
        [
            String::from_str(env, "Freighter"),
            String::from_str(env, "xBull"),
            String::from_str(env, "Albedo"),
        ],
    );
    client.initialize(&admin, &question, &options);
    (client, admin)
}

#[test]
fn initialize_sets_question_and_zeroed_results() {
    let env = Env::default();
    env.mock_all_auths();
    let (client, _admin) = setup(&env);

    assert_eq!(
        client.get_question(),
        String::from_str(&env, "What's your favorite Stellar wallet?")
    );
    assert_eq!(client.get_options().len(), 3);
    assert_eq!(client.get_results(), Vec::from_array(&env, [0u32, 0u32, 0u32]));
}

#[test]
fn double_initialize_fails() {
    let env = Env::default();
    env.mock_all_auths();
    let (client, admin) = setup(&env);

    let question = String::from_str(&env, "Again?");
    let options = Vec::from_array(&env, [String::from_str(&env, "A")]);
    let result = client.try_initialize(&admin, &question, &options);
    assert_eq!(result, Err(Ok(PollError::AlreadyInitialized)));
}

#[test]
fn vote_increments_results_and_marks_voter() {
    let env = Env::default();
    env.mock_all_auths();
    let (client, _admin) = setup(&env);

    let voter = Address::generate(&env);
    let new_count = client.vote(&voter, &1);

    assert_eq!(new_count, 1);
    assert_eq!(client.get_results(), Vec::from_array(&env, [0u32, 1u32, 0u32]));
    assert!(client.has_voted(&voter));
}

#[test]
fn double_vote_is_rejected() {
    let env = Env::default();
    env.mock_all_auths();
    let (client, _admin) = setup(&env);

    let voter = Address::generate(&env);
    client.vote(&voter, &0);
    let result = client.try_vote(&voter, &0);

    assert_eq!(result, Err(Ok(PollError::AlreadyVoted)));
}

#[test]
fn out_of_range_option_is_rejected() {
    let env = Env::default();
    env.mock_all_auths();
    let (client, _admin) = setup(&env);

    let voter = Address::generate(&env);
    let result = client.try_vote(&voter, &99);

    assert_eq!(result, Err(Ok(PollError::InvalidOption)));
}

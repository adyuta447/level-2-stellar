#![no_std]
use soroban_sdk::{contract, contracterror, contractimpl, contracttype, symbol_short, Address, Env, String, Symbol, Vec};

#[contracttype]
#[derive(Clone)]
pub enum DataKey {
    Admin,
    Question,
    Options,
    Votes,
    Voters,
    Initialized,
}

#[contracterror]
#[derive(Copy, Clone, Debug, Eq, PartialEq, PartialOrd, Ord)]
#[repr(u32)]
pub enum PollError {
    AlreadyInitialized = 1,
    NotInitialized = 2,
    AlreadyVoted = 3,
    InvalidOption = 4,
}

const VOTE_EVENT: Symbol = symbol_short!("vote");

#[contract]
pub struct LivePoll;

#[contractimpl]
impl LivePoll {
    /// One-time setup of the poll. Fails if already initialized.
    pub fn initialize(
        env: Env,
        admin: Address,
        question: String,
        options: Vec<String>,
    ) -> Result<(), PollError> {
        if env.storage().instance().has(&DataKey::Initialized) {
            return Err(PollError::AlreadyInitialized);
        }
        admin.require_auth();

        let mut votes: Vec<u32> = Vec::new(&env);
        for _ in 0..options.len() {
            votes.push_back(0u32);
        }

        env.storage().instance().set(&DataKey::Admin, &admin);
        env.storage().instance().set(&DataKey::Question, &question);
        env.storage().instance().set(&DataKey::Options, &options);
        env.storage().instance().set(&DataKey::Votes, &votes);
        env.storage().instance().set(&DataKey::Initialized, &true);

        Ok(())
    }

    /// Cast a vote for `option_index`. Requires the voter's signature and
    /// blocks a second vote from the same address.
    pub fn vote(env: Env, voter: Address, option_index: u32) -> Result<u32, PollError> {
        voter.require_auth();

        if !env.storage().instance().has(&DataKey::Initialized) {
            return Err(PollError::NotInitialized);
        }

        let mut votes: Vec<u32> = env.storage().instance().get(&DataKey::Votes).unwrap();
        if option_index as u32 >= votes.len() {
            return Err(PollError::InvalidOption);
        }

        let voters_key = DataKey::Voters;
        let mut voters: soroban_sdk::Map<Address, u32> = env
            .storage()
            .persistent()
            .get(&voters_key)
            .unwrap_or(soroban_sdk::Map::new(&env));

        if voters.contains_key(voter.clone()) {
            return Err(PollError::AlreadyVoted);
        }

        let new_count = votes.get(option_index).unwrap() + 1;
        votes.set(option_index, new_count);
        voters.set(voter.clone(), option_index);

        env.storage().instance().set(&DataKey::Votes, &votes);
        env.storage().persistent().set(&voters_key, &voters);

        env.events()
            .publish((VOTE_EVENT, option_index), (voter, new_count));

        Ok(new_count)
    }

    pub fn get_question(env: Env) -> String {
        env.storage()
            .instance()
            .get(&DataKey::Question)
            .unwrap_or(String::from_str(&env, ""))
    }

    pub fn get_options(env: Env) -> Vec<String> {
        env.storage()
            .instance()
            .get(&DataKey::Options)
            .unwrap_or(Vec::new(&env))
    }

    pub fn get_results(env: Env) -> Vec<u32> {
        env.storage()
            .instance()
            .get(&DataKey::Votes)
            .unwrap_or(Vec::new(&env))
    }

    pub fn has_voted(env: Env, voter: Address) -> bool {
        let voters: soroban_sdk::Map<Address, u32> = env
            .storage()
            .persistent()
            .get(&DataKey::Voters)
            .unwrap_or(soroban_sdk::Map::new(&env));
        voters.contains_key(voter)
    }
}

mod test;

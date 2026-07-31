import { Networks } from "@stellar/stellar-sdk";

export const CONTRACT_ID = import.meta.env.VITE_CONTRACT_ID as string;
export const RPC_URL =
  (import.meta.env.VITE_RPC_URL as string) || "https://soroban-testnet.stellar.org";
export const HORIZON_URL =
  (import.meta.env.VITE_HORIZON_URL as string) || "https://horizon-testnet.stellar.org";
export const NETWORK_PASSPHRASE = Networks.TESTNET;
export const EXPLORER_TX_URL = "https://stellar.expert/explorer/testnet/tx";
export const EXPLORER_ACCOUNT_URL = "https://stellar.expert/explorer/testnet/account";

// Minimum XLM (in lumens) we require an account to hold before attempting a
// contract call, so we can surface a friendly "insufficient balance" error
// instead of letting the transaction fail deep inside simulation/submission.
export const MIN_XLM_FOR_TX = 1;

if (!CONTRACT_ID) {
  // eslint-disable-next-line no-console
  console.warn(
    "VITE_CONTRACT_ID is not set. Copy .env.example to .env and set the deployed contract id.",
  );
}

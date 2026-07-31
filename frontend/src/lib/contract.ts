import { contract, Horizon } from "@stellar/stellar-sdk";
import { CONTRACT_ID, HORIZON_URL, MIN_XLM_FOR_TX, NETWORK_PASSPHRASE, RPC_URL } from "./soroban";
import { signWithKit } from "./wallet";
import { InsufficientBalanceError } from "./errors";

export interface PollState {
  question: string;
  options: string[];
  results: number[];
}

/** Maps our contract's `#[contracterror] PollError` codes to readable names. */
const ERROR_TYPES = {
  1: { message: "AlreadyInitialized" },
  2: { message: "NotInitialized" },
  3: { message: "AlreadyVoted" },
  4: { message: "InvalidOption" },
};

interface LivePollMethods {
  get_question(): Promise<contract.AssembledTransaction<string>>;
  get_options(): Promise<contract.AssembledTransaction<string[]>>;
  get_results(): Promise<contract.AssembledTransaction<number[]>>;
  has_voted(args: { voter: string }): Promise<contract.AssembledTransaction<boolean>>;
  vote(args: {
    voter: string;
    option_index: number;
  }): Promise<contract.AssembledTransaction<number>>;
}

let readClientPromise: Promise<contract.Client & LivePollMethods> | null = null;

/** A client with no connected wallet, used only for free read-only calls. */
function getReadClient() {
  if (!readClientPromise) {
    readClientPromise = contract.Client.from<LivePollMethods>({
      contractId: CONTRACT_ID,
      networkPassphrase: NETWORK_PASSPHRASE,
      rpcUrl: RPC_URL,
      errorTypes: ERROR_TYPES,
    }) as Promise<contract.Client & LivePollMethods>;
  }
  return readClientPromise;
}

/** A client bound to the connected wallet's address, able to sign+send `vote`. */
async function getWriteClient(address: string) {
  return contract.Client.from<LivePollMethods>({
    contractId: CONTRACT_ID,
    networkPassphrase: NETWORK_PASSPHRASE,
    rpcUrl: RPC_URL,
    publicKey: address,
    signTransaction: signWithKit,
    errorTypes: ERROR_TYPES,
  }) as Promise<contract.Client & LivePollMethods>;
}

export async function fetchPollState(): Promise<PollState> {
  const client = await getReadClient();
  const [question, options, results] = await Promise.all([
    client.get_question(),
    client.get_options(),
    client.get_results(),
  ]);
  return {
    question: question.result,
    options: options.result,
    results: results.result,
  };
}

export async function hasVoted(address: string): Promise<boolean> {
  const client = await getReadClient();
  const tx = await client.has_voted({ voter: address });
  return tx.result;
}

/** Throws InsufficientBalanceError if the account can't be found or is below MIN_XLM_FOR_TX. */
export async function assertSufficientBalance(address: string): Promise<void> {
  const horizon = new Horizon.Server(HORIZON_URL);
  let account;
  try {
    account = await horizon.loadAccount(address);
  } catch {
    throw new InsufficientBalanceError(
      "This account was not found on the testnet. Fund it with Friendbot first.",
    );
  }
  const native = account.balances.find((b) => b.asset_type === "native");
  const balance = native ? parseFloat(native.balance) : 0;
  if (balance < MIN_XLM_FOR_TX) {
    throw new InsufficientBalanceError(
      `Balance too low (${balance} XLM) to safely cover the transaction fee.`,
    );
  }
}

export type TxPhase = "building" | "awaiting-signature" | "pending";

export interface VoteReceipt {
  hash: string;
  newCount: number;
}

export async function castVote(
  address: string,
  optionIndex: number,
  onPhase?: (phase: TxPhase) => void,
): Promise<VoteReceipt> {
  onPhase?.("building");
  await assertSufficientBalance(address);

  const client = await getWriteClient(address);
  const assembled = await client.vote({ voter: address, option_index: optionIndex });

  onPhase?.("awaiting-signature");
  const sent = await assembled.signAndSend({
    watcher: {
      onSubmitted: () => onPhase?.("pending"),
    },
  });

  const hash = sent.sendTransactionResponse?.hash ?? sent.getTransactionResponse?.txHash ?? "";
  return { hash, newCount: sent.result };
}

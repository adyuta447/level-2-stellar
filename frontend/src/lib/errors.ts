import { contract } from "@stellar/stellar-sdk";

export type AppErrorKind =
  | "wallet-not-found"
  | "rejected"
  | "insufficient-balance"
  | "contract"
  | "unknown";

export interface AppError {
  kind: AppErrorKind;
  title: string;
  message: string;
  raw?: unknown;
}

function textOf(err: unknown): string {
  if (!err) return "";
  if (typeof err === "string") return err;
  const anyErr = err as { message?: unknown; error?: { message?: unknown } };
  return String(anyErr.message ?? anyErr.error?.message ?? "");
}

/**
 * Normalizes errors coming from StellarWalletsKit (wallet connect/sign),
 * the stellar-sdk contract Client (simulation/submission), and our own
 * pre-flight checks into one of the 3 required error categories plus a
 * couple of bonus categories for a better UX.
 */
export function classifyError(err: unknown): AppError {
  const text = textOf(err).toLowerCase();

  if (err instanceof contract.AssembledTransaction.Errors.UserRejected) {
    return {
      kind: "rejected",
      title: "Request rejected",
      message: "You rejected the request in your wallet. Approve it to continue.",
      raw: err,
    };
  }

  if (/declin|reject|denied|cancel/.test(text)) {
    return {
      kind: "rejected",
      title: "Request rejected",
      message: "You rejected the request in your wallet. Approve it to continue.",
      raw: err,
    };
  }

  if (
    /not connected|not installed|not detected|no wallet|is not available|freighter is not/.test(
      text,
    )
  ) {
    return {
      kind: "wallet-not-found",
      title: "Wallet not found",
      message: "We couldn't detect that wallet. Install the Freighter extension and reload the page.",
      raw: err,
    };
  }

  if (
    err instanceof Error &&
    (err.name === "InsufficientBalanceError" ||
      /insufficient|underfunded|account not found|account.*does not exist|tx_insufficient_balance|tx_bad_seq/.test(
        text,
      ))
  ) {
    return {
      kind: "insufficient-balance",
      title: "Insufficient balance",
      message:
        "Your account doesn't have enough testnet XLM to cover the transaction fee. Fund it with Friendbot and try again.",
      raw: err,
    };
  }

  if (/alreadyvoted/i.test(text)) {
    return {
      kind: "contract",
      title: "Already voted",
      message: "This wallet has already voted in this poll.",
      raw: err,
    };
  }
  if (/invalidoption/i.test(text)) {
    return {
      kind: "contract",
      title: "Invalid option",
      message: "That poll option no longer exists.",
      raw: err,
    };
  }
  if (/notinitialized/i.test(text)) {
    return {
      kind: "contract",
      title: "Poll not ready",
      message: "The poll contract hasn't been initialized yet.",
      raw: err,
    };
  }

  return {
    kind: "unknown",
    title: "Something went wrong",
    message: textOf(err) || "Unexpected error. Please try again.",
    raw: err,
  };
}

export class InsufficientBalanceError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "InsufficientBalanceError";
  }
}

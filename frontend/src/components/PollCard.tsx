import { PiCheckCircleFill, PiInfo } from "react-icons/pi";
import type { PollState } from "../lib/contract";
import type { TxState } from "../hooks/usePoll";
import { ResultsBar } from "./ResultsBar";
import { TxStatus } from "./TxStatus";

interface Props {
  poll: PollState | null;
  address?: string;
  voted: boolean;
  tx: TxState;
  onVote: (index: number) => void;
}

export function PollCard({ poll, address, voted, tx, onVote }: Props) {
  if (!poll) {
    return (
      <div className="card">
        <p className="activity-empty">Loading poll from the contract...</p>
      </div>
    );
  }

  const total = poll.results.reduce((sum, n) => sum + n, 0);
  const busy = tx.phase !== "idle" && tx.phase !== "success" && tx.phase !== "error";

  return (
    <div className="card">
      <h2 className="poll-question">{poll.question}</h2>
      {poll.options.map((label, index) => {
        const isThisRowBusy = "optionIndex" in tx && tx.optionIndex === index && busy;
        const canVote = Boolean(address) && !voted && !busy;
        return (
          <ResultsBar
            key={label}
            label={label}
            count={poll.results[index] ?? 0}
            total={total}
            action={
              <button
                className="btn vote-btn"
                disabled={!canVote}
                onClick={() => onVote(index)}
              >
                {isThisRowBusy ? "..." : "Vote"}
              </button>
            }
          />
        );
      })}

      {!address && (
        <p className="hint-text">
          <PiInfo size={15} />
          Connect your wallet to vote.
        </p>
      )}
      {address && voted && (
        <p className="voted-banner">
          <PiCheckCircleFill size={15} />
          You already voted in this poll.
        </p>
      )}

      <TxStatus tx={tx} />
    </div>
  );
}

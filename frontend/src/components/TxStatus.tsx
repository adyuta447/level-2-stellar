import { PiArrowSquareOut, PiCheckCircleFill, PiCircleNotch, PiXCircleFill } from "react-icons/pi";
import type { TxState } from "../hooks/usePoll";
import { EXPLORER_TX_URL } from "../lib/soroban";

interface Props {
  tx: TxState;
}

const LABELS: Record<string, string> = {
  building: "Building transaction...",
  "awaiting-signature": "Waiting for you to approve in your wallet...",
  pending: "Submitted. Waiting for network confirmation...",
};

export function TxStatus({ tx }: Props) {
  if (tx.phase === "idle") return null;

  if (tx.phase === "success") {
    return (
      <div className="tx-status phase-success" role="status">
        <PiCheckCircleFill size={17} />
        <span>Vote confirmed —</span>
        <a href={`${EXPLORER_TX_URL}/${tx.hash}`} target="_blank" rel="noreferrer">
          view on Stellar Expert <PiArrowSquareOut size={14} />
        </a>
      </div>
    );
  }

  if (tx.phase === "error") {
    return (
      <div className="tx-status phase-error" role="alert">
        <PiXCircleFill size={17} />
        <span>
          {tx.error.title}: {tx.error.message}
        </span>
      </div>
    );
  }

  return (
    <div className={`tx-status phase-${tx.phase}`} role="status">
      <PiCircleNotch size={16} className="spin" />
      <span>{LABELS[tx.phase]}</span>
    </div>
  );
}

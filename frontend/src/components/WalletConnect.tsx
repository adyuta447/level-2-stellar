import { PiSignOut, PiWallet, PiWarningCircle } from "react-icons/pi";
import type { AppError } from "../lib/errors";

interface Props {
  address?: string;
  connecting: boolean;
  error: AppError | null;
  onConnect: () => void;
  onDisconnect: () => void;
}

function short(address: string): string {
  return `${address.slice(0, 4)}...${address.slice(-4)}`;
}

export function WalletConnect({ address, connecting, error, onConnect, onDisconnect }: Props) {
  return (
    <>
      {address ? (
        <div className="wallet-address">
          <span className="dot" />
          <code title={address}>{short(address)}</code>
          <button className="btn btn-secondary" onClick={onDisconnect}>
            <PiSignOut size={15} />
            Disconnect
          </button>
        </div>
      ) : (
        <button className="btn" onClick={onConnect} disabled={connecting}>
          <PiWallet size={16} />
          {connecting ? "Connecting..." : "Connect Wallet"}
        </button>
      )}
      {error && (
        <p className="inline-error" role="alert">
          <PiWarningCircle size={15} />
          {error.title}: {error.message}
        </p>
      )}
    </>
  );
}

import { PiChartBar, PiShieldCheck } from "react-icons/pi";
import "./App.css";
import { usePoll } from "./hooks/usePoll";
import { WalletConnect } from "./components/WalletConnect";
import { PollCard } from "./components/PollCard";
import { ActivityFeed } from "./components/ActivityFeed";

function App() {
  const { address, connecting, connectError, connect, disconnect, poll, voted, tx, vote, activity } =
    usePoll();

  return (
    <>
      <header className="app-header">
        <div className="brand">
          <span className="brand-mark">
            <PiChartBar size={19} />
          </span>
          <div>
            <h1 className="app-title">Live Poll</h1>
            <p className="app-subtitle">Stellar Level 2 · Soroban + Freighter</p>
          </div>
        </div>

        <WalletConnect
          address={address}
          connecting={connecting}
          error={connectError}
          onConnect={connect}
          onDisconnect={disconnect}
        />
      </header>

      <PollCard poll={poll} address={address} voted={voted} tx={tx} onVote={vote} />

      <ActivityFeed events={activity} options={poll?.options ?? []} />

      <p className="footer-note">
        <PiShieldCheck size={14} />
        Contract calls run on Stellar Testnet. Connect with Freighter (or another
        supported wallet) and make sure your account is funded via Friendbot.
      </p>
    </>
  );
}

export default App;

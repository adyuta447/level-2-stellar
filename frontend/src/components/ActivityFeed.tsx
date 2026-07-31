import { PiArrowSquareOut, PiPulse } from "react-icons/pi";
import type { VoteEvent } from "../lib/events";
import { EXPLORER_TX_URL } from "../lib/soroban";

interface Props {
  events: VoteEvent[];
  options: string[];
}

function short(address: string): string {
  return `${address.slice(0, 4)}...${address.slice(-4)}`;
}

function timeAgo(iso: string): string {
  const seconds = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (seconds < 60) return `${seconds}s ago`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  return `${Math.floor(minutes / 60)}h ago`;
}

/** Live feed built from Soroban RPC `getEvents` — the "event listening" piece. */
export function ActivityFeed({ events, options }: Props) {
  return (
    <div className="card">
      <h2 className="activity-title">
        <PiPulse size={17} />
        Recent votes
      </h2>
      {events.length === 0 ? (
        <p className="activity-empty">No votes yet — be the first to vote!</p>
      ) : (
        <ul className="activity-list">
          {events.map((event) => (
            <li key={event.id} className="activity-item">
              <span className="voter">{short(event.voter)}</span>
              <span>voted for</span>
              <strong>{options[event.optionIndex] ?? `option ${event.optionIndex}`}</strong>
              <a href={`${EXPLORER_TX_URL}/${event.txHash}`} target="_blank" rel="noreferrer">
                {timeAgo(event.closedAt)} <PiArrowSquareOut size={13} />
              </a>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

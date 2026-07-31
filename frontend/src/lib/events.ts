import { rpc, scValToNative, xdr } from "@stellar/stellar-sdk";
import { CONTRACT_ID, RPC_URL } from "./soroban";

export interface VoteEvent {
  id: string;
  ledger: number;
  closedAt: string;
  txHash: string;
  optionIndex: number;
  voter: string;
  newCount: number;
}

const VOTE_TOPIC = xdr.ScVal.scvSymbol("vote").toXDR("base64");

/**
 * Polls the Soroban RPC `getEvents` endpoint for this contract's `vote`
 * events, starting a few thousand ledgers back (~last hours), and reports
 * only new events on every tick. This is the "event listening" piece that
 * keeps the activity feed and results in sync across all open tabs.
 */
export function watchVoteEvents(
  onEvents: (events: VoteEvent[]) => void,
  intervalMs = 5000,
): () => void {
  const server = new rpc.Server(RPC_URL);
  let cursor: string | undefined;
  let stopped = false;

  async function tick() {
    try {
      const latest = await server.getLatestLedger();
      const request = cursor
        ? { filters: [{ type: "contract" as const, contractIds: [CONTRACT_ID], topics: [[VOTE_TOPIC, "*"]] }], cursor, limit: 50 }
        : {
            filters: [{ type: "contract" as const, contractIds: [CONTRACT_ID], topics: [[VOTE_TOPIC, "*"]] }],
            startLedger: Math.max(latest.sequence - 5000, 1),
            limit: 50,
          };

      const response = await server.getEvents(request);
      if (response.events.length > 0) {
        const parsed: VoteEvent[] = response.events.map((event) => {
          const optionIndex = Number(scValToNative(event.topic[1]));
          const [voter, newCount] = scValToNative(event.value) as [string, number];
          return {
            id: event.id,
            ledger: event.ledger,
            closedAt: event.ledgerClosedAt,
            txHash: event.txHash,
            optionIndex,
            voter,
            newCount: Number(newCount),
          };
        });
        onEvents(parsed);
      }
      cursor = response.cursor;
    } catch {
      // Transient RPC/network hiccups are expected during polling; the next
      // tick will retry. We intentionally don't surface this to the UI since
      // the periodic `get_results` refresh already keeps state correct.
    } finally {
      if (!stopped) setTimeout(tick, intervalMs);
    }
  }

  tick();
  return () => {
    stopped = true;
  };
}

import { useCallback, useEffect, useRef, useState } from "react";
import { castVote, fetchPollState, hasVoted, type PollState, type TxPhase } from "../lib/contract";
import { classifyError, type AppError } from "../lib/errors";
import { connectWallet, disconnectWallet, onWalletStateChange } from "../lib/wallet";
import { watchVoteEvents, type VoteEvent } from "../lib/events";

export type TxState =
  | { phase: "idle" }
  | { phase: TxPhase; optionIndex: number }
  | { phase: "success"; optionIndex: number; hash: string }
  | { phase: "error"; optionIndex: number; error: AppError };

const RESULTS_POLL_MS = 5000;
const MAX_ACTIVITY = 12;

export function usePoll() {
  const [address, setAddress] = useState<string | undefined>();
  const [connecting, setConnecting] = useState(false);
  const [connectError, setConnectError] = useState<AppError | null>(null);

  const [poll, setPoll] = useState<PollState | null>(null);
  const [voted, setVoted] = useState(false);
  const [tx, setTx] = useState<TxState>({ phase: "idle" });
  const [activity, setActivity] = useState<VoteEvent[]>([]);

  const addressRef = useRef(address);
  addressRef.current = address;

  const refreshPoll = useCallback(async () => {
    const state = await fetchPollState();
    setPoll(state);
  }, []);

  const refreshVotedFlag = useCallback(async (addr: string) => {
    setVoted(await hasVoted(addr));
  }, []);

  // Initial load + background polling so every open tab stays in sync.
  useEffect(() => {
    refreshPoll().catch(() => {
      /* surfaced implicitly via empty poll state; page still usable */
    });
    const id = setInterval(() => {
      refreshPoll().catch(() => {});
    }, RESULTS_POLL_MS);
    return () => clearInterval(id);
  }, [refreshPoll]);

  // Live "recent votes" feed via Soroban RPC getEvents polling.
  useEffect(() => {
    const stop = watchVoteEvents((events) => {
      setActivity((prev) => [...events, ...prev].slice(0, MAX_ACTIVITY));
    });
    return stop;
  }, []);

  useEffect(() => {
    const unsubscribe = onWalletStateChange((addr) => {
      setAddress(addr);
      if (addr) refreshVotedFlag(addr).catch(() => {});
      else setVoted(false);
    });
    return unsubscribe;
  }, [refreshVotedFlag]);

  const connect = useCallback(async () => {
    setConnecting(true);
    setConnectError(null);
    try {
      const addr = await connectWallet();
      setAddress(addr);
      await refreshVotedFlag(addr);
    } catch (err) {
      setConnectError(classifyError(err));
    } finally {
      setConnecting(false);
    }
  }, [refreshVotedFlag]);

  const disconnect = useCallback(async () => {
    await disconnectWallet();
    setAddress(undefined);
    setVoted(false);
  }, []);

  const vote = useCallback(
    async (optionIndex: number) => {
      const addr = addressRef.current;
      if (!addr) return;

      setTx({ phase: "building", optionIndex });
      try {
        const receipt = await castVote(addr, optionIndex, (phase) => {
          setTx({ phase, optionIndex });
        });
        setTx({ phase: "success", optionIndex, hash: receipt.hash });
        setVoted(true);
        await refreshPoll();
      } catch (err) {
        setTx({ phase: "error", optionIndex, error: classifyError(err) });
      }
    },
    [refreshPoll],
  );

  const resetTx = useCallback(() => setTx({ phase: "idle" }), []);

  return {
    address,
    connecting,
    connectError,
    connect,
    disconnect,
    poll,
    voted,
    tx,
    vote,
    resetTx,
    activity,
  };
}

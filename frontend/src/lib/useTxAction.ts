import { useCallback, useState } from "react";
import type { TxPhase } from "./contract";
import { describeError } from "./format";

export type TxState = {
  phase: TxPhase;
  hash: string | null;
  error: string | null;
};

const IDLE: TxState = { phase: "idle", hash: null, error: null };

/**
 * Drives one on-chain action through its phases (simulating → signing →
 * submitting → confirming → success/error) and exposes the current state.
 */
export function useTxAction() {
  const [state, setState] = useState<TxState>(IDLE);

  const run = useCallback(
    async (
      action: (onStatus: (phase: TxPhase) => void) => Promise<string>,
    ): Promise<string | null> => {
      setState({ phase: "simulating", hash: null, error: null });
      try {
        const hash = await action((phase) =>
          setState((prev) => ({ ...prev, phase })),
        );
        setState({ phase: "success", hash, error: null });
        return hash;
      } catch (error) {
        setState({ phase: "error", hash: null, error: describeError(error) });
        return null;
      }
    },
    [],
  );

  const reset = useCallback(() => setState(IDLE), []);

  const busy =
    state.phase !== "idle" &&
    state.phase !== "success" &&
    state.phase !== "error";

  return { state, run, reset, busy };
}

import { explorerTx } from "../config";
import { truncate } from "../lib/format";
import { useT } from "../i18n";
import type { TxState } from "../lib/useTxAction";

export function TxStatusView({
  state,
  onDismiss,
}: {
  state: TxState;
  onDismiss: () => void;
}) {
  const t = useT();
  if (state.phase === "idle") return null;

  if (state.phase === "error") {
    return (
      <div className="tx-toast tx-error" role="alert">
        <span>{state.error}</span>
        <button className="tx-close" onClick={onDismiss} aria-label={t("common.close")}>
          ×
        </button>
      </div>
    );
  }

  if (state.phase === "success") {
    return (
      <div className="tx-toast tx-success" role="status">
        <span>{t("tx.success")}</span>
        {state.hash && (
          <a href={explorerTx(state.hash)} target="_blank" rel="noreferrer">
            {truncate(state.hash, 6, 6)} ↗
          </a>
        )}
        <button className="tx-close" onClick={onDismiss} aria-label={t("common.close")}>
          ×
        </button>
      </div>
    );
  }

  const labels: Record<string, string> = {
    simulating: t("tx.simulating"),
    signing: t("tx.signing"),
    submitting: t("tx.submitting"),
    confirming: t("tx.confirming"),
  };

  return (
    <div className="tx-toast tx-pending" role="status">
      <span className="spinner" aria-hidden />
      <span>{labels[state.phase] ?? t("tx.processing")}</span>
    </div>
  );
}

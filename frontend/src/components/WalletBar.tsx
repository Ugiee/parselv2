import { truncate } from "../lib/format";
import { useT } from "../i18n";

export function WalletBar({
  address,
  busy,
  onConnect,
  onDisconnect,
}: {
  address: string | null;
  busy: boolean;
  onConnect: () => void;
  onDisconnect: () => void;
}) {
  const t = useT();
  if (!address) {
    return (
      <button className="btn btn-primary" onClick={onConnect} disabled={busy}>
        {t("wallet.connect")}
      </button>
    );
  }

  return (
    <div className="wallet-chip">
      <span className="dot" aria-hidden />
      <span className="wallet-addr">{truncate(address, 4, 4)}</span>
      <button className="btn btn-ghost btn-sm" onClick={onDisconnect}>
        {t("wallet.disconnect")}
      </button>
    </div>
  );
}

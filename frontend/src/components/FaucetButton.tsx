import { useT } from "../i18n";

export function FaucetButton({
  connected,
  busy,
  onFaucet,
}: {
  connected: boolean;
  busy: boolean;
  onFaucet: () => void;
}) {
  const t = useT();
  if (!connected) return null;
  return (
    <button
      className="btn btn-ghost btn-sm"
      onClick={onFaucet}
      disabled={busy}
      title={t("faucet.title")}
    >
      {t("faucet.label")}
    </button>
  );
}

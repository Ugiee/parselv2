import { explorerTx } from "../config";
import type { ActivityEvent } from "../lib/contract";
import { formatShares, formatUsd, truncate } from "../lib/format";
import { useT } from "../i18n";

const KIND_CLASS: Record<string, string> = {
  buy: "evt-buy",
  income: "evt-income",
  claim: "evt-claim",
  list: "evt-list",
};

export function ActivityFeed({
  events,
  loading,
}: {
  events: ActivityEvent[];
  loading: boolean;
}) {
  const t = useT();

  const label = (kind: string) =>
    kind === "buy"
      ? t("feed.buy")
      : kind === "income"
        ? t("feed.income")
        : kind === "claim"
          ? t("feed.claim")
          : kind === "list"
            ? t("feed.list")
            : kind;

  const describe = (e: ActivityEvent) => {
    if (e.kind === "buy")
      return t("feed.buyDesc", { n: formatShares(e.amount), id: e.propertyId });
    if (e.kind === "list") return t("feed.listDesc", { id: e.propertyId });
    return t("feed.amtDesc", { usd: formatUsd(e.amount), id: e.propertyId });
  };

  return (
    <section className="card feed-card">
      <header className="card-head">
        <h2>{t("feed.title")}</h2>
        <span className="live-dot" title={t("feed.title")}>
          ●
        </span>
      </header>

      {loading && events.length === 0 ? (
        <div className="skeleton-rows">
          <div className="skeleton" />
          <div className="skeleton" />
        </div>
      ) : events.length === 0 ? (
        <p className="muted">{t("feed.empty")}</p>
      ) : (
        <ul className="feed">
          {events.map((e) => (
            <li key={e.id} className="feed-row">
              <span className={`tag ${KIND_CLASS[e.kind] ?? ""}`}>
                {label(e.kind)}
              </span>
              <span className="feed-main">
                {e.who && <span className="feed-who">{truncate(e.who)}</span>}
                <span className="feed-amt">{describe(e)}</span>
              </span>
              <a
                className="feed-link"
                href={explorerTx(e.txHash)}
                target="_blank"
                rel="noreferrer"
                aria-label="tx"
              >
                ↗
              </a>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

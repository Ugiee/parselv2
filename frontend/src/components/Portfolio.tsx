import type { Holding, Property } from "../lib/contract";
import { formatShares, formatUsd } from "../lib/format";
import { useT } from "../i18n";

export type PortfolioItem = {
  property: Property;
  holding: Holding;
  pending: bigint;
};

export function Portfolio({
  items,
  busy,
  onClaim,
}: {
  items: PortfolioItem[];
  busy: boolean;
  onClaim: (propertyId: number) => void;
}) {
  const t = useT();
  const owned = items.filter((it) => it.holding.shares > 0n);

  const invested = owned.reduce(
    (sum, it) => sum + it.holding.shares * it.property.pricePerShare,
    0n,
  );
  const earned = owned.reduce((sum, it) => sum + it.pending, 0n);

  return (
    <section className="card">
      <header className="card-head">
        <h2>{t("portfolio.title")}</h2>
      </header>

      {owned.length === 0 ? (
        <p className="muted">{t("portfolio.empty")}</p>
      ) : (
        <>
          <div className="summary">
            <div>
              <span className="k">{t("summary.invested")}</span>
              <span className="v">{formatUsd(invested)}</span>
            </div>
            <div>
              <span className="k">{t("summary.earned")}</span>
              <span className="v accent">{formatUsd(earned)}</span>
            </div>
            <div>
              <span className="k">{t("summary.properties")}</span>
              <span className="v">{owned.length}</span>
            </div>
          </div>

          <ul className="holdings">
            {owned.map(({ property, holding, pending }) => (
              <li key={property.id} className="holding">
                <div className="holding-main">
                  <span className="holding-name">{property.name}</span>
                  <span className="holding-sub">
                    {formatShares(holding.shares)} {t("portfolio.sharesUnit")} ·{" "}
                    {formatUsd(holding.shares * property.pricePerShare)}
                  </span>
                </div>
                <div className="holding-income">
                  <span className="k">{t("portfolio.pending")}</span>
                  <span className="v">{formatUsd(pending)}</span>
                </div>
                <button
                  className="btn btn-primary btn-sm"
                  onClick={() => onClaim(property.id)}
                  disabled={busy || pending <= 0n}
                >
                  {t("portfolio.claim")}
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}

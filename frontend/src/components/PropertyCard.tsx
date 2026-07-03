import { useState } from "react";
import type { Property } from "../lib/contract";
import { formatShares, formatUsd } from "../lib/format";
import { useT } from "../i18n";
import type { PropertyMeta } from "../properties";

export function PropertyCard({
  property,
  meta,
  connected,
  busy,
  onBuy,
}: {
  property: Property;
  meta: PropertyMeta;
  connected: boolean;
  busy: boolean;
  onBuy: (shares: bigint) => void;
}) {
  const t = useT();
  const [value, setValue] = useState("");

  const remaining = property.totalShares - property.sharesSold;
  const soldPct =
    property.totalShares > 0n
      ? Number((property.sharesSold * 100n) / property.totalShares)
      : 0;

  const shares = value ? BigInt(value) : 0n;
  const cost = shares * property.pricePerShare;
  const tooMany = shares > remaining;
  const invalid = shares <= 0n || tooMany;
  const soldOut = remaining <= 0n;

  const submit = () => {
    if (invalid) return;
    onBuy(shares);
    setValue("");
  };

  return (
    <article className="card prop-card">
      <div className="prop-image">
        {meta.image && (
          <img
            src={meta.image}
            alt={property.name}
            loading="lazy"
            onError={(e) => {
              (e.currentTarget as HTMLImageElement).style.display = "none";
            }}
          />
        )}
        <span className="prop-city">{meta.city}</span>
        <span className="prop-yield" title={t("card.yield")}>
          ~{meta.targetYield}% / yr
        </span>
      </div>

      <div className="prop-body">
        <h3>{property.name}</h3>
        <p className="prop-blurb">{meta.blurb}</p>

        <div className="prop-stats">
          <div>
            <span className="k">{t("card.price")}</span>
            <span className="v">{formatUsd(property.pricePerShare)}</span>
          </div>
          <div>
            <span className="k">{t("card.remaining")}</span>
            <span className="v">
              {formatShares(remaining)} / {formatShares(property.totalShares)}
            </span>
          </div>
        </div>

        <div className="progress" aria-label={`${soldPct}%`}>
          <div className="progress-fill" style={{ width: `${soldPct}%` }} />
        </div>

        {soldOut ? (
          <div className="sold-out">{t("card.soldOut")}</div>
        ) : (
          <div className="buy-row">
            <input
              inputMode="numeric"
              placeholder={t("card.shares")}
              value={value}
              onChange={(e) => {
                const v = e.target.value;
                if (/^\d*$/.test(v)) setValue(v);
              }}
              disabled={!connected || busy}
            />
            <button
              className="btn btn-primary"
              onClick={submit}
              disabled={!connected || busy || invalid}
            >
              {shares > 0n && !tooMany
                ? t("card.buyCost", { usd: formatUsd(cost) })
                : t("card.buy")}
            </button>
          </div>
        )}
        {tooMany && (
          <p className="hint error">
            {t("card.max", { n: formatShares(remaining) })}
          </p>
        )}
      </div>
    </article>
  );
}

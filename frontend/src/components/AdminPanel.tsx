import { useState } from "react";
import type { Property } from "../lib/contract";
import { toBaseUnits } from "../lib/format";
import { useT } from "../i18n";

export function AdminPanel({
  properties,
  busy,
  onAddProperty,
  onDepositIncome,
}: {
  properties: Property[];
  busy: boolean;
  onAddProperty: (name: string, pricePerShare: bigint, totalShares: bigint) => void;
  onDepositIncome: (propertyId: number, amount: bigint) => void;
}) {
  const t = useT();
  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [total, setTotal] = useState("");
  const [incomeId, setIncomeId] = useState("0");
  const [incomeAmount, setIncomeAmount] = useState("");

  const canAdd =
    name.trim().length > 0 && Number(price) > 0 && /^\d+$/.test(total) && !busy;
  const canDeposit =
    Number(incomeAmount) > 0 && properties.length > 0 && !busy;

  const submitAdd = () => {
    if (!canAdd) return;
    onAddProperty(name.trim(), toBaseUnits(price), BigInt(total));
    setName("");
    setPrice("");
    setTotal("");
  };

  const submitDeposit = () => {
    if (!canDeposit) return;
    onDepositIncome(Number(incomeId), toBaseUnits(incomeAmount));
    setIncomeAmount("");
  };

  return (
    <details className="card admin">
      <summary>
        <span className="admin-badge">Admin</span> {t("admin.title")}
      </summary>

      <div className="admin-grid">
        <div className="admin-form">
          <h4>{t("admin.add")}</h4>
          <input
            placeholder={t("admin.name")}
            value={name}
            onChange={(e) => setName(e.target.value)}
            disabled={busy}
          />
          <input
            inputMode="decimal"
            placeholder={t("admin.price")}
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            disabled={busy}
          />
          <input
            inputMode="numeric"
            placeholder={t("admin.total")}
            value={total}
            onChange={(e) => {
              if (/^\d*$/.test(e.target.value)) setTotal(e.target.value);
            }}
            disabled={busy}
          />
          <button className="btn btn-primary btn-sm" onClick={submitAdd} disabled={!canAdd}>
            {t("admin.list")}
          </button>
        </div>

        <div className="admin-form">
          <h4>{t("admin.income")}</h4>
          <select
            value={incomeId}
            onChange={(e) => setIncomeId(e.target.value)}
            disabled={busy || properties.length === 0}
          >
            {properties.map((p) => (
              <option key={p.id} value={p.id}>
                #{p.id} · {p.name}
              </option>
            ))}
          </select>
          <input
            inputMode="decimal"
            placeholder={t("admin.amount")}
            value={incomeAmount}
            onChange={(e) => setIncomeAmount(e.target.value)}
            disabled={busy}
          />
          <button
            className="btn btn-primary btn-sm"
            onClick={submitDeposit}
            disabled={!canDeposit}
          >
            {t("admin.distribute")}
          </button>
        </div>
      </div>
    </details>
  );
}

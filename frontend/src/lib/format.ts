import { DECIMALS } from "../config";

const SCALE = 10n ** BigInt(DECIMALS);

/** Parse a human amount ("12.5") into pUSD base units (bigint). */
export function toBaseUnits(human: string): bigint {
  const trimmed = human.trim();
  if (!trimmed) return 0n;
  const negative = trimmed.startsWith("-");
  const unsigned = negative ? trimmed.slice(1) : trimmed;
  const [whole, fraction = ""] = unsigned.split(".");
  const fractionPadded = (fraction + "0".repeat(DECIMALS)).slice(0, DECIMALS);
  const value = BigInt(whole || "0") * SCALE + BigInt(fractionPadded || "0");
  return negative ? -value : value;
}

/** Render base units back into a plain decimal string, trimming trailing zeros. */
export function fromBaseUnits(base: bigint): string {
  const negative = base < 0n;
  const abs = negative ? -base : base;
  const whole = abs / SCALE;
  const fraction = abs % SCALE;
  const fractionStr = fraction
    .toString()
    .padStart(DECIMALS, "0")
    .replace(/0+$/, "");
  const out = fractionStr ? `${whole}.${fractionStr}` : `${whole}`;
  return negative ? `-${out}` : out;
}

/** Grouped, fixed-precision display string (e.g. "1,234.56"). */
export function formatAmount(base: bigint, maxFraction = 2): string {
  const full = fromBaseUnits(base);
  const [whole, fraction] = full.split(".");
  const wholeGrouped = Number(whole).toLocaleString("en-US");
  if (!fraction) return wholeGrouped;
  return `${wholeGrouped}.${fraction.slice(0, maxFraction)}`;
}

/** "$1,234.56" convenience wrapper for pUSD amounts. */
export function formatUsd(base: bigint, maxFraction = 2): string {
  return `$${formatAmount(base, maxFraction)}`;
}

/** Whole-number share counts with thousands grouping. */
export function formatShares(count: bigint): string {
  return count.toLocaleString("en-US");
}

/** Short address form: GABC…XYZ9. */
export function truncate(value: string, lead = 4, tail = 4): string {
  if (!value) return "";
  if (value.length <= lead + tail + 1) return value;
  return `${value.slice(0, lead)}…${value.slice(-tail)}`;
}

const CONTRACT_ERRORS: Record<number, string> = {
  1: "Kontrat henüz başlatılmamış.",
  2: "Kontrat zaten başlatılmış.",
  3: "Bu işlem için yetkin yok.",
  4: "Mülk bulunamadı.",
  5: "Geçersiz miktar girdin.",
  6: "Bu mülkte yeterli hisse kalmamış.",
  7: "Talep edilecek gelir yok.",
  8: "Bu mülkte henüz hisse satılmamış.",
};

/** Turn raw SDK/contract errors into a short, human message (Turkish). */
export function describeError(error: unknown): string {
  const raw =
    typeof error === "string"
      ? error
      : (error as Error)?.message ?? String(error);

  const codeMatch =
    raw.match(/Error\(Contract,\s*#(\d+)\)/) ?? raw.match(/#(\d+)/);
  if (codeMatch) {
    const code = Number(codeMatch[1]);
    if (CONTRACT_ERRORS[code]) return CONTRACT_ERRORS[code];
  }

  if (/faucet cooldown/i.test(raw))
    return "Faucet'i yeni kullandın — biraz sonra tekrar dene.";
  if (/insufficient balance/i.test(raw)) return "pUSD bakiyen yetersiz.";
  if (/declined|rejected|denied|user.*cancel|cancell?ed/i.test(raw))
    return "İşlem cüzdanda reddedildi.";
  if (/insufficient/i.test(raw) && /fee|xlm|reserve/i.test(raw))
    return "İşlem ücreti için yeterli XLM yok.";
  if (/network|fetch|timeout|timed out|connection|failed to send/i.test(raw))
    return "Ağ hatası — lütfen tekrar dene.";

  return raw.length > 140 ? `${raw.slice(0, 140)}…` : raw;
}

import { describe, expect, it } from "vitest";
import {
  describeError,
  formatAmount,
  formatShares,
  formatUsd,
  fromBaseUnits,
  toBaseUnits,
  truncate,
} from "../format";

describe("base unit conversion (7 decimals)", () => {
  it("parses whole and fractional amounts", () => {
    expect(toBaseUnits("1")).toBe(10_000_000n);
    expect(toBaseUnits("1.5")).toBe(15_000_000n);
    expect(toBaseUnits("0.0000001")).toBe(1n);
    expect(toBaseUnits("")).toBe(0n);
  });

  it("round-trips through fromBaseUnits", () => {
    expect(fromBaseUnits(15_000_000n)).toBe("1.5");
    expect(fromBaseUnits(10_000_000n)).toBe("1");
  });

  it("truncates excess precision rather than rounding up", () => {
    expect(toBaseUnits("1.123456789")).toBe(11_234_567n);
  });
});

describe("display formatting", () => {
  it("groups amounts with two fraction digits", () => {
    expect(formatAmount(12_345_678_900n)).toBe("1,234.56");
    expect(formatAmount(10_000_000n)).toBe("1");
  });

  it("formats USD and share counts", () => {
    expect(formatUsd(50_000_000n)).toBe("$5");
    expect(formatShares(1500n)).toBe("1,500");
  });
});

describe("truncate", () => {
  it("shortens long addresses", () => {
    expect(truncate("GABCDEF1234567890XYZ")).toBe("GABC…0XYZ");
  });

  it("leaves short strings untouched", () => {
    expect(truncate("GABC")).toBe("GABC");
  });
});

describe("describeError", () => {
  it("maps contract error codes to Turkish", () => {
    expect(describeError(new Error("Error(Contract, #6)"))).toMatch(/hisse/i);
    expect(describeError("Error(Contract, #7)")).toMatch(/gelir/i);
    expect(describeError("Error(Contract, #4)")).toMatch(/mülk/i);
  });

  it("recognizes the faucet cooldown", () => {
    expect(describeError("faucet cooldown active")).toMatch(/faucet/i);
  });

  it("recognizes a wallet rejection", () => {
    expect(describeError("User declined the request")).toMatch(/reddedildi/i);
  });

  it("recognizes insufficient balance", () => {
    expect(describeError("insufficient balance")).toMatch(/bakiyen/i);
  });
});

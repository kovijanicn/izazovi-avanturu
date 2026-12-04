import { describe, expect, it } from "vitest";
import { formatPrice, getEffectivePrice, savingsFactor } from "./pricing";

const base = { priceCents: 4900, salePriceCents: null, saleEndsAt: null, currency: "EUR" as const };
const now = new Date("2026-12-04T12:00:00Z");

describe("getEffectivePrice", () => {
  it("returns the regular price when there is no sale", () => {
    expect(getEffectivePrice(base, now)).toEqual({ cents: 4900, originalCents: null, onSale: false, currency: "EUR" });
  });

  it("returns the sale price while the sale is active", () => {
    const trip = { ...base, salePriceCents: 2900, saleEndsAt: "2027-01-03T23:59:59Z" };
    expect(getEffectivePrice(trip, now)).toEqual({ cents: 2900, originalCents: 4900, onSale: true, currency: "EUR" });
  });

  it("ignores an expired sale", () => {
    const trip = { ...base, salePriceCents: 2900, saleEndsAt: "2026-12-01T00:00:00Z" };
    expect(getEffectivePrice(trip, now).onSale).toBe(false);
    expect(getEffectivePrice(trip, now).cents).toBe(4900);
  });

  it("ends the sale exactly at saleEndsAt", () => {
    const trip = { ...base, salePriceCents: 2900, saleEndsAt: now.toISOString() };
    expect(getEffectivePrice(trip, now).onSale).toBe(false);
  });

  it("treats a sale without end date as active", () => {
    expect(getEffectivePrice({ ...base, salePriceCents: 3900 }, now).cents).toBe(3900);
  });

  it("ignores a sale price that is not lower than the regular price", () => {
    expect(getEffectivePrice({ ...base, salePriceCents: 4900 }, now).onSale).toBe(false);
    expect(getEffectivePrice({ ...base, salePriceCents: 5900 }, now).onSale).toBe(false);
  });

  it("ignores an invalid end date", () => {
    expect(getEffectivePrice({ ...base, salePriceCents: 2900, saleEndsAt: "nope" }, now).onSale).toBe(false);
  });
});

describe("formatPrice", () => {
  it("formats whole euros without decimals in sr-RS", () => {
    expect(formatPrice(240000)).toBe("2.400\u00a0€");
    expect(formatPrice(4900)).toBe("49\u00a0€");
  });

  it("formats cents with a decimal comma", () => {
    expect(formatPrice(2950)).toBe("29,50\u00a0€");
  });
});

describe("savingsFactor", () => {
  it("rounds agency/DIY ratio", () => {
    expect(savingsFactor({ agencyPriceCents: 240000, diyBudgetCents: 52000 })).toBe(5);
    expect(savingsFactor({ agencyPriceCents: 100, diyBudgetCents: 0 })).toBe(1);
  });
});

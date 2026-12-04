import { beforeEach, describe, expect, it, vi } from "vitest";
import { jar, req, absorbCookies } from "@/test/cookie-jar";

vi.mock("next/headers", async () => (await import("@/test/cookie-jar")).cookiesMock());

const { evaluateDiscount, quoteTrip, redeemDiscount, resetDiscountUses } = await import("./discounts");
const { applyDiscount } = await import("@/lib/pricing");
const { seedTrips } = await import("./seed-data");
const { POST: quoteRoute } = await import("@/app/api/checkout/quote/route");
const { POST: checkout } = await import("@/app/api/checkout/route");
const { GET: complete } = await import("@/app/api/mock-checkout/complete/route");
const { decodeMockSession } = await import("@/lib/payments/mock");

const rosa = seedTrips.find((t) => t.slug === "rosa-khutor")!; // akcija 29 € do 3.1.2027.
const stara = seedTrips.find((t) => t.slug === "stara-planina")!; // 29 €
const NOW = new Date("2026-12-05T12:00:00Z");

describe("applyDiscount", () => {
  it("percent, fixed amount, never below zero", () => {
    expect(applyDiscount(2900, { percentOff: 20, amountOffCents: null })).toEqual({ totalCents: 2320, savedCents: 580 });
    expect(applyDiscount(2950, { percentOff: 10, amountOffCents: null })).toEqual({ totalCents: 2655, savedCents: 295 });
    expect(applyDiscount(300, { percentOff: null, amountOffCents: 500 })).toEqual({ totalCents: 0, savedCents: 300 });
    expect(applyDiscount(2900, null)).toEqual({ totalCents: 2900, savedCents: 0 });
  });
});

describe("evaluateDiscount", () => {
  beforeEach(() => resetDiscountUses());

  it("statuses", async () => {
    expect((await evaluateDiscount(undefined, rosa, NOW)).status).toBe("none");
    expect((await evaluateDiscount(" prvih100 ", rosa, NOW)).status).toBe("applied");
    expect((await evaluateDiscount("NEPOSTOJI", rosa, NOW)).status).toBe("invalid");
    expect((await evaluateDiscount("<script>", rosa, NOW)).status).toBe("invalid");
    expect((await evaluateDiscount("JESEN2026", rosa, NOW)).status).toBe("expired");
    expect((await evaluateDiscount("STARA10", rosa, NOW)).status).toBe("not_applicable");
    expect((await evaluateDiscount("STARA10", stara, NOW)).status).toBe("applied");
    expect((await evaluateDiscount("PRVIH100", rosa, new Date("2027-03-02T00:00:00Z"))).status).toBe("expired");
  });

  it("exhausts after max redemptions", async () => {
    for (let i = 0; i < 100; i++) await redeemDiscount("prvih100");
    expect((await evaluateDiscount("PRVIH100", rosa, NOW)).status).toBe("exhausted");
  });

  it("quote applies sale first, then the code", async () => {
    const q = await quoteTrip(rosa, "PRVIH100", NOW);
    expect(q.price).toMatchObject({ cents: 2900, onSale: true });
    expect(q.totalCents).toBe(2320);
    expect(q.discount).toMatchObject({ code: "PRVIH100", percentOff: 20, savedCents: 580 });
  });
});

describe("quote + checkout routes with code", () => {
  beforeEach(() => {
    jar.clear();
    resetDiscountUses();
  });

  it("quote route returns status for bad codes without failing", async () => {
    const res = await quoteRoute(req("/x", { method: "POST", body: { slug: "stara-planina", code: "STARA10" } }));
    expect(await res.json()).toMatchObject({ totalCents: 2610, codeStatus: "applied" });
    const bad = await quoteRoute(req("/x", { method: "POST", body: { slug: "stara-planina", code: "nope" } }));
    expect(await bad.json()).toMatchObject({ totalCents: 2900, codeStatus: "invalid", discount: null });
    expect((await quoteRoute(req("/x", { method: "POST", body: { slug: "x-y" } }))).status).toBe(404);
  });

  it("checkout charges the discounted server price and redeems on payment", async () => {
    const bad = await checkout(req("/x", { method: "POST", body: { slug: "stara-planina", email: "k@x.rs", code: "JESEN2026" } }));
    expect(bad.status).toBe(400);
    expect(await bad.json()).toEqual({ error: "invalid_code", codeStatus: "expired" });

    const res = await checkout(req("/x", { method: "POST", body: { slug: "stara-planina", email: "k@x.rs", code: "stara10" } }));
    const { checkoutUrl } = await res.json();
    const u = new URL(checkoutUrl);
    const session = decodeMockSession(u.searchParams.get("session")!);
    expect(session).toMatchObject({ a: 2610, d: "STARA10" });
    absorbCookies(await complete(req(u.pathname + u.search)));
    const { getOutbox } = await import("@/lib/email/mock");
    expect(getOutbox()[0].html).toContain("26,10");
  });
});

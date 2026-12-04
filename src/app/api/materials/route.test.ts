import { beforeEach, describe, expect, it, vi } from "vitest";
import { jar, req } from "@/test/cookie-jar";

vi.mock("next/headers", async () => (await import("@/test/cookie-jar")).cookiesMock());

const { GET: materials } = await import("./[slug]/route");
const { GET: preview } = await import("./[slug]/preview/route");
const { DEMO_USER_COOKIE, encodeDemoUser, demoUserId } = await import("@/lib/demo");
const { recordPaid } = await import("@/lib/db/purchases");
const { computeBounds } = await import("@/lib/db/materials");

const ctx = (slug: string) => ({ params: Promise.resolve({ slug }) });
const STARA = "7b1e9f3a-1c2d-4e5f-8a9b-000000000002";

describe("materials API", () => {
  beforeEach(() => jar.clear());

  it("401 without login, 403 without purchase, 404 for unknown trip", async () => {
    expect((await materials(req("/api/materials/stara-planina"), ctx("stara-planina"))).status).toBe(401);
    jar.set(DEMO_USER_COOKIE, encodeDemoUser("kupac@example.com"));
    const forbidden = await materials(req("/api/materials/stara-planina"), ctx("stara-planina"));
    expect(forbidden.status).toBe(403);
    expect(await forbidden.json()).toEqual({ error: "forbidden" });
    expect((await materials(req("/api/materials/nema"), ctx("nema"))).status).toBe(404);
    expect((await materials(req("/api/materials/x"), ctx("../etc"))).status).toBe(404);
  });

  it("200 with full materials after purchase", async () => {
    jar.set(DEMO_USER_COOKIE, encodeDemoUser("kupac@example.com"));
    await recordPaid({
      provider: "mock",
      providerOrderId: "o-mat-1",
      userId: demoUserId("kupac@example.com"),
      tripId: STARA,
      amountCents: 2900,
      currency: "EUR",
    });
    const res = await materials(req("/api/materials/stara-planina"), ctx("stara-planina"));
    expect(res.status).toBe(200);
    expect(res.headers.get("cache-control")).toContain("no-store");
    const m = await res.json();
    expect(m.isExample).toBe(true);
    expect(m.days.map((d: { dayNumber: number }) => d.dayNumber)).toEqual([1, 2, 3, 4]);
    expect(m.budgetTotalCents).toBe(9000);
    expect(m.counts).toMatchObject({ days: 4, places: 9, videos: 2 });
    expect(m.places[0].googleMapsUrl).toMatch(/^https:\/\/www\.google\.com\/maps\//);
  });

  it("owned trip without materials returns empty arrays", async () => {
    jar.set(DEMO_USER_COOKIE, encodeDemoUser("kupac@example.com"));
    await recordPaid({
      provider: "mock",
      providerOrderId: "o-mat-2",
      userId: demoUserId("kupac@example.com"),
      tripId: "7b1e9f3a-1c2d-4e5f-8a9b-000000000003",
      amountCents: 3900,
      currency: "EUR",
    });
    const m = await (await materials(req("/x"), ctx("balkanski-road-trip"))).json();
    expect(m.days).toEqual([]);
    expect(m.bounds).toBeNull();
  });

  it("public preview exposes only the free day and counts", async () => {
    const res = await preview(req("/api/materials/rosa-khutor/preview"), ctx("rosa-khutor"));
    expect(res.status).toBe(200);
    const p = await res.json();
    expect(p.previewDay).toBe(1);
    expect(p.day.dayNumber).toBe(1);
    expect(p.dayPlaces.every((pl: { dayNumber: number }) => pl.dayNumber === 1)).toBe(true);
    expect(p.counts).toMatchObject({ days: 8, places: 16, videos: 3 });
    expect(p.bounds.north).toBeGreaterThan(p.bounds.south);
    expect(p).not.toHaveProperty("days");
    expect(p).not.toHaveProperty("videos");
    expect((await preview(req("/x"), ctx("nema"))).status).toBe(404);
  });

  it("computeBounds handles empty input", () => {
    expect(computeBounds([])).toBeNull();
    expect(computeBounds([{ lat: 1, lng: 2 }, { lat: -1, lng: 5 }])).toEqual({ north: 1, south: -1, east: 5, west: 2 });
  });
});

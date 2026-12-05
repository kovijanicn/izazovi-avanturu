import { beforeEach, describe, expect, it, vi } from "vitest";
import { jar, req } from "@/test/cookie-jar";

vi.mock("next/headers", async () => (await import("@/test/cookie-jar")).cookiesMock());

const { GET, PUT } = await import("./[slug]/progress/route");
const { GET: overview } = await import("./[slug]/route");
const { GET: dayRoute } = await import("./[slug]/day/[n]/route");
const { DEMO_USER_COOKIE, encodeDemoUser, demoUserId } = await import("@/lib/demo");
const { recordPaid } = await import("@/lib/db/purchases");
const { env } = await import("@/lib/env");
const { resetRateLimits } = await import("@/lib/rate-limit");
const { resetMemoryStore } = await import("@/lib/protection/store");
const { lockAccount } = await import("@/lib/protection/locks");
const { resetProgressStore, knownSteps, validateProgress } = await import("@/lib/db/progress");
const { PROGRESS_LIMIT } = await import("@/lib/protection/materials-route");

const STARA = "7b1e9f3a-1c2d-4e5f-8a9b-000000000002";
const EMAIL = "napredak@example.com";
const mutableEnv = env as unknown as Record<string, unknown>;
const ctx = (slug: string) => ({ params: Promise.resolve({ slug }) });
const put = (body: unknown, slug = "stara-planina") =>
  PUT(req(`/api/materials/${slug}/progress`, { method: "PUT", body }), ctx(slug));
const get = (slug = "stara-planina") => GET(req(`/api/materials/${slug}/progress`), ctx(slug));

async function loginAndBuy(email = EMAIL, orderId = "o-progress-1") {
  jar.set(DEMO_USER_COOKIE, encodeDemoUser(email));
  await recordPaid({ provider: "mock", providerOrderId: orderId, userId: demoUserId(email), tripId: STARA, amountCents: 2900, currency: "EUR" });
}

beforeEach(() => {
  jar.clear();
  resetRateLimits();
  resetMemoryStore();
  resetProgressStore();
  mutableEnv.RATE_LIMIT_DISABLED = "1";
});

describe("materials progress API", () => {
  it("401 without login, 403 without purchase, 404 for unknown trip", async () => {
    expect((await get()).status).toBe(401);
    expect((await put({ completed: [], lastStep: null })).status).toBe(401);
    jar.set(DEMO_USER_COOKIE, encodeDemoUser("bez-kupovine@example.com"));
    expect((await get()).status).toBe(403);
    expect((await put({ completed: ["priprema"], lastStep: "priprema" })).status).toBe(403);
    expect((await get("nema-ga")).status).toBe(404);
    expect((await get("../etc")).status).toBe(404);
  });

  it("starts empty, saves and returns progress per user", async () => {
    await loginAndBuy();
    const empty = await get();
    expect(empty.status).toBe(200);
    expect(empty.headers.get("cache-control")).toContain("no-store");
    expect(await empty.json()).toEqual({ completed: [], lastStep: null, updatedAt: null });

    const saved = await put({ completed: ["priprema", "dan-1", "dan-1"], lastStep: "dan-2" });
    expect(saved.status).toBe(200);
    const body = await saved.json();
    expect(body).toMatchObject({ completed: ["priprema", "dan-1"], lastStep: "dan-2" });
    expect(Date.parse(body.updatedAt)).not.toBeNaN();
    expect(await (await get()).json()).toEqual(body);

    // Drugi kupac ne vidi tuđi napredak.
    await loginAndBuy("drugi@example.com", "o-progress-2");
    expect((await (await get()).json()).completed).toEqual([]);
  });

  it("rejects unknown steps, extra fields, bad JSON and oversized bodies", async () => {
    await loginAndBuy();
    // stara-planina ima 4 dana i tačke (ima „ruta").
    expect((await put({ completed: ["dan-5"], lastStep: null })).status).toBe(400);
    expect((await put({ completed: [], lastStep: "dan-9" })).status).toBe(400);
    expect((await put({ completed: ["<script>"], lastStep: null })).status).toBe(400);
    expect((await put({ completed: [], lastStep: null, extra: 1 })).status).toBe(400);
    expect((await put({ completed: "priprema", lastStep: null })).status).toBe(400);
    expect((await put({ completed: [] })).status).toBe(400);
    expect((await put({ completed: Array(65).fill("priprema"), lastStep: null })).status).toBe(400);
    const bad = await PUT(
      req("/api/materials/stara-planina/progress", { method: "PUT", headers: { "content-type": "application/json" } }),
      ctx("stara-planina"),
    );
    expect(bad.status).toBe(400);
    const big = await put({ completed: [], lastStep: null, pad: "x".repeat(5000) });
    expect(big.status).toBe(413);
    expect((await put({ completed: ["ruta", "dan-4"], lastStep: "ruta" })).status).toBe(200);
  });

  it("423 when the account is locked", async () => {
    await loginAndBuy();
    await lockAccount({ user: { id: demoUserId(EMAIL), email: EMAIL }, reason: "manual", details: "test" });
    const res = await get();
    expect(res.status).toBe(423);
    expect(await res.json()).toMatchObject({ error: "locked" });
  });

  it("has its own rate limit and does not count against material limits", async () => {
    mutableEnv.RATE_LIMIT_DISABLED = "0";
    mutableEnv.MATERIALS_LIMIT_DAYS_PER_MIN = 2;
    await loginAndBuy();
    for (let i = 0; i < PROGRESS_LIMIT.limit; i++) expect((await put({ completed: [], lastStep: "dan-1" })).status).toBe(200);
    const limited = await put({ completed: [], lastStep: "dan-1" });
    expect(limited.status).toBe(429);
    expect(limited.headers.get("retry-after")).toBeTruthy();
    // Sadržaj i dalje radi: napredak nije potrošio limite za dane ni zaključao nalog.
    expect((await dayRoute(req("/x"), { params: Promise.resolve({ slug: "stara-planina", n: "1" }) })).status).toBe(200);
    expect((await overview(req("/x"), ctx("stara-planina"))).status).toBe(200);
    delete mutableEnv.MATERIALS_LIMIT_DAYS_PER_MIN;
  });
});

describe("validateProgress", () => {
  const known = knownSteps([1, 2, 3], false);
  it("accepts only known step ids", () => {
    expect(validateProgress({ completed: ["priprema", "dan-3"], lastStep: "dan-2" }, known)).toEqual({
      ok: true,
      value: { completed: ["priprema", "dan-3"], lastStep: "dan-2" },
    });
    expect(validateProgress({ completed: ["ruta"], lastStep: null }, known).ok).toBe(false);
    expect(validateProgress({ completed: ["dan-0"], lastStep: null }, known).ok).toBe(false);
    expect(validateProgress({ completed: ["dan-01"], lastStep: null }, known).ok).toBe(false);
    expect(validateProgress(null, known).ok).toBe(false);
  });
});

describe("day fields", () => {
  it("overview has durationMin but no tips; day has both", async () => {
    await loginAndBuy();
    const m = await (await overview(req("/x"), ctx("stara-planina"))).json();
    expect(m.days[2].durationMin).toBe(360);
    expect(m.days[0]).not.toHaveProperty("tipsMd");
    const d = await (await dayRoute(req("/x"), { params: Promise.resolve({ slug: "stara-planina", n: "3" }) })).json();
    expect(d.day.durationMin).toBe(360);
    expect(d.day.tipsMd).toContain("vode");
  });
});

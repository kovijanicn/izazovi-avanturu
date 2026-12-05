import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { absorbCookies, jar, req } from "@/test/cookie-jar";

vi.mock("next/headers", async () => (await import("@/test/cookie-jar")).cookiesMock());

const { POST } = await import("./route");
const { GET: me } = await import("../../me/route");
const { GET: materials } = await import("../../materials/[slug]/route");
const { getPublishedTrips } = await import("@/lib/db/trips");
const { isAdminEmail } = await import("@/lib/admin");
const { checkTestLogin, TEST_LOGIN_EMAIL, testLoginCredentials } = await import("@/lib/test-login");

const login = (body: unknown) => POST(req("/api/dev/test-login", { method: "POST", body }));

describe("POST /api/dev/test-login", () => {
  beforeEach(() => {
    jar.clear();
  });
  afterEach(() => {
    vi.doUnmock("@/lib/env");
    vi.resetModules();
  });

  it("401 for wrong password, 400 for bad body, sets no cookies", async () => {
    const res = await login({ username: "test", password: "nije" });
    expect(res.status).toBe(401);
    expect(await res.json()).toEqual({ error: "invalid_credentials" });
    expect(res.headers.getSetCookie()).toEqual([]);
    expect((await login({ username: "nope", password: "test" })).status).toBe(401);
    expect((await login({ username: "test" })).status).toBe(400);
  });

  it("success logs in as test user who owns every published trip and is admin", async () => {
    const res = await login({ username: "test", password: "test" });
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.user.email).toBe(TEST_LOGIN_EMAIL);
    absorbCookies(res);
    expect(jar.has("ia_demo_user")).toBe(true);
    expect(jar.has("ia_demo_purchases")).toBe(true);

    const trips = await getPublishedTrips();
    expect(trips.length).toBeGreaterThan(0);
    const m = await (await me()).json();
    expect(m.user.email).toBe(TEST_LOGIN_EMAIL);
    expect(m.purchases.map((p: { tripId: string }) => p.tripId).sort()).toEqual(trips.map((t) => t.id).sort());
    expect(m.purchases.every((p: { status: string }) => p.status === "paid")).toBe(true);

    for (const t of trips) {
      const r = await materials(req(`/api/materials/${t.slug}`), { params: Promise.resolve({ slug: t.slug }) });
      expect(r.status).toBe(200);
    }
    expect(isAdminEmail(TEST_LOGIN_EMAIL, ["boss@x.rs"], true)).toBe(true);
    expect(isAdminEmail(TEST_LOGIN_EMAIL, ["boss@x.rs"], false)).toBe(false);
  });

  it("defaults test/test only in demo mode", () => {
    expect(testLoginCredentials(true)).toEqual({ username: "test", password: "test" });
    expect(testLoginCredentials(false)).toBeNull();
    expect(checkTestLogin("test", "test", null)).toBe(false);
  });

  it("404 when demo mode is off", async () => {
    vi.resetModules();
    vi.doMock("@/lib/env", async (orig) => ({ ...(await orig<typeof import("@/lib/env")>()), isDemo: false }));
    const { POST: off } = await import("./route");
    const res = await off(req("/api/dev/test-login", { method: "POST", body: { username: "test", password: "test" } }));
    expect(res.status).toBe(404);
    expect(res.headers.getSetCookie()).toEqual([]);
  });
});

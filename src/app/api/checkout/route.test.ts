import { beforeEach, describe, expect, it, vi } from "vitest";
import { absorbCookies, jar, req } from "@/test/cookie-jar";

vi.mock("next/headers", async () => (await import("@/test/cookie-jar")).cookiesMock());

const { POST } = await import("./route");
const { GET: completeMock } = await import("../mock-checkout/complete/route");
const { DEMO_USER_COOKIE, encodeDemoUser, demoUserId, decodeDemoUser } = await import("@/lib/demo");
const { hasAccess } = await import("@/lib/db/purchases");

const ROSA_ID = "7b1e9f3a-1c2d-4e5f-8a9b-000000000001";

describe("POST /api/checkout", () => {
  beforeEach(() => jar.clear());

  it("keeps the old flow: 401 when not logged in and no email", async () => {
    const res = await POST(req("/api/checkout", { method: "POST", body: { slug: "rosa-khutor" } }));
    expect(res.status).toBe(401);
    expect(await res.json()).toEqual({ error: "unauthorized" });
  });

  it("logged-in user gets a checkout URL with guest=false (email ignored)", async () => {
    jar.set(DEMO_USER_COOKIE, encodeDemoUser("ana@example.com"));
    const res = await POST(req("/api/checkout", { method: "POST", body: { slug: "rosa-khutor", email: "x@y.rs" } }));
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.guest).toBe(false);
    expect(body.checkoutUrl).toMatch(/^http:\/\/localhost:3000\/api\/mock-checkout\/complete\?session=/);
  });

  it("validates body and email", async () => {
    expect((await POST(req("/api/checkout", { method: "POST", body: { slug: "Bad Slug" } }))).status).toBe(400);
    const bad = await POST(req("/api/checkout", { method: "POST", body: { slug: "rosa-khutor", email: "nope" } }));
    expect(bad.status).toBe(400);
    expect(await bad.json()).toEqual({ error: "invalid_email" });
    const missing = await POST(req("/api/checkout", { method: "POST", body: { slug: "nema-ga", email: "a@b.rs" } }));
    expect(missing.status).toBe(404);
  });

  it("guest flow: email checkout → mock complete grants access and logs in (demo)", async () => {
    const res = await POST(
      req("/api/checkout", { method: "POST", body: { slug: "rosa-khutor", email: " Gost@Example.com " } }),
    );
    expect(res.status).toBe(200);
    const { checkoutUrl, guest } = await res.json();
    expect(guest).toBe(true);

    const done = await completeMock(req(new URL(checkoutUrl).pathname + new URL(checkoutUrl).search));
    expect(done.status).toBe(303);
    expect(done.headers.get("location")).toContain("/account?success=1&trip=rosa-khutor&check_email=1");
    absorbCookies(done);
    expect(decodeDemoUser(jar.get(DEMO_USER_COOKIE))).toBe("gost@example.com");
    expect(await hasAccess(demoUserId("gost@example.com"), ROSA_ID)).toBe(true);

    const again = await POST(req("/api/checkout", { method: "POST", body: { slug: "rosa-khutor" } }));
    expect(again.status).toBe(409);
  });

  it("logged-in session must match a non-guest mock session", async () => {
    jar.set(DEMO_USER_COOKIE, encodeDemoUser("ana@example.com"));
    const { checkoutUrl } = await (await POST(req("/api/checkout", { method: "POST", body: { slug: "stara-planina" } }))).json();
    jar.set(DEMO_USER_COOKIE, encodeDemoUser("drugi@example.com"));
    const u = new URL(checkoutUrl);
    const done = await completeMock(req(u.pathname + u.search));
    expect(done.headers.get("location")).toContain("error=unauthorized");
  });
});

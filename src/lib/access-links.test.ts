import { describe, expect, it } from "vitest";
import { createAccessLink, decodeDemoAccessToken, DEMO_LINK_TTL_MS, encodeDemoAccessToken } from "./access-links";
import { AccountStoreError, ensureUserForEmail } from "./accounts";
import { demoUserId } from "./demo";

describe("demo access links", () => {
  it("round-trips, expires and rejects tampering", () => {
    const now = 1_700_000_000_000;
    const p = { id: "p1", tripId: "t1", status: "paid" as const, createdAt: "2026-12-05T00:00:00.000Z" };
    const token = encodeDemoAccessToken("Ana@Example.com", p, now);
    expect(decodeDemoAccessToken(token, now + 1000)).toMatchObject({ e: "ana@example.com", p });
    expect(decodeDemoAccessToken(token, now + DEMO_LINK_TTL_MS + 1)).toBeNull();
    const [payload] = token.split(".");
    expect(decodeDemoAccessToken(`${payload}.${"0".repeat(64)}`, now)).toBeNull();
    expect(decodeDemoAccessToken(null)).toBeNull();
  });

  it("builds a /auth/confirm link with a sanitized next path", async () => {
    const link = await createAccessLink({ email: "a@b.rs", next: "https://evil.com", origin: "https://site.rs" });
    const u = new URL(link);
    expect(u.origin + u.pathname).toBe("https://site.rs/auth/confirm");
    expect(u.searchParams.get("next")).toBe("/account");
    expect(decodeDemoAccessToken(u.searchParams.get("demo"))?.e).toBe("a@b.rs");
  });
});

describe("silent accounts (demo)", () => {
  it("derives a stable id from the normalized email", async () => {
    expect(await ensureUserForEmail(" Ana@Example.COM ")).toEqual({ id: demoUserId("ana@example.com"), email: "ana@example.com" });
    expect(new AccountStoreError("x").name).toBe("AccountStoreError");
  });
});

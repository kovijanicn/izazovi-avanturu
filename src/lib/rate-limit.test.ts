import { beforeEach, describe, expect, it } from "vitest";
import { clientIp, rateLimit, resetRateLimits, tooManyRequests } from "./rate-limit";

const rule = { name: "t", limit: 3, windowSec: 60 };

describe("rateLimit (memory)", () => {
  beforeEach(() => resetRateLimits());

  it("allows up to the limit per key, then blocks until the window resets", async () => {
    const now = 1_000_000;
    for (let i = 0; i < 3; i++) expect((await rateLimit(rule, "1.2.3.4", { now, force: true })).ok).toBe(true);
    const blocked = await rateLimit(rule, "1.2.3.4", { now: now + 1000, force: true });
    expect(blocked).toMatchObject({ ok: false, remaining: 0, retryAfterSec: 59 });
    expect((await rateLimit(rule, "5.6.7.8", { now, force: true })).ok).toBe(true);
    expect((await rateLimit(rule, "1.2.3.4", { now: now + 61_000, force: true })).ok).toBe(true);
  });

  it("is disabled by RATE_LIMIT_DISABLED unless forced", async () => {
    for (let i = 0; i < 10; i++) expect((await rateLimit(rule, "x")).ok).toBe(true);
  });

  it("reads the client IP and builds a 429", async () => {
    expect(clientIp(new Headers({ "x-forwarded-for": "9.9.9.9, 10.0.0.1" }))).toBe("9.9.9.9");
    expect(clientIp(new Headers({ "x-real-ip": "8.8.8.8" }))).toBe("8.8.8.8");
    expect(clientIp(new Headers())).toBe("unknown");
    const res = tooManyRequests({ ok: false, remaining: 0, retryAfterSec: 30 });
    expect(res.status).toBe(429);
    expect(res.headers.get("retry-after")).toBe("30");
    expect(await res.json()).toEqual({ error: "rate_limited" });
  });
});

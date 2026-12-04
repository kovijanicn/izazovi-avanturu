import { describe, expect, it } from "vitest";
import { hmacHex } from "@/lib/payments/provider";
import { decodeDemoPurchases, decodeDemoUser, encodeDemoPurchases, encodeDemoUser } from "./demo";
import { isDemo } from "./env";

describe("demo user cookie", () => {
  it("round-trips a signed email", () => {
    expect(decodeDemoUser(encodeDemoUser("ana@example.rs"))).toBe("ana@example.rs");
  });

  it("rejects forged, unsigned and malformed cookies", () => {
    const token = encodeDemoUser("ana@example.rs");
    const sig = token.split(".")[1];
    const forgedPayload = Buffer.from(JSON.stringify({ e: "admin@example.rs" })).toString("base64url");
    expect(decodeDemoUser(`${forgedPayload}.${sig}`)).toBeNull();
    expect(decodeDemoUser(`${forgedPayload}.${hmacHex("wrong-secret", forgedPayload)}`)).toBeNull();
    expect(decodeDemoUser("ana@example.rs")).toBeNull(); // stari, nepotpisan format
    expect(decodeDemoUser("")).toBeNull();
    expect(decodeDemoUser(undefined)).toBeNull();
  });

  it("rejects a correctly signed payload that is not a valid email", async () => {
    const { signPayload } = await import("./signing");
    const { demoSecret } = await import("./env");
    expect(decodeDemoUser(signPayload({ e: "not-an-email" }, demoSecret()))).toBeNull();
  });
});

describe("demo purchases cookie", () => {
  const p = { id: "p1", tripId: "t1", status: "paid" as const, createdAt: "2026-12-04T00:00:00.000Z" };

  it("round-trips purchases for the owning user only", () => {
    const token = encodeDemoPurchases("u1", [p]);
    expect(decodeDemoPurchases(token, "u1")).toEqual([p]);
    expect(decodeDemoPurchases(token, "u2")).toEqual([]);
  });

  it("rejects a tampered purchases cookie", () => {
    const token = encodeDemoPurchases("u1", [p]);
    const tampered = token.replace(/^./, (c) => (c === "A" ? "B" : "A"));
    expect(decodeDemoPurchases(tampered, "u1")).toEqual([]);
  });
});

describe("isDemo", () => {
  it("is on without Supabase (test env)", () => {
    expect(isDemo).toBe(true);
  });
});

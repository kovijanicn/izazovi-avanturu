import { describe, expect, it } from "vitest";
import { sanitizeNextPath } from "./auth";
import { demoUserId } from "./demo";

describe("sanitizeNextPath", () => {
  it("keeps relative paths", () => {
    expect(sanitizeNextPath("/checkout/rosa-khutor")).toBe("/checkout/rosa-khutor");
    expect(sanitizeNextPath("/account?success=1#top")).toBe("/account?success=1#top");
  });

  it("rejects absolute and protocol-relative URLs", () => {
    for (const bad of ["https://evil.com", "//evil.com", "/\\evil.com", "javascript:alert(1)", "", null, "/\nx"]) {
      expect(sanitizeNextPath(bad)).toBe("/");
    }
  });
});

describe("demoUserId", () => {
  it("is stable and uuid-shaped", () => {
    expect(demoUserId("a@b.rs")).toBe(demoUserId("a@b.rs"));
    expect(demoUserId("a@b.rs")).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-a[0-9a-f]{3}-[0-9a-f]{12}$/);
  });
});

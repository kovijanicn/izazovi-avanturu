import { describe, expect, it } from "vitest";
import { contentSecurityPolicy, securityHeaders } from "./security-headers";

describe("security headers", () => {
  it("production CSP forbids framing and eval, allows YouTube frames", () => {
    const csp = contentSecurityPolicy(false);
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).toContain("https://www.youtube-nocookie.com");
    expect(csp).not.toContain("unsafe-eval");
    expect(contentSecurityPolicy(true)).toContain("unsafe-eval");
  });

  it("allows the trip trailer: own /video files, blob: and https CDN, but no data: media", () => {
    for (const dev of [false, true]) {
      const media = contentSecurityPolicy(dev).split("; ").find((d) => d.startsWith("media-src "));
      expect(media).toBeDefined();
      const sources = media!.split(" ").slice(1);
      expect(sources).toEqual(expect.arrayContaining(["'self'", "blob:", "https:"]));
      expect(sources).not.toContain("data:");
      expect(sources).not.toContain("*");
    }
  });

  it("sets the basic headers", () => {
    const keys = securityHeaders(false).map((h) => h.key);
    expect(keys).toEqual(expect.arrayContaining(["X-Frame-Options", "Referrer-Policy", "X-Content-Type-Options", "Strict-Transport-Security"]));
  });
});

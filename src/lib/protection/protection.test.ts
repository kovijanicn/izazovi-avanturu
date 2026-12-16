import { describe, expect, it } from "vitest";
import { encodeMark, extractMarks, fingerprintMarkdown, fingerprintTag, matchFingerprint, stripMarks } from "./fingerprint";
import { refundEligibility } from "./refund";
import { signLocalAssetUrl, verifyLocalAsset } from "./signed-assets";
import { looksShared } from "./guard";
import { deviceNameFromUa } from "./devices";
import { maskEmail } from "./locks";
import { markdownToLines } from "./pdf";
import { bunnyProvider, bunnyToken, buildVideoEmbed, VideoConfigError } from "@/lib/video";

const SECRET = "test-secret";

describe("text fingerprint", () => {
  it("encodes and decodes a 32-bit tag", () => {
    const tag = fingerprintTag("user-1", SECRET);
    expect(tag).toMatch(/^[0-9a-f]{8}$/);
    const marked = `Pre ${encodeMark(tag)}posle i opet ${encodeMark(tag)}kraj`;
    expect(extractMarks(marked)).toEqual([{ tag, count: 2 }]);
    expect(stripMarks(marked)).toBe("Pre posle i opet kraj");
  });

  it("handles tags with leading zeros", () => {
    expect(extractMarks(encodeMark("0000beef"))).toEqual([{ tag: "0000beef", count: 1 }]);
  });

  it("is deterministic per user and differs between users", () => {
    expect(fingerprintTag("a", SECRET)).toBe(fingerprintTag("a", SECRET));
    expect(fingerprintTag("a", SECRET)).not.toBe(fingerprintTag("b", SECRET));
    expect(fingerprintTag("a", SECRET)).not.toBe(fingerprintTag("a", "other"));
  });

  it("marks paragraphs and list items but not headings; visible text unchanged", () => {
    const md = "## Jutro\nIdemo žičarom do vrha.\n\n- Ponesi rukavice i kapu\n- Voda";
    const out = fingerprintMarkdown(md, "user-1", SECRET);
    expect(stripMarks(out)).toBe(md);
    expect(out.split("\n")[0]).toBe("## Jutro");
    expect(out.split("\n")[3].startsWith("- Ponesi ")).toBe(true);
    expect(extractMarks(out)).toEqual([{ tag: fingerprintTag("user-1", SECRET), count: 2 }]);
  });

  it("finds the buyer from a partial leaked copy", () => {
    const leaked = fingerprintMarkdown("Prvi pasus teksta.\n\nDrugi pasus teksta.", "buyer-2", SECRET).split("\n\n")[1];
    const candidates = [
      { userId: "buyer-1", email: "a@x.rs" },
      { userId: "buyer-2", email: "b@x.rs" },
    ];
    const res = matchFingerprint(`neki uvod ${leaked} kraj`, candidates, SECRET);
    expect(res.matches).toEqual([{ userId: "buyer-2", email: "b@x.rs", occurrences: 1 }]);
    expect(matchFingerprint("čist tekst bez oznaka", candidates, SECRET)).toEqual({ marks: [], matches: [] });
  });
});

describe("refund eligibility", () => {
  const base = { status: "paid" as const, createdAt: "2026-12-01T10:00:00Z" };
  const now = new Date("2026-12-05T10:00:00Z");
  const usage = (days: number[], pdf = 0) => ({ daysOpened: days, pdfDownloads: pdf, pdfFirstAt: null, fileDownloads: {} });

  it("eligible within guarantee, no PDF, at most 2 days", () => {
    const r = refundEligibility(base, usage([1, 2]), { now, guaranteeDays: 14 });
    expect(r).toMatchObject({ eligible: true, reasons: [], daysOpened: 2, maxDaysOpened: 2 });
    expect(r.guaranteeEndsAt).toBe("2026-12-15T10:00:00.000Z");
  });

  it("blocked by PDF download, 3 days opened, expiry or status", () => {
    expect(refundEligibility(base, usage([1], 1), { now }).reasons).toEqual(["pdf_downloaded"]);
    expect(refundEligibility(base, usage([1, 2, 3]), { now }).reasons).toEqual(["too_many_days"]);
    expect(refundEligibility(base, usage([]), { now: new Date("2026-12-20T10:00:00Z"), guaranteeDays: 14 }).reasons).toEqual(["expired"]);
    expect(refundEligibility({ ...base, status: "refunded" }, usage([]), { now }).reasons).toEqual(["not_paid"]);
  });
});

describe("signed asset URLs", () => {
  const now = 1_800_000_000_000;
  it("verifies a fresh signature and rejects tampering and expiry", () => {
    const url = signLocalAssetUrl("/images/trips/rosa-khutor/gallery-1.jpg", { ttlSec: 3600, now, secret: SECRET });
    const u = new URL(url, "http://x");
    const path = u.pathname.replace(/^\/api\/assets/, "");
    const exp = u.searchParams.get("exp");
    const sig = u.searchParams.get("sig");
    expect(verifyLocalAsset(path, exp, sig, { now, secret: SECRET })).toBe(true);
    expect(verifyLocalAsset(path, exp, sig, { now: now + 3601_000, secret: SECRET })).toBe(false);
    expect(verifyLocalAsset("/images/trips/rosa-khutor/gallery-2.jpg", exp, sig, { now, secret: SECRET })).toBe(false);
    expect(verifyLocalAsset(path, String(Number(exp) + 100), sig, { now, secret: SECRET })).toBe(false);
    expect(verifyLocalAsset(path, exp, sig, { now, secret: "other" })).toBe(false);
  });

  it("refuses paths outside /images and traversal", () => {
    const exp = String(Math.floor(now / 1000) + 60);
    expect(verifyLocalAsset("/images/../../.env", exp, "x", { now, secret: SECRET })).toBe(false);
    expect(verifyLocalAsset("/secret.jpg", exp, "x", { now, secret: SECRET })).toBe(false);
  });
});

describe("video providers", () => {
  const now = new Date("2026-12-05T10:00:00Z");
  it("bunny: signed, expiring embed URL", () => {
    const embed = bunnyProvider("12345", "key").embed("abc-123", { startSec: 30, now, ttlSec: 3600 });
    const u = new URL(embed.embedUrl);
    const expires = Math.floor(now.getTime() / 1000) + 3600;
    expect(u.host).toBe("iframe.mediadelivery.net");
    expect(u.pathname).toBe("/embed/12345/abc-123");
    expect(u.searchParams.get("expires")).toBe(String(expires));
    expect(u.searchParams.get("token")).toBe(bunnyToken("key", "abc-123", expires));
    expect(u.searchParams.get("t")).toBe("30");
    expect(embed.expiresAt).toBe(new Date(expires * 1000).toISOString());
  });

  it("bunny without keys throws a config error", () => {
    expect(() => bunnyProvider(undefined, undefined).embed("x", { startSec: 0, now, ttlSec: 60 })).toThrow(VideoConfigError);
  });

  it("vimeo private hash and youtube", () => {
    expect(buildVideoEmbed({ provider: "vimeo", videoId: "76979871:abc123" }, { startSec: 5 }).embedUrl).toBe(
      "https://player.vimeo.com/video/76979871?autoplay=1&dnt=1&h=abc123#t=5s",
    );
    const yt = buildVideoEmbed({ provider: "youtube", videoId: "dQw4w9WgXcQ" });
    expect(yt.embedUrl).toContain("youtube-nocookie.com/embed/dQw4w9WgXcQ");
    expect(yt.expiresAt).toBeNull();
    expect(() => buildVideoEmbed({ provider: "youtube", videoId: "../x" })).toThrow(VideoConfigError);
  });
});

describe("helpers", () => {
  it("detects sharing by countries or IPs", () => {
    const cfg = { windowMs: 1, maxCountries: 3, maxIps: 10 };
    const ips = (n: number) => Array.from({ length: n }, (_, i) => ({ ipHash: `ip${i}`, country: null }));
    expect(looksShared(ips(10), cfg)).toBeNull();
    expect(looksShared(ips(11), cfg)).toMatch(/11 IP/);
    const countries = ["RS", "DE", "AT", "FR"].map((c) => ({ ipHash: "same", country: c }));
    expect(looksShared(countries.slice(0, 3), cfg)).toBeNull();
    expect(looksShared(countries, cfg)).toMatch(/4 drzava/);
  });

  it("names devices from user agents and masks emails", () => {
    expect(
      deviceNameFromUa("Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1"),
    ).toBe("iPhone · Safari");
    expect(deviceNameFromUa("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120.0 Safari/537.36 Edg/120.0")).toBe(
      "Windows · Edge",
    );
    expect(deviceNameFromUa(null)).toBe("Nepoznat uređaj");
    expect(maskEmail("ana@example.com")).toBe("a••@example.com");
  });

  it("turns markdown into PDF lines", () => {
    expect(markdownToLines("## Naslov\nPrvi **red**\ndrugi\n\n- stavka")).toEqual([
      { text: "Naslov", bold: true, bullet: false },
      { text: "Prvi red drugi", bold: false, bullet: false },
      { text: "stavka", bold: false, bullet: true },
    ]);
  });
});

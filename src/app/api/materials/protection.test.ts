import { beforeEach, describe, expect, it, vi } from "vitest";
import { PDFDocument } from "pdf-lib";
import { absorbCookies, jar, req } from "@/test/cookie-jar";

vi.mock("next/headers", async () => (await import("@/test/cookie-jar")).cookiesMock());

const { GET: overview } = await import("./[slug]/route");
const { GET: dayRoute } = await import("./[slug]/day/[n]/route");
const { POST: pdfLink } = await import("./[slug]/pdf/route");
const { GET: pdfDownload } = await import("../downloads/pdf/[token]/route");
const { GET: unlockGet } = await import("../account/unlock/route");
const { GET: devicesGet } = await import("../account/devices/route");
const { POST: logoutAll } = await import("../account/devices/logout-all/route");
const { GET: adminPurchases } = await import("../admin/purchases/route");
const { POST: adminRefund } = await import("../admin/purchases/[id]/refund/route");
const { POST: adminFingerprint } = await import("../admin/fingerprint/route");
const { DEMO_USER_COOKIE, encodeDemoUser, demoUserId } = await import("@/lib/demo");
const { recordPaid } = await import("@/lib/db/purchases");
const { env } = await import("@/lib/env");
const { resetRateLimits } = await import("@/lib/rate-limit");
const { resetMemoryStore } = await import("@/lib/protection/store");
const { resetRegistry } = await import("@/lib/protection/registry");
const { clearDeviceCache, registerDevice, DEVICE_COOKIE } = await import("@/lib/protection/devices");
const { resetGuardCache, guardMaterials } = await import("@/lib/protection/guard");
const { consumeDownloadToken, createDownloadToken } = await import("@/lib/protection/downloads");
const { extractMarks, fingerprintTag } = await import("@/lib/protection/fingerprint");
const { getCurrentUser } = await import("@/lib/auth");
const { getOutbox, clearOutbox } = await import("@/lib/email/mock");

const STARA = "7b1e9f3a-1c2d-4e5f-8a9b-000000000002";
const EMAIL = "kupac@example.com";
const USER = demoUserId(EMAIL);
const mutableEnv = env as unknown as Record<string, unknown>;

const slugCtx = (slug: string) => ({ params: Promise.resolve({ slug }) });
const dayCtx = (slug: string, n: number) => ({ params: Promise.resolve({ slug, n: String(n) }) });

async function loginAndBuy(email = EMAIL, orderId = "o-prot-1") {
  jar.set(DEMO_USER_COOKIE, encodeDemoUser(email));
  const { purchase } = await recordPaid({ provider: "mock", providerOrderId: orderId, userId: demoUserId(email), tripId: STARA, amountCents: 2900, currency: "EUR" });
  return purchase;
}

beforeEach(() => {
  jar.clear();
  resetRateLimits();
  resetMemoryStore();
  resetRegistry();
  clearDeviceCache();
  resetGuardCache();
  clearOutbox();
  delete mutableEnv.MATERIALS_LIMIT_DAYS_PER_MIN;
  mutableEnv.RATE_LIMIT_DISABLED = "1";
});

describe("materials day by day", () => {
  it("overview has no day text; day endpoint returns fingerprinted text and watermark", async () => {
    await loginAndBuy();
    const o = await (await overview(req("/api/materials/stara-planina"), slugCtx("stara-planina"))).json();
    expect(o.days).toHaveLength(4);
    expect(o.days[0]).not.toHaveProperty("descriptionMd");
    expect(o.videos[0]).not.toHaveProperty("videoId");
    expect(o.watermark).toBe(`Pripremljeno za ${EMAIL}`);
    expect(o.pdf).toEqual({ available: true, downloadsLeft: 5, maxDownloads: 5 });

    const res = await dayRoute(req("/api/materials/stara-planina/day/2"), dayCtx("stara-planina", 2));
    expect(res.status).toBe(200);
    const d = await res.json();
    expect(d.day.dayNumber).toBe(2);
    expect(extractMarks(d.day.descriptionMd)[0].tag).toBe(fingerprintTag(USER));
    expect(d.photoUrl).toMatch(/^\/api\/assets\/images\/.+\?exp=\d+&sig=/);
    expect((await dayRoute(req("/x"), dayCtx("stara-planina", 99))).status).toBe(404);
  });

  it("day image and video posters are only sent signed, never as raw paths", async () => {
    await loginAndBuy();
    const o = await (await overview(req("/api/materials/stara-planina"), slugCtx("stara-planina"))).json();
    expect(o.days[0]).not.toHaveProperty("imageUrl");
    expect(o.videos[0].posterUrl).toMatch(/^\/api\/assets\/images\/trips\/stara-planina\/video-1\.jpg\?exp=\d+&sig=/);

    const d = await (await dayRoute(req("/x"), dayCtx("stara-planina", 2))).json();
    expect(d.day).not.toHaveProperty("imageUrl");
    expect(d.photoUrl).toMatch(/^\/api\/assets\/images\/trips\/stara-planina\/dan-2\.jpg\?exp=\d+&sig=/);
    const d3 = await (await dayRoute(req("/x"), dayCtx("stara-planina", 3))).json();
    expect(d3.videos[0].posterUrl).toMatch(/video-1\.jpg\?exp=\d+&sig=/);
    expect(JSON.stringify([o, d, d3])).not.toMatch(/"\/images\/trips\/stara-planina\/(dan|video)-/);
  });

  it("day endpoint requires login and purchase", async () => {
    expect((await dayRoute(req("/x"), dayCtx("stara-planina", 1))).status).toBe(401);
    jar.set(DEMO_USER_COOKIE, encodeDemoUser("drugi@example.com"));
    expect((await dayRoute(req("/x"), dayCtx("stara-planina", 1))).status).toBe(403);
  });
});

describe("rate limit lock and unlock", () => {
  it("locks after too many day loads, emails an unlock link, unlock resets counters", async () => {
    mutableEnv.MATERIALS_LIMIT_DAYS_PER_MIN = 3;
    mutableEnv.RATE_LIMIT_DISABLED = "0";
    await loginAndBuy();
    for (let n = 1; n <= 3; n++) expect((await dayRoute(req("/x"), dayCtx("stara-planina", n))).status).toBe(200);
    const locked = await dayRoute(req("/x"), dayCtx("stara-planina", 4));
    expect(locked.status).toBe(423);
    expect(await locked.json()).toMatchObject({ error: "locked", reason: "rate", emailHint: "k••@example.com" });
    // I pregled je zaključan.
    expect((await overview(req("/x"), slugCtx("stara-planina"))).status).toBe(423);

    const mail = getOutbox().find((m) => m.kind === "account_locked");
    expect(mail?.to).toBe(EMAIL);
    const link = mail!.links.find((l) => l.includes("/api/account/unlock?token="))!;
    const unlocked = await unlockGet(req(new URL(link).pathname + new URL(link).search));
    expect(unlocked.status).toBe(303);
    expect(unlocked.headers.get("location")).toContain("/account?unlocked=1");
    // Token je jednokratan.
    expect((await unlockGet(req(new URL(link).pathname + new URL(link).search))).headers.get("location")).toContain("unlock_error=1");

    expect((await dayRoute(req("/x"), dayCtx("stara-planina", 4))).status).toBe(200);
  });

  it("locks and flags an account used from more than 10 IPs", async () => {
    const user = { id: USER, email: EMAIL };
    for (let i = 1; i <= 10; i++) {
      const r = await guardMaterials({ user, headers: new Headers({ "x-forwarded-for": `198.51.100.${i}` }), kind: "overview", tripId: STARA });
      expect(r.ok).toBe(true);
    }
    const r = await guardMaterials({ user, headers: new Headers({ "x-forwarded-for": "198.51.100.77" }), kind: "overview", tripId: STARA });
    expect(r).toMatchObject({ ok: false, locked: { reason: "sharing" } });
  });

  it("locks an account used from more than 3 countries", async () => {
    const user = { id: USER, email: EMAIL };
    for (const c of ["RS", "DE", "AT"]) {
      expect((await guardMaterials({ user, headers: new Headers({ "x-vercel-ip-country": c }), kind: "page", tripId: null })).ok).toBe(true);
    }
    const r = await guardMaterials({ user, headers: new Headers({ "x-vercel-ip-country": "BR" }), kind: "page", tripId: null });
    expect(r).toMatchObject({ ok: false, locked: { reason: "sharing" } });
  });
});

describe("devices", () => {
  it("a 4th login signs out the least recently seen device and emails the owner", async () => {
    const user = { id: USER, email: EMAIL };
    const cookies: string[] = [];
    for (let i = 0; i < 4; i++) {
      jar.clear();
      jar.set(DEMO_USER_COOKIE, encodeDemoUser(EMAIL));
      const r = await registerDevice(user, `Mozilla/5.0 (Macintosh) Chrome/12${i}.0 Safari/537.36`, { now: new Date(Date.UTC(2026, 11, 5, 10, i)) });
      expect(r).not.toBeNull();
      cookies.push(jar.get(DEVICE_COOKIE)!);
    }
    // Prvi uređaj je odjavljen, ostali rade.
    jar.set(DEVICE_COOKIE, cookies[0]);
    clearDeviceCache();
    expect(await getCurrentUser()).toBeNull();
    jar.set(DEVICE_COOKIE, cookies[3]);
    expect(await getCurrentUser()).toMatchObject({ email: EMAIL });

    const list = await (await devicesGet(req("/api/account/devices"))).json();
    expect(list.maxDevices).toBe(3);
    expect(list.devices).toHaveLength(3);
    expect(list.devices.filter((d: { current: boolean }) => d.current)).toHaveLength(1);
    expect(getOutbox().some((m) => m.kind === "new_device" && m.to === EMAIL)).toBe(true);
  });

  it("logout-all revokes every device including this one", async () => {
    jar.set(DEMO_USER_COOKIE, encodeDemoUser(EMAIL));
    await registerDevice({ id: USER, email: EMAIL }, "Mozilla/5.0 (iPhone) Safari/604.1");
    const device = jar.get(DEVICE_COOKIE)!;
    const res = await logoutAll();
    expect(res.status).toBe(200);
    absorbCookies(res);
    expect(jar.has(DEMO_USER_COOKIE)).toBe(false);
    // Ukraden stari kolačić uređaja više ne važi.
    jar.set(DEMO_USER_COOKIE, encodeDemoUser(EMAIL));
    jar.set(DEVICE_COOKIE, device);
    clearDeviceCache();
    expect(await getCurrentUser()).toBeNull();
  });
});

describe("per-buyer PDF", () => {
  it("one-time token, Serbian text, buyer email in metadata, 5 downloads max", async () => {
    await loginAndBuy();
    const link = await (await pdfLink(req("/x", { method: "POST" }), slugCtx("stara-planina"))).json();
    expect(link.downloadsLeft).toBe(4);
    const token = link.url.split("/").pop();
    const res = await pdfDownload(req(link.url), { params: Promise.resolve({ token }) });
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("application/pdf");
    const doc = await PDFDocument.load(new Uint8Array(await res.arrayBuffer()));
    expect(doc.getSubject()).toContain(EMAIL);
    expect(doc.getKeywords()).toContain(EMAIL);
    expect(doc.getTitle()).toContain("Stara planina");
    expect(doc.getPageCount()).toBeGreaterThan(1);
    // Isti link drugi put ne radi.
    expect((await pdfDownload(req(link.url), { params: Promise.resolve({ token }) })).status).toBe(410);

    for (let i = 0; i < 4; i++) {
      const l = await (await pdfLink(req("/x", { method: "POST" }), slugCtx("stara-planina"))).json();
      expect((await pdfDownload(req(l.url), { params: Promise.resolve({ token: l.url.split("/").pop() }) })).status).toBe(200);
    }
    const capped = await pdfLink(req("/x", { method: "POST" }), slugCtx("stara-planina"));
    expect(capped.status).toBe(409);
    expect(await capped.json()).toEqual({ error: "download_limit" });
  }, 30_000);

  it("token expires after 10 minutes and belongs to one user", async () => {
    const purchase = await loginAndBuy();
    const now = new Date();
    const t1 = await createDownloadToken({ purchaseId: purchase.id, userId: USER, slug: "stara-planina", now });
    if ("error" in t1) throw new Error("unexpected");
    expect(await consumeDownloadToken(t1.token, USER, new Date(now.getTime() + 10 * 60_000 + 1))).toEqual({ ok: false, error: "token_expired" });
    const t2 = await createDownloadToken({ purchaseId: purchase.id, userId: USER, slug: "stara-planina", now });
    if ("error" in t2) throw new Error("unexpected");
    expect(await consumeDownloadToken(t2.token, "someone-else", now)).toEqual({ ok: false, error: "forbidden" });
    expect(await consumeDownloadToken(`${t2.token}x`, USER, now)).toEqual({ ok: false, error: "token_expired" });
  });
});

describe("admin: refund rule and fingerprint lookup", () => {
  it("refund is blocked after 3 opened days unless forced; then access closes", async () => {
    const purchase = await loginAndBuy("test@izazoviavanturu.test", "o-admin-1");
    for (const n of [1, 2]) await dayRoute(req("/x"), dayCtx("stara-planina", n));
    let list = await (await adminPurchases()).json();
    let row = list.find((p: { id: string }) => p.id === purchase.id);
    expect(row.refund).toMatchObject({ eligible: true, daysOpened: 2 });

    await dayRoute(req("/x"), dayCtx("stara-planina", 3));
    list = await (await adminPurchases()).json();
    row = list.find((p: { id: string }) => p.id === purchase.id);
    expect(row.refund).toMatchObject({ eligible: false, reasons: ["too_many_days"] });
    expect(row.daysOpened).toEqual([1, 2, 3]);

    const ctx = { params: Promise.resolve({ id: purchase.id }) };
    const blocked = await adminRefund(req("/x", { method: "POST", body: {} }), ctx);
    expect(blocked.status).toBe(409);
    const forced = await adminRefund(req("/x", { method: "POST", body: { force: true } }), { params: Promise.resolve({ id: purchase.id }) });
    expect(forced.status).toBe(200);
    expect((await forced.json()).status).toBe("refunded");
    expect((await dayRoute(req("/x"), dayCtx("stara-planina", 1))).status).toBe(403);
  });

  it("finds the buyer of leaked day text", async () => {
    await loginAndBuy();
    const d = await (await dayRoute(req("/x"), dayCtx("stara-planina", 1))).json();
    jar.set(DEMO_USER_COOKIE, encodeDemoUser("test@izazoviavanturu.test"));
    const res = await adminFingerprint(req("/x", { method: "POST", body: { text: `Kopija sa foruma:\n${d.day.descriptionMd}` } }));
    const body = await res.json();
    expect(body.matches[0]).toMatchObject({ userId: USER, email: EMAIL });
  });
});

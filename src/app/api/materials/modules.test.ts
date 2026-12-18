import { execFileSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { PDFDocument, degrees } from "pdf-lib";
import { jar, req } from "@/test/cookie-jar";

vi.mock("next/headers", async () => (await import("@/test/cookie-jar")).cookiesMock());

const { GET: overview } = await import("./[slug]/route");
const { GET: preview } = await import("./[slug]/preview/route");
const { GET: moduleRoute } = await import("./[slug]/module/[id]/route");
const { GET: videoRoute } = await import("./[slug]/video/[id]/route");
const { POST: downloadLink } = await import("./[slug]/download/[fileId]/route");
const { PUT: progressPut, GET: progressGet } = await import("./[slug]/progress/route");
const { GET: fileRoute } = await import("../downloads/file/route");
const { DEMO_USER_COOKIE, encodeDemoUser, demoUserId } = await import("@/lib/demo");
const { recordPaid } = await import("@/lib/db/purchases");
const { env } = await import("@/lib/env");
const { resetRateLimits } = await import("@/lib/rate-limit");
const { resetMemoryStore, protectionStore } = await import("@/lib/protection/store");
const { resetGuardCache } = await import("@/lib/protection/guard");
const { resetProgressStore } = await import("@/lib/db/progress");
const { extractMarks } = await import("@/lib/protection/fingerprint");
const { createDownloadToken, consumeDownloadToken } = await import("@/lib/protection/downloads");
const { stampBuyerPdf, stampFooterText } = await import("@/lib/protection/pdf");
const { contentDisposition } = await import("@/lib/materials/files");
const { getRefundEligibility } = await import("@/lib/protection/refund");

const OFFROAD = "7b1e9f3a-1c2d-4e5f-8a9b-000000000006";
const EMAIL = "offroad@example.com";
const USER = demoUserId(EMAIL);
const mutableEnv = env as unknown as Record<string, unknown>;
const SLUG = "offroad-bih";

const slugCtx = (slug = SLUG) => ({ params: Promise.resolve({ slug }) });
const modCtx = (id: string, slug = SLUG) => ({ params: Promise.resolve({ slug, id }) });
const fileCtx = (fileId: string, slug = SLUG) => ({ params: Promise.resolve({ slug, fileId }) });

async function loginAndBuy(email = EMAIL, orderId = "o-offroad-1") {
  jar.set(DEMO_USER_COOKIE, encodeDemoUser(email));
  const { purchase } = await recordPaid({ provider: "mock", providerOrderId: orderId, userId: demoUserId(email), tripId: OFFROAD, amountCents: 3900, currency: "EUR" });
  return purchase;
}

const hasPdftotext = (() => {
  try {
    execFileSync("pdftotext", ["-v"], { stdio: "ignore" });
    return true;
  } catch {
    return false;
  }
})();

/** Tekst svake strane (pdftotext, strane odvojene sa \f). */
function pdfPagesText(bytes: Uint8Array): string[] {
  const dir = mkdtempSync(path.join(tmpdir(), "ia-pdf-"));
  const file = path.join(dir, "x.pdf");
  writeFileSync(file, bytes);
  return execFileSync("pdftotext", ["-layout", file, "-"], { encoding: "utf8" }).split("\f").filter((p) => p.trim());
}

beforeEach(() => {
  jar.clear();
  resetRateLimits();
  resetMemoryStore();
  resetGuardCache();
  resetProgressStore();
  mutableEnv.RATE_LIMIT_DISABLED = "1";
});

describe("modules: overview and preview", () => {
  it("overview lists modules without text, video ids or links; downloads per file; no generated PDF", async () => {
    await loginAndBuy();
    const res = await overview(req(`/api/materials/${SLUG}`), slugCtx());
    expect(res.status).toBe(200);
    const o = await res.json();
    expect(o.modules.map((m: { id: string }) => m.id)).toEqual([
      "00_uvod",
      "01_osnovne_informacije",
      "02_vozilo",
      "03_odeca_i_kamp_oprema",
      "04_kuhinja_hrana_voda",
      "05_bezbednost",
      "06_ruta_uvod",
      "06_dan_1",
      "06_dan_2",
    ]);
    const json = JSON.stringify(o.modules);
    expect(json).not.toContain("descriptionMd");
    expect(json).not.toContain("videoId");
    expect(json).not.toContain("links");
    expect(o.modules[2].video).toEqual({ provider: "bunny", durationSec: 445, ready: false });
    expect(o.downloads.map((d: { id: string }) => d.id)).toEqual(["vodic", "checklista", "dan-1", "dan-2"]);
    expect(o.downloads[0]).toMatchObject({ downloadsLeft: 5, maxDownloads: 5, fileName: "Blueprint - Offroad BiH - kompletan vodic.pdf" });
    expect(o.downloads[0].sizeBytes).toBeGreaterThan(1000);
    expect(JSON.stringify(o.downloads)).not.toContain("storagePath");
    expect(o.pdf.available).toBe(false);
    expect(o.facts).toHaveLength(6);
    expect(o.comingSoonMd).toContain("Dani 3–8");
  });

  it("old trips keep working with empty module fields", async () => {
    jar.set(DEMO_USER_COOKIE, encodeDemoUser(EMAIL));
    await recordPaid({ provider: "mock", providerOrderId: "o-old", userId: USER, tripId: "7b1e9f3a-1c2d-4e5f-8a9b-000000000002", amountCents: 2900, currency: "EUR" });
    const o = await (await overview(req("/x"), slugCtx("stara-planina"))).json();
    expect(o).toMatchObject({ modules: [], downloads: [], comingSoonMd: null, facts: [] });
    expect(o.pdf.available).toBe(true);
  });

  it("public preview: module outline, free module text, facts and downloads (no paid content)", async () => {
    const p = await (await preview(req(`/api/materials/${SLUG}/preview`), slugCtx())).json();
    expect(p.modules).toHaveLength(9);
    expect(p.previewModule).toMatchObject({ id: "00_uvod", freePreview: true, youtubeId: null });
    expect(p.previewModule.descriptionMd).toContain("Ko smo");
    expect(p.downloads).toHaveLength(4);
    expect(p.facts[0]).toEqual({ title: "Ukupna dužina", value: "530 km", note: "Sarajevo → Mostar" });
    const json = JSON.stringify(p.modules);
    expect(json).not.toContain("descriptionMd");
    expect(json).not.toContain("GPX");
    // Sličice: besplatni modul javno, ostali moduli bez sličice u javnom spisku.
    expect(p.previewModule.posterUrl).toBe("/images/trips/offroad-bih/modul-00.jpg");
    expect(json).not.toContain("/images/trips/offroad-bih/modul-0");
  });

  it("buyer gets signed module posters (day modules use the day photo)", async () => {
    await loginAndBuy();
    const o = await (await overview(req(`/api/materials/${SLUG}`), slugCtx())).json();
    const posters = Object.fromEntries(o.modules.map((m: { id: string; posterUrl: string }) => [m.id, m.posterUrl]));
    expect(posters["02_vozilo"]).toMatch(/^\/api\/assets\/images\/trips\/offroad-bih\/modul-02\.jpg\?exp=\d+&sig=/);
    expect(posters["06_dan_1"]).toMatch(/^\/api\/assets\/images\/trips\/offroad-bih\/dan-1\.jpg\?/);
    const c = await (await moduleRoute(req("/x"), modCtx("05_bezbednost"))).json();
    expect(c.module.posterUrl).toMatch(/^\/api\/assets\/images\/trips\/offroad-bih\/modul-05\.jpg\?/);
  });
});

describe("modules: content", () => {
  it("401 without login, 403 without purchase, 404 for unknown or malformed module", async () => {
    expect((await moduleRoute(req("/x"), modCtx("02_vozilo"))).status).toBe(401);
    jar.set(DEMO_USER_COOKIE, encodeDemoUser("nije-kupio@example.com"));
    expect((await moduleRoute(req("/x"), modCtx("02_vozilo"))).status).toBe(403);
    await loginAndBuy();
    expect((await moduleRoute(req("/x"), modCtx("99_nema"))).status).toBe(404);
    expect((await moduleRoute(req("/x"), modCtx("../x"))).status).toBe(404);
  });

  it("fingerprinted text, links without URL are not sent, missing video is „coming soon\" not an error", async () => {
    await loginAndBuy();
    const res = await moduleRoute(req("/x"), modCtx("02_vozilo"));
    expect(res.status).toBe(200);
    expect(res.headers.get("cache-control")).toContain("no-store");
    const c = await res.json();
    expect(c.module.title).toBe("Vozilo i mehanika");
    expect(c.module.links).toEqual([]);
    expect(c.module.video).toEqual({ provider: "bunny", durationSec: 445, ready: false });
    expect(c.watermark).toBe(`Pripremljeno za ${EMAIL}`);
    expect(extractMarks(c.module.descriptionMd).length).toBeGreaterThan(0);
    // Plejer za modul bez videa: „uskoro", ne 500.
    const v = await videoRoute(req("/x"), modCtx("02_vozilo"));
    expect(v.status).toBe(409);
    expect(await v.json()).toEqual({ error: "video_coming_soon" });
  });

  it("links with a URL are returned once they exist", async () => {
    const { demoStore } = await import("@/lib/db/demo-store");
    const m = demoStore().materials.find((x) => x.slug === SLUG)!;
    const mod = m.modules.find((x) => x.id === "06_dan_1")!;
    const before = mod.links;
    mod.links = [
      { kind: "gpx", title: "GPX – Dan 1", url: "https://example.com/dan-1.gpx" },
      { kind: "gear", title: "Bez linka", url: null },
    ];
    try {
      await loginAndBuy();
      const c = await (await moduleRoute(req("/x"), modCtx("06_dan_1"))).json();
      expect(c.module.links).toEqual([{ kind: "gpx", title: "GPX – Dan 1", url: "https://example.com/dan-1.gpx" }]);
    } finally {
      mod.links = before;
    }
  });

  it("day modules count as opened days (refund rule)", async () => {
    const purchase = await loginAndBuy();
    await moduleRoute(req("/x"), modCtx("03_odeca_i_kamp_oprema"));
    await moduleRoute(req("/x"), modCtx("06_dan_1"));
    expect((await protectionStore().getUsage(purchase.id)).daysOpened).toEqual([1]);
  });
});

describe("modules: downloads", () => {
  it("one-time link → stamped PDF with the buyer email on every page and in metadata", async () => {
    await loginAndBuy();
    const r = await downloadLink(req("/x", { method: "POST" }), fileCtx("dan-1"));
    expect(r.status).toBe(200);
    const link = await r.json();
    expect(link.downloadsLeft).toBe(4);
    expect(link.url).toMatch(/^\/api\/downloads\/file\?token=/);

    const res = await fileRoute(req(link.url));
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("application/pdf");
    expect(res.headers.get("content-disposition")).toContain("filename*=UTF-8''Dan%201%20-%20Sarajevo%20-%20Igman%20-%20Bjela%C5%A1nica.pdf");
    const bytes = new Uint8Array(await res.arrayBuffer());
    const doc = await PDFDocument.load(bytes);
    expect(doc.getSubject()).toContain(EMAIL);
    expect(doc.getKeywords()).toContain(EMAIL);
    expect(doc.getPageCount()).toBe(3);
    if (hasPdftotext) {
      const pages = pdfPagesText(bytes);
      expect(pages).toHaveLength(3);
      for (const p of pages) expect(p).toContain(`Pripremljeno za ${EMAIL}`);
    }
    // Isti link drugi put ne radi.
    expect((await fileRoute(req(link.url))).status).toBe(410);

    // Preuzimanje gasi garanciju povraćaja.
    const purchase = (await import("@/lib/db/purchases")).getAccessPurchase;
    const p = await purchase(USER, OFFROAD);
    expect((await getRefundEligibility(p!)).refund.reasons).toContain("pdf_downloaded");
  }, 30_000);

  it("max 5 downloads per file, other files unaffected; unknown file 404", async () => {
    await loginAndBuy();
    for (let i = 0; i < 5; i++) {
      const l = await (await downloadLink(req("/x", { method: "POST" }), fileCtx("checklista"))).json();
      expect((await fileRoute(req(l.url))).status).toBe(200);
    }
    const capped = await downloadLink(req("/x", { method: "POST" }), fileCtx("checklista"));
    expect(capped.status).toBe(409);
    expect(await capped.json()).toEqual({ error: "download_limit" });
    expect((await downloadLink(req("/x", { method: "POST" }), fileCtx("vodic"))).status).toBe(200);
    expect((await downloadLink(req("/x", { method: "POST" }), fileCtx("nema"))).status).toBe(404);
    expect((await downloadLink(req("/x", { method: "POST" }), fileCtx("../x"))).status).toBe(404);
    const o = await (await overview(req("/x"), slugCtx())).json();
    expect(o.downloads.find((d: { id: string }) => d.id === "checklista").downloadsLeft).toBe(0);
    expect(o.downloads.find((d: { id: string }) => d.id === "vodic").downloadsLeft).toBe(5);
  }, 30_000);

  it("token expires after 10 minutes; another buyer gets 403", async () => {
    const purchase = await loginAndBuy();
    const now = new Date();
    const t1 = await createDownloadToken({ purchaseId: purchase.id, userId: USER, slug: SLUG, fileId: "dan-2", now });
    if ("error" in t1) throw new Error("unexpected");
    expect(await consumeDownloadToken(t1.token, USER, new Date(now.getTime() + 10 * 60_000 + 1))).toEqual({ ok: false, error: "token_expired" });

    const t2 = await createDownloadToken({ purchaseId: purchase.id, userId: USER, slug: SLUG, fileId: "dan-2", now });
    if ("error" in t2) throw new Error("unexpected");
    await loginAndBuy("drugi@example.com", "o-offroad-2");
    const res = await fileRoute(req(`/api/downloads/file?token=${encodeURIComponent(t2.token)}`));
    expect(res.status).toBe(403);
    expect(await res.json()).toEqual({ error: "forbidden" });
    jar.clear();
    expect((await fileRoute(req(`/api/downloads/file?token=x`))).status).toBe(401);
  });
});

describe("modules: progress", () => {
  it("accepts module and downloads steps of this trip only", async () => {
    await loginAndBuy();
    const put = (body: unknown) => progressPut(req(`/api/materials/${SLUG}/progress`, { method: "PUT", body }), slugCtx());
    const ok = await put({ completed: ["modul-00_uvod", "modul-06_dan_1", "preuzimanja"], lastStep: "modul-06_dan_1" });
    expect(ok.status).toBe(200);
    expect((await (await progressGet(req("/x"), slugCtx())).json()).lastStep).toBe("modul-06_dan_1");
    expect((await put({ completed: ["modul-99_nema"], lastStep: null })).status).toBe(400);
    expect((await put({ completed: ["dan-1"], lastStep: null })).status).toBe(400);
    expect((await put({ completed: ["priprema"], lastStep: null })).status).toBe(400);
    expect((await put({ completed: [], lastStep: "modul-NE_VELIKA" })).status).toBe(400);
  });
});

describe("PDF stamp and file names", () => {
  it("stamps every page, including rotated and odd-sized ones", async () => {
    const src = await PDFDocument.create();
    src.addPage([595, 842]);
    src.addPage([842, 595]);
    src.addPage([400, 600]).setRotation(degrees(90));
    const stamped = await stampBuyerPdf({ bytes: await src.save(), email: "ana@example.com", orderId: "ABCD1234", title: "Test", slug: "x" });
    const doc = await PDFDocument.load(stamped);
    expect(doc.getPageCount()).toBe(3);
    expect(doc.getTitle()).toBe("Test");
    expect(doc.getSubject()).toContain("ana@example.com");
    if (hasPdftotext) {
      const pages = pdfPagesText(stamped);
      expect(pages).toHaveLength(3);
      for (const p of pages) expect(p.replace(/\s+/g, " ")).toContain(stampFooterText("ana@example.com", "ABCD1234"));
    }
  });

  it("Content-Disposition keeps č/ć/š/ž via RFC 5987 with an ASCII fallback", () => {
    const h = contentDisposition("Dan 2 - Bjelašnica - Lukomir - Čuhovići - Blace.pdf");
    expect(h).toContain('filename="Dan 2 - Bjelasnica - Lukomir - Cuhovici - Blace.pdf"');
    expect(h).toContain("filename*=UTF-8''Dan%202%20-%20Bjela%C5%A1nica%20-%20Lukomir%20-%20%C4%8Cuhovi%C4%87i%20-%20Blace.pdf");
  });
});

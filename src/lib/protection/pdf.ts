import { readFile } from "node:fs/promises";
import path from "node:path";
import fontkit from "@pdf-lib/fontkit";
import { PDFDocument, degrees, rgb, type PDFFont, type PDFPage } from "pdf-lib";
import type { TripMaterials } from "@/types";
import { sr } from "@/i18n/sr";
import { formatPrice } from "@/lib/pricing";

/**
 * PDF po kupcu, pravi se u trenutku preuzimanja: naslov, dani, budžet, spisak za pakovanje.
 * Email kupca i broj porudžbine su u podnožju svake strane i u metapodacima (Subject, Keywords).
 * Font: Onest (OFL, `src/assets/fonts`), jer standardni PDF fontovi nemaju č, ć, š, ž, đ.
 */
export interface BuyerPdfInput {
  materials: TripMaterials;
  region?: string | null;
  email: string;
  orderId: string;
  now?: Date;
}

const FONT_DIR = path.join(process.cwd(), "src", "assets", "fonts");
let fontCache: Promise<[Buffer, Buffer]> | null = null;
const loadFonts = () =>
  (fontCache ??= Promise.all([readFile(path.join(FONT_DIR, "Onest-400.ttf")), readFile(path.join(FONT_DIR, "Onest-600.ttf"))]));

const A4: [number, number] = [595.28, 841.89];
const M = 56; // margina
const INK = rgb(0.114, 0.114, 0.122); // #1D1D1F
const INK2 = rgb(0.431, 0.431, 0.451); // #6E6E73
const LINE = rgb(0.898, 0.898, 0.918);

/** Markdown → redovi teksta (naslovi podebljani, stavke sa „•"). */
export function markdownToLines(md: string): { text: string; bold: boolean; bullet: boolean }[] {
  const out: { text: string; bold: boolean; bullet: boolean }[] = [];
  let para: string[] = [];
  const flush = () => {
    if (para.length) out.push({ text: para.join(" "), bold: false, bullet: false });
    para = [];
  };
  for (const raw of md.split("\n")) {
    const line = raw.trim().replace(/\*\*([^*]+)\*\*/g, "$1");
    if (!line) flush();
    else if (/^#{1,6}\s/.test(line)) {
      flush();
      out.push({ text: line.replace(/^#{1,6}\s+/, ""), bold: true, bullet: false });
    } else if (line.startsWith("- ")) {
      flush();
      out.push({ text: line.slice(2), bold: false, bullet: true });
    } else para.push(line);
  }
  flush();
  return out;
}

// Izbaci znakove koje font nema (npr. nevidljive oznake), da pdf-lib ne pukne.
const clean = (s: string, font: PDFFont) => {
  const set = new Set(font.getCharacterSet());
  return [...s.replace(/[​-‍⁠-⁤﻿]/g, "")].filter((c) => c === " " || set.has(c.codePointAt(0)!)).join("");
};

function wrap(text: string, font: PDFFont, size: number, width: number): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    const next = cur ? `${cur} ${w}` : w;
    if (font.widthOfTextAtSize(next, size) <= width || !cur) cur = next;
    else {
      lines.push(cur);
      cur = w;
    }
  }
  if (cur) lines.push(cur);
  return lines;
}

export async function buildBuyerPdf({ materials: m, region, email, orderId, now = new Date() }: BuyerPdfInput): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  pdf.registerFontkit(fontkit);
  const [regBytes, boldBytes] = await loadFonts();
  const font = await pdf.embedFont(regBytes, { subset: true });
  const bold = await pdf.embedFont(boldBytes, { subset: true });

  const license = `Licenca: ${email} · porudžbina ${orderId}`;
  pdf.setTitle(`${m.title}: blueprint putovanja`);
  pdf.setAuthor("Izazovi avanturu");
  pdf.setSubject(license);
  pdf.setKeywords([email, `order:${orderId}`, m.slug]);
  pdf.setCreator("Izazovi avanturu");
  pdf.setProducer("Izazovi avanturu");
  pdf.setCreationDate(now);
  pdf.setModificationDate(now);

  const width = A4[0] - 2 * M;
  let page: PDFPage = pdf.addPage(A4);
  let y = A4[1] - M;

  const newPage = () => {
    page = pdf.addPage(A4);
    y = A4[1] - M;
  };
  const ensure = (h: number) => {
    if (y - h < M + 32) newPage();
  };
  const text = (s: string, opts: { size?: number; f?: PDFFont; color?: ReturnType<typeof rgb>; indent?: number; gap?: number } = {}) => {
    const size = opts.size ?? 11;
    const f = opts.f ?? font;
    const indent = opts.indent ?? 0;
    const lh = size * 1.45;
    for (const line of wrap(clean(s, f), f, size, width - indent)) {
      ensure(lh);
      page.drawText(line, { x: M + indent, y: y - size, size, font: f, color: opts.color ?? INK });
      y -= lh;
    }
    y -= opts.gap ?? 0;
  };
  const rule = () => {
    ensure(12);
    page.drawLine({ start: { x: M, y: y - 4 }, end: { x: M + width, y: y - 4 }, thickness: 0.5, color: LINE });
    y -= 12;
  };
  const row = (left: string, right: string, opts: { f?: PDFFont } = {}) => {
    const f = opts.f ?? font;
    const size = 11;
    const r = clean(right, f);
    const rw = f.widthOfTextAtSize(r, size);
    const lines = wrap(clean(left, f), f, size, width - rw - 16);
    ensure(lines.length * size * 1.45);
    page.drawText(r, { x: M + width - rw, y: y - size, size, font: f, color: INK });
    for (const line of lines) {
      page.drawText(line, { x: M, y: y - size, size, font: f, color: INK });
      y -= size * 1.45;
    }
  };

  // Naslov
  text("IZAZOVI AVANTURU · BLUEPRINT PUTOVANJA", { size: 9, color: INK2, gap: 6 });
  text(m.title, { size: 28, f: bold, gap: 2 });
  if (region) text(region, { size: 13, color: INK2 });
  text(`${m.days.length} dana · budžet ${formatPrice(m.budgetTotalCents)} po osobi`, { size: 13, color: INK2, gap: 12 });
  if (m.isExample) text(sr.materials.exampleNote, { size: 10, color: INK2, gap: 8 });
  rule();

  // Dani
  for (const day of m.days) {
    ensure(80);
    y -= 8;
    text(`Dan ${day.dayNumber}: ${day.title}`, { size: 17, f: bold, gap: 2 });
    const transport = day.transport.map((t) => sr.transport[t]).join(", ");
    const km = day.distanceKm !== null ? ` · ${day.distanceKm.toLocaleString("sr-RS")} km` : "";
    text(`${day.routeFrom} → ${day.routeTo}${transport ? ` · ${transport}` : ""}${km}`, { size: 11, color: INK2, gap: 6 });
    for (const l of markdownToLines(day.descriptionMd)) {
      if (l.bullet) {
        ensure(16);
        page.drawText("•", { x: M + 4, y: y - 11, size: 11, font, color: INK2 });
        text(l.text, { indent: 16, gap: 2 });
      } else text(l.text, { f: l.bold ? bold : font, size: l.bold ? 12 : 11, gap: 6 });
    }
    const places = m.places.filter((p) => p.dayNumber === day.dayNumber);
    if (places.length) {
      text("Mesta", { size: 9, color: INK2, gap: 2 });
      places.forEach((p, i) => text(`${i + 1}. ${p.name}${p.note ? ` (${p.note})` : ""}`, { indent: 8, gap: 1 }));
      y -= 4;
    }
    if (day.costCents > 0) row(`Trošak dana${day.costNote ? `: ${day.costNote}` : ""}`, formatPrice(day.costCents), { f: bold });
    rule();
  }

  // Budžet
  if (m.budget.length) {
    ensure(80);
    y -= 8;
    text("Budžet po osobi", { size: 17, f: bold, gap: 6 });
    for (const b of m.budget) row(`${sr.materials.budgetCategories[b.category]}: ${b.label}`, formatPrice(b.amountCents));
    rule();
    row(sr.materials.budgetTotal, formatPrice(m.budgetTotalCents), { f: bold });
    y -= 12;
  }

  // Pakovanje
  if (m.packing.length) {
    ensure(80);
    y -= 8;
    text("Spisak za pakovanje", { size: 17, f: bold, gap: 6 });
    for (const p of m.packing) {
      ensure(16);
      page.drawRectangle({ x: M, y: y - 11, width: 9, height: 9, borderColor: INK2, borderWidth: 0.8 });
      text(`${p.label}${p.essential ? ` (${sr.materials.essential.toLowerCase()})` : ""}`, { indent: 18, gap: 2 });
    }
  }

  // Podnožje na svakoj strani: email + porudžbina + strana.
  const pages = pdf.getPages();
  pages.forEach((p, i) => {
    const footer = clean(`Pripremljeno za ${email} · porudžbina ${orderId} · lična licenca, deljenje zabranjeno`, font);
    const num = `${i + 1} / ${pages.length}`;
    p.drawLine({ start: { x: M, y: M - 4 }, end: { x: M + width, y: M - 4 }, thickness: 0.5, color: LINE });
    p.drawText(footer, { x: M, y: M - 18, size: 8, font, color: INK2, maxWidth: width - 40 });
    p.drawText(num, { x: M + width - font.widthOfTextAtSize(num, 8), y: M - 18, size: 8, font, color: INK2 });
  });

  return pdf.save();
}

// ───────────────────────── pečat na gotovom PDF-u (preuzimanja modula) ─────────────────────────

export interface StampInput {
  /** Originalni PDF (iz bucket-a ili `content/materials`). */
  bytes: Uint8Array;
  email: string;
  orderId: string;
  /** Naslov za metapodatke kad ga PDF nema (npr. „Checklista za pakovanje"). */
  title: string;
  slug: string;
  now?: Date;
}

/** Tekst podnožja na svakoj strani (isti kao u generisanom PDF-u). */
export const stampFooterText = (email: string, orderId: string) =>
  `Pripremljeno za ${email} · porudžbina ${orderId} · lična licenca, deljenje zabranjeno`;

/**
 * Pečatira gotov PDF za kupca u trenutku preuzimanja: na dnu svake strane „Pripremljeno za <email> ·
 * porudžbina …" (na beloj traci, da se čita i preko fotografije), a email i porudžbina i u metapodacima.
 * Font Onest (č, ć, š, ž, đ). Rotirane strane: tekst ide uz donju ivicu kako se strana vidi.
 */
export async function stampBuyerPdf({ bytes, email, orderId, title, slug, now = new Date() }: StampInput): Promise<Uint8Array> {
  const pdf = await PDFDocument.load(bytes, { ignoreEncryption: true, updateMetadata: false });
  pdf.registerFontkit(fontkit);
  const [regBytes] = await loadFonts();
  const font = await pdf.embedFont(regBytes, { subset: true });

  const license = `Licenca: ${email} · porudžbina ${orderId}`;
  if (!pdf.getTitle()) pdf.setTitle(title);
  pdf.setSubject(license);
  pdf.setKeywords([email, `order:${orderId}`, slug]);
  pdf.setModificationDate(now);

  const text = clean(stampFooterText(email, orderId), font);
  for (const page of pdf.getPages()) {
    const box = page.getCropBox();
    const rotation = ((page.getRotation().angle % 360) + 360) % 360;
    // Širina vidljive donje ivice (rotirana strana: visina kutije).
    const sideways = rotation === 90 || rotation === 270;
    const edge = sideways ? box.height : box.width;
    let size = 8;
    while (size > 5 && font.widthOfTextAtSize(text, size) > edge - 32) size -= 0.5;
    const tw = Math.min(font.widthOfTextAtSize(text, size), edge - 32);
    const band = size + 8;
    // Koordinate u sistemu vidljive strane → u sistem kutije.
    const place = (x: number, y: number) => {
      switch (rotation) {
        case 90:
          return { x: box.x + box.width - y, y: box.y + x, rotate: 90 };
        case 180:
          return { x: box.x + box.width - x, y: box.y + box.height - y, rotate: 180 };
        case 270:
          return { x: box.x + y, y: box.y + box.height - x, rotate: 270 };
        default:
          return { x: box.x + x, y: box.y + y, rotate: 0 };
      }
    };
    const x0 = (edge - tw) / 2 - 6;
    const r = place(x0, 4);
    page.drawRectangle({
      x: r.x,
      y: r.y,
      width: tw + 12,
      height: band,
      rotate: degrees(r.rotate),
      color: rgb(1, 1, 1),
      opacity: 0.85,
    });
    const t = place(x0 + 6, 4 + (band - size) / 2 + size * 0.2);
    page.drawText(text, { x: t.x, y: t.y, size, font, color: INK2, rotate: degrees(t.rotate), maxWidth: edge - 32 });
  }
  return pdf.save();
}

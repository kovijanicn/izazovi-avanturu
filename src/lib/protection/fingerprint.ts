import { createHmac } from "node:crypto";
import { protectionSecret } from "@/lib/env";

/**
 * Nevidljivi otisak kupca u tekstu dana (Faza 3).
 * Otisak = prva 4 bajta HMAC-SHA256(PROTECTION_SECRET, userId) → 32 bita zapisana nevidljivim
 * znakovima: U+200B = 0, U+200C = 1, između dva U+2063 (nevidljivi separator).
 * Ubacuje se posle prvog razmaka u svakom pasusu i stavci liste (ne u naslove), pa i delimična
 * kopija nosi otisak. Kopiranje teksta iz pregledača ih čuva; čitači ekrana ih preskaču.
 */
export const MARK_BITS = 32;
const EDGE = "⁣";
const ZERO = "​";
const ONE = "‌";
const MARK_RE = new RegExp(`${EDGE}([${ZERO}${ONE}]{${MARK_BITS}})${EDGE}`, "g");
const ANY_INVISIBLE = new RegExp(`[${EDGE}${ZERO}${ONE}]`, "g");

/** Otisak korisnika kao 8 hex znakova. */
export function fingerprintTag(userId: string, secret = protectionSecret()): string {
  return createHmac("sha256", secret).update(`fp:${userId}`).digest("hex").slice(0, MARK_BITS / 4);
}

/** Hex otisak → nevidljiva oznaka. */
export function encodeMark(tag: string): string {
  const bits = BigInt(`0x${tag}`).toString(2).padStart(MARK_BITS, "0");
  return EDGE + [...bits].map((b) => (b === "1" ? ONE : ZERO)).join("") + EDGE;
}

/** Svi otisci iz teksta (hex), najčešći prvi. */
export function extractMarks(text: string): { tag: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const m of text.matchAll(MARK_RE)) {
    const bits = [...m[1]].map((c) => (c === ONE ? "1" : "0")).join("");
    const tag = BigInt(`0b${bits}`).toString(16).padStart(MARK_BITS / 4, "0");
    counts.set(tag, (counts.get(tag) ?? 0) + 1);
  }
  return [...counts].map(([tag, count]) => ({ tag, count })).sort((a, b) => b.count - a.count);
}

/** Tekst bez nevidljivih oznaka. */
export const stripMarks = (text: string) => text.replace(ANY_INVISIBLE, "");

/** Ubacuje otisak u markdown dana (pasusi i stavke liste; naslovi ostaju čisti). */
export function fingerprintMarkdown(md: string, userId: string, secret = protectionSecret()): string {
  const mark = encodeMark(fingerprintTag(userId, secret));
  return md
    .split("\n")
    .map((line) => {
      const trimmed = line.trimStart();
      if (!trimmed || trimmed.startsWith("#")) return line;
      // Prvi razmak posle reči (preskače „- " na početku stavke liste).
      const start = line.length - trimmed.length + (trimmed.startsWith("- ") ? 2 : 0);
      const at = line.indexOf(" ", start + 1);
      if (at < 0) return line;
      return line.slice(0, at + 1) + mark + line.slice(at + 1);
    })
    .join("\n");
}

/** Kome pripadaju otisci iz procurelog teksta (među datim kandidatima). */
export function matchFingerprint<T extends { userId: string }>(
  text: string,
  candidates: T[],
  secret = protectionSecret(),
): { marks: string[]; matches: (T & { occurrences: number })[] } {
  const found = extractMarks(text);
  const byTag = new Map(found.map((f) => [f.tag, f.count]));
  const matches: (T & { occurrences: number })[] = [];
  const seen = new Set<string>();
  for (const c of candidates) {
    if (seen.has(c.userId)) continue;
    seen.add(c.userId);
    const n = byTag.get(fingerprintTag(c.userId, secret));
    if (n) matches.push({ ...c, occurrences: n });
  }
  return { marks: found.map((f) => f.tag), matches: matches.sort((a, b) => b.occurrences - a.occurrences) };
}

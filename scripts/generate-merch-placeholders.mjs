// Slike primer merch proizvoda (1200x1500, 4:5) od istih crteža koji su živi na stranici: src/components/merch/art.ts.
// Pokretanje: node scripts/generate-merch-placeholders.mjs (Node 22.18+, čita .ts direktno)
import sharp from "sharp";
import { mkdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { ART_GROUND, productArt } from "../src/components/merch/art.ts";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT = path.join(root, "public", "images", "merch", "crtezi");
const FULL = "0 0 400 500";

/** [proizvod, fajl, boja, isečak crteža] */
const jobs = [
  ["majica-planine", "crna-1", "crna", FULL],
  ["majica-planine", "bela-1", "bela", FULL],
  ["majica-planine", "maslinasta-1", "maslinasta", FULL],
  ["majica-planine", "detalj", "crna", "128 146 144 180"],
  ["duks-greben", "crna-1", "crna", FULL],
  ["duks-greben", "pescana-1", "pescana", FULL],
  ["duks-greben", "detalj", "pescana", "120 160 160 200"],
  ["kacket-kompas", "crna-1", "crna", FULL],
  ["kacket-kompas", "bez-1", "bez", FULL],
  ["solja-logor", "bela-1", "bela", FULL],
  ["poster-mapa-ruta", "poster-1", null, FULL],
  ["poster-mapa-ruta", "detalj", null, "116 124 160 200"],
  ["marama-vetar", "maslinasta-1", "maslinasta", FULL],
];

for (const [slug, name, color, box] of jobs) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="1500" viewBox="${box}"><rect x="-400" y="-400" width="1200" height="1400" fill="${ART_GROUND[slug]}"/>${productArt(slug, color)}</svg>`;
  const out = path.join(OUT, slug, `${name}.jpg`);
  await mkdir(path.dirname(out), { recursive: true });
  await sharp(Buffer.from(svg)).jpeg({ quality: 86, mozjpeg: true }).toFile(out);
  console.log(path.relative(root, out));
}

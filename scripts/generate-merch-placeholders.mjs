// Placeholder fotografije za primer merch proizvode (1200x1500, 4:5): ravne siluete proizvoda
// (majica, duks, kačket, šolja, poster, marama) na mekoj „studijskoj" pozadini sa grebenom planina,
// i štampa sa motivom kanala (greben + sunce). Isti jezik kao scripts/generate-placeholders.mjs.
// Pokretanje: node scripts/generate-merch-placeholders.mjs
import sharp from "sharp";
import { mkdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT = path.join(root, "public", "images", "merch");
const W = 1200;
const H = 1500;

const GARMENT = {
  crna: { fill: "#252527", shade: "#141415", ink: "#EFE7D8" },
  bela: { fill: "#F2F0EB", shade: "#D9D5CC", ink: "#2A2A2C" },
  maslinasta: { fill: "#5B6148", shade: "#454a36", ink: "#EFE7D8" },
  pescana: { fill: "#CBB79A", shade: "#AE9B7F", ink: "#3A3127" },
  bez: { fill: "#D8C7A6", shade: "#BBA987", ink: "#3A3127" },
};

/** Pozadina: prigušeno nebo i dva daleka grebena (motiv kanala), pod sa senkom. */
const BACKDROPS = {
  "majica-planine": { sky: ["#d9d2cf", "#e8ded6", "#efe6dc"], ridge: ["#cfc3bd", "#c2b5ae"] },
  "duks-greben": { sky: ["#cfd6dd", "#dde3e7", "#e9ecec"], ridge: ["#c3ccd4", "#b5bec7"] },
  "kacket-kompas": { sky: ["#ddd5c7", "#e9e2d5", "#f0ebe1"], ridge: ["#d3c8b6", "#c7bba8"] },
  "solja-logor": { sky: ["#d2dad2", "#e0e6df", "#eceee8"], ridge: ["#c4cfc3", "#b6c3b5"] },
  "poster-mapa-ruta": { sky: ["#d6d3dc", "#e3e0e6", "#eeebee"], ridge: ["#c8c4d0", "#bbb6c4"] },
  "marama-vetar": { sky: ["#d8d9cc", "#e5e5da", "#eeede4"], ridge: ["#cbcdbd", "#bfc1b0"] },
};

function backdrop(slug) {
  const b = BACKDROPS[slug];
  return `
  <defs>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${b.sky[0]}"/><stop offset="0.55" stop-color="${b.sky[1]}"/><stop offset="1" stop-color="${b.sky[2]}"/>
    </linearGradient>
    <radialGradient id="floor" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0" stop-color="#000" stop-opacity="0.22"/><stop offset="1" stop-color="#000" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="vign" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#000" stop-opacity="0.06"/><stop offset="0.5" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="0.08"/>
    </linearGradient>
  </defs>
  <rect width="${W}" height="${H}" fill="url(#sky)"/>
  <circle cx="860" cy="420" r="86" fill="#fff" opacity="0.45"/>
  <path d="M0 760 L140 640 L250 700 L400 540 L520 650 L640 560 L780 690 L900 600 L1040 700 L1200 620 L1200 ${H} L0 ${H} Z" fill="${b.ridge[0]}" opacity="0.7"/>
  <path d="M0 880 L180 780 L330 840 L470 740 L620 820 L760 760 L930 850 L1080 780 L1200 830 L1200 ${H} L0 ${H} Z" fill="${b.ridge[1]}" opacity="0.6"/>
  <rect width="${W}" height="${H}" fill="url(#vign)"/>`;
}

/** Motiv kanala: sunce + dva vrha + tanka linija rute. Centar (cx, cy), širina w. */
function motif(cx, cy, w, ink, opacity = 0.95) {
  const s = w / 200;
  return `<g transform="translate(${cx - w / 2} ${cy - 60 * s}) scale(${s})" fill="none" stroke="${ink}" stroke-width="6" stroke-linejoin="round" stroke-linecap="round" opacity="${opacity}">
    <circle cx="132" cy="34" r="18" fill="${ink}" stroke="none"/>
    <path d="M10 112 L72 30 L104 72 L124 50 L190 112 Z" fill="${ink}" stroke="none"/>
    <path d="M58 48 L72 30 L86 48 L78 44 L72 52 L66 44 Z" fill="${ink === "#2A2A2C" || ink === "#3A3127" ? "#F2F0EB" : "#1d1d1f"}" stroke="none" opacity="0.9"/>
    <path d="M14 128 C 60 118, 110 138, 186 124" stroke-dasharray="2 12"/>
  </g>`;
}

const shadow = (cx, cy, rx, ry) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="url(#floor)"/>`;

function tshirt(c) {
  return `${shadow(600, 1215, 360, 46)}
  <path d="M470 330 Q600 410 730 330 L905 385 L1055 560 L955 660 L885 600 L885 1170 Q600 1200 315 1170 L315 600 L245 660 L145 560 L295 385 Z" fill="${c.fill}"/>
  <path d="M470 330 Q600 410 730 330" fill="none" stroke="${c.shade}" stroke-width="22" stroke-linecap="round"/>
  <path d="M885 600 L885 1170 Q600 1200 315 1170 L315 600" fill="none" stroke="${c.shade}" stroke-width="3" opacity="0.6"/>
  <path d="M885 600 L955 660 M315 600 L245 660" stroke="${c.shade}" stroke-width="3" opacity="0.6"/>
  <path d="M315 600 Q420 700 380 1160" stroke="${c.shade}" stroke-width="40" opacity="0.18" fill="none"/>
  <path d="M885 600 Q780 700 820 1160" stroke="${c.shade}" stroke-width="40" opacity="0.18" fill="none"/>
  ${motif(600, 620, 230, c.ink)}`;
}

function hoodie(c) {
  return `${shadow(600, 1235, 380, 48)}
  <path d="M455 300 Q600 180 745 300 L760 360 Q600 300 440 360 Z" fill="${c.shade}"/>
  <path d="M440 350 Q600 290 760 350 L920 400 L1040 1090 L930 1110 L870 640 L870 1180 Q600 1205 330 1180 L330 640 L270 1110 L160 1090 L280 400 Z" fill="${c.fill}"/>
  <path d="M470 352 Q600 470 730 352" fill="none" stroke="${c.shade}" stroke-width="26" stroke-linecap="round"/>
  <path d="M560 420 L552 560 M640 420 L648 560" stroke="${c.ink}" stroke-width="8" stroke-linecap="round" opacity="0.7"/>
  <path d="M440 900 L760 900 L800 1070 L400 1070 Z" fill="${c.shade}" opacity="0.55"/>
  <path d="M330 1150 L870 1150" stroke="${c.shade}" stroke-width="40" opacity="0.5"/>
  <path d="M190 1060 L280 1050 M920 1050 L1010 1060" stroke="${c.shade}" stroke-width="34" opacity="0.6"/>
  ${motif(600, 690, 190, c.ink)}`;
}

function cap(c) {
  return `${shadow(600, 1080, 360, 40)}
  <path d="M300 900 Q300 520 600 500 Q900 520 900 900 Z" fill="${c.fill}"/>
  <path d="M600 500 L600 900 M450 540 Q400 700 420 900 M750 540 Q800 700 780 900" stroke="${c.shade}" stroke-width="4" fill="none" opacity="0.7"/>
  <circle cx="600" cy="506" r="16" fill="${c.shade}"/>
  <path d="M270 900 Q600 860 930 900 Q960 990 600 1010 Q240 990 270 900 Z" fill="${c.shade}"/>
  <path d="M300 900 Q600 870 900 900" stroke="${c.fill}" stroke-width="6" fill="none" opacity="0.6"/>
  ${motif(600, 770, 150, c.ink)}`;
}

function mug(c) {
  const rim = "#2E3A4A";
  return `${shadow(600, 1105, 330, 44)}
  <path d="M820 680 Q1000 680 1000 840 Q1000 1000 820 990" fill="none" stroke="${c.fill}" stroke-width="56"/>
  <path d="M820 680 Q1000 680 1000 840 Q1000 1000 820 990" fill="none" stroke="${rim}" stroke-width="8" opacity="0.5"/>
  <path d="M350 560 L850 560 L850 1040 Q600 1110 350 1040 Z" fill="${c.fill}"/>
  <path d="M350 560 L350 1040 Q600 1110 850 1040 L850 560" fill="none" stroke="${c.shade}" stroke-width="4"/>
  <ellipse cx="600" cy="560" rx="250" ry="56" fill="${c.shade}"/>
  <ellipse cx="600" cy="560" rx="250" ry="56" fill="none" stroke="${rim}" stroke-width="14"/>
  <path d="M350 1040 Q600 1110 850 1040" fill="none" stroke="${rim}" stroke-width="14"/>
  <path d="M410 620 L410 1020" stroke="#fff" stroke-width="26" opacity="0.35" stroke-linecap="round"/>
  ${motif(620, 840, 230, rim)}`;
}

function poster() {
  const paper = "#F4F0E6";
  const ink = "#2A2A2C";
  let route = "";
  const pts = [
    [400, 560], [470, 640], [560, 600], [640, 700], [720, 660], [780, 760], [700, 860], [600, 900], [520, 980], [600, 1060], [740, 1080], [800, 1000],
  ];
  route = `M${pts.map((p) => p.join(" ")).join(" L")}`;
  const contours = [0, 1, 2, 3, 4, 5]
    .map((i) => `<path d="M330 ${700 + i * 70} Q470 ${640 + i * 70} 600 ${700 + i * 66} T 870 ${690 + i * 72}" fill="none" stroke="#B9B1A0" stroke-width="3"/>`)
    .join("");
  return `${shadow(600, 1255, 360, 36)}
  <g transform="rotate(-2 600 800)">
    <rect x="270" y="300" width="660" height="930" fill="${paper}"/>
    <rect x="270" y="300" width="660" height="930" fill="none" stroke="#000" stroke-opacity="0.08" stroke-width="4"/>
    ${contours}
    <path d="${route}" fill="none" stroke="#C2563A" stroke-width="7" stroke-dasharray="14 12" stroke-linecap="round"/>
    ${pts.filter((_, i) => i % 3 === 0).map(([x, y]) => `<circle cx="${x}" cy="${y}" r="12" fill="${paper}" stroke="#C2563A" stroke-width="6"/>`).join("")}
    ${motif(600, 420, 170, ink)}
    <rect x="330" y="1150" width="540" height="4" fill="${ink}" opacity="0.6"/>
  </g>`;
}

function buff(c) {
  return `${shadow(600, 1160, 300, 40)}
  <path d="M380 420 Q600 380 820 420 L860 1100 Q600 1150 340 1100 Z" fill="${c.fill}"/>
  <ellipse cx="600" cy="420" rx="220" ry="40" fill="${c.shade}"/>
  <path d="M370 600 Q600 560 830 600 M362 760 Q600 720 838 760 M354 920 Q600 880 846 920" stroke="${c.shade}" stroke-width="14" fill="none" opacity="0.5"/>
  ${[0, 1, 2].map((i) => motif(470 + i * 130, 690 + (i % 2) * 220, 90, c.ink, 0.55)).join("")}`;
}

/** Detalj: krupan kadar štampe na tkanini (tekstura od tankih linija). */
function detail(c) {
  let weave = "";
  for (let y = 0; y < H; y += 10) weave += `<path d="M0 ${y} L${W} ${y + 6}" stroke="${c.shade}" stroke-width="2" opacity="0.35"/>`;
  return `<rect width="${W}" height="${H}" fill="${c.fill}"/>${weave}
  <rect width="${W}" height="${H}" fill="url(#vign)"/>
  ${motif(600, 780, 760, c.ink)}`;
}

function svg(slug, body, withBackdrop = true) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${backdrop(slug)}${
    withBackdrop ? "" : `<rect width="${W}" height="${H}" fill="#fff" opacity="0"/>`
  }${body}</svg>`;
}

async function render(markup, out) {
  await sharp(Buffer.from(markup)).blur(0.5).jpeg({ quality: 84, mozjpeg: true }).toFile(out);
  console.log(path.relative(root, out));
}

const jobs = [
  ["majica-planine", "crna-1", svg("majica-planine", tshirt(GARMENT.crna))],
  ["majica-planine", "bela-1", svg("majica-planine", tshirt(GARMENT.bela))],
  ["majica-planine", "maslinasta-1", svg("majica-planine", tshirt(GARMENT.maslinasta))],
  ["majica-planine", "detalj", svg("majica-planine", detail(GARMENT.crna))],
  ["duks-greben", "crna-1", svg("duks-greben", hoodie(GARMENT.crna))],
  ["duks-greben", "pescana-1", svg("duks-greben", hoodie(GARMENT.pescana))],
  ["duks-greben", "detalj", svg("duks-greben", detail(GARMENT.pescana))],
  ["kacket-kompas", "crna-1", svg("kacket-kompas", cap(GARMENT.crna))],
  ["kacket-kompas", "bez-1", svg("kacket-kompas", cap(GARMENT.bez))],
  ["solja-logor", "bela-1", svg("solja-logor", mug(GARMENT.bela))],
  ["poster-mapa-ruta", "poster-1", svg("poster-mapa-ruta", poster())],
  ["poster-mapa-ruta", "detalj", svg("poster-mapa-ruta", detail({ fill: "#F4F0E6", shade: "#E2DCCF", ink: "#2A2A2C" }))],
  ["marama-vetar", "maslinasta-1", svg("marama-vetar", buff(GARMENT.maslinasta))],
];

for (const [slug, name, markup] of jobs) {
  const dir = path.join(OUT, slug);
  await mkdir(dir, { recursive: true });
  await render(markup, path.join(dir, `${name}.jpg`));
}

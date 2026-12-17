// Generiše placeholder fotografije (cover 1200x1600 + 3 galerije 1600x1000) za seed putovanja.
// Slojevite SVG siluete planina sa gradijentom neba, u paleti po putovanju.
// Pokretanje: node scripts/generate-placeholders.mjs [slug …]  (bez argumenata: sva putovanja)
// Slike dana i sličice videa za materijale: node scripts/generate-placeholders.mjs --materials [slug …]
import sharp from "sharp";
import { mkdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

/** Palete: nebo (gore→dole), sloj planina od daljeg ka bližem, sunce/mesec, sneg, voda. */
const palettes = {
  "rosa-khutor": {
    // snežni sumrak
    sky: ["#1b2340", "#4a4f7a", "#c79fb0", "#f2c7a5"],
    layers: ["#8d8fb5", "#6a6d96", "#454a72", "#2a2e4f", "#161a33"],
    sun: "#ffe3c4",
    snow: "#f4f1fb",
    water: null,
    stars: true,
  },
  "stara-planina": {
    // zeleni visoravni, jutarnja izmaglica
    sky: ["#5d7f8c", "#9db7b4", "#dfe3c8", "#f4ead0"],
    layers: ["#9fb29a", "#7a956f", "#567551", "#3a5638", "#22361f"],
    sun: "#fff6d8",
    snow: null,
    water: null,
    stars: false,
    smooth: true,
  },
  "balkanski-road-trip": {
    // obala i kanjon, zlatni sat
    sky: ["#2f5d7c", "#6f98ad", "#e5b98a", "#f6d6a3"],
    layers: ["#8a9aa6", "#677b87", "#4a5d68", "#33454f", "#1e2c33"],
    sun: "#ffd9a0",
    snow: null,
    water: "#3c6f86",
    stars: false,
  },
  "gruzija-kazbegi": {
    // hladno plavo jutro ispod glečera
    sky: ["#0f2a44", "#2e5a7f", "#8fb3c9", "#e3ecef"],
    layers: ["#a7bccb", "#7d96a8", "#566f80", "#3a4e5b", "#22303a"],
    sun: "#ffffff",
    snow: "#f7fbff",
    water: null,
    stars: false,
  },
  "kirgistan-pamir": {
    // stepa i jezero, topli zalazak
    sky: ["#2b1d3a", "#7a3f5a", "#d9795a", "#f2b872"],
    layers: ["#9a6f7d", "#7a5266", "#553a4f", "#3a2838", "#201522"],
    sun: "#ffcf8a",
    snow: "#f3e2e0",
    water: "#6d4a63",
    stars: true,
  },
  "offroad-bih": {
    // bosanske planine posle kiše: šume, makadam i topla svetlost kasnog popodneva
    sky: ["#3b5566", "#7f9a9c", "#d8c39a", "#efd9ae"],
    layers: ["#8c9c8a", "#6b8065", "#4d6447", "#34492f", "#1f2e1b"],
    sun: "#fff0c8",
    snow: null,
    water: null,
    stars: false,
  },
};

/** Deterministički PRNG da slike budu iste pri svakom pokretanju. */
function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}

function hash(str) {
  let h = 2166136261;
  for (const c of str) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return h >>> 0;
}

/**
 * Linija grebena kao SVG path, zatvorena do dna. Broj vrhova zavisi od širine (ne od visine),
 * pa portret i pejzaž imaju sličnu „gustinu" planina. `smooth` daje oble brežuljke.
 */
function ridge(rand, w, h, baseY, amp, spacing, jagged, smooth) {
  const pts = [];
  const steps = Math.max(4, Math.round(w / spacing));
  const phase = rand() * Math.PI * 2;
  const waves = 1 + rand() * 1.5;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const x = t * w;
    const big = (Math.sin(t * Math.PI * waves + phase) * 0.5 + 0.5) * amp * 0.7;
    const noise = (rand() - 0.5) * amp * (jagged ? 0.45 : 0.18);
    pts.push([x, baseY - big - noise]);
  }
  let d;
  if (smooth) {
    d = `M${pts[0][0]},${pts[0][1].toFixed(1)}`;
    for (let i = 1; i < pts.length; i++) {
      const [px, py] = pts[i - 1];
      const [x, y] = pts[i];
      d += ` Q${px.toFixed(1)},${py.toFixed(1)} ${((px + x) / 2).toFixed(1)},${((py + y) / 2).toFixed(1)}`;
    }
    d += ` L${w},${pts[pts.length - 1][1].toFixed(1)}`;
  } else {
    d = pts.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
  }
  return { d: `${d} L${w},${h} L0,${h} Z`, pts };
}

/** Snežne kape: mali poligoni na vrhovima koji su iznad praga. */
function snowCaps(pts, threshold, color) {
  return pts
    .slice(1, -1)
    .map(([x, y], i) => {
      const prev = pts[i];
      const next = pts[i + 2];
      if (y > threshold || y > prev[1] || y > next[1]) return "";
      const dl = 0.35;
      const lx = x + (prev[0] - x) * dl;
      const ly = y + (prev[1] - y) * dl;
      const rx = x + (next[0] - x) * dl;
      const ry = y + (next[1] - y) * dl;
      const my = Math.max(ly, ry) + 6;
      return `<path d="M${lx},${ly} L${x},${y} L${rx},${ry} L${(x + rx) / 2},${my} L${(x + lx) / 2},${my - 4} Z" fill="${color}" opacity="0.85"/>`;
    })
    .join("");
}

function scene(slug, variant, w, h) {
  const p = palettes[slug];
  const rand = rng(hash(`${slug}-${variant}`));
  const id = `${slug}-${variant}`;
  const horizon = h * (0.45 + rand() * 0.12);
  const sunX = w * (0.2 + rand() * 0.6);
  const sunY = horizon - h * (0.08 + rand() * 0.18);
  const sunR = Math.min(w, h) * (0.05 + rand() * 0.04);

  let stars = "";
  if (p.stars) {
    for (let i = 0; i < 90; i++) {
      stars += `<circle cx="${(rand() * w).toFixed(1)}" cy="${(rand() * horizon * 0.6).toFixed(1)}" r="${(rand() * 1.6 + 0.3).toFixed(2)}" fill="#fff" opacity="${(rand() * 0.6 + 0.2).toFixed(2)}"/>`;
    }
  }

  const layers = p.layers
    .map((color, i) => {
      const n = p.layers.length;
      const baseY = horizon + (i / n) * (h - horizon) * 0.85;
      const amp = Math.min(h, w * 1.1) * (0.3 - i * 0.045) * (0.8 + rand() * 0.4);
      const spacing = 170 - i * 22;
      const { d, pts } = ridge(rand, w, h, baseY, amp, spacing, i < 3 && !p.smooth, p.smooth);
      const caps = p.snow && i < 2 && !p.smooth ? snowCaps(pts, baseY - amp * 0.25, p.snow) : "";
      const mist = i < n - 1 ? `<rect x="0" y="${(baseY - amp * 0.1).toFixed(0)}" width="${w}" height="${(h * 0.12).toFixed(0)}" fill="url(#mist-${id})" opacity="0.5"/>` : "";
      return `<path d="${d}" fill="${color}"/>${caps}${mist}`;
    })
    .join("");

  const water = p.water
    ? `<rect x="0" y="${(h * 0.82).toFixed(0)}" width="${w}" height="${(h * 0.18).toFixed(0)}" fill="${p.water}" opacity="0.9"/>
       <rect x="${(sunX - sunR).toFixed(0)}" y="${(h * 0.82).toFixed(0)}" width="${(sunR * 2).toFixed(0)}" height="${(h * 0.18).toFixed(0)}" fill="${p.sun}" opacity="0.18"/>`
    : "";

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
  <defs>
    <linearGradient id="sky-${id}" x1="0" y1="0" x2="0" y2="1">
      ${p.sky.map((c, i) => `<stop offset="${(i / (p.sky.length - 1)) * 0.75}" stop-color="${c}"/>`).join("")}
    </linearGradient>
    <radialGradient id="glow-${id}" cx="${sunX / w}" cy="${sunY / h}" r="0.5">
      <stop offset="0" stop-color="${p.sun}" stop-opacity="0.55"/>
      <stop offset="1" stop-color="${p.sun}" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="mist-${id}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#ffffff" stop-opacity="0"/>
      <stop offset="0.5" stop-color="#ffffff" stop-opacity="0.35"/>
      <stop offset="1" stop-color="#ffffff" stop-opacity="0"/>
    </linearGradient>
    <linearGradient id="shade-${id}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#000" stop-opacity="0.15"/>
      <stop offset="0.4" stop-color="#000" stop-opacity="0"/>
      <stop offset="0.75" stop-color="#000" stop-opacity="0.05"/>
      <stop offset="1" stop-color="#000" stop-opacity="0.55"/>
    </linearGradient>
  </defs>
  <rect width="${w}" height="${h}" fill="url(#sky-${id})"/>
  ${stars}
  <rect width="${w}" height="${h}" fill="url(#glow-${id})"/>
  <circle cx="${sunX.toFixed(1)}" cy="${sunY.toFixed(1)}" r="${sunR.toFixed(1)}" fill="${p.sun}" opacity="0.9"/>
  ${layers}
  ${water}
  <rect width="${w}" height="${h}" fill="url(#shade-${id})"/>
</svg>`;
}

async function render(svg, out) {
  await sharp(Buffer.from(svg))
    .blur(0.6)
    .modulate({ saturation: 0.92 })
    // malo zrna da liči na fotografiju
    .jpeg({ quality: 82, mozjpeg: true, chromaSubsampling: "4:2:0" })
    .toFile(out);
}

/**
 * Slike dana (`dan-N.jpg`) i sličice videa (`video-N.jpg`) za materijale, 1600x900 (16:9 kao plejer).
 * Brojevi moraju da prate seed (`src/lib/db/seed-materials.ts`: `TripDay.imageUrl`, `TripVideo.posterUrl`).
 */
const materials = {
  "rosa-khutor": { days: 8, videos: 3 },
  "stara-planina": { days: 4, videos: 2 },
};

const args = process.argv.slice(2);
const materialsMode = args.includes("--materials");
const only = args.filter((a) => !a.startsWith("--"));

if (materialsMode) {
  for (const [slug, { days, videos }] of Object.entries(materials).filter(([s]) => only.length === 0 || only.includes(s))) {
    const dir = path.join(root, "public", "images", "trips", slug);
    await mkdir(dir, { recursive: true });
    for (let n = 1; n <= days; n++) await render(scene(slug, `dan-${n}`, 1600, 900), path.join(dir, `dan-${n}.jpg`));
    for (let n = 1; n <= videos; n++) await render(scene(slug, `video-${n}`, 1600, 900), path.join(dir, `video-${n}.jpg`));
    console.log(`✓ ${slug}: ${days} dana, ${videos} videa`);
  }
} else {
  for (const slug of Object.keys(palettes).filter((s) => only.length === 0 || only.includes(s))) {
    const dir = path.join(root, "public", "images", "trips", slug);
    await mkdir(dir, { recursive: true });
    await render(scene(slug, "cover", 1200, 1600), path.join(dir, "cover.jpg"));
    for (const n of [1, 2, 3]) {
      await render(scene(slug, `g${n}`, 1600, 1000), path.join(dir, `gallery-${n}.jpg`));
    }
    console.log(`✓ ${slug}`);
  }
}

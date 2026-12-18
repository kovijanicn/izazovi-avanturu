// Uvoz pravih fotografija i najave za jedno putovanje (vidi docs/media.md).
//
//   node scripts/import-media.mjs [folder] [--slug <slug>] [--dry-run]
//
// Podrazumevani folder je media-inbox/offroad-bih (nije u git-u); slug je ime foldera.
// Očekivana imena u folderu (velika/mala slova i ekstenzija nebitni, slike: jpg/jpeg/png/webp/tif/heic):
//   cover.*                       → public/images/trips/<slug>/cover.jpg        (kartica, hero, OG slika)
//   gallery-1.* … gallery-N.*     → public/images/trips/<slug>/gallery-N.jpg    (galerija; može i folder gallery/)
//   dan-1.*, dan-2.* …            → public/images/trips/<slug>/dan-N.jpg        (slika dana, TripDay.imageUrl;
//                                   kupcu ide samo kroz potpisani proxy /api/assets)
//   video-1.* …                   → public/images/trips/<slug>/video-N.jpg      (sličica videa, TripVideo.posterUrl)
//   modul-00.* … modul-06.*       → public/images/trips/<slug>/modul-NN.jpg     (sličica modula, TripModule.posterUrl;
//                                   kupcu potpisana, osim besplatnog modula)
//   trailer-loop-720.mp4          → public/video/<slug>/trailer-loop-720.mp4    (tiha petlja u hero-u)
//   trailer-1080.mp4              → public/video/<slug>/trailer-1080.mp4        (cela najava sa zvukom)
//   trailer-vertical-1080.mp4     → public/video/<slug>/trailer-vertical-1080.mp4 (9:16, telefon)
//   trailer-poster.*              → public/video/<slug>/trailer-poster.jpg
// Slike: najduža strana najviše 2400 px, mozjpeg q82, bez metapodataka (EXIF/GPS), orijentacija primenjena.
// Video se kopira kakav jeste (pripremi ga ffmpeg-om, vidi docs/media.md).
import sharp from "sharp";
import { copyFile, mkdir, readdir, stat } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

const IMAGE_EXT = new Set([".jpg", ".jpeg", ".png", ".webp", ".tif", ".tiff", ".heic", ".heif", ".avif"]);
const MAX_SIDE = 2400;
const JPEG = { quality: 82, mozjpeg: true };
const VIDEOS = ["trailer-loop-720.mp4", "trailer-1080.mp4", "trailer-vertical-1080.mp4"];
/** Iznad ovoga (ukupno video) bolje je najavu staviti na CDN (Bunny Stream), vidi docs/media.md. */
const VIDEO_BUDGET_MB = 25;

function parseArgs(argv) {
  const opts = { dir: null, slug: null, dryRun: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--dry-run" || a === "-n") opts.dryRun = true;
    else if (a === "--slug") opts.slug = argv[++i];
    else if (a === "--help" || a === "-h") opts.help = true;
    else if (!a.startsWith("-") && !opts.dir) opts.dir = a;
    else throw new Error(`Nepoznat argument: ${a}`);
  }
  opts.dir = path.resolve(root, opts.dir ?? "media-inbox/offroad-bih");
  opts.slug = opts.slug ?? path.basename(opts.dir);
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(opts.slug)) throw new Error(`Neispravan slug: ${opts.slug} (dodaj --slug)`);
  return opts;
}

const mb = (bytes) => `${(bytes / 1024 / 1024).toFixed(1)} MB`;
const rel = (p) => {
  const r = path.relative(root, p);
  return r.startsWith("..") ? p : r;
};

/** Svi fajlovi u folderu i u podfolderu gallery/ (bez skrivenih). */
async function listFiles(dir) {
  const out = [];
  for (const e of await readdir(dir, { withFileTypes: true })) {
    if (e.name.startsWith(".")) continue;
    const full = path.join(dir, e.name);
    if (e.isFile()) out.push({ full, name: e.name, sub: null });
    else if (e.isDirectory() && e.name.toLowerCase() === "gallery") {
      const inner = (await readdir(full, { withFileTypes: true })).filter((x) => x.isFile() && !x.name.startsWith("."));
      inner.sort((a, b) => a.name.localeCompare(b.name, "en", { numeric: true }));
      for (const x of inner) out.push({ full: path.join(full, x.name), name: x.name, sub: "gallery" });
    }
  }
  return out;
}

/** Odredište za jedan ulazni fajl, ili `null` (preskače se). */
function classify(file, slug, galleryIndex) {
  const ext = path.extname(file.name).toLowerCase();
  const base = path.basename(file.name, path.extname(file.name)).toLowerCase();
  const images = path.join(root, "public/images/trips", slug);
  const video = path.join(root, "public/video", slug);
  const isImage = IMAGE_EXT.has(ext);

  if (file.sub === "gallery" && isImage) return { kind: "image", key: `gallery-${galleryIndex()}`, dest: null, images };
  if (isImage && base === "cover") return { kind: "image", key: "cover", dest: path.join(images, "cover.jpg") };
  if (isImage && /^gallery-\d+$/.test(base)) return { kind: "image", key: base, dest: path.join(images, `${base}.jpg`) };
  if (isImage && /^dan-\d+$/.test(base)) return { kind: "image", key: base, dest: path.join(images, `${base}.jpg`) };
  if (isImage && /^modul-\d{2}$/.test(base)) return { kind: "image", key: base, dest: path.join(images, `${base}.jpg`) };
  if (isImage && /^video-\d+$/.test(base)) return { kind: "image", key: base, dest: path.join(images, `${base}.jpg`) };
  if (isImage && base === "trailer-poster") return { kind: "image", key: base, dest: path.join(video, "trailer-poster.jpg") };
  const lower = file.name.toLowerCase();
  if (VIDEOS.includes(lower)) return { kind: "video", key: lower, dest: path.join(video, lower) };
  return null;
}

async function processImage(src, dest, dryRun) {
  const img = sharp(src, { failOn: "none" }).rotate(); // primeni EXIF orijentaciju; metapodaci se ne kopiraju
  const meta = await img.metadata();
  const longest = Math.max(meta.width ?? 0, meta.height ?? 0);
  const resized = longest > MAX_SIDE ? img.resize({ width: MAX_SIDE, height: MAX_SIDE, fit: "inside", withoutEnlargement: true }) : img;
  if (dryRun) return { w: meta.width, h: meta.height, bytes: null };
  await mkdir(path.dirname(dest), { recursive: true });
  const info = await resized.flatten({ background: "#000000" }).jpeg(JPEG).toFile(dest);
  return { w: info.width, h: info.height, bytes: info.size };
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help) {
    console.log("node scripts/import-media.mjs [folder] [--slug <slug>] [--dry-run]   (vidi docs/media.md)");
    return;
  }
  if (!existsSync(opts.dir)) {
    console.error(`Folder ne postoji: ${rel(opts.dir) || opts.dir}`);
    console.error("Stavi fajlove u media-inbox/<slug>/ (vidi docs/media.md) ili prosledi putanju do foldera.");
    process.exit(1);
  }
  console.log(`Uvoz za „${opts.slug}" iz ${rel(opts.dir) || opts.dir}${opts.dryRun ? " (probno, ništa se ne upisuje)" : ""}\n`);

  const files = await listFiles(opts.dir);
  // gallery-N iz imena imaju prednost; slike iz podfoldera gallery/ dobijaju sledeće slobodne brojeve.
  const taken = new Set(
    files.filter((f) => !f.sub).map((f) => path.basename(f.name, path.extname(f.name)).toLowerCase()).filter((b) => /^gallery-\d+$/.test(b)),
  );
  let next = 1;
  const galleryIndex = () => {
    while (taken.has(`gallery-${next}`)) next++;
    taken.add(`gallery-${next}`);
    return next;
  };

  const done = new Map();
  const skipped = [];
  let videoBytes = 0;
  for (const f of files) {
    const c = classify(f, opts.slug, galleryIndex);
    if (!c) {
      skipped.push(f.sub ? `${f.sub}/${f.name}` : f.name);
      continue;
    }
    if (!c.dest) c.dest = path.join(c.images, `${c.key}.jpg`);
    if (done.has(c.key)) {
      skipped.push(`${f.name} (duplikat za ${c.key})`);
      continue;
    }
    try {
      if (c.kind === "image") {
        const r = await processImage(f.full, c.dest, opts.dryRun);
        const size = r.bytes === null ? "" : `, ${mb(r.bytes)}`;
        console.log(`  slika  ${f.sub ? `${f.sub}/` : ""}${f.name} → ${rel(c.dest)} (${r.w}×${r.h}${size})`);
      } else {
        const { size } = await stat(f.full);
        videoBytes += size;
        if (!opts.dryRun) {
          await mkdir(path.dirname(c.dest), { recursive: true });
          await copyFile(f.full, c.dest);
        }
        console.log(`  video  ${f.name} → ${rel(c.dest)} (${mb(size)})`);
      }
      done.set(c.key, c.dest);
    } catch (e) {
      console.error(`  GREŠKA ${f.name}: ${e.message}`);
      process.exitCode = 1;
    }
  }

  if (skipped.length) console.log(`\nPreskočeno (nepoznato ime): ${skipped.join(", ")}`);

  // Šta fali: gleda i ono što je već u public/ od ranije.
  const exists = (key, dest) => done.has(key) || existsSync(dest);
  const img = (n) => path.join(root, "public/images/trips", opts.slug, n);
  const vid = (n) => path.join(root, "public/video", opts.slug, n);
  const expected = [
    ["cover", img("cover.jpg")],
    ...[1, 2, 3, 4, 5, 6].map((n) => [`gallery-${n}`, img(`gallery-${n}.jpg`)]),
    ["dan-1", img("dan-1.jpg")],
    ["dan-2", img("dan-2.jpg")],
    ["trailer-poster", vid("trailer-poster.jpg")],
    ...VIDEOS.map((v) => [v, vid(v)]),
  ];
  const missing = expected.filter(([k, d]) => !exists(k, d)).map(([k]) => k);
  console.log(missing.length ? `\nNedostaje: ${missing.join(", ")}` : "\nSvi očekivani fajlovi su na mestu.");

  if (videoBytes > VIDEO_BUDGET_MB * 1024 * 1024) {
    console.log(`\nPažnja: video ukupno ${mb(videoBytes)} (> ${VIDEO_BUDGET_MB} MB). Razmisli o Bunny Stream-u (docs/media.md).`);
  }

  // Sledeći koraci (podaci se ne menjaju automatski).
  const galleryCount = [...Array(50).keys()].map((i) => i + 1).filter((n) => exists(`gallery-${n}`, img(`gallery-${n}.jpg`))).length;
  const trailerReady = exists("trailer-1080.mp4", vid("trailer-1080.mp4")) && exists("trailer-poster", vid("trailer-poster.jpg"));
  console.log("\nSledeći koraci:");
  if (trailerReady) {
    console.log(`  - Najava: u src/lib/db/seed-data.ts zameni \`OFFROAD_TRAILER = null\` blokom iz komentara iznad`);
    console.log(`    (loopSrc/verticalSrc ostavi null ako tih fajlova nema), ili je upiši u adminu (polje trailer).`);
  } else {
    console.log("  - Najava se ne uključuje dok nema bar trailer-1080.mp4 i trailer-poster.");
  }
  if (galleryCount && galleryCount !== 3) {
    console.log(`  - Galerija ima ${galleryCount} slika: u seed-data.ts za ${opts.slug} postavi gallery na gallery-1..${galleryCount}.jpg.`);
  }
  const days = [...done.keys()].filter((k) => /^dan-\d+$/.test(k));
  const mods = [...done.keys()].filter((k) => /^modul-\d{2}$/.test(k));
  if (mods.length) {
    console.log(`  - Sličice modula (${mods.join(", ")}): u seed-materials.ts modulima dodaj posterUrl: "/images/trips/${opts.slug}/modul-NN.jpg".`);
  }
  if (days.length) {
    console.log(`  - Slike dana (${days.join(", ")}): u seed-materials.ts dodaj imageUrl: "/images/trips/${opts.slug}/dan-N.jpg" tim danima.`);
  }
  console.log("  - Regeneriši seed.sql: node --experimental-strip-types supabase/generate-seed.mjs");
}

main().catch((e) => {
  console.error(e.message);
  process.exit(1);
});

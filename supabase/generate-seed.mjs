// Generiše supabase/seed.sql iz TypeScript seed podataka (jedan izvor istine).
// Pokretanje (Node 22.6+): node --experimental-strip-types supabase/generate-seed.mjs
// (test src/lib/db/seed-sql.test.ts pada ako seed.sql nije regenerisan posle izmene seed podataka)
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { seedTrips } from "../src/lib/db/seed-data.ts";
import { seedMaterials } from "../src/lib/db/seed-materials.ts";
import { seedDiscounts } from "../src/lib/db/seed-discounts.ts";

const q = (v) => {
  if (v === null || v === undefined) return "null";
  if (typeof v === "number") return String(v);
  if (typeof v === "boolean") return v ? "true" : "false";
  return `'${String(v).replaceAll("'", "''")}'`;
};
const arr = (a) => `array[${a.map(q).join(", ")}]::text[]`;
const json = (v) => `${q(JSON.stringify(v))}::jsonb`;
const ts = (v) => (v ? `${q(v)}::timestamptz` : "null");

/** Ceo seed.sql kao string (koristi ga i test da proveri da je fajl usklađen). */
export function generateSeedSql() {
const out = [];
out.push(`-- Seed podaci. GENERISANO iz src/lib/db/seed-data.ts, seed-materials.ts i seed-discounts.ts.
-- Ne menjaj ručno: izmeni TS fajlove pa pokreni
--   node --experimental-strip-types supabase/generate-seed.mjs
-- Pokretanje: supabase db reset (lokalno) ili SQL Editor u Supabase-u (vidi supabase/README.md).
-- Materijali za rosa-khutor i stara-planina su PRIMER SADRŽAJA (materials_example = true).
-- offroad-bih je pravi sadržaj (moduli + preuzimanja); PDF-ove posebno postaviti u bucket materials
-- (putanje iz trip_downloads.storage_path, lokalne kopije u content/materials/).
`);

// ───────────── trips ─────────────
const mats = new Map(seedMaterials.map((m) => [m.tripId, m]));
out.push(`insert into public.trips (
  id, slug, title, region, country, date_label, cover_image, gallery,
  summary, description_md, includes, agency_price_cents, diy_budget_cents, price_cents,
  sale_price_cents, sale_ends_at, currency, stats, youtube_url, sort_order, published,
  preview_day, maps_url, pdf_path, materials_example, facts, coming_soon_md, trailer
) values`);
out.push(
  seedTrips
    .map((t) => {
      const m = mats.get(t.id);
      return `  (${[
        q(t.id), q(t.slug), q(t.title), q(t.region), q(t.country), q(t.dateLabel), q(t.coverImage), arr(t.gallery),
        q(t.summary), q(t.descriptionMd), arr(t.includes), q(t.agencyPriceCents), q(t.diyBudgetCents), q(t.priceCents),
        q(t.salePriceCents), ts(t.saleEndsAt), q(t.currency), json(t.stats), q(t.youtubeUrl), q(t.sortOrder), "true",
        q(m?.previewDay ?? null), q(m?.mapsUrl ?? null), q(m?.pdfPath ?? null), q(m?.isExample ?? false),
        json(m?.facts ?? []), q(m?.comingSoonMd ?? null), t.trailer ? json(t.trailer) : "null",
      ].join(",\n    ")})`;
    })
    .join(",\n"),
);
out.push(`on conflict (slug) do update set
  title = excluded.title, region = excluded.region, country = excluded.country,
  date_label = excluded.date_label, cover_image = excluded.cover_image, gallery = excluded.gallery,
  summary = excluded.summary, description_md = excluded.description_md, includes = excluded.includes,
  agency_price_cents = excluded.agency_price_cents, diy_budget_cents = excluded.diy_budget_cents,
  price_cents = excluded.price_cents, sale_price_cents = excluded.sale_price_cents,
  sale_ends_at = excluded.sale_ends_at, stats = excluded.stats, youtube_url = excluded.youtube_url,
  sort_order = excluded.sort_order, published = excluded.published,
  preview_day = excluded.preview_day, maps_url = excluded.maps_url, pdf_path = excluded.pdf_path,
  materials_example = excluded.materials_example, facts = excluded.facts, coming_soon_md = excluded.coming_soon_md,
  trailer = excluded.trailer;
`);

// ───────────── materijali ─────────────
const tables = ["trip_days", "trip_places", "trip_videos", "trip_budget_items", "trip_packing_items", "trip_modules", "trip_downloads"];
const ids = seedMaterials.map((m) => q(m.tripId)).join(", ");
for (const t of tables) out.push(`delete from public.${t} where trip_id in (${ids});`);
out.push("");

function insert(table, cols, rows) {
  if (rows.length === 0) return;
  out.push(`insert into public.${table} (${cols.join(", ")}) values\n${rows.map((r) => `  (${r.join(", ")})`).join(",\n")};\n`);
}

for (const m of seedMaterials) {
  out.push(`-- ${m.slug}`);
  insert(
    "trip_days",
    ["id", "trip_id", "day_number", "title", "route_from", "route_to", "transport", "description_md", "cost_cents", "cost_note", "distance_km", "duration_min", "tips_md", "image_url"],
    m.days.map((d) => [q(d.id), q(m.tripId), q(d.dayNumber), q(d.title), q(d.routeFrom), q(d.routeTo), arr(d.transport), q(d.descriptionMd), q(d.costCents), q(d.costNote), q(d.distanceKm), q(d.durationMin), q(d.tipsMd), q(d.imageUrl)]),
  );
  insert(
    "trip_places",
    ["id", "trip_id", "day_number", "name", "kind", "lat", "lng", "google_maps_url", "note", "sort_order"],
    m.places.map((p, i) => [q(p.id), q(m.tripId), q(p.dayNumber), q(p.name), q(p.kind), q(p.lat), q(p.lng), q(p.googleMapsUrl), q(p.note), q(i)]),
  );
  insert(
    "trip_videos",
    ["id", "trip_id", "day_number", "title", "provider", "video_id", "duration_sec", "chapters", "poster_url", "sort_order"],
    m.videos.map((v, i) => [q(v.id), q(m.tripId), q(v.dayNumber), q(v.title), q(v.provider), q(v.videoId), q(v.durationSec), json(v.chapters), q(v.posterUrl), q(i)]),
  );
  insert(
    "trip_budget_items",
    ["id", "trip_id", "day_number", "category", "label", "amount_cents", "note", "sort_order"],
    m.budget.map((b, i) => [q(b.id), q(m.tripId), q(b.dayNumber), q(b.category), q(b.label), q(b.amountCents), q(b.note), q(i)]),
  );
  insert(
    "trip_packing_items",
    ["id", "trip_id", "category", "label", "essential", "note", "sort_order"],
    m.packing.map((p, i) => [q(p.id), q(m.tripId), q(p.category), q(p.label), q(p.essential), q(p.note), q(i)]),
  );
  insert(
    "trip_modules",
    ["trip_id", "module_key", "number", "label", "title", "description_md", "group_key", "video_provider", "video_id", "video_duration_sec", "attachment_id", "links", "free_preview", "day_number", "sort_order", "poster_url"],
    m.modules.map((x) => [
      q(m.tripId), q(x.id), q(x.number), q(x.label), q(x.title), q(x.descriptionMd), q(x.group),
      q(x.video?.provider ?? null), q(x.video?.videoId ?? null), q(x.video?.durationSec ?? null),
      q(x.attachmentId), json(x.links), q(x.freePreview), q(x.dayNumber), q(x.sortOrder), q(x.posterUrl ?? null),
    ]),
  );
  insert(
    "trip_downloads",
    ["trip_id", "file_key", "title", "file_name", "storage_path", "size_bytes", "sort_order"],
    m.downloads.map((d, i) => [q(m.tripId), q(d.id), q(d.title), q(d.fileName), q(d.storagePath), q(d.sizeBytes), q(i)]),
  );
}

// ───────────── kodovi za popust ─────────────
if (seedDiscounts.length) {
  out.push(`insert into public.discount_codes (code, percent_off, amount_off_cents, trip_id, starts_at, ends_at, max_redemptions, active, note) values
${seedDiscounts
  .map((d) => `  (${[q(d.code), q(d.percentOff), q(d.amountOffCents), q(d.tripId), ts(d.startsAt), ts(d.endsAt), q(d.maxRedemptions), q(d.active), q(d.note)].join(", ")})`)
  .join(",\n")}
on conflict (code) do update set
  percent_off = excluded.percent_off, amount_off_cents = excluded.amount_off_cents, trip_id = excluded.trip_id,
  starts_at = excluded.starts_at, ends_at = excluded.ends_at, max_redemptions = excluded.max_redemptions,
  active = excluded.active, note = excluded.note;
`);
}

  return out.join("\n");
}

const target = fileURLToPath(new URL("./seed.sql", import.meta.url));
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  writeFileSync(target, generateSeedSql());
  console.log(`seed.sql: ${seedTrips.length} putovanja, ${seedMaterials.length} sa materijalima, ${seedDiscounts.length} kodova`);
}

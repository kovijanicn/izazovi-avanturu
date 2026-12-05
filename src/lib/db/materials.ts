import type {
  MapBounds,
  Purchase,
  TripDayContent,
  TripMaterialsOverview,
  TripVideo,
  MaterialsCounts,
  TripBudgetItem,
  TripDay,
  TripMaterials,
  TripMaterialsPreview,
  TripPackingItem,
  TripPlace,
} from "@/types";
import { hasSupabase } from "@/lib/env";
import { createAdminClient, createClient, createPublicClient } from "@/lib/supabase/server";
import { getAccessPurchase, hasAccess } from "./purchases";
import { fingerprintMarkdown } from "@/lib/protection/fingerprint";
import { signAssetUrl } from "@/lib/protection/signed-assets";
import { protectionConfig } from "@/lib/protection/config";
import { protectionStore } from "@/lib/protection/store";
import { demoStore } from "./demo-store";
import type { SeedMaterials } from "./seed-materials";

/**
 * Materijali posle kupovine.
 * - Bez Supabase-a: demo skladište (seed u memoriji).
 * - Supabase: puni materijali preko service role (posle provere pristupa) ili sesije (RLS);
 *   javni pregled preko anon klijenta (RLS dozvoljava samo besplatni dan) + `trip_materials_counts`.
 */

export type MaterialsResult =
  | { status: "ok"; materials: TripMaterials }
  | { status: "not_found" }
  | { status: "forbidden" };

// ───────────────────────── pomoćne ─────────────────────────

export function computeBounds(places: Pick<TripPlace, "lat" | "lng">[]): MapBounds | null {
  if (places.length === 0) return null;
  const lats = places.map((p) => p.lat);
  const lngs = places.map((p) => p.lng);
  return { north: Math.max(...lats), south: Math.min(...lats), east: Math.max(...lngs), west: Math.min(...lngs) };
}

export function computeCounts(m: Pick<SeedMaterials, "days" | "places" | "videos" | "budget" | "packing">): MaterialsCounts {
  return {
    days: m.days.length,
    places: m.places.length,
    videos: m.videos.length,
    videoMinutes: Math.round(m.videos.reduce((s, v) => s + v.durationSec, 0) / 60),
    budgetItems: m.budget.length,
    packingItems: m.packing.length,
  };
}

const EMPTY_COUNTS: MaterialsCounts = { days: 0, places: 0, videos: 0, videoMinutes: 0, budgetItems: 0, packingItems: 0 };

interface TripHead {
  id: string;
  slug: string;
  title: string;
  previewDay: number | null;
  mapsUrl: string | null;
  pdfPath: string | null;
  isExample: boolean;
}

function assemble(head: TripHead, parts: Omit<SeedMaterials, "tripId" | "slug" | "isExample" | "previewDay" | "mapsUrl" | "pdfPath">, pdfUrl: string | null): TripMaterials {
  const days = [...parts.days].sort((a, b) => a.dayNumber - b.dayNumber);
  return {
    tripId: head.id,
    slug: head.slug,
    title: head.title,
    isExample: head.isExample,
    previewDay: head.previewDay,
    mapsUrl: head.mapsUrl,
    pdfUrl,
    days,
    places: parts.places,
    videos: parts.videos,
    budget: parts.budget,
    budgetTotalCents: parts.budget.reduce((s, b) => s + b.amountCents, 0),
    packing: parts.packing,
    counts: computeCounts(parts),
    bounds: computeBounds(parts.places),
  };
}

function previewFrom(head: TripHead, days: TripDay[], places: TripPlace[], counts: MaterialsCounts, bounds: MapBounds | null): TripMaterialsPreview {
  const day = head.previewDay === null ? null : (days.find((d) => d.dayNumber === head.previewDay) ?? null);
  return {
    slug: head.slug,
    isExample: head.isExample,
    previewDay: day ? head.previewDay : null,
    day,
    dayPlaces: day ? places.filter((p) => p.dayNumber === day.dayNumber) : [],
    counts,
    bounds,
  };
}

// ───────────────────────── demo ─────────────────────────

function demoHead(slug: string): { head: TripHead; m: SeedMaterials | null } | null {
  const trip = demoStore().trips.find((t) => t.slug === slug && t.published);
  if (!trip) return null;
  const m = demoStore().materials.find((x) => x.tripId === trip.id) ?? null;
  return {
    head: {
      id: trip.id,
      slug: trip.slug,
      title: trip.title,
      previewDay: m?.previewDay ?? null,
      mapsUrl: m?.mapsUrl ?? null,
      pdfPath: m?.pdfPath ?? null,
      isExample: m?.isExample ?? false,
    },
    m,
  };
}

const EMPTY_PARTS = { days: [], places: [], videos: [], budget: [], packing: [] };

// ───────────────────────── Supabase ─────────────────────────

interface HeadRow {
  id: string;
  slug: string;
  title: string;
  preview_day: number | null;
  maps_url: string | null;
  pdf_path: string | null;
  materials_example: boolean;
}
const HEAD_COLUMNS = "id, slug, title, preview_day, maps_url, pdf_path, materials_example";
const toHead = (r: HeadRow): TripHead => ({
  id: r.id,
  slug: r.slug,
  title: r.title,
  previewDay: r.preview_day,
  mapsUrl: r.maps_url,
  pdfPath: r.pdf_path,
  isExample: r.materials_example,
});

/* eslint-disable @typescript-eslint/no-explicit-any */
export const rowToDay = (r: any): TripDay => ({
  id: r.id,
  dayNumber: r.day_number,
  title: r.title,
  routeFrom: r.route_from,
  routeTo: r.route_to,
  transport: r.transport ?? [],
  descriptionMd: r.description_md,
  costCents: r.cost_cents,
  costNote: r.cost_note,
  distanceKm: r.distance_km === null ? null : Number(r.distance_km),
  durationMin: r.duration_min ?? null,
  tipsMd: r.tips_md ?? null,
});
export const rowToPlace = (r: any): TripPlace => ({
  id: r.id,
  name: r.name,
  kind: r.kind,
  lat: r.lat,
  lng: r.lng,
  googleMapsUrl: r.google_maps_url,
  dayNumber: r.day_number,
  note: r.note,
});
export const rowToVideo = (r: any): TripVideo => ({
  id: r.id,
  title: r.title,
  provider: r.provider,
  videoId: r.video_id,
  durationSec: r.duration_sec,
  chapters: r.chapters ?? [],
  dayNumber: r.day_number,
});
export const rowToBudget = (r: any): TripBudgetItem => ({
  id: r.id,
  category: r.category,
  label: r.label,
  amountCents: r.amount_cents,
  dayNumber: r.day_number,
  note: r.note,
});
export const rowToPacking = (r: any): TripPackingItem => ({
  id: r.id,
  category: r.category,
  label: r.label,
  essential: r.essential,
  note: r.note,
});
/* eslint-enable @typescript-eslint/no-explicit-any */

type Db = NonNullable<ReturnType<typeof createPublicClient>>;

async function fetchHead(db: Db, slug: string): Promise<TripHead | null> {
  const { data, error } = await db.from("trips").select(HEAD_COLUMNS).eq("slug", slug).eq("published", true).maybeSingle();
  if (error) throw new Error(`materials head: ${error.message}`);
  return data ? toHead(data as HeadRow) : null;
}

async function fetchParts(db: Db, tripId: string) {
  const q = (table: string, order: string) => db.from(table).select("*").eq("trip_id", tripId).order(order, { ascending: true });
  const [days, places, videos, budget, packing] = await Promise.all([
    q("trip_days", "day_number"),
    q("trip_places", "sort_order"),
    q("trip_videos", "sort_order"),
    q("trip_budget_items", "sort_order"),
    q("trip_packing_items", "sort_order"),
  ]);
  for (const r of [days, places, videos, budget, packing]) if (r.error) throw new Error(`materials: ${r.error.message}`);
  return {
    days: (days.data ?? []).map(rowToDay),
    places: (places.data ?? []).map(rowToPlace),
    videos: (videos.data ?? []).map(rowToVideo),
    budget: (budget.data ?? []).map(rowToBudget),
    packing: (packing.data ?? []).map(rowToPacking),
  };
}

async function signedPdfUrl(path: string | null): Promise<string | null> {
  const admin = createAdminClient();
  if (!path || !admin) return null;
  const { data, error } = await admin.storage.from("materials").createSignedUrl(path, 60 * 60);
  return error ? null : data.signedUrl;
}

// ───────────────────────── API ─────────────────────────

/** Puni materijali BEZ provere pristupa (admin / interno). `null` = nema objavljenog putovanja. */
export async function getTripMaterials(slug: string): Promise<TripMaterials | null> {
  if (!hasSupabase) {
    const found = demoHead(slug);
    if (!found) return null;
    return assemble(found.head, found.m ?? EMPTY_PARTS, null);
  }
  const db = createAdminClient() ?? (await createClient());
  if (!db) return null;
  const head = await fetchHead(db, slug);
  if (!head) return null;
  return assemble(head, await fetchParts(db, head.id), await signedPdfUrl(head.pdfPath));
}

/** Materijali za korisnika: `forbidden` bez aktivnog pristupa (access_grants / demo kupovina). */
export async function getMaterialsForUser(slug: string, userId: string): Promise<MaterialsResult> {
  if (!hasSupabase) {
    const found = demoHead(slug);
    if (!found) return { status: "not_found" };
    if (!(await hasAccess(userId, found.head.id))) return { status: "forbidden" };
    return { status: "ok", materials: assemble(found.head, found.m ?? EMPTY_PARTS, null) };
  }

  const admin = createAdminClient();
  if (admin) {
    const head = await fetchHead(admin, slug);
    if (!head) return { status: "not_found" };
    if (!(await hasAccess(userId, head.id))) return { status: "forbidden" };
    return { status: "ok", materials: assemble(head, await fetchParts(admin, head.id), await signedPdfUrl(head.pdfPath)) };
  }

  // Bez service role: sesija korisnika + RLS (has_trip_access).
  const db = await createClient();
  if (!db) return { status: "not_found" };
  const head = await fetchHead(db, slug);
  if (!head) return { status: "not_found" };
  const grant = await db.from("access_grants").select("id").eq("trip_id", head.id).eq("user_id", userId).is("revoked_at", null).maybeSingle();
  if (grant.error || !grant.data) return { status: "forbidden" };
  return { status: "ok", materials: assemble(head, await fetchParts(db, head.id), null) };
}

/** Javni pregled: besplatni dan + brojevi + okvir mape. `null` = nema objavljenog putovanja. */
export async function getMaterialsPreview(slug: string): Promise<TripMaterialsPreview | null> {
  if (!hasSupabase) {
    const found = demoHead(slug);
    if (!found) return null;
    const m = found.m;
    if (!m) return previewFrom(found.head, [], [], EMPTY_COUNTS, null);
    return previewFrom(found.head, m.days, m.places, computeCounts(m), computeBounds(m.places));
  }

  const db = createPublicClient();
  if (!db) return null;
  const head = await fetchHead(db, slug);
  if (!head) return null;
  // RLS anon klijentu vraća samo besplatni dan i njegove tačke.
  const [parts, counts] = await Promise.all([
    Promise.all([
      db.from("trip_days").select("*").eq("trip_id", head.id),
      db.from("trip_places").select("*").eq("trip_id", head.id).order("sort_order"),
    ]),
    db.rpc("trip_materials_counts", { p_slug: slug }).maybeSingle(),
  ]);
  const [days, places] = parts;
  if (days.error || places.error) throw new Error(`materials preview: ${(days.error ?? places.error)!.message}`);
  const c = counts.data as {
    days: number; places: number; videos: number; video_seconds: number; budget_items: number; packing_items: number;
    north: number | null; south: number | null; east: number | null; west: number | null;
  } | null;
  const total: MaterialsCounts = c
    ? { days: c.days, places: c.places, videos: c.videos, videoMinutes: Math.round(c.video_seconds / 60), budgetItems: c.budget_items, packingItems: c.packing_items }
    : EMPTY_COUNTS;
  const bounds = c && c.north !== null ? { north: c.north, south: c.south!, east: c.east!, west: c.west! } : null;
  return previewFrom(head, (days.data ?? []).map(rowToDay), (places.data ?? []).map(rowToPlace), total, bounds);
}

// ───────────────────────── dan po dan (B9) ─────────────────────────

type Parts = Omit<SeedMaterials, "tripId" | "slug" | "isExample" | "previewDay" | "mapsUrl" | "pdfPath">;

export type AccessResult =
  | { status: "ok"; head: TripHead; parts: Parts; purchase: Purchase | null }
  | { status: "not_found" }
  | { status: "forbidden" };

/** Putovanje + sadržaj + kupovina koja daje pristup. Zajedničko za pregled, dan, video i PDF. */
export async function loadMaterialsForUser(slug: string, userId: string): Promise<AccessResult> {
  if (!hasSupabase) {
    const found = demoHead(slug);
    if (!found) return { status: "not_found" };
    const purchase = await getAccessPurchase(userId, found.head.id);
    if (!purchase) return { status: "forbidden" };
    return { status: "ok", head: found.head, parts: found.m ?? EMPTY_PARTS, purchase };
  }
  const admin = createAdminClient();
  if (admin) {
    const head = await fetchHead(admin, slug);
    if (!head) return { status: "not_found" };
    const purchase = await getAccessPurchase(userId, head.id);
    if (!purchase) return { status: "forbidden" };
    return { status: "ok", head, parts: await fetchParts(admin, head.id), purchase };
  }
  // Bez service role: sesija + RLS; kupovina nije poznata (bez praćenja korišćenja).
  const db = await createClient();
  if (!db) return { status: "not_found" };
  const head = await fetchHead(db, slug);
  if (!head) return { status: "not_found" };
  const grant = await db.from("access_grants").select("id").eq("trip_id", head.id).eq("user_id", userId).is("revoked_at", null).maybeSingle();
  if (grant.error || !grant.data) return { status: "forbidden" };
  return { status: "ok", head, parts: await fetchParts(db, head.id), purchase: null };
}

export const watermarkText = (email: string) => `Pripremljeno za ${email}`;

const stripVideoId = ({ videoId: _omit, ...rest }: TripVideo) => rest; // eslint-disable-line @typescript-eslint/no-unused-vars

/** Pregled bez teksta dana (`GET /api/materials/[slug]`). */
export async function buildOverview(
  loaded: Extract<AccessResult, { status: "ok" }>,
  user: { id: string; email: string },
): Promise<TripMaterialsOverview> {
  const { head, parts, purchase } = loaded;
  const full = assemble(head, parts, null);
  const max = protectionConfig().pdf.maxDownloads;
  const usage = purchase ? await protectionStore().getUsage(purchase.id).catch(() => null) : null;
  return {
    tripId: full.tripId,
    slug: full.slug,
    title: full.title,
    isExample: full.isExample,
    previewDay: full.previewDay,
    mapsUrl: full.mapsUrl,
    pdf: { available: full.days.length > 0 && purchase !== null, downloadsLeft: Math.max(0, max - (usage?.pdfDownloads ?? 0)), maxDownloads: max },
    days: full.days.map(({ descriptionMd: _d, costNote: _c, tipsMd: _t, ...d }) => ({ ...d, durationMin: d.durationMin ?? null })), // eslint-disable-line @typescript-eslint/no-unused-vars
    places: full.places,
    videos: full.videos.map(stripVideoId),
    budget: full.budget,
    budgetTotalCents: full.budgetTotalCents,
    packing: full.packing,
    counts: full.counts,
    bounds: full.bounds,
    watermark: watermarkText(user.email),
  };
}

/** Jedan dan sa nevidljivim otiskom kupca (`GET /api/materials/[slug]/day/[n]`). `null` = nema tog dana. */
export async function buildDayContent(
  loaded: Extract<AccessResult, { status: "ok" }>,
  user: { id: string; email: string },
  dayNumber: number,
  photo: string | null,
): Promise<TripDayContent | null> {
  const day = loaded.parts.days.find((d) => d.dayNumber === dayNumber);
  if (!day) return null;
  return {
    day: {
      ...day,
      descriptionMd: fingerprintMarkdown(day.descriptionMd, user.id),
      durationMin: day.durationMin ?? null,
      tipsMd: day.tipsMd ? fingerprintMarkdown(day.tipsMd, user.id) : null,
    },
    places: loaded.parts.places.filter((p) => p.dayNumber === dayNumber),
    videos: loaded.parts.videos.filter((v) => v.dayNumber === dayNumber).map(stripVideoId),
    photoUrl: await signAssetUrl(photo),
    watermark: watermarkText(user.email),
  };
}

/** Puni sadržaj za PDF po kupcu (bez otiska: PDF ima vidljiv email i metapodatke). */
export const assembleLoaded = (loaded: Extract<AccessResult, { status: "ok" }>): TripMaterials =>
  assemble(loaded.head, loaded.parts, null);

import { randomUUID } from "node:crypto";
import type { z } from "zod";
import type { AdminMaterials, AdminTrip } from "@/types";
import { hasSupabase } from "@/lib/env";
import { createAdminClient, createPublicClient } from "@/lib/supabase/server";
import type { adminMaterialsSchema, adminTripCreateSchema, adminTripPatchSchema } from "@/lib/validation/admin";
import { demoStore, type StoredTrip } from "./demo-store";
import { rowToBudget, rowToDay, rowToPacking, rowToPlace, rowToVideo } from "./materials";
import { rowToTrip, TRIP_COLUMNS, type TripRow } from "./trips";

/** Podaci za admin API: Supabase (service role) ili demo skladište u memoriji. */

export type AdminTripCreate = z.infer<typeof adminTripCreateSchema>;
export type AdminTripPatch = z.infer<typeof adminTripPatchSchema>;
export type AdminMaterialsInput = z.infer<typeof adminMaterialsSchema>;

export class AdminDataError extends Error {
  constructor(public code: "not_found" | "slug_taken" | "has_purchases" | "read_only") {
    super(code);
    this.name = "AdminDataError";
  }
}

const bySort = (a: AdminTrip, b: AdminTrip) => a.sortOrder - b.sortOrder;

function db() {
  const c = createAdminClient();
  if (!c) throw new AdminDataError("read_only");
  return c;
}

/** Za čitanje bez service role ključa (read-only admin): anon klijent vidi samo objavljeno. */
function readDb() {
  return createAdminClient() ?? createPublicClient()!;
}

const rowToAdminTrip = (r: TripRow): AdminTrip => ({ ...rowToTrip(r), published: r.published });

function toRow(t: Partial<AdminTripCreate>): Record<string, unknown> {
  const map: Record<string, string> = {
    slug: "slug", title: "title", region: "region", country: "country", dateLabel: "date_label",
    coverImage: "cover_image", gallery: "gallery", summary: "summary", descriptionMd: "description_md",
    includes: "includes", agencyPriceCents: "agency_price_cents", diyBudgetCents: "diy_budget_cents",
    priceCents: "price_cents", salePriceCents: "sale_price_cents", saleEndsAt: "sale_ends_at",
    stats: "stats", youtubeUrl: "youtube_url", sortOrder: "sort_order", published: "published", trailer: "trailer",
  };
  const row: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(t)) if (k in map && v !== undefined) row[map[k]] = v;
  return row;
}

const isUniqueViolation = (e: { code?: string } | null) => e?.code === "23505";
const isFkViolation = (e: { code?: string } | null) => e?.code === "23503";

// ───────────────────────── putovanja ─────────────────────────

export async function listAdminTrips(): Promise<AdminTrip[]> {
  if (!hasSupabase) return demoStore().trips.map((t) => structuredClone(t)).sort(bySort);
  const { data, error } = await readDb().from("trips").select(TRIP_COLUMNS).order("sort_order");
  if (error) throw new Error(`admin trips: ${error.message}`);
  return (data as TripRow[]).map(rowToAdminTrip);
}

export async function getAdminTrip(id: string): Promise<AdminTrip | null> {
  if (!hasSupabase) {
    const t = demoStore().trips.find((x) => x.id === id);
    return t ? structuredClone(t) : null;
  }
  const { data, error } = await readDb().from("trips").select(TRIP_COLUMNS).eq("id", id).maybeSingle();
  if (error) {
    if (error.code === "22P02") return null; // nije uuid
    throw new Error(`admin trip: ${error.message}`);
  }
  return data ? rowToAdminTrip(data as TripRow) : null;
}

export async function createAdminTrip(input: AdminTripCreate): Promise<AdminTrip> {
  if (!hasSupabase) {
    const store = demoStore();
    if (store.trips.some((t) => t.slug === input.slug)) throw new AdminDataError("slug_taken");
    const trip: StoredTrip = { ...input, id: randomUUID(), currency: "EUR" };
    store.trips.push(trip);
    return structuredClone(trip);
  }
  const { data, error } = await db().from("trips").insert(toRow(input)).select(TRIP_COLUMNS).single();
  if (isUniqueViolation(error)) throw new AdminDataError("slug_taken");
  if (error) throw new Error(`admin create: ${error.message}`);
  return rowToAdminTrip(data as TripRow);
}

/** Vraća izmenjeno putovanje i stari slug (za revalidaciju). */
export async function updateAdminTrip(id: string, patch: AdminTripPatch): Promise<{ trip: AdminTrip; oldSlug: string }> {
  const current = await getAdminTrip(id);
  if (!current) throw new AdminDataError("not_found");
  const merged = { ...current, ...patch };
  if (merged.salePriceCents !== null && merged.salePriceCents >= merged.priceCents) {
    // Zod proverava samo poslata polja; ovde i kombinaciju sa postojećim.
    throw Object.assign(new Error("akcijska cena mora biti manja od regularne"), { name: "ValidationError" });
  }

  if (!hasSupabase) {
    const store = demoStore();
    if (patch.slug && store.trips.some((t) => t.slug === patch.slug && t.id !== id)) throw new AdminDataError("slug_taken");
    const i = store.trips.findIndex((t) => t.id === id);
    store.trips[i] = { ...store.trips[i], ...patch, id, currency: "EUR" };
    return { trip: structuredClone(store.trips[i]), oldSlug: current.slug };
  }
  const { data, error } = await db().from("trips").update(toRow(patch)).eq("id", id).select(TRIP_COLUMNS).single();
  if (isUniqueViolation(error)) throw new AdminDataError("slug_taken");
  if (error) throw new Error(`admin update: ${error.message}`);
  return { trip: rowToAdminTrip(data as TripRow), oldSlug: current.slug };
}

/** Briše putovanje (i materijale). `has_purchases` ako postoje kupovine. Vraća slug. */
export async function deleteAdminTrip(id: string): Promise<string> {
  const current = await getAdminTrip(id);
  if (!current) throw new AdminDataError("not_found");
  if (!hasSupabase) {
    const store = demoStore();
    store.trips = store.trips.filter((t) => t.id !== id);
    store.materials = store.materials.filter((m) => m.tripId !== id);
    return current.slug;
  }
  const { error } = await db().from("trips").delete().eq("id", id);
  if (isFkViolation(error)) throw new AdminDataError("has_purchases");
  if (error) throw new Error(`admin delete: ${error.message}`);
  return current.slug;
}

// ───────────────────────── materijali ─────────────────────────

const EMPTY: AdminMaterials = { previewDay: null, mapsUrl: null, pdfPath: null, isExample: false, days: [], places: [], videos: [], budget: [], packing: [] };

export async function getAdminMaterials(tripId: string): Promise<AdminMaterials | null> {
  const trip = await getAdminTrip(tripId);
  if (!trip) return null;
  if (!hasSupabase) {
    const m = demoStore().materials.find((x) => x.tripId === tripId);
    if (!m) return structuredClone(EMPTY);
    const { previewDay, mapsUrl, pdfPath, isExample, days, places, videos, budget, packing } = structuredClone(m);
    return { previewDay, mapsUrl, pdfPath, isExample, days, places, videos, budget, packing };
  }
  const c = readDb();
  const head = await c.from("trips").select("preview_day, maps_url, pdf_path, materials_example").eq("id", tripId).single();
  if (head.error) throw new Error(`admin materials: ${head.error.message}`);
  const q = (table: string, order: string) => c.from(table).select("*").eq("trip_id", tripId).order(order);
  const [days, places, videos, budget, packing] = await Promise.all([
    q("trip_days", "day_number"),
    q("trip_places", "sort_order"),
    q("trip_videos", "sort_order"),
    q("trip_budget_items", "sort_order"),
    q("trip_packing_items", "sort_order"),
  ]);
  for (const r of [days, places, videos, budget, packing]) if (r.error) throw new Error(`admin materials: ${r.error.message}`);
  const h = head.data as { preview_day: number | null; maps_url: string | null; pdf_path: string | null; materials_example: boolean };
  return {
    previewDay: h.preview_day,
    mapsUrl: h.maps_url,
    pdfPath: h.pdf_path,
    isExample: h.materials_example,
    days: (days.data ?? []).map(rowToDay),
    places: (places.data ?? []).map(rowToPlace),
    videos: (videos.data ?? []).map(rowToVideo),
    budget: (budget.data ?? []).map(rowToBudget),
    packing: (packing.data ?? []).map(rowToPacking),
  };
}

/** Zamenjuje sve materijale putovanja (atomično u bazi). Id-jevi se uvek prave iznova. Vraća slug. */
export async function replaceAdminMaterials(tripId: string, input: AdminMaterialsInput): Promise<string> {
  const trip = await getAdminTrip(tripId);
  if (!trip) throw new AdminDataError("not_found");
  const strip = <T extends { id?: string }>(items: T[]) =>
    items.map((x) => {
      const copy = { ...x };
      delete copy.id;
      return copy as Omit<T, "id">;
    });

  if (!hasSupabase) {
    const store = demoStore();
    const withIds = <T extends object>(items: T[]) => items.map((x) => ({ ...x, id: randomUUID() }));
    const prev = store.materials.find((m) => m.tripId === tripId);
    const next = {
      // Moduli, preuzimanja, činjenice i „Uskoro" se ne menjaju iz admina (unose se u seed / bazu).
      modules: prev?.modules ?? [],
      downloads: prev?.downloads ?? [],
      comingSoonMd: prev?.comingSoonMd ?? null,
      facts: prev?.facts ?? [],
      tripId,
      slug: trip.slug,
      previewDay: input.previewDay,
      mapsUrl: input.mapsUrl,
      pdfPath: input.pdfPath,
      isExample: input.isExample,
      days: withIds(strip(input.days)),
      places: withIds(strip(input.places)),
      videos: withIds(strip(input.videos)),
      budget: withIds(strip(input.budget)),
      packing: withIds(strip(input.packing)),
    };
    store.materials = [...store.materials.filter((m) => m.tripId !== tripId), next];
    return trip.slug;
  }

  const payload = {
    preview_day: input.previewDay,
    maps_url: input.mapsUrl,
    pdf_path: input.pdfPath,
    materials_example: input.isExample,
    days: input.days.map((d) => ({
      day_number: d.dayNumber, title: d.title, route_from: d.routeFrom, route_to: d.routeTo, transport: d.transport,
      description_md: d.descriptionMd, cost_cents: d.costCents, cost_note: d.costNote, distance_km: d.distanceKm,
      duration_min: d.durationMin ?? null, tips_md: d.tipsMd ?? null, image_url: d.imageUrl ?? null,
    })),
    places: input.places.map((p, i) => ({
      day_number: p.dayNumber, name: p.name, kind: p.kind, lat: p.lat, lng: p.lng,
      google_maps_url: p.googleMapsUrl, note: p.note, sort_order: i,
    })),
    videos: input.videos.map((v, i) => ({
      day_number: v.dayNumber, title: v.title, provider: v.provider, video_id: v.videoId,
      duration_sec: v.durationSec, chapters: v.chapters, poster_url: v.posterUrl ?? null, sort_order: i,
    })),
    budget: input.budget.map((b, i) => ({
      day_number: b.dayNumber, category: b.category, label: b.label, amount_cents: b.amountCents, note: b.note, sort_order: i,
    })),
    packing: input.packing.map((k, i) => ({
      category: k.category, label: k.label, essential: k.essential, note: k.note, sort_order: i,
    })),
  };
  const { error } = await db().rpc("admin_replace_materials", { p_trip_id: tripId, p_data: payload });
  if (error) throw new Error(`admin replace materials: ${error.message}`);
  return trip.slug;
}

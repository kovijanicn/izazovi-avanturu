import type { Trip, TripStat, TripTrailer } from "@/types";
import { hasSupabase } from "@/lib/env";
import { createPublicClient } from "@/lib/supabase/server";
import { demoStore, type StoredTrip } from "./demo-store";

/** Red iz tabele `trips` (snake_case). */
export interface TripRow {
  id: string;
  slug: string;
  title: string;
  region: string;
  country: string;
  date_label: string;
  cover_image: string;
  gallery: string[] | null;
  summary: string;
  description_md: string;
  includes: string[] | null;
  agency_price_cents: number;
  diy_budget_cents: number;
  price_cents: number;
  sale_price_cents: number | null;
  sale_ends_at: string | null;
  currency: string;
  stats: TripStat[] | null;
  youtube_url: string | null;
  sort_order: number;
  published: boolean;
  trailer?: TripTrailer | null;
}

export const TRIP_COLUMNS =
  "id, slug, title, region, country, date_label, cover_image, gallery, summary, description_md, includes, agency_price_cents, diy_budget_cents, price_cents, sale_price_cents, sale_ends_at, currency, stats, youtube_url, sort_order, published, trailer";

export function rowToTrip(r: TripRow): Trip {
  return {
    id: r.id,
    slug: r.slug,
    title: r.title,
    region: r.region,
    country: r.country,
    dateLabel: r.date_label,
    coverImage: r.cover_image,
    gallery: r.gallery ?? [],
    summary: r.summary,
    descriptionMd: r.description_md,
    includes: r.includes ?? [],
    agencyPriceCents: r.agency_price_cents,
    diyBudgetCents: r.diy_budget_cents,
    priceCents: r.price_cents,
    salePriceCents: r.sale_price_cents,
    saleEndsAt: r.sale_ends_at ? new Date(r.sale_ends_at).toISOString() : null,
    currency: "EUR",
    stats: r.stats ?? [],
    youtubeUrl: r.youtube_url,
    sortOrder: r.sort_order,
    trailer: rowToTrailer(r.trailer),
  };
}

const str = (v: unknown): string | null => (typeof v === "string" && v.length > 0 ? v : null);

/** `trips.trailer` (jsonb) → `TripTrailer`; nepotpun ili neispravan oblik → `null` (ništa se ne prikazuje). */
export function rowToTrailer(v: unknown): TripTrailer | null {
  if (!v || typeof v !== "object") return null;
  const o = v as Record<string, unknown>;
  const fullSrc = str(o.fullSrc);
  const poster = str(o.poster);
  if (!fullSrc || !poster) return null;
  return { loopSrc: str(o.loopSrc), fullSrc, verticalSrc: str(o.verticalSrc), poster };
}

const bySortOrder = (a: Trip, b: Trip) => a.sortOrder - b.sortOrder;

/** Javni oblik (bez `published`) iz demo skladišta. */
function fromDemo(stored: StoredTrip): Trip {
  const trip: Partial<StoredTrip> = { ...stored };
  delete trip.published;
  return trip as Trip;
}
const demoPublished = () => demoStore().trips.filter((t) => t.published);

/** Objavljena putovanja, sortirana po `sortOrder`. Bez Supabase-a vraća seed podatke. */
export async function getPublishedTrips(): Promise<Trip[]> {
  const supabase = createPublicClient();
  if (!hasSupabase || !supabase) return demoPublished().map(fromDemo).sort(bySortOrder);

  const { data, error } = await supabase
    .from("trips")
    .select(TRIP_COLUMNS)
    .eq("published", true)
    .order("sort_order", { ascending: true });
  if (error) throw new Error(`getPublishedTrips: ${error.message}`);
  return (data as TripRow[]).map(rowToTrip);
}

/** Jedno objavljeno putovanje po slug-u, ili `null`. */
export async function getTripBySlug(slug: string): Promise<Trip | null> {
  const supabase = createPublicClient();
  if (!hasSupabase || !supabase) {
    const t = demoPublished().find((x) => x.slug === slug);
    return t ? fromDemo(t) : null;
  }

  const { data, error } = await supabase
    .from("trips")
    .select(TRIP_COLUMNS)
    .eq("slug", slug)
    .eq("published", true)
    .maybeSingle();
  if (error) throw new Error(`getTripBySlug: ${error.message}`);
  return data ? rowToTrip(data as TripRow) : null;
}

/** Putovanje po id-u (server, npr. za webhook i /api/me). */
export async function getTripById(id: string): Promise<Trip | null> {
  const supabase = createPublicClient();
  if (!hasSupabase || !supabase) {
    const t = demoStore().trips.find((x) => x.id === id);
    return t ? fromDemo(t) : null;
  }

  const { data, error } = await supabase.from("trips").select(TRIP_COLUMNS).eq("id", id).maybeSingle();
  if (error) throw new Error(`getTripById: ${error.message}`);
  return data ? rowToTrip(data as TripRow) : null;
}

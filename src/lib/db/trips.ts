import type { Trip, TripStat } from "@/types";
import { hasSupabase } from "@/lib/env";
import { createPublicClient } from "@/lib/supabase/server";
import { seedTrips } from "./seed-data";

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
}

export const TRIP_COLUMNS =
  "id, slug, title, region, country, date_label, cover_image, gallery, summary, description_md, includes, agency_price_cents, diy_budget_cents, price_cents, sale_price_cents, sale_ends_at, currency, stats, youtube_url, sort_order, published";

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
  };
}

const bySortOrder = (a: Trip, b: Trip) => a.sortOrder - b.sortOrder;

/** Objavljena putovanja, sortirana po `sortOrder`. Bez Supabase-a vraća seed podatke. */
export async function getPublishedTrips(): Promise<Trip[]> {
  const supabase = createPublicClient();
  if (!hasSupabase || !supabase) return [...seedTrips].sort(bySortOrder);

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
  if (!hasSupabase || !supabase) return seedTrips.find((t) => t.slug === slug) ?? null;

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
  if (!hasSupabase || !supabase) return seedTrips.find((t) => t.id === id) ?? null;

  const { data, error } = await supabase.from("trips").select(TRIP_COLUMNS).eq("id", id).maybeSingle();
  if (error) throw new Error(`getTripById: ${error.message}`);
  return data ? rowToTrip(data as TripRow) : null;
}

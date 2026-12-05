import type { MetadataRoute } from "next";
import { getPublishedTrips } from "@/lib/db/trips";
import { getActiveProducts } from "@/lib/merch/catalog";
import { absoluteUrl } from "@/lib/seo";

export const revalidate = 3600;

/** Javne stranice: početna, objavljena putovanja, merch i pravne stranice. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [trips, products] = await Promise.all([getPublishedTrips(), getActiveProducts()]);
  return [
    { url: absoluteUrl("/"), changeFrequency: "weekly", priority: 1 },
    ...trips.map((t) => ({
      url: absoluteUrl(`/trip/${t.slug}`),
      changeFrequency: "weekly" as const,
      priority: 0.8,
      images: [absoluteUrl(t.coverImage)],
    })),
    { url: absoluteUrl("/merch"), changeFrequency: "weekly", priority: 0.6 },
    ...products.map((p) => ({
      url: absoluteUrl(`/merch/${p.slug}`),
      changeFrequency: "weekly" as const,
      priority: 0.5,
      images: p.images.slice(0, 1).map((i) => absoluteUrl(i.url)),
    })),
    ...["/uslovi", "/privatnost", "/povracaj", "/merch/uslovi"].map((p) => ({
      url: absoluteUrl(p),
      changeFrequency: "yearly" as const,
      priority: 0.2,
    })),
  ];
}

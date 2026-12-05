import type { MetadataRoute } from "next";
import { getPublishedTrips } from "@/lib/db/trips";
import { absoluteUrl } from "@/lib/seo";

export const revalidate = 3600;

/** Javne stranice: početna i sva objavljena putovanja. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const trips = await getPublishedTrips();
  return [
    { url: absoluteUrl("/"), changeFrequency: "weekly", priority: 1 },
    ...trips.map((t) => ({
      url: absoluteUrl(`/trip/${t.slug}`),
      changeFrequency: "weekly" as const,
      priority: 0.8,
      images: [absoluteUrl(t.coverImage)],
    })),
    ...["/uslovi", "/privatnost", "/povracaj"].map((p) => ({
      url: absoluteUrl(p),
      changeFrequency: "yearly" as const,
      priority: 0.2,
    })),
  ];
}

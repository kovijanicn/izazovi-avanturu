import type { Metadata } from "next";
import type { Trip } from "@/types";
import { siteUrl } from "@/lib/env";
import { getEffectivePrice } from "@/lib/pricing";

/** SEO pomoćnici: metadata, kanonski URL-ovi i JSON-LD. Tekstovi ostaju na srpskom (latinica). */
export const SITE_NAME = "Izazovi avanturu";
export const SITE_LOCALE = "sr_RS";

/** Apsolutni URL za putanju sajta. */
export const absoluteUrl = (path = "/") => `${siteUrl()}${path.startsWith("/") ? path : `/${path}`}`;

export interface PageMetadataInput {
  title?: string;
  description: string;
  /** Putanja stranice, npr. `/trip/rosa-khutor` (za canonical i og:url). */
  path: string;
  /** Slika za deljenje (relativna ili apsolutna). */
  image?: string | null;
  imageAlt?: string;
  /** Zaštićene i pomoćne stranice (`/account`, `/login`, `/moja-putovanja/*`, `/admin`). */
  noIndex?: boolean;
  type?: "website" | "article";
}

/** Metadata za stranicu: title, description, canonical, Open Graph, Twitter, robots. */
export function buildMetadata({ title, description, path, image, imageAlt, noIndex, type = "website" }: PageMetadataInput): Metadata {
  const url = absoluteUrl(path);
  const images = image ? [{ url: image.startsWith("http") ? image : absoluteUrl(image), alt: imageAlt ?? title ?? SITE_NAME }] : undefined;
  return {
    ...(title ? { title } : {}),
    description,
    alternates: { canonical: url },
    openGraph: { type, url, siteName: SITE_NAME, locale: SITE_LOCALE, title: title ?? SITE_NAME, description, ...(images ? { images } : {}) },
    twitter: { card: images ? "summary_large_image" : "summary", title: title ?? SITE_NAME, description, ...(images ? { images: images.map((i) => i.url) } : {}) },
    ...(noIndex ? { robots: { index: false, follow: false } } : {}),
  };
}

/** Metadata za `/trip/[slug]`. */
export function tripMetadata(trip: Trip): Metadata {
  return buildMetadata({
    title: `${trip.title}: blueprint putovanja`,
    description: trip.summary,
    path: `/trip/${trip.slug}`,
    image: trip.coverImage,
    imageAlt: `${trip.title}, ${trip.region}`,
    type: "article",
  });
}

/**
 * JSON-LD `Product` sa `Offer` (cena iz `getEffectivePrice`, akcija sa `priceValidUntil`).
 * Bez lažnih ocena: `aggregateRating`/`review` se ne dodaju dok nema pravih.
 * Ubacivanje: `<script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdScript(tripJsonLd(trip)) }} />`
 */
/** „2027-01-03": kalendarski dan u Beogradu (ne u UTC-u). */
function belgradeYmd(iso: string): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Belgrade", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(iso));
}

export function tripJsonLd(trip: Trip, now: Date = new Date()): Record<string, unknown> {
  const price = getEffectivePrice(trip, now);
  const url = absoluteUrl(`/trip/${trip.slug}`);
  const abs = (src: string) => (src.startsWith("http") ? src : absoluteUrl(src));
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    "@id": `${url}#product`,
    name: `Blueprint putovanja: ${trip.title}`,
    description: trip.summary,
    image: [abs(trip.coverImage), ...trip.gallery.map(abs)],
    url,
    sku: trip.slug,
    category: "Digitalni vodič za putovanje",
    brand: { "@type": "Brand", name: SITE_NAME },
    offers: {
      "@type": "Offer",
      url,
      priceCurrency: price.currency,
      price: (price.cents / 100).toFixed(2),
      availability: "https://schema.org/InStock",
      itemCondition: "https://schema.org/NewCondition",
      ...(price.onSale && trip.saleEndsAt ? { priceValidUntil: belgradeYmd(trip.saleEndsAt) } : {}),
      seller: { "@type": "Organization", name: SITE_NAME },
    },
  };
}

/** JSON-LD za početnu: Organization + WebSite. */
export function siteJsonLd(): Record<string, unknown> {
  const url = absoluteUrl("/");
  return {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "Organization", "@id": `${url}#org`, name: SITE_NAME, url, logo: absoluteUrl("/icons/icon-512.png") },
      { "@type": "WebSite", "@id": `${url}#site`, name: SITE_NAME, url, inLanguage: "sr-Latn", publisher: { "@id": `${url}#org` } },
    ],
  };
}

/** Bezbedno serijalizovanje za `<script type="application/ld+json">` (sprečava `</script>` u podacima). */
export const jsonLdScript = (data: unknown) => JSON.stringify(data).replace(/</g, "\\u003c");

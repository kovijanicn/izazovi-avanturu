import { z } from "zod";

/** Zod šeme za admin API. Ograničenja prate CHECK-ove u bazi. */
const text = (max: number) => z.string().trim().max(max);
const nullableText = (max: number) => z.string().trim().max(max).nullable();
const cents = z.number().int().min(0).max(100_000_00);
const day = z.number().int().min(1).max(60);
/** Slika materijala: `https://` URL, lokalna `/images/...` ili putanja u privatnom bucket-u `materials`. */
const assetPath = z
  .string()
  .trim()
  .max(500)
  .refine(
    (v) => /^https:\/\//.test(v) || /^\/?[a-z0-9][a-z0-9/_.-]*\.(?:jpe?g|png|webp|avif)$/i.test(v),
    "slika: https:// URL, /images/... ili putanja u bucket-u (jpg, png, webp, avif)",
  )
  .refine((v) => !v.includes(".."), "putanja ne sme da sadrži ..")
  .nullable()
  .default(null);
const url = z.string().trim().max(2000).refine((v) => /^https?:\/\//.test(v) || v.startsWith("/"), "URL mora početi sa http(s):// ili /");

/**
 * Fajl najave: lokalna `/video/...` ili `/images/...` putanja (bez `..`) sa odgovarajućom ekstenzijom,
 * ili `https://` URL (npr. CDN).
 */
const mediaSrc = (ext: string, what: string) =>
  z
    .string()
    .trim()
    .min(1)
    .max(500)
    .refine(
      (v) => /^https:\/\/\S+$/.test(v) || new RegExp(`^/(?:video|images)/[a-z0-9][a-z0-9/_.-]*\\.(?:${ext})$`, "i").test(v),
      `${what}: /video/..., /images/... ili https:// URL`,
    )
    .refine((v) => !v.includes(".."), "putanja ne sme da sadrži ..");
const videoSrc = mediaSrc("mp4|webm|m4v|mov", "video (mp4, webm)");
const posterSrc = mediaSrc("jpe?g|png|webp|avif", "slika (jpg, png, webp, avif)");

export const tripTrailerSchema = z.object({
  loopSrc: videoSrc.nullable().default(null),
  fullSrc: videoSrc,
  verticalSrc: videoSrc.nullable().default(null),
  poster: posterSrc,
});

export const tripStatSchema = z.object({
  icon: z.enum(["distance", "altitude", "temperature", "budget", "days", "countries", "snow", "terrain", "vehicle"]),
  value: text(40).min(1),
  label: text(80).min(1),
});

export const adminTripBaseSchema = z.object({
  slug: z.string().trim().min(1).max(100).regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "samo mala slova, brojevi i crtice"),
  title: text(120).min(1),
  region: text(120),
  country: text(80).min(1),
  dateLabel: text(80),
  coverImage: url,
  gallery: z.array(url).max(20),
  summary: text(400),
  descriptionMd: text(20_000),
  includes: z.array(text(200).min(1)).max(20),
  agencyPriceCents: cents,
  diyBudgetCents: cents,
  priceCents: cents.refine((v) => v > 0, "cena mora biti veća od 0"),
  salePriceCents: cents.nullable(),
  saleEndsAt: z.iso.datetime({ offset: true }).nullable(),
  currency: z.literal("EUR").optional(),
  stats: z.array(tripStatSchema).max(6),
  youtubeUrl: url.nullable(),
  sortOrder: z.number().int().min(-10_000).max(10_000),
  published: z.boolean(),
  trailer: tripTrailerSchema.nullable().optional(),
});

const saleBelowPrice = (t: { priceCents?: number; salePriceCents?: number | null }) =>
  t.salePriceCents === null || t.salePriceCents === undefined || t.priceCents === undefined || t.salePriceCents < t.priceCents;
const SALE_MSG = { message: "akcijska cena mora biti manja od regularne", path: ["salePriceCents"] };

export const adminTripCreateSchema = adminTripBaseSchema.refine(saleBelowPrice, SALE_MSG);
export const adminTripPatchSchema = adminTripBaseSchema.partial().refine(saleBelowPrice, SALE_MSG);

const optId = z.string().max(64).optional();

export const adminMaterialsSchema = z
  .object({
    previewDay: day.nullable(),
    mapsUrl: url.nullable(),
    pdfPath: z.string().trim().max(300).regex(/^[a-zA-Z0-9/_.-]+$/).nullable(),
    isExample: z.boolean(),
    days: z
      .array(
        z.object({
          id: optId,
          dayNumber: day,
          title: text(200).min(1),
          routeFrom: text(200),
          routeTo: text(200),
          transport: z.array(z.enum(["plane", "train", "bus", "car", "taxi", "walk", "ski", "cable_car", "boat", "bike"])).max(10),
          descriptionMd: text(20_000),
          costCents: cents,
          costNote: nullableText(200),
          distanceKm: z.number().min(0).max(100_000).nullable(),
          durationMin: z.number().int().min(0).max(10_000).nullable().default(null),
          tipsMd: nullableText(4_000).default(null),
          imageUrl: assetPath,
        }),
      )
      .max(60),
    places: z
      .array(
        z.object({
          id: optId,
          name: text(200).min(1),
          kind: z.enum(["sleep", "food", "sight", "nature", "activity", "transport", "viewpoint", "shop"]),
          lat: z.number().min(-90).max(90),
          lng: z.number().min(-180).max(180),
          googleMapsUrl: url,
          dayNumber: day.nullable(),
          note: nullableText(500),
        }),
      )
      .max(500),
    videos: z
      .array(
        z.object({
          id: optId,
          title: text(200).min(1),
          provider: z.enum(["youtube", "vimeo", "bunny"]),
          videoId: z.string().trim().min(1).max(64).regex(/^[A-Za-z0-9_-]+$/),
          durationSec: z.number().int().min(0).max(36_000),
          chapters: z.array(z.object({ startSec: z.number().int().min(0), title: text(200).min(1) })).max(100),
          dayNumber: day.nullable(),
          posterUrl: assetPath,
        }),
      )
      .max(100),
    budget: z
      .array(
        z.object({
          id: optId,
          category: z.enum(["transport", "accommodation", "food", "activities", "tickets", "gear", "other"]),
          label: text(200).min(1),
          amountCents: cents,
          dayNumber: day.nullable(),
          note: nullableText(500),
        }),
      )
      .max(200),
    packing: z
      .array(
        z.object({
          id: optId,
          category: z.enum(["documents", "clothes", "gear", "tech", "health", "other"]),
          label: text(200).min(1),
          essential: z.boolean(),
          note: nullableText(500),
        }),
      )
      .max(300),
  })
  .refine((m) => new Set(m.days.map((d) => d.dayNumber)).size === m.days.length, {
    message: "dani moraju imati različite redne brojeve",
    path: ["days"],
  });

/** Zod greške u obliku za API: `{ path: "days.0.title", message }`. */
export function zodIssues(error: z.ZodError): { path: string; message: string }[] {
  return error.issues.slice(0, 20).map((i) => ({ path: i.path.join("."), message: i.message }));
}

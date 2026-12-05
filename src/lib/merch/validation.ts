import { z } from "zod";
import { MERCH_ORDER_STATUSES, MERCH_PAYMENT_METHODS } from "@/types";
import { MAX_LINES, MAX_QTY_PER_LINE } from "./availability";

/** Zod šeme za merch (kupac, konzola, partner API). Ograničenja prate CHECK-ove u 0007_merch.sql. */

const text = (max: number) => z.string().trim().max(max);
const optionalText = (max: number) =>
  z.preprocess((v) => (typeof v === "string" && v.trim() === "" ? null : v), z.string().trim().max(max).nullable().optional()).transform(
    (v) => v ?? null,
  );
const cents = z.number().int().min(0).max(10_000_000_00);
const uuidLike = z.string().trim().min(8).max(64).regex(/^[0-9a-zA-Z-]+$/);

export const statusSchema = z.enum(MERCH_ORDER_STATUSES as [string, ...string[]]) as z.ZodType<
  (typeof MERCH_ORDER_STATUSES)[number]
>;
export const paymentMethodSchema = z.enum(MERCH_PAYMENT_METHODS as [string, ...string[]]) as z.ZodType<
  (typeof MERCH_PAYMENT_METHODS)[number]
>;

export const cartLineSchema = z.object({
  variantId: uuidLike,
  quantity: z.number().int().min(1).max(MAX_QTY_PER_LINE),
});

export const quoteRequestSchema = z.object({ items: z.array(cartLineSchema).max(MAX_LINES) });

/** Telefon: cifre, razmaci, +, -, /, zagrade; 8–15 cifara. */
export const phoneSchema = z
  .string()
  .trim()
  .max(30)
  .regex(/^\+?[0-9 ()/-]+$/, "phone")
  .refine((v) => {
    const n = v.replace(/\D/g, "").length;
    return n >= 8 && n <= 15;
  }, "phone");

export const customerSchema = z.object({
  name: text(120)
    .min(3)
    .refine((v) => v.split(/\s+/).filter(Boolean).length >= 2, "full_name"),
  phone: phoneSchema,
  email: z.preprocess(
    (v) => (typeof v === "string" ? (v.trim() === "" ? null : v.trim().toLowerCase()) : (v ?? null)),
    z.email().max(254).nullable(),
  ),
  address: text(200).min(3),
  city: text(80).min(2),
  /** Srbija: 5 cifara. */
  postalCode: z.string().trim().regex(/^\d{5}$/, "postal_code"),
  note: optionalText(500),
});

export const orderRequestSchema = z.object({
  items: z.array(cartLineSchema).min(1).max(MAX_LINES),
  customer: customerSchema,
  paymentMethod: paymentMethodSchema,
  acceptTerms: z.literal(true),
  expectedTotalCents: cents.optional(),
  website: z.string().max(200).optional(),
});

const httpsUrl = z
  .string()
  .trim()
  .max(2000)
  .refine((v) => /^https:\/\/[^\s]+$/.test(v), "https");

export const orderUpdateSchema = z
  .object({
    status: statusSchema.optional(),
    trackingNumber: optionalText(80),
    courier: optionalText(80),
    paymentLink: z.preprocess((v) => (typeof v === "string" && v.trim() === "" ? null : v), httpsUrl.nullable().optional()),
    note: optionalText(500),
  })
  .strict();

// ───────────────────────── proizvodi ─────────────────────────

const imageUrl = z
  .string()
  .trim()
  .max(2000)
  .refine((v) => /^https:\/\//.test(v) || /^\/images\//.test(v), "URL mora početi sa https:// ili /images/");

export const colorSchema = z.object({
  key: z.string().trim().min(1).max(40).regex(/^[a-z0-9-]+$/, "samo mala slova, brojevi i crtice"),
  label: text(40).min(1),
  hex: z.string().regex(/^#[0-9a-fA-F]{6}$/, "#RRGGBB"),
});

export const variantSchema = z.object({
  id: uuidLike.optional(),
  sku: text(80).min(1),
  color: z.string().trim().max(40).nullable(),
  size: z.string().trim().max(20).nullable(),
  stock: z.number().int().min(0).max(1_000_000).nullable(),
  madeToOrder: z.boolean(),
  priceCents: cents.nullable(),
  active: z.boolean(),
});

export const sizeChartSchema = z
  .object({
    columns: z.array(text(30).min(1)).min(1).max(6),
    rows: z.array(z.object({ size: text(20).min(1), values: z.array(z.number().min(0).max(500)).max(6) })).min(1).max(12),
    note: optionalText(300),
  })
  .refine((c) => c.rows.every((r) => r.values.length === c.columns.length), "svaki red mora imati sve mere");

export const productInputSchema = z
  .object({
    slug: z.string().trim().min(1).max(100).regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "samo mala slova, brojevi i crtice"),
    name: text(120).min(1),
    description: text(1000),
    details: z.array(text(200).min(1)).max(12),
    priceCents: cents.refine((v) => v > 0, "cena mora biti veća od 0"),
    currency: z.literal("RSD").optional().default("RSD"),
    colors: z.array(colorSchema).max(12),
    sizes: z.array(text(20).min(1)).max(12),
    variants: z.array(variantSchema).min(1).max(150),
    images: z.array(z.object({ url: imageUrl, alt: text(200), color: z.string().trim().max(40).nullable() })).max(20),
    sizeChart: sizeChartSchema.nullable(),
    active: z.boolean(),
    sortOrder: z.number().int().min(-10_000).max(10_000),
  })
  .superRefine((p, ctx) => {
    const colorKeys = new Set(p.colors.map((c) => c.key));
    const seen = new Set<string>();
    const skus = new Set<string>();
    p.variants.forEach((v, i) => {
      if (v.color !== null && !colorKeys.has(v.color)) ctx.addIssue({ code: "custom", path: ["variants", i, "color"], message: "nepoznata boja" });
      if (v.size !== null && !p.sizes.includes(v.size)) ctx.addIssue({ code: "custom", path: ["variants", i, "size"], message: "nepoznata veličina" });
      if (!v.madeToOrder && v.stock === null) ctx.addIssue({ code: "custom", path: ["variants", i, "stock"], message: "unesi zalihe ili izradu po porudžbini" });
      const key = `${v.color}|${v.size}`;
      if (seen.has(key)) ctx.addIssue({ code: "custom", path: ["variants", i], message: "ista boja i veličina već postoje" });
      seen.add(key);
      if (skus.has(v.sku)) ctx.addIssue({ code: "custom", path: ["variants", i, "sku"], message: "SKU se ponavlja" });
      skus.add(v.sku);
    });
  });

/** Partner API: delimična izmena kataloga (zalihe, cena, aktivno). */
export const productsPatchSchema = z.object({
  products: z
    .array(
      z.object({
        id: uuidLike.optional(),
        slug: z.string().trim().max(100).optional(),
        active: z.boolean().optional(),
        priceCents: cents.refine((v) => v > 0).optional(),
        variants: z
          .array(
            z
              .object({
                id: uuidLike.optional(),
                sku: text(80).optional(),
                stock: z.number().int().min(0).max(1_000_000).nullable().optional(),
                madeToOrder: z.boolean().optional(),
                priceCents: cents.nullable().optional(),
                active: z.boolean().optional(),
              })
              .refine((v) => v.id || v.sku, "id ili sku"),
          )
          .max(150)
          .optional(),
      }).refine((p) => p.id || p.slug, "id ili slug"),
    )
    .min(1)
    .max(100),
});

// ───────────────────────── podešavanja ─────────────────────────

const companySchema = z.object({
  name: text(120).min(2),
  pib: z.string().trim().regex(/^\d{9}$/, "PIB ima 9 cifara"),
  mb: z.string().trim().regex(/^\d{8}$/, "MB ima 8 cifara"),
  address: text(200).min(3),
  email: z.email().max(254),
  phone: text(40).min(6),
});

export const settingsInputSchema = z.object({
  company: companySchema.optional(),
  paymentMethods: z.array(paymentMethodSchema).min(1).max(3).optional(),
  bank: z
    .object({ recipient: text(120).min(2), account: z.string().trim().regex(/^\d{3}-\d{1,13}-\d{2}$/, "broj računa: 160-0000000000000-00"), bankName: text(120) })
    .nullable()
    .optional(),
  delivery: z
    .object({
      priceCents: cents,
      freeOverCents: cents.nullable(),
      daysMin: z.number().int().min(0).max(60),
      daysMax: z.number().int().min(0).max(60),
      courier: text(80).min(2),
    })
    .refine((d) => d.daysMax >= d.daysMin, "max ≥ min")
    .optional(),
  production: z
    .object({ daysMin: z.number().int().min(0).max(90), daysMax: z.number().int().min(0).max(90) })
    .refine((d) => d.daysMax >= d.daysMin, "max ≥ min")
    .optional(),
  returnsSummary: text(300).min(10).optional(),
  termsText: text(20_000).min(20).optional(),
  notifications: z
    .object({
      email: z.preprocess((v) => (v === "" ? null : v), z.email().max(254).nullable().optional()),
      telegramChatId: z.preprocess((v) => (v === "" ? null : v), z.string().trim().regex(/^-?\d{1,20}$|^@[A-Za-z0-9_]{4,64}$/, "chat id").nullable().optional()),
      telegramBotToken: z.preprocess((v) => (v === "" ? null : v), z.string().trim().regex(/^\d{5,15}:[A-Za-z0-9_-]{20,64}$/, "bot token").nullable().optional()),
    })
    .optional(),
  webhook: z
    .object({
      url: z.preprocess((v) => (v === "" ? null : v), httpsUrl.nullable().optional()),
      rotateSecret: z.boolean().optional(),
    })
    .optional(),
});

export const apiKeyCreateSchema = z.object({ name: text(60).min(1) });

export const listQuerySchema = z.object({
  status: statusSchema.optional(),
  q: z.string().trim().max(100).optional(),
  since: z.iso.datetime({ offset: true }).optional(),
  limit: z.coerce.number().int().min(1).max(500).optional(),
});

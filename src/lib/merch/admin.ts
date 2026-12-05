import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import type { z } from "zod";
import type {
  MerchPartnerSettingsInput,
  MerchPartnerSettingsResponse,
  MerchProduct,
  MerchProductInput,
} from "@/types";
import { stableId } from "@/lib/demo";
import { toSettingsView } from "./catalog";
import { merchStore, MerchStoreError } from "./store";
import type { productsPatchSchema } from "./validation";
import { generateWebhookSecret } from "./webhook";

/** Osvežava ISR stranice merch-a posle izmene kataloga ili podešavanja. */
export function revalidateMerch(...slugs: (string | null | undefined)[]): void {
  try {
    revalidatePath("/merch");
    revalidatePath("/merch/uslovi");
    for (const slug of new Set(slugs.filter(Boolean))) revalidatePath(`/merch/${slug}`);
  } catch (err) {
    console.warn("revalidate skipped:", (err as Error).message);
  }
}

function withIds(input: MerchProductInput, id: string): MerchProduct {
  return {
    ...input,
    id,
    currency: "RSD",
    isExample: false,
    updatedAt: new Date().toISOString(),
    variants: input.variants.map((v) => ({
      ...v,
      id: v.id ?? stableId("ia-merch-variant", `${id}:${v.sku}:${randomUUID()}`),
      stock: v.madeToOrder ? null : (v.stock ?? 0),
    })),
  };
}

export async function createProduct(input: MerchProductInput): Promise<MerchProduct> {
  const saved = await merchStore().saveProduct(withIds(input, randomUUID()));
  revalidateMerch(saved.slug);
  return saved;
}

export async function updateProduct(id: string, input: MerchProductInput): Promise<MerchProduct> {
  const store = merchStore();
  const existing = (await store.listProducts({ includeInactive: true })).find((p) => p.id === id);
  if (!existing) throw new MerchStoreError("not_found");
  const next = withIds(input, id);
  next.isExample = existing.isExample;
  const saved = await store.saveProduct(next);
  revalidateMerch(existing.slug, saved.slug);
  return saved;
}

export async function deleteProduct(id: string): Promise<void> {
  const store = merchStore();
  const existing = (await store.listProducts({ includeInactive: true })).find((p) => p.id === id);
  await store.deleteProduct(id);
  revalidateMerch(existing?.slug);
}

/** Partner API: delimične izmene (zalihe, cena, aktivno) za više proizvoda odjednom. */
export async function patchProducts(body: z.infer<typeof productsPatchSchema>): Promise<MerchProduct[]> {
  const store = merchStore();
  const all = await store.listProducts({ includeInactive: true });
  const touched: MerchProduct[] = [];
  for (const patch of body.products) {
    const p = all.find((x) => (patch.id ? x.id === patch.id : x.slug === patch.slug));
    if (!p) throw new MerchStoreError("not_found");
    if (patch.active !== undefined) p.active = patch.active;
    if (patch.priceCents !== undefined) p.priceCents = patch.priceCents;
    for (const vp of patch.variants ?? []) {
      const v = p.variants.find((x) => (vp.id ? x.id === vp.id : x.sku === vp.sku));
      if (!v) throw new MerchStoreError("not_found");
      if (vp.madeToOrder !== undefined) v.madeToOrder = vp.madeToOrder;
      if (vp.stock !== undefined) v.stock = vp.stock;
      if (vp.priceCents !== undefined) v.priceCents = vp.priceCents;
      if (vp.active !== undefined) v.active = vp.active;
      if (v.madeToOrder) v.stock = null;
      else v.stock ??= 0;
    }
    p.updatedAt = new Date().toISOString();
    touched.push(p);
  }
  const saved: MerchProduct[] = [];
  for (const p of touched) saved.push(await store.saveProduct(p));
  revalidateMerch(...saved.map((p) => p.slug));
  return saved;
}

export async function getSettingsView(): Promise<MerchPartnerSettingsResponse> {
  return { settings: toSettingsView(await merchStore().getSettings()) };
}

export async function updateSettings(input: MerchPartnerSettingsInput): Promise<MerchPartnerSettingsResponse> {
  const store = merchStore();
  const s = await store.getSettings();
  if (input.company) s.company = input.company;
  if (input.paymentMethods) s.paymentMethods = [...new Set(input.paymentMethods)];
  if (input.bank !== undefined) s.bank = input.bank;
  if (input.delivery) s.delivery = input.delivery;
  if (input.production) s.production = input.production;
  if (input.returnsSummary !== undefined) s.returnsSummary = input.returnsSummary;
  if (input.termsText !== undefined) s.termsText = input.termsText;
  const n = input.notifications;
  if (n?.email !== undefined) s.notifications.email = n.email;
  if (n?.telegramChatId !== undefined) s.notifications.telegramChatId = n.telegramChatId;
  if (n?.telegramBotToken !== undefined) s.notifications.telegramBotToken = n.telegramBotToken;
  let webhookSecret: string | undefined;
  if (input.webhook?.url !== undefined) s.webhook.url = input.webhook.url;
  if (input.webhook?.rotateSecret) s.webhook.secret = webhookSecret = generateWebhookSecret();
  if (s.paymentMethods.includes("bank_ips") && !s.bank) {
    const err = new Error("Za uplatu na račun unesi podatke o računu.");
    err.name = "ValidationError";
    throw err;
  }
  s.isExample = false;
  s.updatedAt = new Date().toISOString();
  await store.saveSettings(s);
  revalidateMerch();
  return { settings: toSettingsView(s), ...(webhookSecret ? { webhookSecret } : {}) };
}

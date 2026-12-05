import type { MerchOrder } from "@/types";
import { productImageFor } from "./catalog";
import { seedMerchProducts, seedMerchSettings } from "./seed";
import { toPublicOrder } from "./orders";

/** Primer porudžbina za pregled mejlova (`/api/dev/email-preview`). */
export function sampleMerchOrder(status: MerchOrder["status"] = "new"): MerchOrder {
  const p = seedMerchProducts[0];
  const v = p.variants.find((x) => x.color === "crna" && x.size === "M")!;
  const at = "2026-12-01T10:00:00.000Z";
  return {
    id: "00000000-0000-4000-a000-000000000001",
    number: "M-1001",
    status,
    customer: { name: "Ana Anić", phone: "+381 64 123 4567", email: "ana@primer.rs", address: "Bulevar oslobođenja 1", city: "Novi Sad", postalCode: "21000", note: "Pozvati pre isporuke." },
    items: [
      { id: "i1", productId: p.id, variantId: v.id, productName: p.name, sku: v.sku, colorLabel: "Crna", size: "M", imageUrl: productImageFor(p, "crna"), unitPriceCents: 249_000, quantity: 2, lineTotalCents: 498_000, madeToOrder: false },
    ],
    subtotalCents: 498_000,
    deliveryCents: 45_000,
    totalCents: 543_000,
    currency: "RSD",
    paymentMethod: "cod",
    paymentLink: null,
    trackingNumber: status === "shipped" ? "PE123456789RS" : null,
    courier: status === "shipped" ? "Post Express" : null,
    events: [{ id: "e1", status: "new", note: null, actor: "buyer", createdAt: at }],
    createdAt: at,
    updatedAt: at,
  };
}

export const samplePublicOrder = (status: MerchOrder["status"] = "new") => toPublicOrder(sampleMerchOrder(status), seedMerchSettings);

import { randomUUID } from "node:crypto";
import type {
  MerchCartLine,
  MerchEventActor,
  MerchOrder,
  MerchOrderCreated,
  MerchOrderPublic,
  MerchOrderRequest,
  MerchOrderStatus,
  MerchOrderSummary,
  MerchOrderUpdate,
  MerchQuote,
  MerchSalesOverview,
} from "@/types";
import { MERCH_ORDER_STATUSES } from "@/types";
import { siteUrl } from "@/lib/env";
import { toPartnerPublic } from "./catalog";
import { notifyNewOrder, notifyStatusChange } from "./notify";
import { buildQuote } from "./pricing";
import { canTransition, requiresTracking, restocksOn } from "./status";
import { merchStore, MerchStockError, type OrderFilter, type StoredMerchSettings } from "./store";
import { sha256Hex, statusPath, statusToken, verifyStatusToken } from "./token";

/** Korpa se promenila (cena, zalihe) između prikaza i porudžbine: klijent prikazuje novi obračun. */
export class CartChangedError extends Error {
  constructor(public quote: MerchQuote) {
    super("cart_changed");
    this.name = "CartChangedError";
  }
}

export class OrderUpdateError extends Error {
  constructor(public code: "not_found" | "invalid_transition" | "tracking_required" | "payment_method_unavailable") {
    super(code);
    this.name = "OrderUpdateError";
  }
}

export async function quoteCart(items: MerchCartLine[]): Promise<MerchQuote> {
  const store = merchStore();
  const [products, settings] = await Promise.all([store.listProducts(), store.getSettings()]);
  return buildQuote(items, products, settings);
}

export function orderDeliveryDays(order: MerchOrder, s: StoredMerchSettings): { min: number; max: number } {
  const mto = order.items.some((i) => i.madeToOrder);
  return {
    min: s.delivery.daysMin + (mto ? s.production.daysMin : 0),
    max: s.delivery.daysMax + (mto ? s.production.daysMax : 0),
  };
}

export function toPublicOrder(order: MerchOrder, settings: StoredMerchSettings): MerchOrderPublic {
  const { name, city, address, postalCode, phone, email } = order.customer;
  return {
    id: order.id,
    number: order.number,
    status: order.status,
    customer: { name, city, address, postalCode, phone, email },
    items: order.items,
    subtotalCents: order.subtotalCents,
    deliveryCents: order.deliveryCents,
    totalCents: order.totalCents,
    currency: order.currency,
    paymentMethod: order.paymentMethod,
    paymentLink: order.paymentLink,
    trackingNumber: order.trackingNumber,
    courier: order.courier,
    timeline: order.events.map((e) => ({ status: e.status, at: e.createdAt })),
    createdAt: order.createdAt,
    deliveryDays: orderDeliveryDays(order, settings),
    partner: toPartnerPublic(settings),
  };
}

export const toSummary = (o: MerchOrder): MerchOrderSummary => ({
  id: o.id,
  number: o.number,
  status: o.status,
  customerName: o.customer.name,
  city: o.customer.city,
  phone: o.customer.phone,
  totalCents: o.totalCents,
  currency: o.currency,
  itemsCount: o.items.reduce((s, i) => s + i.quantity, 0),
  paymentMethod: o.paymentMethod,
  createdAt: o.createdAt,
});

const consoleUrl = (origin: string | undefined, id: string) => `${siteUrl(origin)}/partner/porudzbine/${id}`;

/**
 * Prima porudžbinu: cene i zalihe sa servera, način plaćanja iz podešavanja partnera, atomično
 * umanjenje zaliha, token statusa, obaveštenja. Baca `CartChangedError` / `OrderUpdateError`.
 */
export async function placeOrder(
  req: Omit<MerchOrderRequest, "acceptTerms" | "website">,
  opts: { origin?: string; now?: Date } = {},
): Promise<MerchOrderCreated> {
  const store = merchStore();
  const now = opts.now ?? new Date();
  const [products, settings] = await Promise.all([store.listProducts(), store.getSettings()]);
  const quote = buildQuote(req.items, products, settings);
  if (!quote.ok) throw new CartChangedError(quote);
  if (req.expectedTotalCents !== undefined && req.expectedTotalCents !== quote.totalCents) throw new CartChangedError(quote);
  if (!settings.paymentMethods.includes(req.paymentMethod)) throw new OrderUpdateError("payment_method_unavailable");

  const id = randomUUID();
  const token = statusToken(id);
  let order: MerchOrder;
  try {
    order = await store.createOrder({
      id,
      customer: req.customer,
      items: quote.lines.map((l) => {
        const product = products.find((p) => p.id === l.productId)!;
        const variant = product.variants.find((v) => v.id === l.variantId)!;
        return {
          id: randomUUID(),
          productId: l.productId,
          variantId: l.variantId,
          productName: l.name,
          sku: variant.sku,
          colorLabel: l.colorLabel,
          size: l.size,
          imageUrl: l.imageUrl,
          unitPriceCents: l.unitPriceCents,
          quantity: l.quantity,
          lineTotalCents: l.lineTotalCents,
          madeToOrder: l.availability === "made_to_order",
        };
      }),
      subtotalCents: quote.subtotalCents,
      deliveryCents: quote.deliveryCents,
      totalCents: quote.totalCents,
      currency: "RSD",
      paymentMethod: req.paymentMethod,
      statusTokenHash: sha256Hex(token),
      createdAt: now.toISOString(),
    });
  } catch (err) {
    // Neko je pre nas uzeo poslednje komade: novi obračun za kupca.
    if (err instanceof MerchStockError) throw new CartChangedError(await quoteCart(req.items));
    throw err;
  }

  const publicOrder = toPublicOrder(order, settings);
  const path = statusPath(order.id, token);
  await notifyNewOrder(order, publicOrder, settings, { status: `${siteUrl(opts.origin)}${path}`, console: consoleUrl(opts.origin, order.id) });
  return { order: publicOrder, token, statusPath: path };
}

/** Porudžbina za kupca: samo uz ispravan token iz mejla / potvrde. */
export async function getOrderForBuyer(id: string, token: string | null | undefined): Promise<MerchOrderPublic | null> {
  if (!verifyStatusToken(id, token)) return null;
  const store = merchStore();
  const order = await store.getOrder(id);
  if (!order) return null;
  return toPublicOrder(order, await store.getSettings());
}

/**
 * Izmena porudžbine (konzola, API): status po pravilima prelaza, broj pošiljke i kurir (obavezni za
 * „Poslata"), link za plaćanje. Kupac dobija mejl kad se promeni status ili stigne link za plaćanje.
 */
export async function updateOrder(
  id: string,
  update: MerchOrderUpdate,
  actor: MerchEventActor,
  opts: { origin?: string } = {},
): Promise<MerchOrder> {
  const store = merchStore();
  const [order, settings] = await Promise.all([store.getOrder(id), store.getSettings()]);
  if (!order) throw new OrderUpdateError("not_found");

  const next = update.status ?? order.status;
  const statusChanged = next !== order.status;
  if (statusChanged && !canTransition(order.status, next)) throw new OrderUpdateError("invalid_transition");

  const tracking = update.trackingNumber !== undefined ? update.trackingNumber : order.trackingNumber;
  let courier = update.courier !== undefined ? update.courier : order.courier;
  if (requiresTracking(next)) {
    if (!tracking) throw new OrderUpdateError("tracking_required");
    courier ||= settings.delivery.courier;
  }

  const linkAdded = update.paymentLink !== undefined && update.paymentLink !== null && update.paymentLink !== order.paymentLink;
  const updated = await store.updateOrder(
    id,
    {
      status: statusChanged ? next : undefined,
      trackingNumber: update.trackingNumber,
      courier: courier !== order.courier ? courier : undefined,
      paymentLink: update.paymentLink,
    },
    statusChanged || update.note ? { status: next, note: update.note ?? null, actor } : null,
    statusChanged && restocksOn(next),
  );

  if (statusChanged || linkAdded) {
    const token = statusToken(id);
    await notifyStatusChange(updated, toPublicOrder(updated, settings), settings, `${siteUrl(opts.origin)}${statusPath(id, token)}`, {
      statusChanged,
    });
  }
  return updated;
}

export async function listOrders(filter: OrderFilter = {}): Promise<MerchOrder[]> {
  return merchStore().listOrders(filter);
}

export function countByStatus(orders: MerchOrder[]): Record<MerchOrderStatus, number> {
  const counts = Object.fromEntries(MERCH_ORDER_STATUSES.map((s) => [s, 0])) as Record<MerchOrderStatus, number>;
  for (const o of orders) counts[o.status] += 1;
  return counts;
}

const NOT_SOLD: MerchOrderStatus[] = ["cancelled", "returned"];

/** Pregled prodaje (admin i partner). */
export function salesOverview(orders: MerchOrder[], now = new Date()): MerchSalesOverview {
  const sold = orders.filter((o) => !NOT_SOLD.includes(o.status));
  const since = now.getTime() - 30 * 86_400_000;
  const recent = sold.filter((o) => Date.parse(o.createdAt) >= since);
  const top = new Map<string, { productId: string; name: string; quantity: number; revenueCents: number }>();
  for (const o of sold) {
    for (const i of o.items) {
      const t = top.get(i.productId) ?? { productId: i.productId, name: i.productName, quantity: 0, revenueCents: 0 };
      t.quantity += i.quantity;
      t.revenueCents += i.lineTotalCents;
      top.set(i.productId, t);
    }
  }
  const revenueCents = sold.reduce((s, o) => s + o.subtotalCents, 0);
  return {
    orders: orders.length,
    revenueCents,
    averageOrderCents: sold.length ? Math.round(revenueCents / sold.length) : 0,
    last30Days: { orders: recent.length, revenueCents: recent.reduce((s, o) => s + o.subtotalCents, 0) },
    byStatus: countByStatus(orders),
    topProducts: [...top.values()].sort((a, b) => b.quantity - a.quantity).slice(0, 5),
    currency: "RSD",
  };
}

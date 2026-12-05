import { beforeEach, describe, expect, it, vi } from "vitest";
import type { MerchCustomer, MerchOrderStatus } from "@/types";
import { MERCH_ORDER_STATUSES } from "@/types";
import { clearOutbox, getOutbox } from "@/lib/email/mock";
import { bearerKey, createApiKey, generateApiKey, hashApiKey, verifyApiKey } from "./api-keys";
import { productSoldOut, variantAvailability, variantMaxQuantity } from "./catalog";
import { csvCell, ordersToCsv } from "./csv";
import { CartChangedError, getOrderForBuyer, OrderUpdateError, placeOrder, quoteCart, salesOverview, updateOrder } from "./orders";
import { buildQuote, deliveryPrice, normalizeCart } from "./pricing";
import { seedMerchProducts, seedMerchSettings } from "./seed";
import { canTransition, isFinal, STATUS_TRANSITIONS } from "./status";
import { memoryMerchStore, resetMerchMemory } from "./store";
import { statusToken, verifyStatusToken } from "./token";
import { customerSchema, orderRequestSchema, orderUpdateSchema, productInputSchema } from "./validation";
import { signWebhook, verifyWebhookSignature, deliverWebhook, webhookPayload } from "./webhook";

const tshirt = seedMerchProducts.find((p) => p.slug === "majica-planine")!;
const buff = seedMerchProducts.find((p) => p.slug === "marama-vetar")!;
const v = (slug: string, color: string | null, size: string | null) =>
  seedMerchProducts.find((p) => p.slug === slug)!.variants.find((x) => x.color === color && x.size === size)!;

const customer: MerchCustomer = {
  name: "Ana Anić",
  phone: "+381 64 123 4567",
  email: "ana@primer.rs",
  address: "Bulevar 1",
  city: "Novi Sad",
  postalCode: "21000",
  note: null,
};

beforeEach(() => {
  resetMerchMemory();
  clearOutbox();
});

describe("catalog availability", () => {
  it("knows stock, made-to-order and sold-out variants", () => {
    expect(variantAvailability(v("majica-planine", "crna", "M"))).toBe("in_stock");
    expect(variantAvailability(v("majica-planine", "crna", "S"))).toBe("sold_out");
    expect(variantAvailability(v("poster-mapa-ruta", null, "30×40"))).toBe("made_to_order");
    expect(variantMaxQuantity(v("majica-planine", "maslinasta", "S"))).toBe(2);
    expect(variantMaxQuantity(v("poster-mapa-ruta", null, "50×70"))).toBe(10);
    expect(productSoldOut(buff)).toBe(true);
    expect(productSoldOut(tshirt)).toBe(false);
  });
});

describe("price calculation (server-side)", () => {
  it("uses server prices, variant overrides and delivery rules", () => {
    const q = buildQuote(
      [
        { variantId: v("majica-planine", "crna", "M").id, quantity: 2 },
        { variantId: v("majica-planine", "crna", "XXL").id, quantity: 1 },
      ],
      seedMerchProducts,
      seedMerchSettings,
    );
    expect(q.lines.map((l) => l.unitPriceCents)).toEqual([249_000, 269_000]);
    expect(q.subtotalCents).toBe(2 * 249_000 + 269_000);
    expect(q.deliveryCents).toBe(45_000); // 7.670 RSD je ispod praga od 8.000 RSD
  });

  it("charges delivery below the free threshold and none above it", () => {
    expect(deliveryPrice(500_000, seedMerchSettings.delivery)).toBe(45_000);
    expect(deliveryPrice(800_000, seedMerchSettings.delivery)).toBe(0);
    expect(deliveryPrice(0, seedMerchSettings.delivery)).toBe(0);
  });

  it("reduces quantity to stock and flags sold-out / unknown items", () => {
    const q = buildQuote(
      [
        { variantId: v("majica-planine", "maslinasta", "S").id, quantity: 5 },
        { variantId: v("majica-planine", "crna", "S").id, quantity: 1 },
        { variantId: "00000000-0000-4000-a000-000000000000", quantity: 1 },
      ],
      seedMerchProducts,
      seedMerchSettings,
    );
    expect(q.lines.map((l) => [l.quantity, l.issue])).toEqual([
      [2, "quantity_reduced"],
      [0, "sold_out"],
      [0, "not_found"],
    ]);
    expect(q.ok).toBe(false);
  });

  it("merges duplicate lines and adds production days for made-to-order", () => {
    expect(normalizeCart([{ variantId: "a", quantity: 1 }, { variantId: "a", quantity: 2 }])).toEqual([{ variantId: "a", quantity: 3 }]);
    const q = buildQuote([{ variantId: v("poster-mapa-ruta", null, "50×70").id, quantity: 1 }], seedMerchProducts, seedMerchSettings);
    expect(q.lines[0].unitPriceCents).toBe(329_000);
    expect(q.hasMadeToOrder).toBe(true);
    expect(q.deliveryDays).toEqual({ min: 2 + 5, max: 4 + 7 });
    expect(q.totalCents).toBe(329_000 + 45_000);
  });
});

describe("order validation", () => {
  const valid = {
    items: [{ variantId: v("majica-planine", "crna", "M").id, quantity: 1 }],
    customer,
    paymentMethod: "cod",
    acceptTerms: true,
  };

  it("accepts a valid order and normalizes optional fields", () => {
    const r = orderRequestSchema.safeParse({ ...valid, customer: { ...customer, email: "", note: "  " } });
    expect(r.success).toBe(true);
    expect(r.data!.customer.email).toBeNull();
    expect(r.data!.customer.note).toBeNull();
  });

  it("rejects missing terms, bad phone, postal code, single name, quantity and unknown payment", () => {
    expect(orderRequestSchema.safeParse({ ...valid, acceptTerms: false }).success).toBe(false);
    expect(customerSchema.safeParse({ ...customer, phone: "123" }).success).toBe(false);
    expect(customerSchema.safeParse({ ...customer, phone: "abc12345678" }).success).toBe(false);
    expect(customerSchema.safeParse({ ...customer, postalCode: "2100" }).success).toBe(false);
    expect(customerSchema.safeParse({ ...customer, name: "Ana" }).success).toBe(false);
    expect(customerSchema.safeParse({ ...customer, email: "nije-email" }).success).toBe(false);
    expect(orderRequestSchema.safeParse({ ...valid, items: [{ ...valid.items[0], quantity: 11 }] }).success).toBe(false);
    expect(orderRequestSchema.safeParse({ ...valid, items: [] }).success).toBe(false);
    expect(orderRequestSchema.safeParse({ ...valid, paymentMethod: "card" }).success).toBe(false);
  });

  it("validates product input: variants must reference known colors/sizes and have stock", () => {
    const base = {
      slug: "nova-majica",
      name: "Nova",
      description: "",
      details: [],
      priceCents: 100_000,
      colors: [{ key: "crna", label: "Crna", hex: "#000000" }],
      sizes: ["M"],
      variants: [{ sku: "N-1", color: "crna", size: "M", stock: 3, madeToOrder: false, priceCents: null, active: true }],
      images: [{ url: "/images/merch/x.jpg", alt: "", color: null }],
      sizeChart: null,
      active: true,
      sortOrder: 1,
    };
    expect(productInputSchema.safeParse(base).success).toBe(true);
    expect(productInputSchema.safeParse({ ...base, variants: [{ ...base.variants[0], color: "plava" }] }).success).toBe(false);
    expect(productInputSchema.safeParse({ ...base, variants: [{ ...base.variants[0], stock: null }] }).success).toBe(false);
    expect(productInputSchema.safeParse({ ...base, images: [{ url: "javascript:alert(1)", alt: "", color: null }] }).success).toBe(false);
    expect(orderUpdateSchema.safeParse({ paymentLink: "http://insecure.rs" }).success).toBe(false);
    expect(orderUpdateSchema.safeParse({ paymentLink: "https://pay.partner.rs/x" }).success).toBe(true);
  });
});

describe("status transitions", () => {
  it("moves forward and ends at cancelled/returned", () => {
    expect(canTransition("new", "confirmed")).toBe(true);
    expect(canTransition("in_production", "shipped")).toBe(true);
    expect(canTransition("shipped", "delivered")).toBe(true);
    expect(canTransition("delivered", "returned")).toBe(true);
    expect(canTransition("shipped", "new")).toBe(false);
    expect(canTransition("delivered", "cancelled")).toBe(false);
    expect(isFinal("cancelled")).toBe(true);
    expect(isFinal("returned")).toBe(true);
    for (const s of MERCH_ORDER_STATUSES) expect(STATUS_TRANSITIONS[s as MerchOrderStatus]).not.toContain(s);
  });
});

describe("status token", () => {
  it("verifies only the token for the same order and secret", () => {
    const t = statusToken("order-1", "secret");
    expect(verifyStatusToken("order-1", t, "secret")).toBe(true);
    expect(verifyStatusToken("order-2", t, "secret")).toBe(false);
    expect(verifyStatusToken("order-1", t, "other")).toBe(false);
    expect(verifyStatusToken("order-1", t.slice(0, -1) + (t.endsWith("0") ? "1" : "0"), "secret")).toBe(false);
    expect(verifyStatusToken("order-1", null, "secret")).toBe(false);
    expect(verifyStatusToken("order-1", "nije-hex", "secret")).toBe(false);
  });
});

describe("webhook signature", () => {
  it("signs t.body and rejects tampering and stale timestamps", () => {
    const body = JSON.stringify({ a: 1 });
    const header = signWebhook("whsec_x", body, 1_700_000_000);
    expect(header).toMatch(/^t=1700000000,v1=[0-9a-f]{64}$/);
    expect(verifyWebhookSignature("whsec_x", body, header, 1_700_000_100)).toBe(true);
    expect(verifyWebhookSignature("whsec_x", body + " ", header, 1_700_000_100)).toBe(false);
    expect(verifyWebhookSignature("whsec_y", body, header, 1_700_000_100)).toBe(false);
    expect(verifyWebhookSignature("whsec_x", body, header, 1_700_001_000)).toBe(false);
    expect(verifyWebhookSignature("whsec_x", body, null)).toBe(false);
  });

  it("delivers with event headers and a verifiable signature", async () => {
    const calls: { headers: Record<string, string>; body: string }[] = [];
    const fake = vi.fn(async (_url: string | URL | Request, init?: RequestInit) => {
      calls.push({ headers: init!.headers as Record<string, string>, body: init!.body as string });
      return new Response("ok");
    }) as unknown as typeof fetch;
    const created = await placeOrder({ items: [{ variantId: v("solja-logor", "bela", null).id, quantity: 1 }], customer, paymentMethod: "cod" });
    const order = (await memoryMerchStore.getOrder(created.order.id))!;
    expect(await deliverWebhook("https://partner.rs/hook", "whsec_x", webhookPayload("order.created", order), fake)).toBe(200);
    expect(calls[0].headers["X-IA-Event"]).toBe("order.created");
    expect(verifyWebhookSignature("whsec_x", calls[0].body, calls[0].headers["X-IA-Signature"])).toBe(true);
    expect(JSON.parse(calls[0].body).data.order.number).toBe(order.number);
  });
});

describe("API keys", () => {
  it("generates prefixed keys and stores only a hash", async () => {
    const k = generateApiKey();
    expect(k).toMatch(/^iap_[0-9A-Za-z]{40}$/);
    expect(hashApiKey(k)).not.toContain(k.slice(4));
    const created = await createApiKey("Magacin");
    expect(created.secret.startsWith(created.key.prefix)).toBe(true);
    const stored = await memoryMerchStore.listKeys();
    expect(stored[0].hash).toBe(hashApiKey(created.secret));
    expect(JSON.stringify(stored)).not.toContain(created.secret);
  });

  it("accepts the right key, rejects wrong/revoked keys and bad headers", async () => {
    const { key, secret } = await createApiKey("ERP");
    expect(bearerKey(`Bearer ${secret}`)).toBe(secret);
    expect(bearerKey(`Basic ${secret}`)).toBeNull();
    expect(bearerKey("Bearer nije-nas-kljuc")).toBeNull();
    expect((await verifyApiKey(secret))?.id).toBe(key.id);
    expect(await verifyApiKey(secret.slice(0, -1) + "x")).toBeNull();
    await memoryMerchStore.revokeKey(key.id, new Date().toISOString());
    expect(await verifyApiKey(secret)).toBeNull();
  });
});

describe("orders (demo memory store)", () => {
  const mug = () => v("solja-logor", "bela", null);

  it("places an order with server prices, decrements stock and notifies buyer + partner", async () => {
    const before = mug().stock!;
    const created = await placeOrder({ items: [{ variantId: mug().id, quantity: 2 }], customer, paymentMethod: "cod" });
    expect(created.order.number).toBe("M-1001");
    expect(created.order.totalCents).toBe(2 * 149_000 + 45_000);
    expect(created.statusPath).toBe(`/merch/porudzbina/${created.order.id}?t=${created.token}`);
    const product = (await memoryMerchStore.listProducts()).find((p) => p.slug === "solja-logor")!;
    expect(product.variants[0].stock).toBe(before - 2);
    const kinds = getOutbox().map((e) => e.kind).sort();
    expect(kinds).toEqual(["merch_order_buyer", "merch_order_partner"]);
    const buyerMail = getOutbox().find((e) => e.kind === "merch_order_buyer")!;
    expect(buyerMail.html).toContain("Primer Partner d.o.o.");
    expect(buyerMail.links.some((l) => l.includes(created.statusPath.replace(/&/g, "&")))).toBe(true);
  });

  it("skips the buyer email when only a phone is given", async () => {
    await placeOrder({ items: [{ variantId: mug().id, quantity: 1 }], customer: { ...customer, email: null }, paymentMethod: "cod" });
    expect(getOutbox().map((e) => e.kind)).toEqual(["merch_order_partner"]);
  });

  it("rejects a changed cart (price/stock) and a disabled payment method", async () => {
    const item = { variantId: mug().id, quantity: 1 };
    await expect(placeOrder({ items: [item], customer, paymentMethod: "cod", expectedTotalCents: 1 })).rejects.toBeInstanceOf(CartChangedError);
    await expect(
      placeOrder({ items: [{ variantId: v("majica-planine", "crna", "S").id, quantity: 1 }], customer, paymentMethod: "cod" }),
    ).rejects.toBeInstanceOf(CartChangedError);
    const s = await memoryMerchStore.getSettings();
    await memoryMerchStore.saveSettings({ ...s, paymentMethods: ["cod"] });
    await expect(placeOrder({ items: [item], customer, paymentMethod: "bank_ips" })).rejects.toMatchObject({ code: "payment_method_unavailable" });
  });

  it("never oversells the last items", async () => {
    const last = v("majica-planine", "maslinasta", "XXL"); // 1 komad
    await placeOrder({ items: [{ variantId: last.id, quantity: 1 }], customer, paymentMethod: "cod" });
    await expect(placeOrder({ items: [{ variantId: last.id, quantity: 1 }], customer, paymentMethod: "cod" })).rejects.toBeInstanceOf(
      CartChangedError,
    );
  });

  it("shows the order to the buyer only with the right token", async () => {
    const { order, token } = await placeOrder({ items: [{ variantId: mug().id, quantity: 1 }], customer, paymentMethod: "bank_ips" });
    expect((await getOrderForBuyer(order.id, token))?.number).toBe(order.number);
    expect(await getOrderForBuyer(order.id, statusToken("drugi-id"))).toBeNull();
    expect(await getOrderForBuyer(order.id, undefined)).toBeNull();
    expect((await getOrderForBuyer(order.id, token))!.partner.bank?.account).toBe("160-0000000000000-00");
  });

  it("enforces transitions, requires tracking for shipped, emails the buyer and restocks on cancel", async () => {
    const before = mug().stock!;
    const { order, token } = await placeOrder({ items: [{ variantId: mug().id, quantity: 3 }], customer, paymentMethod: "cod" });
    clearOutbox();
    await expect(updateOrder(order.id, { status: "delivered" }, "partner")).rejects.toMatchObject({ code: "invalid_transition" });
    await expect(updateOrder(order.id, { status: "shipped" }, "partner")).rejects.toBeInstanceOf(OrderUpdateError);
    const shipped = await updateOrder(order.id, { status: "shipped", trackingNumber: "PE123456789RS" }, "partner");
    expect(shipped.courier).toBe("Post Express");
    expect(shipped.events.map((e) => e.status)).toEqual(["new", "shipped"]);
    const mail = getOutbox()[0];
    expect(mail.kind).toBe("merch_status");
    expect(mail.html).toContain("PE123456789RS");
    expect((await getOrderForBuyer(order.id, token))!.timeline.map((t) => t.status)).toEqual(["new", "shipped"]);

    const second = await placeOrder({ items: [{ variantId: mug().id, quantity: 2 }], customer, paymentMethod: "cod" });
    await updateOrder(second.order.id, { status: "cancelled" }, "partner");
    const stock = (await memoryMerchStore.listProducts()).find((p) => p.slug === "solja-logor")!.variants[0].stock;
    expect(stock).toBe(before - 3);
    await expect(updateOrder(second.order.id, { status: "confirmed" }, "partner")).rejects.toMatchObject({ code: "invalid_transition" });
  });

  it("emails the payment link when the partner adds it", async () => {
    const { order } = await placeOrder({ items: [{ variantId: mug().id, quantity: 1 }], customer, paymentMethod: "partner_link" });
    clearOutbox();
    await updateOrder(order.id, { status: "awaiting_payment", paymentLink: "https://pay.partner.rs/abc" }, "partner");
    expect(getOutbox()[0].links).toContain("https://pay.partner.rs/abc");
  });

  it("quotes from the live store and builds a sales overview and CSV", async () => {
    const q = await quoteCart([{ variantId: mug().id, quantity: 1 }]);
    expect(q.partner.company.name).toBe("Primer Partner d.o.o.");
    await placeOrder({ items: [{ variantId: mug().id, quantity: 1 }], customer: { ...customer, name: '=HYPERLINK("x") Anić' }, paymentMethod: "cod" });
    const orders = await memoryMerchStore.listOrders();
    const o = salesOverview(orders);
    expect(o.orders).toBe(1);
    expect(o.revenueCents).toBe(149_000);
    expect(o.topProducts[0].name).toBe("Šolja Logor");
    const csv = ordersToCsv(orders);
    expect(csv.startsWith("﻿")).toBe(true);
    expect(csv).toContain(`"'=HYPERLINK(""x"") Anić"`);
    expect(csvCell("a;b")).toBe('"a;b"');
    expect((await memoryMerchStore.listOrders({ q: "123 4567" })).length).toBe(1);
    expect((await memoryMerchStore.listOrders({ status: "shipped" })).length).toBe(0);
  });
});

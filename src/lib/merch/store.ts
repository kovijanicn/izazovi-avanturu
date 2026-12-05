import { randomUUID } from "node:crypto";
import type {
  MerchApiKey,
  MerchApiLogEntry,
  MerchBankDetails,
  MerchCompany,
  MerchCurrency,
  MerchCustomer,
  MerchDeliverySettings,
  MerchEventActor,
  MerchOrder,
  MerchOrderEvent,
  MerchOrderItem,
  MerchOrderStatus,
  MerchPaymentMethod,
  MerchProduct,
} from "@/types";
import { hasSupabase, hasSupabaseAdmin } from "@/lib/env";
import { createAdminClient, createPublicClient } from "@/lib/supabase/server";

/**
 * Skladište merch-a.
 * - Supabase: tabele iz `supabase/migrations/0007_merch.sql` (upis samo service role).
 * - Demo / bez Supabase-a: memorija servera (seed iz `seed.ts`), kao admin i zaštita sadržaja.
 */

export interface StoredMerchSettings {
  company: MerchCompany;
  paymentMethods: MerchPaymentMethod[];
  bank: MerchBankDetails | null;
  delivery: MerchDeliverySettings;
  production: { daysMin: number; daysMax: number };
  returnsSummary: string;
  termsText: string;
  notifications: { email: string | null; telegramChatId: string | null; telegramBotToken: string | null };
  webhook: { url: string | null; secret: string | null };
  isExample: boolean;
  updatedAt: string;
}

export interface OrderDraft {
  id: string;
  customer: MerchCustomer;
  items: MerchOrderItem[];
  subtotalCents: number;
  deliveryCents: number;
  totalCents: number;
  currency: MerchCurrency;
  paymentMethod: MerchPaymentMethod;
  statusTokenHash: string;
  createdAt: string;
}

export interface OrderPatch {
  status?: MerchOrderStatus;
  trackingNumber?: string | null;
  courier?: string | null;
  paymentLink?: string | null;
}

export interface OrderFilter {
  status?: MerchOrderStatus;
  /** Pretraga: broj, ime, telefon, email, grad. */
  q?: string;
  /** ISO: samo porudžbine menjane posle ovog trenutka. */
  since?: string;
  limit?: number;
}

export interface StoredApiKey extends MerchApiKey {
  hash: string;
}

export class MerchStockError extends Error {
  constructor(public variantIds: string[]) {
    super("out_of_stock");
    this.name = "MerchStockError";
  }
}

export class MerchStoreError extends Error {
  constructor(public code: "not_found" | "slug_taken" | "read_only" | "has_orders") {
    super(code);
    this.name = "MerchStoreError";
  }
}

export interface MerchStore {
  readonly kind: "memory" | "supabase";
  listProducts(opts?: { includeInactive?: boolean }): Promise<MerchProduct[]>;
  saveProduct(product: MerchProduct): Promise<MerchProduct>;
  deleteProduct(id: string): Promise<void>;
  getSettings(): Promise<StoredMerchSettings>;
  saveSettings(settings: StoredMerchSettings): Promise<void>;
  /** Atomično: proverava i umanjuje zalihe, upisuje porudžbinu i prvi događaj (`new`). */
  createOrder(draft: OrderDraft): Promise<MerchOrder>;
  getOrder(id: string): Promise<MerchOrder | null>;
  /** Heš tokena statusa (za proveru bez tajne u bazi). */
  getOrderTokenHash(id: string): Promise<string | null>;
  listOrders(filter?: OrderFilter): Promise<MerchOrder[]>;
  /** Menja porudžbinu, dodaje događaj; `restock` vraća zalihe (otkazivanje). */
  updateOrder(
    id: string,
    patch: OrderPatch,
    event: { status: MerchOrderStatus; note: string | null; actor: MerchEventActor } | null,
    restock: boolean,
  ): Promise<MerchOrder>;
  listKeys(): Promise<StoredApiKey[]>;
  insertKey(key: StoredApiKey): Promise<void>;
  findKeyByHash(hash: string): Promise<StoredApiKey | null>;
  touchKey(id: string, at: string): Promise<void>;
  revokeKey(id: string, at: string): Promise<boolean>;
  insertLog(entry: MerchApiLogEntry & { keyId: string | null; ipHash: string }): Promise<void>;
  listLog(limit: number): Promise<MerchApiLogEntry[]>;
}

// ───────────────────────── memorija (demo) ─────────────────────────

interface MemoryState {
  products: MerchProduct[];
  settings: StoredMerchSettings;
  orders: (MerchOrder & { tokenHash: string })[];
  keys: StoredApiKey[];
  log: (MerchApiLogEntry & { keyId: string | null })[];
  seq: number;
}

const g = globalThis as typeof globalThis & { __iaMerch?: MemoryState; __iaMerchSeed?: () => MemoryState };

let freshState: (() => MemoryState) | null = null;

/** Seed se učitava lenjo (izbegava kružni import seed ↔ store). */
async function memoryState(): Promise<MemoryState> {
  if (g.__iaMerch) return g.__iaMerch;
  if (!freshState) {
    const { seedMerchProducts, seedMerchSettings } = await import("./seed");
    freshState = () =>
      structuredClone({ products: seedMerchProducts, settings: seedMerchSettings, orders: [], keys: [], log: [], seq: 1000 });
  }
  return (g.__iaMerch ??= freshState());
}

/** Vraća seed stanje (testovi). */
export function resetMerchMemory(): void {
  g.__iaMerch = undefined;
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars -- izbacuje tajno polje
const strip = ({ tokenHash: _t, ...o }: MerchOrder & { tokenHash: string }): MerchOrder => structuredClone(o);

function matches(o: MerchOrder, f: OrderFilter): boolean {
  if (f.status && o.status !== f.status) return false;
  if (f.since && o.updatedAt <= f.since) return false;
  if (f.q) {
    const q = f.q.trim().toLowerCase();
    const digits = q.replace(/\D/g, "");
    const hay = [o.number, o.customer.name, o.customer.email ?? "", o.customer.city, o.trackingNumber ?? ""].join(" ").toLowerCase();
    if (!hay.includes(q) && !(digits.length >= 4 && o.customer.phone.replace(/\D/g, "").includes(digits))) return false;
  }
  return true;
}

export const memoryMerchStore: MerchStore = {
  kind: "memory",
  async listProducts(opts = {}) {
    const s = await memoryState();
    return structuredClone(s.products.filter((p) => opts.includeInactive || p.active)).sort((a, b) => a.sortOrder - b.sortOrder);
  },
  async saveProduct(product) {
    const s = await memoryState();
    if (s.products.some((p) => p.slug === product.slug && p.id !== product.id)) throw new MerchStoreError("slug_taken");
    const i = s.products.findIndex((p) => p.id === product.id);
    if (i >= 0) s.products[i] = structuredClone(product);
    else s.products.push(structuredClone(product));
    return structuredClone(product);
  },
  async deleteProduct(id) {
    const s = await memoryState();
    if (!s.products.some((p) => p.id === id)) throw new MerchStoreError("not_found");
    if (s.orders.some((o) => o.items.some((it) => it.productId === id))) throw new MerchStoreError("has_orders");
    s.products = s.products.filter((p) => p.id !== id);
  },
  async getSettings() {
    return structuredClone((await memoryState()).settings);
  },
  async saveSettings(settings) {
    (await memoryState()).settings = structuredClone(settings);
  },
  async createOrder(draft) {
    const s = await memoryState();
    const short: string[] = [];
    for (const item of draft.items) {
      const v = s.products.flatMap((p) => p.variants).find((x) => x.id === item.variantId);
      if (!v || !v.active) short.push(item.variantId);
      else if (!v.madeToOrder && (v.stock ?? 0) < item.quantity) short.push(item.variantId);
    }
    if (short.length) throw new MerchStockError(short);
    for (const item of draft.items) {
      const v = s.products.flatMap((p) => p.variants).find((x) => x.id === item.variantId)!;
      if (!v.madeToOrder) v.stock = (v.stock ?? 0) - item.quantity;
    }
    s.seq += 1;
    const order: MerchOrder & { tokenHash: string } = {
      id: draft.id,
      number: `M-${s.seq}`,
      status: "new",
      customer: draft.customer,
      items: draft.items,
      subtotalCents: draft.subtotalCents,
      deliveryCents: draft.deliveryCents,
      totalCents: draft.totalCents,
      currency: draft.currency,
      paymentMethod: draft.paymentMethod,
      paymentLink: null,
      trackingNumber: null,
      courier: null,
      events: [{ id: randomUUID(), status: "new", note: null, actor: "buyer", createdAt: draft.createdAt }],
      createdAt: draft.createdAt,
      updatedAt: draft.createdAt,
      tokenHash: draft.statusTokenHash,
    };
    s.orders.unshift(order);
    if (s.orders.length > 2000) s.orders.length = 2000;
    return strip(order);
  },
  async getOrder(id) {
    const o = (await memoryState()).orders.find((x) => x.id === id);
    return o ? strip(o) : null;
  },
  async getOrderTokenHash(id) {
    return (await memoryState()).orders.find((x) => x.id === id)?.tokenHash ?? null;
  },
  async listOrders(filter = {}) {
    const list = (await memoryState()).orders.filter((o) => matches(o, filter)).map(strip);
    return list.slice(0, filter.limit ?? 500);
  },
  async updateOrder(id, patch, event, restock) {
    const s = await memoryState();
    const o = s.orders.find((x) => x.id === id);
    if (!o) throw new MerchStoreError("not_found");
    const now = new Date().toISOString();
    Object.assign(o, Object.fromEntries(Object.entries(patch).filter(([, v]) => v !== undefined)));
    if (event) o.events.push({ id: randomUUID(), ...event, createdAt: now });
    o.updatedAt = now;
    if (restock) {
      for (const item of o.items) {
        const v = s.products.flatMap((p) => p.variants).find((x) => x.id === item.variantId);
        if (v && !v.madeToOrder && !item.madeToOrder) v.stock = (v.stock ?? 0) + item.quantity;
      }
    }
    return strip(o);
  },
  async listKeys() {
    return structuredClone((await memoryState()).keys);
  },
  async insertKey(key) {
    (await memoryState()).keys.unshift(structuredClone(key));
  },
  async findKeyByHash(hash) {
    const k = (await memoryState()).keys.find((x) => x.hash === hash);
    return k ? structuredClone(k) : null;
  },
  async touchKey(id, at) {
    const k = (await memoryState()).keys.find((x) => x.id === id);
    if (k) k.lastUsedAt = at;
  },
  async revokeKey(id, at) {
    const k = (await memoryState()).keys.find((x) => x.id === id);
    if (!k) return false;
    k.revokedAt ??= at;
    return true;
  },
  async insertLog(entry) {
    const s = await memoryState();
    s.log.unshift({ id: entry.id, keyId: entry.keyId, keyPrefix: entry.keyPrefix, method: entry.method, path: entry.path, status: entry.status, createdAt: entry.createdAt });
    if (s.log.length > 500) s.log.length = 500;
  },
  async listLog(limit) {
    return (await memoryState()).log.slice(0, limit).map((e) => ({ id: e.id, keyPrefix: e.keyPrefix, method: e.method, path: e.path, status: e.status, createdAt: e.createdAt }));
  },
};

// ───────────────────────── Supabase ─────────────────────────

/* eslint-disable @typescript-eslint/no-explicit-any -- redovi iz Supabase-a se mapiraju ručno. */

function admin() {
  const c = createAdminClient();
  if (!c) throw new MerchStoreError("read_only");
  return c;
}
const reader = () => createAdminClient() ?? createPublicClient()!;

function check<T>(res: { data: T; error: { message: string; code?: string } | null }): T {
  if (res.error) {
    if (res.error.code === "23505") throw new MerchStoreError("slug_taken");
    if (res.error.code === "23503") throw new MerchStoreError("has_orders");
    throw new Error(`merch store: ${res.error.message}`);
  }
  return res.data;
}

const PRODUCT_SELECT = "*, product_variants(*), product_images(*), size_charts(*)";

function rowToProduct(r: any): MerchProduct {
  const chart = Array.isArray(r.size_charts) ? r.size_charts[0] : r.size_charts;
  return {
    id: r.id,
    slug: r.slug,
    name: r.name,
    description: r.description,
    details: r.details ?? [],
    priceCents: r.price_cents,
    currency: "RSD",
    colors: r.colors ?? [],
    sizes: r.sizes ?? [],
    variants: [...(r.product_variants ?? [])]
      .sort((a: any, b: any) => a.sort_order - b.sort_order)
      .map((v: any) => ({
        id: v.id,
        sku: v.sku,
        color: v.color,
        size: v.size,
        stock: v.stock,
        madeToOrder: v.made_to_order,
        priceCents: v.price_cents,
        active: v.active,
      })),
    images: [...(r.product_images ?? [])]
      .sort((a: any, b: any) => a.sort_order - b.sort_order)
      .map((i: any) => ({ url: i.url, alt: i.alt, color: i.color })),
    sizeChart: chart ? { columns: chart.columns, rows: chart.rows, note: chart.note } : null,
    active: r.active,
    isExample: r.is_example,
    sortOrder: r.sort_order,
    updatedAt: r.updated_at,
  };
}

const ORDER_SELECT = "*, merch_order_items(*), merch_order_events(*)";

function rowToOrder(r: any): MerchOrder {
  return {
    id: r.id,
    number: r.number,
    status: r.status,
    customer: {
      name: r.customer_name,
      phone: r.phone,
      email: r.email,
      address: r.address,
      city: r.city,
      postalCode: r.postal_code,
      note: r.note,
    },
    items: [...(r.merch_order_items ?? [])]
      .sort((a: any, b: any) => a.sort_order - b.sort_order)
      .map((i: any) => ({
        id: i.id,
        productId: i.product_id,
        variantId: i.variant_id,
        productName: i.product_name,
        sku: i.sku,
        colorLabel: i.color_label,
        size: i.size,
        imageUrl: i.image_url,
        unitPriceCents: i.unit_price_cents,
        quantity: i.quantity,
        lineTotalCents: i.line_total_cents,
        madeToOrder: i.made_to_order,
      })),
    subtotalCents: r.subtotal_cents,
    deliveryCents: r.delivery_cents,
    totalCents: r.total_cents,
    currency: "RSD",
    paymentMethod: r.payment_method,
    paymentLink: r.payment_link,
    trackingNumber: r.tracking_number,
    courier: r.courier,
    events: [...(r.merch_order_events ?? [])]
      .sort((a: any, b: any) => (a.created_at < b.created_at ? -1 : 1))
      .map((e: any) => ({ id: String(e.id), status: e.status, note: e.note, actor: e.actor, createdAt: e.created_at }) as MerchOrderEvent),
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

const keyRow = (r: any): StoredApiKey => ({
  id: r.id,
  name: r.name,
  prefix: r.prefix,
  hash: r.key_hash,
  createdAt: r.created_at,
  lastUsedAt: r.last_used_at,
  revokedAt: r.revoked_at,
});

export const supabaseMerchStore: MerchStore = {
  kind: "supabase",
  async listProducts(opts = {}) {
    let q = reader().from("products").select(PRODUCT_SELECT).order("sort_order");
    if (!opts.includeInactive) q = q.eq("active", true);
    return (check(await q) as any[]).map(rowToProduct);
  },
  async saveProduct(p) {
    const db = admin();
    check(
      await db.from("products").upsert({
        id: p.id,
        slug: p.slug,
        name: p.name,
        description: p.description,
        details: p.details,
        price_cents: p.priceCents,
        currency: p.currency,
        colors: p.colors,
        sizes: p.sizes,
        active: p.active,
        is_example: p.isExample,
        sort_order: p.sortOrder,
        updated_at: p.updatedAt,
      }),
    );
    const existing = (check(await db.from("product_variants").select("id").eq("product_id", p.id)) as { id: string }[]).map((v) => v.id);
    const keep = new Set(p.variants.map((v) => v.id));
    const removed = existing.filter((id) => !keep.has(id));
    // Varijanta iz stare porudžbine se ne briše (FK), nego isključuje.
    for (const id of removed) {
      const del = await db.from("product_variants").delete().eq("id", id);
      if (del.error) check(await db.from("product_variants").update({ active: false }).eq("id", id));
    }
    if (p.variants.length) {
      check(
        await db.from("product_variants").upsert(
          p.variants.map((v, i) => ({
            id: v.id,
            product_id: p.id,
            sku: v.sku,
            color: v.color,
            size: v.size,
            stock: v.madeToOrder ? null : v.stock ?? 0,
            made_to_order: v.madeToOrder,
            price_cents: v.priceCents,
            active: v.active,
            sort_order: i,
          })),
        ),
      );
    }
    check(await db.from("product_images").delete().eq("product_id", p.id));
    if (p.images.length) {
      check(
        await db
          .from("product_images")
          .insert(p.images.map((im, i) => ({ product_id: p.id, url: im.url, alt: im.alt, color: im.color, sort_order: i }))),
      );
    }
    if (p.sizeChart) {
      check(
        await db
          .from("size_charts")
          .upsert({ product_id: p.id, columns: p.sizeChart.columns, rows: p.sizeChart.rows, note: p.sizeChart.note }),
      );
    } else {
      check(await db.from("size_charts").delete().eq("product_id", p.id));
    }
    const saved = check(await db.from("products").select(PRODUCT_SELECT).eq("id", p.id).single());
    return rowToProduct(saved);
  },
  async deleteProduct(id) {
    const db = admin();
    const used = check(await db.from("merch_order_items").select("id").eq("product_id", id).limit(1)) as unknown[];
    if (used.length) throw new MerchStoreError("has_orders");
    const res = check(await db.from("products").delete().eq("id", id).select("id")) as unknown[];
    if (!res.length) throw new MerchStoreError("not_found");
  },
  async getSettings() {
    const r: any = check(await admin().from("partner_settings").select("*").eq("id", 1).maybeSingle());
    if (!r) {
      const { seedMerchSettings } = await import("./seed");
      return { ...structuredClone(seedMerchSettings), isExample: true };
    }
    return {
      company: r.company,
      paymentMethods: r.payment_methods,
      bank: r.bank,
      delivery: r.delivery,
      production: r.production,
      returnsSummary: r.returns_summary,
      termsText: r.terms_text,
      notifications: { email: r.notify_email, telegramChatId: r.telegram_chat_id, telegramBotToken: r.telegram_bot_token },
      webhook: { url: r.webhook_url, secret: r.webhook_secret },
      isExample: r.is_example,
      updatedAt: r.updated_at,
    };
  },
  async saveSettings(s) {
    check(
      await admin().from("partner_settings").upsert({
        id: 1,
        company: s.company,
        payment_methods: s.paymentMethods,
        bank: s.bank,
        delivery: s.delivery,
        production: s.production,
        returns_summary: s.returnsSummary,
        terms_text: s.termsText,
        notify_email: s.notifications.email,
        telegram_chat_id: s.notifications.telegramChatId,
        telegram_bot_token: s.notifications.telegramBotToken,
        webhook_url: s.webhook.url,
        webhook_secret: s.webhook.secret,
        is_example: s.isExample,
        updated_at: s.updatedAt,
      }),
    );
  },
  async createOrder(d) {
    const db = admin();
    const res = await db.rpc("merch_create_order", {
      p_order: {
        id: d.id,
        customer_name: d.customer.name,
        phone: d.customer.phone,
        email: d.customer.email,
        address: d.customer.address,
        city: d.customer.city,
        postal_code: d.customer.postalCode,
        note: d.customer.note,
        subtotal_cents: d.subtotalCents,
        delivery_cents: d.deliveryCents,
        total_cents: d.totalCents,
        currency: d.currency,
        payment_method: d.paymentMethod,
        status_token_hash: d.statusTokenHash,
        created_at: d.createdAt,
      },
      p_items: d.items.map((i, n) => ({
        id: i.id,
        product_id: i.productId,
        variant_id: i.variantId,
        product_name: i.productName,
        sku: i.sku,
        color_label: i.colorLabel,
        size: i.size,
        image_url: i.imageUrl,
        unit_price_cents: i.unitPriceCents,
        quantity: i.quantity,
        line_total_cents: i.lineTotalCents,
        made_to_order: i.madeToOrder,
        sort_order: n,
      })),
    });
    if (res.error) {
      const m = /out_of_stock:([0-9a-f-]+)/.exec(res.error.message);
      if (m) throw new MerchStockError([m[1]]);
      throw new Error(`merch create order: ${res.error.message}`);
    }
    return (await this.getOrder(d.id))!;
  },
  async getOrder(id) {
    const r = check(await admin().from("merch_orders").select(ORDER_SELECT).eq("id", id).maybeSingle());
    return r ? rowToOrder(r) : null;
  },
  async getOrderTokenHash(id) {
    const r: any = check(await admin().from("merch_orders").select("status_token_hash").eq("id", id).maybeSingle());
    return r?.status_token_hash ?? null;
  },
  async listOrders(f = {}) {
    let q = admin().from("merch_orders").select(ORDER_SELECT).order("created_at", { ascending: false }).limit(f.limit ?? 500);
    if (f.status) q = q.eq("status", f.status);
    if (f.since) q = q.gt("updated_at", f.since);
    if (f.q) {
      const term = f.q.replace(/[%,()]/g, " ").trim();
      if (term) q = q.or(["number", "customer_name", "email", "city", "phone", "tracking_number"].map((c) => `${c}.ilike.%${term}%`).join(","));
    }
    return (check(await q) as any[]).map(rowToOrder);
  },
  async updateOrder(id, patch, event, restock) {
    const db = admin();
    const now = new Date().toISOString();
    const row: Record<string, unknown> = { updated_at: now };
    if (patch.status !== undefined) row.status = patch.status;
    if (patch.trackingNumber !== undefined) row.tracking_number = patch.trackingNumber;
    if (patch.courier !== undefined) row.courier = patch.courier;
    if (patch.paymentLink !== undefined) row.payment_link = patch.paymentLink;
    const updated = check(await db.from("merch_orders").update(row).eq("id", id).select("id")) as unknown[];
    if (!updated.length) throw new MerchStoreError("not_found");
    if (event) check(await db.from("merch_order_events").insert({ order_id: id, status: event.status, note: event.note, actor: event.actor }));
    if (restock) check(await db.rpc("merch_restock", { p_order_id: id }));
    return (await this.getOrder(id))!;
  },
  async listKeys() {
    return (check(await admin().from("partner_api_keys").select("*").order("created_at", { ascending: false })) as any[]).map(keyRow);
  },
  async insertKey(k) {
    check(
      await admin()
        .from("partner_api_keys")
        .insert({ id: k.id, name: k.name, prefix: k.prefix, key_hash: k.hash, created_at: k.createdAt }),
    );
  },
  async findKeyByHash(hash) {
    const r = check(await admin().from("partner_api_keys").select("*").eq("key_hash", hash).maybeSingle());
    return r ? keyRow(r) : null;
  },
  async touchKey(id, at) {
    await admin().from("partner_api_keys").update({ last_used_at: at }).eq("id", id);
  },
  async revokeKey(id, at) {
    const r = check(await admin().from("partner_api_keys").update({ revoked_at: at }).eq("id", id).is("revoked_at", null).select("id")) as unknown[];
    if (r.length) return true;
    const exists = check(await admin().from("partner_api_keys").select("id").eq("id", id)) as unknown[];
    return exists.length > 0;
  },
  async insertLog(e) {
    await admin().from("partner_api_log").insert({
      key_id: e.keyId,
      key_prefix: e.keyPrefix,
      method: e.method,
      path: e.path,
      status: e.status,
      ip_hash: e.ipHash,
      created_at: e.createdAt,
    });
  },
  async listLog(limit) {
    const rows = check(await admin().from("partner_api_log").select("*").order("created_at", { ascending: false }).limit(limit)) as any[];
    return rows.map((r) => ({ id: String(r.id), keyPrefix: r.key_prefix, method: r.method, path: r.path, status: r.status, createdAt: r.created_at }));
  },
};

/* eslint-enable @typescript-eslint/no-explicit-any */

/** Supabase kad je podešen (čitanje kataloga radi i bez service role), inače memorija. */
export function merchStore(): MerchStore {
  return hasSupabase ? supabaseMerchStore : memoryMerchStore;
}

/** Konzola može da piše: memorija (demo) ili Supabase sa service role ključem. */
export const merchWritable = (): boolean => !hasSupabase || hasSupabaseAdmin;

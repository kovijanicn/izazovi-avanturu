import { randomUUID } from "node:crypto";
import type { Purchase, PurchaseStatus } from "@/types";
import { hasSupabaseAdmin } from "@/lib/env";
import { createAdminClient } from "@/lib/supabase/server";
import type { PaymentProviderName } from "@/lib/payments/provider";

/**
 * Skladište kupovina i pristupa. Sa Supabase-om (service role) piše u `purchases` i
 * `access_grants`; bez njega koristi in-memory skladište (samo za lokalni razvoj).
 */

export interface OrderInput {
  provider: PaymentProviderName;
  providerOrderId: string;
  userId: string;
  tripId: string;
  amountCents: number;
  currency: "EUR";
}

export interface StoredPurchase extends Purchase {
  userId: string;
  provider: PaymentProviderName;
  providerOrderId: string;
  amountCents: number;
}

export interface RecordResult {
  purchase: StoredPurchase;
  /** `false` kad je isti nalog već obrađen (ponovljen webhook). */
  changed: boolean;
}

interface AccessGrant {
  userId: string;
  tripId: string;
  purchaseId: string | null;
  revokedAt: string | null;
}

// ───────────────────────── in-memory ─────────────────────────
interface MemoryStore {
  purchases: Map<string, StoredPurchase>; // ključ: providerOrderId
  grants: Map<string, AccessGrant>; // ključ: `${userId}:${tripId}`
}

// globalThis da bi sve rute (i HMR) delile isto skladište u dev režimu.
const g = globalThis as typeof globalThis & { __iaPurchaseStore?: MemoryStore };
function mem(): MemoryStore {
  g.__iaPurchaseStore ??= { purchases: new Map(), grants: new Map() };
  return g.__iaPurchaseStore;
}

/** Samo za testove. */
export function __resetMemoryStore() {
  g.__iaPurchaseStore = { purchases: new Map(), grants: new Map() };
}

const toPublic = ({ id, tripId, status, createdAt }: StoredPurchase): Purchase => ({ id, tripId, status, createdAt });

// ───────────────────────── Supabase ─────────────────────────
interface PurchaseRow {
  id: string;
  user_id: string;
  trip_id: string;
  status: PurchaseStatus;
  provider: PaymentProviderName;
  provider_order_id: string;
  amount_cents: number;
  created_at: string;
}
const PURCHASE_COLUMNS = "id, user_id, trip_id, status, provider, provider_order_id, amount_cents, created_at";

const rowToPurchase = (r: PurchaseRow): StoredPurchase => ({
  id: r.id,
  userId: r.user_id,
  tripId: r.trip_id,
  status: r.status,
  provider: r.provider,
  providerOrderId: r.provider_order_id,
  amountCents: r.amount_cents,
  createdAt: new Date(r.created_at).toISOString(),
});

function admin() {
  const client = hasSupabaseAdmin ? createAdminClient() : null;
  return client;
}

async function findByOrderId(providerOrderId: string): Promise<StoredPurchase | null> {
  const db = admin();
  if (!db) return mem().purchases.get(providerOrderId) ?? null;
  const { data, error } = await db
    .from("purchases")
    .select(PURCHASE_COLUMNS)
    .eq("provider_order_id", providerOrderId)
    .maybeSingle();
  if (error) throw new Error(`purchases lookup: ${error.message}`);
  return data ? rowToPurchase(data as PurchaseRow) : null;
}

// ───────────────────────── API ─────────────────────────

/**
 * Upisuje plaćenu kupovinu i daje pristup. Idempotentno po `providerOrderId`:
 * ponovljen webhook ne pravi duplikat, a već refundirana kupovina se ne vraća u „paid".
 */
export async function recordPaid(input: OrderInput): Promise<RecordResult> {
  const existing = await findByOrderId(input.providerOrderId);
  if (existing && existing.status !== "pending") return { purchase: existing, changed: false };

  const now = new Date().toISOString();
  const db = admin();

  if (!db) {
    const store = mem();
    const purchase: StoredPurchase = {
      id: existing?.id ?? randomUUID(),
      createdAt: existing?.createdAt ?? now,
      userId: input.userId,
      tripId: input.tripId,
      status: "paid",
      provider: input.provider,
      providerOrderId: input.providerOrderId,
      amountCents: input.amountCents,
    };
    store.purchases.set(input.providerOrderId, purchase);
    store.grants.set(`${input.userId}:${input.tripId}`, {
      userId: input.userId,
      tripId: input.tripId,
      purchaseId: purchase.id,
      revokedAt: null,
    });
    return { purchase, changed: true };
  }

  const { data, error } = await db
    .from("purchases")
    .upsert(
      {
        user_id: input.userId,
        trip_id: input.tripId,
        status: "paid",
        provider: input.provider,
        provider_order_id: input.providerOrderId,
        amount_cents: input.amountCents,
        currency: input.currency,
        paid_at: now,
      },
      { onConflict: "provider_order_id" },
    )
    .select(PURCHASE_COLUMNS)
    .single();
  if (error) throw new Error(`purchases upsert: ${error.message}`);
  const purchase = rowToPurchase(data as PurchaseRow);

  const grant = await db.from("access_grants").upsert(
    { user_id: input.userId, trip_id: input.tripId, purchase_id: purchase.id, granted_at: now, revoked_at: null },
    { onConflict: "user_id,trip_id" },
  );
  if (grant.error) throw new Error(`access_grants upsert: ${grant.error.message}`);

  return { purchase, changed: true };
}

/** Označava kupovinu kao refundiranu i opoziva pristup. Idempotentno. */
export async function recordRefunded(input: OrderInput): Promise<RecordResult | null> {
  const existing = await findByOrderId(input.providerOrderId);
  if (existing?.status === "refunded") return { purchase: existing, changed: false };

  const now = new Date().toISOString();
  const db = admin();

  if (!db) {
    const store = mem();
    const purchase: StoredPurchase = {
      id: existing?.id ?? randomUUID(),
      createdAt: existing?.createdAt ?? now,
      userId: input.userId,
      tripId: input.tripId,
      status: "refunded",
      provider: input.provider,
      providerOrderId: input.providerOrderId,
      amountCents: existing?.amountCents ?? input.amountCents,
    };
    store.purchases.set(input.providerOrderId, purchase);
    const key = `${input.userId}:${input.tripId}`;
    const grant = store.grants.get(key);
    if (grant && grant.purchaseId === purchase.id) grant.revokedAt = now;
    return { purchase, changed: true };
  }

  const { data, error } = await db
    .from("purchases")
    .upsert(
      {
        user_id: input.userId,
        trip_id: input.tripId,
        status: "refunded",
        provider: input.provider,
        provider_order_id: input.providerOrderId,
        amount_cents: existing?.amountCents ?? input.amountCents,
        currency: input.currency,
        refunded_at: now,
      },
      { onConflict: "provider_order_id" },
    )
    .select(PURCHASE_COLUMNS)
    .single();
  if (error) throw new Error(`purchases refund: ${error.message}`);
  const purchase = rowToPurchase(data as PurchaseRow);

  const grant = await db
    .from("access_grants")
    .update({ revoked_at: now })
    .eq("user_id", input.userId)
    .eq("trip_id", input.tripId)
    .eq("purchase_id", purchase.id);
  if (grant.error) throw new Error(`access_grants revoke: ${grant.error.message}`);

  return { purchase, changed: true };
}

/** Kupovine korisnika, najnovije prve. */
export async function getPurchasesForUser(userId: string): Promise<Purchase[]> {
  const db = admin();
  if (!db) {
    return [...mem().purchases.values()]
      .filter((p) => p.userId === userId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map(toPublic);
  }
  const { data, error } = await db
    .from("purchases")
    .select(PURCHASE_COLUMNS)
    .eq("user_id", userId)
    .order("created_at", { ascending: false });
  if (error) throw new Error(`purchases list: ${error.message}`);
  return (data as PurchaseRow[]).map(rowToPurchase).map(toPublic);
}

/** Da li korisnik ima aktivan pristup materijalima putovanja. */
export async function hasAccess(userId: string, tripId: string): Promise<boolean> {
  const db = admin();
  if (!db) {
    const grant = mem().grants.get(`${userId}:${tripId}`);
    return Boolean(grant && !grant.revokedAt);
  }
  const { data, error } = await db
    .from("access_grants")
    .select("id")
    .eq("user_id", userId)
    .eq("trip_id", tripId)
    .is("revoked_at", null)
    .maybeSingle();
  if (error) throw new Error(`access_grants lookup: ${error.message}`);
  return Boolean(data);
}

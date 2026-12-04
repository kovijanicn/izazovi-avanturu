import { cookies } from "next/headers";
import type { Purchase, PurchaseStatus } from "@/types";
import { decodeDemoPurchases, DEMO_PURCHASES_COOKIE, demoCookieOptions, encodeDemoPurchases, stableId } from "@/lib/demo";
import { hasSupabaseAdmin, isDemo } from "@/lib/env";
import { createAdminClient } from "@/lib/supabase/server";
import type { PaymentProviderName } from "@/lib/payments/provider";

/**
 * Skladište kupovina i pristupa.
 * - Supabase (service role): tabele `purchases` i `access_grants`.
 * - Demo režim: potpisan httpOnly kolačić `ia_demo_purchases` trenutnog korisnika. Radi samo
 *   u kontekstu zahteva tog korisnika (mock checkout), ne iz webhook-a provajdera.
 */

export interface OrderInput {
  provider: PaymentProviderName;
  providerOrderId: string;
  userId: string;
  tripId: string;
  amountCents: number;
  currency: "EUR";
  /** Naš kod za popust (ako je iskorišćen). */
  discountCode?: string | null;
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

export class NoPurchaseStoreError extends Error {
  constructor() {
    super("Nema skladišta kupovina: podesi Supabase (service role) ili uključi demo režim.");
    this.name = "NoPurchaseStoreError";
  }
}

// ───────────────────────── demo (kolačić) ─────────────────────────
const demoPurchaseId = (providerOrderId: string) => stableId("ia-demo-purchase", providerOrderId);

async function readDemo(userId: string): Promise<Purchase[]> {
  return decodeDemoPurchases((await cookies()).get(DEMO_PURCHASES_COOKIE)?.value, userId);
}

async function writeDemo(userId: string, purchases: Purchase[]) {
  (await cookies()).set(DEMO_PURCHASES_COOKIE, encodeDemoPurchases(userId, purchases), demoCookieOptions());
}

/** Idempotentna promena statusa u demo kolačiću. */
async function setDemoStatus(input: OrderInput, status: "paid" | "refunded"): Promise<RecordResult> {
  const list = await readDemo(input.userId);
  const id = demoPurchaseId(input.providerOrderId);
  const existing = list.find((p) => p.id === id);
  const toStored = (p: Purchase): StoredPurchase => ({
    ...p,
    userId: input.userId,
    provider: input.provider,
    providerOrderId: input.providerOrderId,
    amountCents: input.amountCents,
  });

  const unchanged = status === "paid" ? existing && existing.status !== "pending" : existing?.status === "refunded";
  if (existing && unchanged) return { purchase: toStored(existing), changed: false };

  const purchase: Purchase = {
    id,
    tripId: input.tripId,
    status,
    createdAt: existing?.createdAt ?? new Date().toISOString(),
  };
  await writeDemo(input.userId, [...list.filter((p) => p.id !== id), purchase]);
  return { purchase: toStored(purchase), changed: true };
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
  return hasSupabaseAdmin ? createAdminClient() : null;
}

async function findByOrderId(providerOrderId: string): Promise<StoredPurchase | null> {
  const db = admin();
  if (!db) throw new NoPurchaseStoreError();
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
  const db = admin();
  if (!db) {
    if (isDemo) return setDemoStatus(input, "paid");
    throw new NoPurchaseStoreError();
  }

  const existing = await findByOrderId(input.providerOrderId);
  if (existing && existing.status !== "pending") return { purchase: existing, changed: false };
  const now = new Date().toISOString();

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
        discount_code: input.discountCode ?? null,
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
export async function recordRefunded(input: OrderInput): Promise<RecordResult> {
  const db = admin();
  if (!db) {
    if (isDemo) return setDemoStatus(input, "refunded");
    throw new NoPurchaseStoreError();
  }

  const existing = await findByOrderId(input.providerOrderId);
  if (existing?.status === "refunded") return { purchase: existing, changed: false };
  const now = new Date().toISOString();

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

/** Kupovine korisnika, najnovije prve. Bez skladišta vraća praznu listu. */
export async function getPurchasesForUser(userId: string): Promise<Purchase[]> {
  const db = admin();
  if (!db) {
    if (!isDemo) return [];
    return (await readDemo(userId)).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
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
    if (!isDemo) return false;
    return (await readDemo(userId)).some((p) => p.tripId === tripId && p.status === "paid");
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

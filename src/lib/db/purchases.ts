import { cookies } from "next/headers";
import type { Purchase, PurchaseStatus } from "@/types";
import { decodeDemoPurchases, DEMO_PURCHASES_COOKIE, demoCookieOptions, encodeDemoPurchases, stableId } from "@/lib/demo";
import { hasSupabaseAdmin, isDemo } from "@/lib/env";
import { createAdminClient } from "@/lib/supabase/server";
import type { PaymentProviderName } from "@/lib/payments/provider";
import { demoRefundedAt, knownPurchases, rememberPurchases } from "@/lib/protection/registry";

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
  const list = decodeDemoPurchases((await cookies()).get(DEMO_PURCHASES_COOKIE)?.value, userId).map((p) =>
    // Admin je u demo-u refundirao kupovinu iz tuđeg kolačića: važi registar servera.
    p.status === "paid" && demoRefundedAt(p.id) ? { ...p, status: "refunded" as const } : p,
  );
  rememberPurchases(userId, list);
  return list;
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
  rememberPurchases(input.userId, [purchase]);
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

/** Kupovina koja daje pristup putovanju (za otvorene dane, PDF i povraćaj). `null` bez pristupa. */
export async function getAccessPurchase(userId: string, tripId: string): Promise<Purchase | null> {
  const db = admin();
  if (!db) {
    if (!isDemo) return null;
    const list = (await readDemo(userId)).filter((p) => p.tripId === tripId && p.status === "paid");
    return list.sort((a, b) => a.createdAt.localeCompare(b.createdAt))[0] ?? null;
  }
  const { data, error } = await db
    .from("access_grants")
    .select("purchase_id, purchases ( id, trip_id, status, created_at )")
    .eq("user_id", userId)
    .eq("trip_id", tripId)
    .is("revoked_at", null)
    .maybeSingle();
  if (error) throw new Error(`access purchase: ${error.message}`);
  type Row = { id: string; trip_id: string; status: PurchaseStatus; created_at: string };
  const embed = (data as unknown as { purchases: Row | Row[] | null } | null)?.purchases;
  const p = Array.isArray(embed) ? embed[0] : embed;
  return p ? { id: p.id, tripId: p.trip_id, status: p.status, createdAt: new Date(p.created_at).toISOString() } : null;
}

type ProfileEmbed = { email: string } | { email: string }[] | null;
const embedEmail = (p: ProfileEmbed) => (Array.isArray(p) ? (p[0]?.email ?? null) : (p?.email ?? null));

export interface AdminPurchaseRow extends StoredPurchase {
  email: string | null;
}

/** Sve kupovine za admin (najnovije prve). Demo: one koje je server video (registar u memoriji). */
export async function listAllPurchases(limit = 500): Promise<AdminPurchaseRow[]> {
  const db = admin();
  if (!db) {
    return knownPurchases()
      .map((p) => ({
        ...p,
        status: p.status === "paid" && demoRefundedAt(p.id) ? ("refunded" as const) : p.status,
        provider: "mock" as const,
        providerOrderId: "",
        amountCents: 0,
        email: null,
      }))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, limit);
  }
  const { data, error } = await db
    .from("purchases")
    .select(`${PURCHASE_COLUMNS}, profiles ( email )`)
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) throw new Error(`purchases admin: ${error.message}`);
  return (data as unknown as (PurchaseRow & { profiles: ProfileEmbed })[]).map((r) => ({ ...rowToPurchase(r), email: embedEmail(r.profiles) }));
}

/** Jedna kupovina po id-u (admin). */
export async function getPurchaseById(id: string): Promise<AdminPurchaseRow | null> {
  const db = admin();
  if (!db) return (await listAllPurchases(50_000)).find((p) => p.id === id) ?? null;
  const { data, error } = await db.from("purchases").select(`${PURCHASE_COLUMNS}, profiles ( email )`).eq("id", id).maybeSingle();
  if (error) throw new Error(`purchase: ${error.message}`);
  if (!data) return null;
  const r = data as unknown as PurchaseRow & { profiles: ProfileEmbed };
  return { ...rowToPurchase(r), email: embedEmail(r.profiles) };
}

/** Upisuje da li je povraćaj (iz webhook-a) bio po pravilu. Samo Supabase. */
export async function setRefundEligibleAtRefund(purchaseId: string, eligible: boolean): Promise<void> {
  const db = admin();
  if (!db) return;
  const { error } = await db.from("purchases").update({ refund_eligible_at_refund: eligible }).eq("id", purchaseId);
  if (error) console.error("refund flag failed:", error.message);
}

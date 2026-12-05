import type { AdminLock, AdminPurchase, FingerprintResult, RefundEligibility } from "@/types";
import { getUserEmail } from "@/lib/accounts";
import { listAdminTrips } from "@/lib/db/admin";
import { getPurchaseById, listAllPurchases, setRefundEligibleAtRefund, type AdminPurchaseRow } from "@/lib/db/purchases";
import { hasSupabaseAdmin } from "@/lib/env";
import { fulfillRefund } from "@/lib/fulfillment";
import { lemonSqueezyProvider } from "@/lib/payments/lemonsqueezy";
import { createAdminClient } from "@/lib/supabase/server";
import { matchFingerprint } from "./fingerprint";
import { refundEligibility } from "./refund";
import { demoRefundedAt, knownEmail, knownUsers, markDemoRefunded } from "./registry";
import { protectionStore } from "./store";

/** Admin: kupovine sa pravilom za povraćaj, zaključavanja i pretraga otiska u tekstu. */

async function toAdminPurchase(p: AdminPurchaseRow, titles: Map<string, string>, flagged: Set<string>, now: Date): Promise<AdminPurchase> {
  const usage = await protectionStore().getUsage(p.id);
  return {
    id: p.id,
    tripId: p.tripId,
    tripTitle: titles.get(p.tripId) ?? p.tripId,
    userId: p.userId,
    email: p.email ?? knownEmail(p.userId),
    status: p.status,
    createdAt: p.createdAt,
    amountCents: p.amountCents,
    providerOrderId: p.providerOrderId || null,
    daysOpened: usage.daysOpened,
    pdfDownloads: usage.pdfDownloads,
    refund: refundEligibility(p, usage, { now }),
    flagged: flagged.has(p.userId),
  };
}

export async function listAdminPurchases(now = new Date()): Promise<AdminPurchase[]> {
  const [rows, trips, flagged] = await Promise.all([listAllPurchases(), listAdminTrips(), protectionStore().flaggedUsers(now)]);
  const titles = new Map(trips.map((t) => [t.id, t.title]));
  return Promise.all(rows.map((p) => toAdminPurchase(p, titles, flagged, now)));
}

export type RefundResult =
  | { ok: true; purchase: AdminPurchase }
  | { ok: false; error: "not_found" | "refund_failed" }
  | { ok: false; error: "not_eligible"; refund: RefundEligibility };

/**
 * Admin povraćaj: po pravilu (garancija, bez PDF-a, ≤ 2 dana), osim uz `force`.
 * Lemon Squeezy: API povraćaj (webhook zatim zatvara pristup), pa i lokalni upis odmah.
 * Demo: kupovina se označava refundiranom u registru servera (pristup se zatvara).
 */
export async function refundPurchase(id: string, opts: { force?: boolean; now?: Date } = {}): Promise<RefundResult> {
  const now = opts.now ?? new Date();
  const row = await getPurchaseById(id);
  if (!row) return { ok: false, error: "not_found" };
  const usage = await protectionStore().getUsage(row.id);
  const refund = refundEligibility(row, usage, { now });
  if (!refund.eligible && !opts.force) return { ok: false, error: "not_eligible", refund };

  try {
    if (row.provider === "lemonsqueezy" && row.providerOrderId) await lemonSqueezyProvider.refundOrder!(row.providerOrderId);
    if (hasSupabaseAdmin) {
      await fulfillRefund({
        provider: row.provider,
        providerOrderId: row.providerOrderId,
        userId: row.userId,
        tripId: row.tripId,
        amountCents: row.amountCents,
        currency: "EUR",
      });
      await setRefundEligibleAtRefund(row.id, refund.eligible);
    } else {
      markDemoRefunded(row.id, now.toISOString());
    }
  } catch (err) {
    console.error("admin refund failed:", (err as Error).message);
    return { ok: false, error: "refund_failed" };
  }

  const trips = await listAdminTrips();
  const updated = (await getPurchaseById(id)) ?? row;
  const status = !hasSupabaseAdmin && demoRefundedAt(row.id) ? "refunded" : updated.status;
  return {
    ok: true,
    purchase: await toAdminPurchase({ ...updated, status }, new Map(trips.map((t) => [t.id, t.title])), await protectionStore().flaggedUsers(now), now),
  };
}

export async function listAdminLocks(now = new Date()): Promise<AdminLock[]> {
  const locks = await protectionStore().listLocks(200);
  const iso = now.toISOString();
  return Promise.all(
    locks.map(async (l) => ({
      id: l.id,
      userId: l.userId,
      email: knownEmail(l.userId) ?? (await getUserEmail(l.userId).catch(() => null)),
      reason: l.reason,
      details: l.details,
      createdAt: l.createdAt,
      expiresAt: l.expiresAt,
      unlockedAt: l.unlockedAt,
      active: !l.unlockedAt && l.expiresAt > iso,
    })),
  );
}

/** Kandidati za otisak: svi kupci (Supabase: profili sa kupovinom; demo: korisnici koje je server video). */
async function fingerprintCandidates(): Promise<{ userId: string; email: string | null }[]> {
  const list: { userId: string; email: string | null }[] = knownUsers();
  if (hasSupabaseAdmin) {
    const db = createAdminClient()!;
    const { data, error } = await db.from("purchases").select("user_id, profiles ( email )").limit(50_000);
    if (error) throw new Error(`fingerprint candidates: ${error.message}`);
    for (const r of (data ?? []) as unknown as { user_id: string; profiles: { email: string } | { email: string }[] | null }[]) {
      const p = Array.isArray(r.profiles) ? r.profiles[0] : r.profiles;
      list.push({ userId: r.user_id, email: p?.email ?? null });
    }
  } else {
    for (const p of await listAllPurchases(50_000)) list.push({ userId: p.userId, email: knownEmail(p.userId) });
  }
  return list;
}

export async function findLeaker(text: string): Promise<FingerprintResult> {
  const { marks, matches } = matchFingerprint(text, await fingerprintCandidates());
  return { marks, matches: matches.map((m) => ({ userId: m.userId, email: m.email, occurrences: m.occurrences })) };
}

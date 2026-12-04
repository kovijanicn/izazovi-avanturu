import type { AppliedDiscount, CheckoutQuote, DiscountCodeStatus, Trip } from "@/types";
import { env, hasSupabaseAdmin } from "@/lib/env";
import { applyDiscount, getEffectivePrice } from "@/lib/pricing";
import { createAdminClient } from "@/lib/supabase/server";
import { seedDiscounts, type DiscountCode } from "./seed-discounts";

/**
 * Kodovi za popust. Supabase: tabela `discount_codes` (service role). Bez nje: seed u memoriji
 * (broj korišćenja se broji samo u memoriji procesa).
 */
const CODE_RE = /^[A-Z0-9_-]{2,40}$/;
export const normalizeCode = (code: string) => code.trim().toUpperCase();

const g = globalThis as typeof globalThis & { __iaDiscountUses?: Map<string, number> };
const demoUses = () => (g.__iaDiscountUses ??= new Map());

interface StoredDiscount extends DiscountCode {
  redemptions: number;
}

interface DiscountRow {
  code: string;
  percent_off: number | null;
  amount_off_cents: number | null;
  trip_id: string | null;
  starts_at: string | null;
  ends_at: string | null;
  max_redemptions: number | null;
  redemptions: number;
  active: boolean;
  note: string | null;
}

async function findDiscount(code: string): Promise<StoredDiscount | null> {
  if (!hasSupabaseAdmin) {
    const d = seedDiscounts.find((x) => x.code === code);
    return d ? { ...d, redemptions: demoUses().get(code) ?? 0 } : null;
  }
  const { data, error } = await createAdminClient()!.from("discount_codes").select("*").eq("code", code).maybeSingle();
  if (error) throw new Error(`discount lookup: ${error.message}`);
  if (!data) return null;
  const r = data as DiscountRow;
  return {
    code: r.code,
    percentOff: r.percent_off,
    amountOffCents: r.amount_off_cents,
    tripId: r.trip_id,
    startsAt: r.starts_at,
    endsAt: r.ends_at,
    maxRedemptions: r.max_redemptions,
    redemptions: r.redemptions,
    active: r.active,
    note: r.note,
  };
}

export interface DiscountEvaluation {
  status: DiscountCodeStatus;
  /** Normalizovan kod (ili `null` kad kod nije poslat). */
  code: string | null;
  discount: StoredDiscount | null;
}

/** Proverava kod za dato putovanje u trenutku `now`. */
export async function evaluateDiscount(rawCode: string | null | undefined, trip: Pick<Trip, "id">, now = new Date()): Promise<DiscountEvaluation> {
  if (!rawCode || rawCode.trim() === "") return { status: "none", code: null, discount: null };
  const code = normalizeCode(rawCode);
  if (!CODE_RE.test(code)) return { status: "invalid", code, discount: null };

  const d = await findDiscount(code);
  if (!d || !d.active) {
    // Kod možda postoji samo u Lemon Squeezy-ju: neka ga on proveri.
    return { status: env.PAYMENT_PROVIDER === "lemonsqueezy" && !d ? "provider" : "invalid", code, discount: null };
  }
  const t = now.getTime();
  if ((d.startsAt && Date.parse(d.startsAt) > t) || (d.endsAt && Date.parse(d.endsAt) <= t)) {
    return { status: "expired", code, discount: null };
  }
  if (d.tripId && d.tripId !== trip.id) return { status: "not_applicable", code, discount: null };
  if (d.maxRedemptions !== null && d.redemptions >= d.maxRedemptions) return { status: "exhausted", code, discount: null };
  return { status: "applied", code, discount: d };
}

/** Cena za prikaz i naplatu: akcija pa kod. */
export async function quoteTrip(trip: Trip, rawCode?: string | null, now = new Date()): Promise<CheckoutQuote & { evaluation: DiscountEvaluation }> {
  const price = getEffectivePrice(trip, now);
  const evaluation = await evaluateDiscount(rawCode, trip, now);
  const d = evaluation.discount;
  const { totalCents, savedCents } = applyDiscount(price.cents, d);
  const discount: AppliedDiscount | null = d
    ? { code: d.code, percentOff: d.percentOff, amountOffCents: d.amountOffCents, savedCents }
    : null;
  return { slug: trip.slug, price, discount, totalCents, codeStatus: evaluation.status, evaluation };
}

/** Beleži korišćenje koda posle uplate (atomično u bazi). */
export async function redeemDiscount(code: string): Promise<void> {
  const c = normalizeCode(code);
  if (!hasSupabaseAdmin) {
    demoUses().set(c, (demoUses().get(c) ?? 0) + 1);
    return;
  }
  const { error } = await createAdminClient()!.rpc("redeem_discount_code", { p_code: c });
  if (error) console.error("redeem discount failed:", error.message);
}

/** Samo testovi. */
export const resetDiscountUses = () => demoUses().clear();

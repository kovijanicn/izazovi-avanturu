import type { PurchaseStatus, RefundBlockReason, RefundEligibility } from "@/types";
import { protectionConfig } from "./config";
import { protectionStore, type PurchaseUsage } from "./store";

/**
 * Pravilo protiv zloupotrebe garancije: povraćaj važi samo ako je kupovina plaćena, unutar
 * garancije, PDF NIJE preuzet i otvoreno je najviše 2 dana materijala.
 */
export function refundEligibility(
  purchase: { status: PurchaseStatus; createdAt: string },
  usage: PurchaseUsage,
  opts: { now?: Date; guaranteeDays?: number; maxDaysOpened?: number } = {},
): RefundEligibility {
  const cfg = protectionConfig().refund;
  const guaranteeDays = opts.guaranteeDays ?? cfg.guaranteeDays;
  const maxDaysOpened = opts.maxDaysOpened ?? cfg.maxDaysOpened;
  const now = opts.now ?? new Date();
  const ends = new Date(Date.parse(purchase.createdAt) + guaranteeDays * 86_400_000);
  const reasons: RefundBlockReason[] = [];
  if (purchase.status !== "paid") reasons.push("not_paid");
  if (now > ends) reasons.push("expired");
  if (usage.pdfDownloads > 0) reasons.push("pdf_downloaded");
  if (usage.daysOpened.length > maxDaysOpened) reasons.push("too_many_days");
  return {
    eligible: reasons.length === 0,
    reasons,
    daysOpened: usage.daysOpened.length,
    maxDaysOpened,
    pdfDownloads: usage.pdfDownloads,
    guaranteeEndsAt: ends.toISOString(),
  };
}

export async function getRefundEligibility(purchase: { id: string; status: PurchaseStatus; createdAt: string }, now = new Date()) {
  const usage = await protectionStore().getUsage(purchase.id);
  return { usage, refund: refundEligibility(purchase, usage, { now }) };
}

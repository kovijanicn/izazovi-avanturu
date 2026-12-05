import { randomUUID } from "node:crypto";
import { z } from "zod";
import { protectionSecret } from "@/lib/env";
import { signPayload, verifyPayload } from "@/lib/signing";
import { protectionConfig } from "./config";
import { protectionStore, type DownloadTokenRecord } from "./store";

/**
 * Link za preuzimanje PDF-a: potpisan token (id + rok), jednokratan, važi 10 minuta.
 * Najviše 5 preuzimanja po kupovini (broji se pri preuzimanju, atomično).
 */
const tokenSchema = z.object({ t: z.string().uuid(), x: z.number().int() });

export type DownloadError = "token_expired" | "download_limit" | "forbidden";

export async function createDownloadToken(input: { purchaseId: string; userId: string; slug: string; now?: Date }) {
  const now = input.now ?? new Date();
  const cfg = protectionConfig().pdf;
  const usage = await protectionStore().getUsage(input.purchaseId);
  if (usage.pdfDownloads >= cfg.maxDownloads) return { error: "download_limit" as const };
  const rec: DownloadTokenRecord = {
    id: randomUUID(),
    purchaseId: input.purchaseId,
    userId: input.userId,
    slug: input.slug,
    expiresAt: new Date(now.getTime() + cfg.tokenTtlMs).toISOString(),
    usedAt: null,
  };
  await protectionStore().insertDownloadToken(rec);
  const token = signPayload({ t: rec.id, x: Date.parse(rec.expiresAt) }, protectionSecret());
  return {
    token,
    expiresAt: rec.expiresAt,
    // Posle ovog preuzimanja.
    downloadsLeft: Math.max(0, cfg.maxDownloads - usage.pdfDownloads - 1),
  };
}

/**
 * Troši token i broji preuzimanje. Vraća zapis tokena ili grešku.
 * Token mora da pripada prijavljenom korisniku (link se ne može proslediti).
 */
export async function consumeDownloadToken(
  token: string,
  userId: string,
  now = new Date(),
): Promise<{ ok: true; rec: DownloadTokenRecord; count: number } | { ok: false; error: DownloadError }> {
  const data = verifyPayload(token, protectionSecret(), tokenSchema);
  if (!data || data.x <= now.getTime()) return { ok: false, error: "token_expired" };
  const store = protectionStore();
  const rec = await store.consumeDownloadToken(data.t, now);
  if (!rec) return { ok: false, error: "token_expired" };
  if (rec.userId !== userId) return { ok: false, error: "forbidden" };
  const count = await store.incrementPdfDownloads(rec.purchaseId, protectionConfig().pdf.maxDownloads, now.toISOString());
  if (count === null) return { ok: false, error: "download_limit" };
  return { ok: true, rec, count };
}

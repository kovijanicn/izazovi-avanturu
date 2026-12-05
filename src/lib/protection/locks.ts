import { createHash, randomBytes, randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import type { LockedError, LockReason } from "@/types";
import { siteUrl } from "@/lib/env";
import { sendEmailSafe } from "@/lib/email";
import { accountLockedEmail } from "@/lib/email/templates";
import { protectionConfig } from "./config";
import { protectionStore, type LockRecord } from "./store";

/**
 * Privremeno zaključavanje pristupa materijalima (prekoračeni limiti ili deljenje naloga).
 * Otključava se linkom iz mejla (`/api/account/unlock?token=`) ili samo posle `lockMs`.
 * U bazi je samo SHA-256 heš tokena.
 */

export const hashToken = (token: string) => createHash("sha256").update(token, "utf8").digest("hex");

/** „ana@example.com" → „a••@example.com". */
export function maskEmail(email: string): string {
  const [local, domain] = email.split("@");
  if (!domain) return "••";
  return `${local.slice(0, 1)}••@${domain}`;
}

export function lockedBody(lock: Pick<LockRecord, "reason" | "expiresAt">, email: string): LockedError {
  return { error: "locked", reason: lock.reason, emailHint: maskEmail(email), until: lock.expiresAt };
}

export function lockedResponse(body: LockedError): NextResponse {
  return NextResponse.json(body, { status: 423, headers: { "Cache-Control": "private, no-store" } });
}

const unlockUrl = (token: string, origin?: string) => `${siteUrl(origin)}/api/account/unlock?token=${encodeURIComponent(token)}`;

async function sendUnlockEmail(email: string, reason: LockReason, token: string, origin?: string) {
  if (!email) return;
  await sendEmailSafe(
    accountLockedEmail({ to: email, reason, unlockLink: unlockUrl(token, origin), hours: Math.round(protectionConfig().lockMs / 3_600_000) }),
  );
}

export async function getActiveLock(userId: string, now = new Date()): Promise<LockRecord | null> {
  return protectionStore().activeLock(userId, now);
}

/** Zaključava nalog (ako već nije) i šalje mejl sa linkom za otključavanje. */
export async function lockAccount(input: {
  user: { id: string; email: string };
  reason: LockReason;
  details?: string | null;
  flagged?: boolean;
  origin?: string;
  now?: Date;
}): Promise<LockRecord> {
  const now = input.now ?? new Date();
  const store = protectionStore();
  const existing = await store.activeLock(input.user.id, now);
  if (existing) return existing;
  const token = randomBytes(32).toString("base64url");
  const rec: LockRecord = {
    id: randomUUID(),
    userId: input.user.id,
    reason: input.reason,
    details: input.details ?? null,
    tokenHash: hashToken(token),
    createdAt: now.toISOString(),
    expiresAt: new Date(now.getTime() + protectionConfig().lockMs).toISOString(),
    unlockedAt: null,
    flagged: input.flagged ?? input.reason === "sharing",
  };
  await store.insertLock(rec);
  console.warn(`account locked: reason=${rec.reason} ${rec.details ?? ""}`);
  await sendUnlockEmail(input.user.email, rec.reason, token, input.origin);
  return rec;
}

/** Novi link za otključavanje (stari prestaje da važi). `null` ako nalog nije zaključan. */
export async function resendUnlockLink(user: { id: string; email: string }, origin?: string): Promise<LockRecord | null> {
  const store = protectionStore();
  const lock = await store.activeLock(user.id, new Date());
  if (!lock) return null;
  const token = randomBytes(32).toString("base64url");
  await store.setLockToken(lock.id, hashToken(token));
  await sendUnlockEmail(user.email, lock.reason, token, origin);
  return lock;
}

/** Otključava nalog tokenom iz mejla. Vraća zaključavanje ili `null` (neispravan / iskorišćen token). */
export async function unlockWithToken(token: string | null | undefined, now = new Date()): Promise<LockRecord | null> {
  if (!token || token.length > 200) return null;
  return protectionStore().unlockByTokenHash(hashToken(token), now.toISOString());
}

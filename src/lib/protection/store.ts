import type { LockReason } from "@/types";
import { hasSupabaseAdmin } from "@/lib/env";
import { createAdminClient } from "@/lib/supabase/server";

/**
 * Skladište zaštite sadržaja: uređaji, zaključavanja, dnevnik pristupa, korišćenje kupovine
 * (otvoreni dani, PDF), tokeni za preuzimanje.
 * - Supabase (service role): tabele iz `0006_content_protection.sql`.
 * - Demo / bez service role: memorija servera (po instanci; nestaje posle restarta).
 */

export interface DeviceRecord {
  id: string;
  userId: string;
  name: string;
  userAgent: string | null;
  createdAt: string;
  lastSeenAt: string;
  revokedAt: string | null;
}

export interface LockRecord {
  id: string;
  userId: string;
  reason: LockReason;
  details: string | null;
  tokenHash: string;
  createdAt: string;
  expiresAt: string;
  unlockedAt: string | null;
  flagged: boolean;
}

export type AccessKind = "page" | "overview" | "day" | "video" | "pdf";

export interface AccessEntry {
  userId: string;
  tripId: string | null;
  kind: AccessKind;
  dayNumber: number | null;
  ipHash: string;
  country: string | null;
  userAgent: string | null;
  at: string;
}

export interface PurchaseUsage {
  daysOpened: number[];
  /** Sva preuzimanja PDF-a (generisan blueprint + fajlovi modula); > 0 gasi garanciju povraćaja. */
  pdfDownloads: number;
  pdfFirstAt: string | null;
  /** Preuzimanja po fajlu modula (`TripDownload.id` → broj). */
  fileDownloads: Record<string, number>;
}

export interface DownloadTokenRecord {
  id: string;
  purchaseId: string;
  userId: string;
  slug: string;
  /** Fajl modula (`TripDownload.id`); `null` = generisan PDF blueprinta. */
  fileId: string | null;
  expiresAt: string;
  usedAt: string | null;
}

export interface ProtectionStore {
  readonly kind: "memory" | "supabase";
  getDevice(userId: string, deviceId: string): Promise<DeviceRecord | null>;
  /** Aktivni uređaji (bez odjavljenih), najskorije viđeni prvi. */
  listDevices(userId: string): Promise<DeviceRecord[]>;
  insertDevice(rec: DeviceRecord): Promise<void>;
  touchDevice(userId: string, deviceId: string, at: string): Promise<void>;
  /** Odjavljuje date uređaje (ili sve); vraća broj odjavljenih. */
  revokeDevices(userId: string, deviceIds: string[] | "all", at: string): Promise<number>;

  activeLock(userId: string, now: Date): Promise<LockRecord | null>;
  lastUnlockAt(userId: string): Promise<string | null>;
  insertLock(rec: LockRecord): Promise<void>;
  setLockToken(lockId: string, tokenHash: string): Promise<void>;
  unlockByTokenHash(tokenHash: string, at: string): Promise<LockRecord | null>;
  unlockById(lockId: string, at: string): Promise<boolean>;
  listLocks(limit: number): Promise<LockRecord[]>;
  /** Korisnici koji su ikad označeni (deljenje) ili su sad zaključani. */
  flaggedUsers(now: Date): Promise<Set<string>>;

  logAccess(entry: AccessEntry): Promise<void>;
  recentAccess(userId: string, sinceIso: string): Promise<Pick<AccessEntry, "ipHash" | "country">[]>;

  getUsage(purchaseId: string): Promise<PurchaseUsage>;
  markDayOpened(purchaseId: string, day: number): Promise<void>;
  /** Atomično +1 preuzimanje; `null` kad je dostignut `max`. */
  incrementPdfDownloads(purchaseId: string, max: number, at: string): Promise<number | null>;
  /** Atomično +1 preuzimanje jednog fajla (najviše `max` po fajlu); broji se i u `pdfDownloads`. `null` kad je dostignut `max`. */
  incrementFileDownloads(purchaseId: string, fileId: string, max: number, at: string): Promise<number | null>;

  insertDownloadToken(rec: DownloadTokenRecord): Promise<void>;
  /** Jednokratno: označava token iskorišćenim ako postoji, nije iskorišćen i nije istekao. */
  consumeDownloadToken(id: string, now: Date): Promise<DownloadTokenRecord | null>;
}

// ───────────────────────── memorija (demo) ─────────────────────────

interface Mem {
  devices: Map<string, DeviceRecord>; // key userId:deviceId
  locks: LockRecord[];
  access: AccessEntry[];
  usage: Map<string, PurchaseUsage>;
  tokens: Map<string, DownloadTokenRecord>;
}
const g = globalThis as typeof globalThis & { __iaProtect?: Mem };
export const mem = (): Mem =>
  (g.__iaProtect ??= { devices: new Map(), locks: [], access: [], usage: new Map(), tokens: new Map() });

const MAX_ACCESS = 20_000;

export const memoryStore: ProtectionStore = {
  kind: "memory",
  async getDevice(userId, deviceId) {
    return mem().devices.get(`${userId}:${deviceId}`) ?? null;
  },
  async listDevices(userId) {
    return [...mem().devices.values()]
      .filter((d) => d.userId === userId && !d.revokedAt)
      .sort((a, b) => b.lastSeenAt.localeCompare(a.lastSeenAt));
  },
  async insertDevice(rec) {
    mem().devices.set(`${rec.userId}:${rec.id}`, { ...rec });
  },
  async touchDevice(userId, deviceId, at) {
    const d = mem().devices.get(`${userId}:${deviceId}`);
    if (d && !d.revokedAt) d.lastSeenAt = at;
  },
  async revokeDevices(userId, ids, at) {
    let n = 0;
    for (const d of mem().devices.values()) {
      if (d.userId !== userId || d.revokedAt) continue;
      if (ids === "all" || ids.includes(d.id)) {
        d.revokedAt = at;
        n++;
      }
    }
    return n;
  },

  async activeLock(userId, now) {
    const iso = now.toISOString();
    return mem().locks.find((l) => l.userId === userId && !l.unlockedAt && l.expiresAt > iso) ?? null;
  },
  async lastUnlockAt(userId) {
    const times = mem()
      .locks.filter((l) => l.userId === userId)
      .map((l) => l.unlockedAt ?? (l.expiresAt < new Date().toISOString() ? l.expiresAt : null))
      .filter((t): t is string => Boolean(t))
      .sort();
    return times.at(-1) ?? null;
  },
  async insertLock(rec) {
    mem().locks.unshift({ ...rec });
    if (mem().locks.length > 1000) mem().locks.length = 1000;
  },
  async setLockToken(lockId, tokenHash) {
    const l = mem().locks.find((x) => x.id === lockId);
    if (l) l.tokenHash = tokenHash;
  },
  async unlockByTokenHash(tokenHash, at) {
    const l = mem().locks.find((x) => x.tokenHash === tokenHash && !x.unlockedAt);
    if (!l) return null;
    l.unlockedAt = at;
    return { ...l };
  },
  async unlockById(lockId, at) {
    const l = mem().locks.find((x) => x.id === lockId && !x.unlockedAt);
    if (!l) return false;
    l.unlockedAt = at;
    return true;
  },
  async listLocks(limit) {
    return mem().locks.slice(0, limit).map((l) => ({ ...l }));
  },
  async flaggedUsers(now) {
    const iso = now.toISOString();
    return new Set(mem().locks.filter((l) => l.flagged || (!l.unlockedAt && l.expiresAt > iso)).map((l) => l.userId));
  },

  async logAccess(entry) {
    const list = mem().access;
    list.push(entry);
    if (list.length > MAX_ACCESS) list.splice(0, list.length - MAX_ACCESS);
  },
  async recentAccess(userId, sinceIso) {
    return mem()
      .access.filter((e) => e.userId === userId && e.at >= sinceIso)
      .map(({ ipHash, country }) => ({ ipHash, country }));
  },

  async getUsage(purchaseId) {
    const u = mem().usage.get(purchaseId);
    return u ? { ...u, daysOpened: [...u.daysOpened], fileDownloads: { ...u.fileDownloads } } : { daysOpened: [], pdfDownloads: 0, pdfFirstAt: null, fileDownloads: {} };
  },
  async markDayOpened(purchaseId, day) {
    const u = mem().usage.get(purchaseId) ?? { daysOpened: [], pdfDownloads: 0, pdfFirstAt: null, fileDownloads: {} };
    if (!u.daysOpened.includes(day)) u.daysOpened = [...u.daysOpened, day].sort((a, b) => a - b);
    mem().usage.set(purchaseId, u);
  },
  async incrementPdfDownloads(purchaseId, max, at) {
    const u = mem().usage.get(purchaseId) ?? { daysOpened: [], pdfDownloads: 0, pdfFirstAt: null, fileDownloads: {} };
    if (u.pdfDownloads >= max) return null;
    u.pdfDownloads += 1;
    u.pdfFirstAt ??= at;
    mem().usage.set(purchaseId, u);
    return u.pdfDownloads;
  },
  async incrementFileDownloads(purchaseId, fileId, max, at) {
    const u = mem().usage.get(purchaseId) ?? { daysOpened: [], pdfDownloads: 0, pdfFirstAt: null, fileDownloads: {} };
    const n = u.fileDownloads[fileId] ?? 0;
    if (n >= max) return null;
    u.fileDownloads = { ...u.fileDownloads, [fileId]: n + 1 };
    u.pdfDownloads += 1;
    u.pdfFirstAt ??= at;
    mem().usage.set(purchaseId, u);
    return n + 1;
  },

  async insertDownloadToken(rec) {
    const map = mem().tokens;
    if (map.size > 5000) {
      const now = new Date().toISOString();
      for (const [k, v] of map) if (v.expiresAt < now) map.delete(k);
    }
    map.set(rec.id, { ...rec });
  },
  async consumeDownloadToken(id, now) {
    const t = mem().tokens.get(id);
    if (!t || t.usedAt || t.expiresAt <= now.toISOString()) return null;
    t.usedAt = now.toISOString();
    return { ...t };
  },
};

/** Samo testovi. */
export function resetMemoryStore() {
  g.__iaProtect = undefined;
}

// ───────────────────────── Supabase ─────────────────────────

/* eslint-disable @typescript-eslint/no-explicit-any */
const rowToDevice = (r: any): DeviceRecord => ({
  id: r.device_id,
  userId: r.user_id,
  name: r.name,
  userAgent: r.user_agent,
  createdAt: new Date(r.created_at).toISOString(),
  lastSeenAt: new Date(r.last_seen_at).toISOString(),
  revokedAt: r.revoked_at ? new Date(r.revoked_at).toISOString() : null,
});
const rowToLock = (r: any): LockRecord => ({
  id: r.id,
  userId: r.user_id,
  reason: r.reason,
  details: r.details,
  tokenHash: r.token_hash,
  createdAt: new Date(r.created_at).toISOString(),
  expiresAt: new Date(r.expires_at).toISOString(),
  unlockedAt: r.unlocked_at ? new Date(r.unlocked_at).toISOString() : null,
  flagged: r.flagged,
});
const rowToToken = (r: any): DownloadTokenRecord => ({
  id: r.id,
  purchaseId: r.purchase_id,
  userId: r.user_id,
  slug: r.slug,
  fileId: r.file_id ?? null,
  expiresAt: new Date(r.expires_at).toISOString(),
  usedAt: r.used_at ? new Date(r.used_at).toISOString() : null,
});
/* eslint-enable @typescript-eslint/no-explicit-any */

function check<T extends { error: { message: string } | null }>(res: T, what: string): T {
  if (res.error) throw new Error(`${what}: ${res.error.message}`);
  return res;
}

function supabaseStore(): ProtectionStore {
  const db = () => createAdminClient()!;
  return {
    kind: "supabase",
    async getDevice(userId, deviceId) {
      const r = check(await db().from("user_devices").select("*").eq("user_id", userId).eq("device_id", deviceId).maybeSingle(), "device");
      return r.data ? rowToDevice(r.data) : null;
    },
    async listDevices(userId) {
      const r = check(
        await db().from("user_devices").select("*").eq("user_id", userId).is("revoked_at", null).order("last_seen_at", { ascending: false }),
        "devices",
      );
      return (r.data ?? []).map(rowToDevice);
    },
    async insertDevice(rec) {
      check(
        await db().from("user_devices").upsert(
          {
            user_id: rec.userId,
            device_id: rec.id,
            name: rec.name,
            user_agent: rec.userAgent,
            created_at: rec.createdAt,
            last_seen_at: rec.lastSeenAt,
            revoked_at: null,
          },
          { onConflict: "user_id,device_id" },
        ),
        "device insert",
      );
    },
    async touchDevice(userId, deviceId, at) {
      check(
        await db().from("user_devices").update({ last_seen_at: at }).eq("user_id", userId).eq("device_id", deviceId).is("revoked_at", null),
        "device touch",
      );
    },
    async revokeDevices(userId, ids, at) {
      let q = db().from("user_devices").update({ revoked_at: at }).eq("user_id", userId).is("revoked_at", null);
      if (ids !== "all") q = q.in("device_id", ids);
      const r = check(await q.select("device_id"), "device revoke");
      return r.data?.length ?? 0;
    },

    async activeLock(userId, now) {
      const r = check(
        await db()
          .from("account_locks")
          .select("*")
          .eq("user_id", userId)
          .is("unlocked_at", null)
          .gt("expires_at", now.toISOString())
          .order("created_at", { ascending: false })
          .limit(1)
          .maybeSingle(),
        "lock",
      );
      return r.data ? rowToLock(r.data) : null;
    },
    async lastUnlockAt(userId) {
      const r = check(
        await db()
          .from("account_locks")
          .select("unlocked_at, expires_at")
          .eq("user_id", userId)
          .order("created_at", { ascending: false })
          .limit(1)
          .maybeSingle(),
        "lock last",
      );
      const row = r.data as { unlocked_at: string | null; expires_at: string } | null;
      if (!row) return null;
      if (row.unlocked_at) return new Date(row.unlocked_at).toISOString();
      const exp = new Date(row.expires_at);
      return exp.getTime() < Date.now() ? exp.toISOString() : null;
    },
    async insertLock(rec) {
      check(
        await db().from("account_locks").insert({
          id: rec.id,
          user_id: rec.userId,
          reason: rec.reason,
          details: rec.details,
          token_hash: rec.tokenHash,
          created_at: rec.createdAt,
          expires_at: rec.expiresAt,
          flagged: rec.flagged,
        }),
        "lock insert",
      );
    },
    async setLockToken(lockId, tokenHash) {
      check(await db().from("account_locks").update({ token_hash: tokenHash }).eq("id", lockId), "lock token");
    },
    async unlockByTokenHash(tokenHash, at) {
      const r = check(
        await db().from("account_locks").update({ unlocked_at: at }).eq("token_hash", tokenHash).is("unlocked_at", null).select("*").maybeSingle(),
        "unlock",
      );
      return r.data ? rowToLock(r.data) : null;
    },
    async unlockById(lockId, at) {
      const r = check(
        await db().from("account_locks").update({ unlocked_at: at }).eq("id", lockId).is("unlocked_at", null).select("id"),
        "unlock id",
      );
      return (r.data?.length ?? 0) > 0;
    },
    async listLocks(limit) {
      const r = check(await db().from("account_locks").select("*").order("created_at", { ascending: false }).limit(limit), "locks");
      return (r.data ?? []).map(rowToLock);
    },
    async flaggedUsers(now) {
      const r = check(
        await db()
          .from("account_locks")
          .select("user_id")
          .or(`flagged.eq.true,and(unlocked_at.is.null,expires_at.gt.${now.toISOString()})`)
          .limit(5000),
        "flagged",
      );
      return new Set((r.data ?? []).map((x: { user_id: string }) => x.user_id));
    },

    async logAccess(e) {
      check(
        await db().from("material_access_log").insert({
          user_id: e.userId,
          trip_id: e.tripId,
          kind: e.kind,
          day_number: e.dayNumber,
          ip_hash: e.ipHash,
          country: e.country,
          user_agent: e.userAgent,
          created_at: e.at,
        }),
        "access log",
      );
    },
    async recentAccess(userId, sinceIso) {
      const r = check(
        await db()
          .from("material_access_log")
          .select("ip_hash, country")
          .eq("user_id", userId)
          .gte("created_at", sinceIso)
          .order("created_at", { ascending: false })
          .limit(2000),
        "access recent",
      );
      return (r.data ?? []).map((x: { ip_hash: string; country: string | null }) => ({ ipHash: x.ip_hash, country: x.country }));
    },

    async getUsage(purchaseId) {
      const r = check(
        await db().from("purchases").select("days_opened, pdf_downloads, pdf_first_downloaded_at, file_downloads").eq("id", purchaseId).maybeSingle(),
        "usage",
      );
      const row = r.data as {
        days_opened: number[] | null;
        pdf_downloads: number | null;
        pdf_first_downloaded_at: string | null;
        file_downloads: Record<string, number> | null;
      } | null;
      const files: Record<string, number> = {};
      for (const [k, v] of Object.entries(row?.file_downloads ?? {})) if (typeof v === "number") files[k] = v;
      return {
        daysOpened: row?.days_opened ?? [],
        pdfDownloads: row?.pdf_downloads ?? 0,
        pdfFirstAt: row?.pdf_first_downloaded_at ? new Date(row.pdf_first_downloaded_at).toISOString() : null,
        fileDownloads: files,
      };
    },
    async markDayOpened(purchaseId, day) {
      check(await db().rpc("record_day_opened", { p_purchase: purchaseId, p_day: day }), "day opened");
    },
    async incrementPdfDownloads(purchaseId, max) {
      const r = check(await db().rpc("record_pdf_download", { p_purchase: purchaseId, p_max: max }), "pdf download");
      const n = Number(r.data);
      return Number.isFinite(n) && n > 0 ? n : null;
    },
    async incrementFileDownloads(purchaseId, fileId, max) {
      const r = check(await db().rpc("record_file_download", { p_purchase: purchaseId, p_file: fileId, p_max: max }), "file download");
      const n = Number(r.data);
      return Number.isFinite(n) && n > 0 ? n : null;
    },

    async insertDownloadToken(rec) {
      check(
        await db().from("download_tokens").insert({
          id: rec.id,
          purchase_id: rec.purchaseId,
          user_id: rec.userId,
          slug: rec.slug,
          file_id: rec.fileId,
          expires_at: rec.expiresAt,
        }),
        "token insert",
      );
    },
    async consumeDownloadToken(id, now) {
      const r = check(
        await db()
          .from("download_tokens")
          .update({ used_at: now.toISOString() })
          .eq("id", id)
          .is("used_at", null)
          .gt("expires_at", now.toISOString())
          .select("*")
          .maybeSingle(),
        "token consume",
      );
      return r.data ? rowToToken(r.data) : null;
    },
  };
}

let cached: ProtectionStore | null = null;

/** Supabase kad postoji service role, inače memorija. */
export function protectionStore(): ProtectionStore {
  if (!hasSupabaseAdmin) return memoryStore;
  return (cached ??= supabaseStore());
}

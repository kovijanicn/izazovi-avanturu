import { env } from "@/lib/env";
import type { RateLimitRule } from "@/lib/rate-limit";

/**
 * Brojke zaštite sadržaja (vidi docs/zastita-sadrzaja.md). Sve se mogu promeniti preko env-a,
 * npr. niži limiti za test zaključavanja: `MATERIALS_LIMIT_DAYS_PER_MIN=3 npm run dev`.
 */
export const protectionConfig = () => ({
  maxDevices: env.MAX_DEVICES ?? 3,
  limits: {
    hour: { name: "mat-hour", limit: env.MATERIALS_LIMIT_HOUR ?? 300, windowSec: 3600 } satisfies RateLimitRule,
    daysPerMin: { name: "mat-days-min", limit: env.MATERIALS_LIMIT_DAYS_PER_MIN ?? 20, windowSec: 60 } satisfies RateLimitRule,
    daily: { name: "mat-daily", limit: env.MATERIALS_LIMIT_DAILY ?? 1000, windowSec: 86_400 } satisfies RateLimitRule,
  },
  sharing: {
    windowMs: 24 * 60 * 60 * 1000,
    maxCountries: env.SHARING_MAX_COUNTRIES ?? 3,
    maxIps: env.SHARING_MAX_IPS ?? 10,
  },
  /** Koliko traje zaključavanje ako se ne otključa mejlom. */
  lockMs: 24 * 60 * 60 * 1000,
  pdf: { tokenTtlMs: 10 * 60 * 1000, maxDownloads: 5 },
  refund: { guaranteeDays: env.REFUND_GUARANTEE_DAYS ?? 14, maxDaysOpened: 2 },
  /** Potpisani URL-ovi za slike i fajlove. */
  assetTtlSec: 60 * 60,
  /** Potpisani video linkovi (Bunny). */
  videoTtlSec: 60 * 60,
});

export type ProtectionConfig = ReturnType<typeof protectionConfig>;

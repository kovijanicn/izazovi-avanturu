import { createHash, timingSafeEqual } from "node:crypto";
import type { Purchase } from "@/types";
import { stableId } from "@/lib/demo";
import { env, isDemo } from "@/lib/env";

/**
 * Test nalog za pregled celog sajta (samo demo režim): vidi materijale svih putovanja i admin.
 * Kredencijali iz `TEST_LOGIN_USER` / `TEST_LOGIN_PASSWORD`; bez njih `test` / `test` (samo u demo-u).
 */
export const TEST_LOGIN_EMAIL = "test@izazoviavanturu.test";

export function testLoginCredentials(demo = isDemo): { username: string; password: string } | null {
  const username = env.TEST_LOGIN_USER ?? (demo ? "test" : undefined);
  const password = env.TEST_LOGIN_PASSWORD ?? (demo ? "test" : undefined);
  return username && password ? { username, password } : null;
}

// Heš izjednačava dužine, pa timingSafeEqual ne otkriva dužinu tajne.
const digest = (v: string) => createHash("sha256").update(v, "utf8").digest();
const safeEqual = (a: string, b: string) => timingSafeEqual(digest(a), digest(b));

/** Proverava korisničko ime i lozinku u konstantnom vremenu (oba poređenja se uvek izvrše). */
export function checkTestLogin(username: string, password: string, expected = testLoginCredentials()): boolean {
  if (!expected) return false;
  const userOk = safeEqual(username, expected.username);
  const passOk = safeEqual(password, expected.password);
  return userOk && passOk;
}

/** Plaćene kupovine za sva data putovanja (za demo kolačić test naloga). */
export function testLoginPurchases(tripIds: string[], now = new Date()): Purchase[] {
  const createdAt = now.toISOString();
  return tripIds.map((tripId) => ({ id: stableId("ia-test-login", tripId), tripId, status: "paid", createdAt }));
}

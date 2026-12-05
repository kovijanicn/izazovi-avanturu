import { NextResponse, type NextRequest } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { decodeDemoAccessToken } from "@/lib/access-links";
import { sanitizeNextPath } from "@/lib/auth";
import {
  decodeDemoPurchases,
  DEMO_PURCHASES_COOKIE,
  DEMO_USER_COOKIE,
  demoCookieOptions,
  demoUserId,
  encodeDemoPurchases,
  encodeDemoUser,
} from "@/lib/demo";
import { isDemo } from "@/lib/env";
import { checkLimits, clientIp, RULES } from "@/lib/rate-limit";
import { createClient } from "@/lib/supabase/server";
import { registerDevice } from "@/lib/protection/devices";

export const dynamic = "force-dynamic";

const OTP_TYPES: EmailOtpType[] = ["magiclink", "email", "signup", "invite", "recovery", "email_change"];

/**
 * Link iz mejla (magic link). Supabase: `verifyOtp(token_hash)` postavlja sesiju.
 * Demo: potpisan token → demo kolačić korisnika (+ kupovina iz tokena).
 */
export async function GET(req: NextRequest) {
  const limited = await checkLimits([[RULES.confirmIp, clientIp(req.headers)]]);
  if (limited) return limited;
  const params = req.nextUrl.searchParams;
  const next = sanitizeNextPath(params.get("next"), "/account");
  const expired = () =>
    NextResponse.redirect(new URL(`/login?error=link_expired&next=${encodeURIComponent(next)}`, req.url), 303);

  const demoToken = params.get("demo");
  if (demoToken) {
    if (!isDemo) return expired();
    const data = decodeDemoAccessToken(demoToken);
    if (!data) return expired();
    const res = NextResponse.redirect(new URL(next, req.url), 303);
    res.cookies.set(DEMO_USER_COOKIE, encodeDemoUser(data.e), demoCookieOptions());
    await registerDevice({ id: demoUserId(data.e), email: data.e }, req.headers.get("user-agent"), { origin: req.nextUrl.origin, response: res });
    if (data.p) {
      const userId = demoUserId(data.e);
      const list = decodeDemoPurchases(req.cookies.get(DEMO_PURCHASES_COOKIE)?.value, userId);
      const merged = [...list.filter((p) => p.id !== data.p!.id), data.p];
      res.cookies.set(DEMO_PURCHASES_COOKIE, encodeDemoPurchases(userId, merged), demoCookieOptions());
    }
    return res;
  }

  const tokenHash = params.get("token_hash");
  const type = params.get("type") as EmailOtpType | null;
  if (!tokenHash || !type || !OTP_TYPES.includes(type)) return expired();
  const supabase = await createClient();
  if (!supabase) return expired();
  const { data, error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type });
  if (error) return expired();
  const res = NextResponse.redirect(new URL(next, req.url), 303);
  if (data.user) {
    await registerDevice({ id: data.user.id, email: data.user.email ?? "" }, req.headers.get("user-agent"), { origin: req.nextUrl.origin, response: res });
  }
  return res;
}

import { NextResponse, type NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { maskEmail, resendUnlockLink, unlockWithToken } from "@/lib/protection/locks";
import { jsonError, PRIVATE } from "@/lib/protection/materials-route";
import { rateLimit, tooManyRequests } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

/** Link iz mejla: otključava pristup materijalima. */
export async function GET(req: NextRequest) {
  const lock = await unlockWithToken(req.nextUrl.searchParams.get("token"));
  const url = new URL(lock ? "/account?unlocked=1" : "/account?unlock_error=1", req.nextUrl.origin);
  return NextResponse.redirect(url, { status: 303, headers: PRIVATE });
}

const RESEND = { name: "unlock-resend", limit: 3, windowSec: 600 };

/** Zaključan korisnik traži nov link za otključavanje. */
export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return jsonError("unauthorized", 401);
  const limited = await rateLimit(RESEND, user.id);
  if (!limited.ok) return tooManyRequests(limited);
  const lock = await resendUnlockLink(user, req.nextUrl.origin);
  if (!lock) return jsonError("not_found", 404);
  return NextResponse.json({ ok: true, emailHint: maskEmail(user.email) }, { headers: PRIVATE });
}

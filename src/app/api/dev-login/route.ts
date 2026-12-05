import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import type { DevLoginResponse } from "@/types";
import { DEMO_USER_COOKIE, demoCookieOptions, demoUserId, emailSchema, encodeDemoUser } from "@/lib/demo";
import { isDemo } from "@/lib/env";
import { checkLimits, clientIp, RULES } from "@/lib/rate-limit";
import { botGuard } from "@/lib/protection/bot";
import { registerDevice } from "@/lib/protection/devices";

export const dynamic = "force-dynamic";

const bodySchema = z.object({ email: emailSchema });

/** Demo prijava (samo u demo režimu, tj. bez Supabase-a). Kolačić je potpisan HMAC-om. */
export async function POST(req: NextRequest) {
  if (!isDemo) return NextResponse.json({ error: "not_found" }, { status: 404 });
  const bot = await botGuard();
  if (bot) return bot;
  const limited = await checkLimits([[RULES.devLoginIp, clientIp(req.headers)]]);
  if (limited) return limited;

  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "invalid_email" }, { status: 400 });

  const { email } = parsed.data;
  const body: DevLoginResponse = { user: { id: demoUserId(email), email } };
  const res = NextResponse.json(body, { headers: { "Cache-Control": "no-store" } });
  res.cookies.set(DEMO_USER_COOKIE, encodeDemoUser(email), demoCookieOptions());
  await registerDevice(body.user, req.headers.get("user-agent"), { origin: req.nextUrl.origin, response: res });
  return res;
}

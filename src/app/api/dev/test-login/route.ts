import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import type { TestLoginResponse } from "@/types";
import { getPublishedTrips } from "@/lib/db/trips";
import {
  DEMO_PURCHASES_COOKIE,
  DEMO_USER_COOKIE,
  demoCookieOptions,
  demoUserId,
  encodeDemoPurchases,
  encodeDemoUser,
} from "@/lib/demo";
import { isDemo } from "@/lib/env";
import { checkLimits, clientIp, RULES } from "@/lib/rate-limit";
import { botGuard } from "@/lib/protection/bot";
import { registerDevice } from "@/lib/protection/devices";
import { checkTestLogin, TEST_LOGIN_EMAIL, testLoginPurchases } from "@/lib/test-login";

export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "no-store" };
const bodySchema = z.object({ username: z.string().max(200), password: z.string().max(200) });

/** Test nalog (samo demo režim): prijava + sva objavljena putovanja kupljena + admin. */
export async function POST(req: NextRequest) {
  if (!isDemo) return NextResponse.json({ error: "not_found" }, { status: 404, headers: NO_STORE });
  const bot = await botGuard();
  if (bot) return bot;
  const limited = await checkLimits([[RULES.devLoginIp, clientIp(req.headers)]]);
  if (limited) return limited;

  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "invalid_body" }, { status: 400, headers: NO_STORE });
  if (!checkTestLogin(parsed.data.username.trim(), parsed.data.password)) {
    return NextResponse.json({ error: "invalid_credentials" }, { status: 401, headers: NO_STORE });
  }

  const email = TEST_LOGIN_EMAIL;
  const userId = demoUserId(email);
  const trips = await getPublishedTrips();
  const body: TestLoginResponse = { user: { id: userId, email } };
  const res = NextResponse.json(body, { headers: NO_STORE });
  res.cookies.set(DEMO_USER_COOKIE, encodeDemoUser(email), demoCookieOptions());
  res.cookies.set(DEMO_PURCHASES_COOKIE, encodeDemoPurchases(userId, testLoginPurchases(trips.map((t) => t.id))), demoCookieOptions());
  await registerDevice(body.user, req.headers.get("user-agent"), { origin: req.nextUrl.origin, response: res });
  return res;
}

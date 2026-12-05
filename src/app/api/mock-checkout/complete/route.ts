import { NextResponse, type NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { DEMO_USER_COOKIE, demoCookieOptions, demoUserId, encodeDemoUser } from "@/lib/demo";
import { registerDevice } from "@/lib/protection/devices";
import { getTripById } from "@/lib/db/trips";
import { env, isDemo } from "@/lib/env";
import { fulfillPaidOrder } from "@/lib/fulfillment";
import { decodeMockSession } from "@/lib/payments/mock";

export const dynamic = "force-dynamic";

/**
 * Samo za PAYMENT_PROVIDER=mock: simulira uspešnu uplatu i vraća korisnika na /account.
 * U produkciji radi samo u demo režimu, da mock nikad ne bi davao besplatan pristup u pravoj bazi.
 * Gost (kupovina samo sa emailom): sesija je potpisana, pa nije potreban prijavljen korisnik;
 * u demo režimu se gost ujedno prijavljuje u ovom browseru.
 */
export async function GET(req: NextRequest) {
  const allowed = env.PAYMENT_PROVIDER === "mock" && (isDemo || env.NODE_ENV !== "production");
  if (!allowed) return NextResponse.json({ error: "not_found" }, { status: 404 });

  const fail = (reason: string) => NextResponse.redirect(new URL(`/account?error=${reason}`, req.url));

  const session = decodeMockSession(req.nextUrl.searchParams.get("session") ?? "");
  if (!session) return fail("invalid_session");

  const guest = session.g === 1;
  if (!guest) {
    const user = await getCurrentUser();
    if (!user || user.id !== session.u) return fail("unauthorized");
  }

  const trip = await getTripById(session.t);
  if (!trip) return fail("not_found");

  await fulfillPaidOrder(
    {
      provider: "mock",
      providerOrderId: session.o,
      userId: session.u,
      tripId: session.t,
      amountCents: session.a,
      currency: session.c,
      discountCode: session.d ?? null,
    },
    { email: session.e, origin: req.nextUrl.origin, trip },
  );

  const res = NextResponse.redirect(
    new URL(`/account?success=1&trip=${encodeURIComponent(trip.slug)}${guest ? "&check_email=1" : ""}`, req.url),
    { status: 303 },
  );
  if (guest && isDemo && session.e) {
    res.cookies.set(DEMO_USER_COOKIE, encodeDemoUser(session.e), demoCookieOptions());
    await registerDevice({ id: demoUserId(session.e), email: session.e }, req.headers.get("user-agent"), { origin: req.nextUrl.origin, response: res });
  }
  return res;
}

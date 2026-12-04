import { NextResponse, type NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { recordPaid } from "@/lib/db/purchases";
import { getTripById } from "@/lib/db/trips";
import { env, isDemo } from "@/lib/env";
import { decodeMockSession } from "@/lib/payments/mock";

export const dynamic = "force-dynamic";

/**
 * Samo za PAYMENT_PROVIDER=mock: simulira uspešnu uplatu i vraća korisnika na /account.
 * U produkciji radi samo u demo režimu, da mock nikad ne bi davao besplatan pristup u pravoj bazi.
 */
export async function GET(req: NextRequest) {
  const allowed = env.PAYMENT_PROVIDER === "mock" && (isDemo || env.NODE_ENV !== "production");
  if (!allowed) return NextResponse.json({ error: "not_found" }, { status: 404 });

  const fail = (reason: string) => NextResponse.redirect(new URL(`/account?error=${reason}`, req.url));

  const session = decodeMockSession(req.nextUrl.searchParams.get("session") ?? "");
  if (!session) return fail("invalid_session");

  const user = await getCurrentUser();
  if (!user || user.id !== session.u) return fail("unauthorized");

  const trip = await getTripById(session.t);
  if (!trip) return fail("not_found");

  await recordPaid({
    provider: "mock",
    providerOrderId: session.o,
    userId: session.u,
    tripId: session.t,
    amountCents: session.a,
    currency: session.c,
  });

  return NextResponse.redirect(
    new URL(`/account?success=1&trip=${encodeURIComponent(trip.slug)}`, req.url),
    { status: 303 },
  );
}

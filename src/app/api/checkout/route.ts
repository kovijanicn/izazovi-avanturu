import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import type { CheckoutResponse } from "@/types";
import { getCurrentUser } from "@/lib/auth";
import { getTripBySlug } from "@/lib/db/trips";
import { hasAccess } from "@/lib/db/purchases";
import { siteUrl } from "@/lib/env";
import { getPaymentProvider, PaymentConfigError } from "@/lib/payments";

export const dynamic = "force-dynamic";

const bodySchema = z.object({ slug: z.string().min(1).max(100).regex(/^[a-z0-9-]+$/) });

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "invalid_body" }, { status: 400 });

  // Cena se uvek uzima sa servera (iz baze / seed-a), nikad iz zahteva.
  const trip = await getTripBySlug(parsed.data.slug);
  if (!trip) return NextResponse.json({ error: "not_found" }, { status: 404 });

  if (await hasAccess(user.id, trip.id)) {
    return NextResponse.json({ error: "already_owned" }, { status: 409 });
  }

  const base = siteUrl(req.nextUrl.origin);
  try {
    const session = await getPaymentProvider().createCheckout({
      trip,
      user,
      successUrl: `${base}/account?success=1&trip=${encodeURIComponent(trip.slug)}`,
    });
    const body: CheckoutResponse = { checkoutUrl: new URL(session.checkoutUrl, base).toString() };
    return NextResponse.json(body, { headers: { "Cache-Control": "no-store" } });
  } catch (err) {
    const configError = err instanceof PaymentConfigError;
    console.error("checkout failed:", configError ? err.message : (err as Error).name);
    return NextResponse.json({ error: "checkout_failed" }, { status: 502 });
  }
}

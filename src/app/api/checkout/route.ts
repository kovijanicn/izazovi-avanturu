import { NextResponse, type NextRequest } from "next/server";
import { botGuard } from "@/lib/protection/bot";
import { z } from "zod";
import type { CheckoutResponse } from "@/types";
import { ensureUserForEmail } from "@/lib/accounts";
import { getCurrentUser, type CurrentUser } from "@/lib/auth";
import { emailSchema } from "@/lib/demo";
import { quoteTrip } from "@/lib/db/discounts";
import { getTripBySlug } from "@/lib/db/trips";
import { hasAccess } from "@/lib/db/purchases";
import { siteUrl } from "@/lib/env";
import { checkLimits, clientIp, RULES } from "@/lib/rate-limit";
import { materialsPath, sendLoginLink } from "@/lib/fulfillment";
import { getPaymentProvider, PaymentConfigError } from "@/lib/payments";

export const dynamic = "force-dynamic";

const bodySchema = z.object({
  slug: z.string().min(1).max(100).regex(/^[a-z0-9-]+$/),
  email: z.string().max(254).optional(),
  code: z.string().max(60).optional(),
});

const json = (body: unknown, status = 200) =>
  NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });

/**
 * Checkout. Prijavljen korisnik kupuje na svoj nalog; neprijavljen samo sa emailom
 * (nalog se pravi tiho, pristup stiže mejlom). Cena se uvek računa na serveru.
 */
export async function POST(req: NextRequest) {
  const bot = await botGuard();
  if (bot) return bot;
  const limited = await checkLimits([[RULES.checkoutIp, clientIp(req.headers)]]);
  if (limited) return limited;
  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  const sessionUser = await getCurrentUser();
  if (!parsed.success) return json({ error: "invalid_body" }, 400);
  const { slug, email: rawEmail, code } = parsed.data;

  let guest = false;
  let user: CurrentUser;
  if (sessionUser) {
    user = sessionUser;
  } else {
    if (rawEmail === undefined || rawEmail.trim() === "") return json({ error: "unauthorized" }, 401);
    const email = emailSchema.safeParse(rawEmail);
    if (!email.success) return json({ error: "invalid_email" }, 400);
    guest = true;
    const perEmail = await checkLimits([[RULES.checkoutEmail, email.data]]);
    if (perEmail) return perEmail;
    try {
      user = await ensureUserForEmail(email.data);
    } catch (err) {
      console.error("checkout account failed:", (err as Error).name);
      return json({ error: "account_failed" }, 502);
    }
  }

  // Cena se uvek uzima sa servera (iz baze / seed-a), nikad iz zahteva.
  const trip = await getTripBySlug(slug);
  if (!trip) return json({ error: "not_found" }, 404);

  const quote = await quoteTrip(trip, code);
  if (!["none", "applied", "provider"].includes(quote.codeStatus)) {
    return json({ error: "invalid_code", codeStatus: quote.codeStatus }, 400);
  }

  if (await hasAccess(user.id, trip.id)) {
    // Gost već ima putovanje: pošalji mu link za pristup na taj email (ne otkrivamo ništa više).
    if (guest) {
      await sendLoginLink({ email: user.email, next: materialsPath(trip.slug), origin: req.nextUrl.origin, ownedTrip: trip });
    }
    return json({ error: "already_owned" }, 409);
  }

  const base = siteUrl(req.nextUrl.origin);
  const success = `${base}/account?success=1&trip=${encodeURIComponent(trip.slug)}${guest ? "&check_email=1" : ""}`;
  try {
    const session = await getPaymentProvider().createCheckout({
      trip,
      user,
      guest,
      successUrl: success,
      amountCents: quote.totalCents,
      discountCode: quote.discount?.code ?? null,
      providerDiscountCode: quote.codeStatus === "provider" ? quote.evaluation.code : null,
    });
    const body: CheckoutResponse = { checkoutUrl: new URL(session.checkoutUrl, base).toString(), guest };
    return json(body);
  } catch (err) {
    const configError = err instanceof PaymentConfigError;
    console.error("checkout failed:", configError ? err.message : (err as Error).name);
    return json({ error: "checkout_failed" }, 502);
  }
}

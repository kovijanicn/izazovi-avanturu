import type { Trip } from "@/types";
import { createAccessLink } from "@/lib/access-links";
import { getUserEmail } from "@/lib/accounts";
import { redeemDiscount } from "@/lib/db/discounts";
import { recordPaid, recordRefunded, type OrderInput, type RecordResult } from "@/lib/db/purchases";
import { getTripById } from "@/lib/db/trips";
import { sendEmailSafe } from "@/lib/email";
import { magicLinkEmail, purchaseConfirmationEmail, refundEmail } from "@/lib/email/templates";
import { siteUrl } from "@/lib/env";

/**
 * Posle uplate / povraćaja: upis u bazu (idempotentno), pa mejl kupcu samo kad se stanje
 * promenilo (ponovljen webhook ne šalje drugi mejl). Greška mejla ne obara upis.
 * Zovu ga webhook i mock checkout.
 */
export interface FulfillOptions {
  /** Email kupca (iz provajdera ili sesije); bez njega se traži u `profiles`. */
  email?: string;
  /** Origin zahteva za apsolutne linkove kad `NEXT_PUBLIC_SITE_URL` nije postavljen. */
  origin?: string;
  trip?: Trip | null;
}

export const materialsPath = (slug: string) => `/moja-putovanja/${slug}`;

async function resolve(order: OrderInput, opts: FulfillOptions) {
  const email = opts.email ?? (await getUserEmail(order.userId).catch(() => null));
  const trip = opts.trip ?? (await getTripById(order.tripId).catch(() => null));
  return { email, trip };
}

export async function fulfillPaidOrder(order: OrderInput, opts: FulfillOptions = {}): Promise<RecordResult> {
  const result = await recordPaid(order);
  if (!result.changed) return result;
  if (order.discountCode) await redeemDiscount(order.discountCode);

  const { email, trip } = await resolve(order, opts);
  if (!email || !trip) {
    console.warn("purchase email skipped: missing email or trip");
    return result;
  }
  try {
    const { id, tripId, status, createdAt } = result.purchase;
    const accessLink = await createAccessLink({
      email,
      next: materialsPath(trip.slug),
      origin: opts.origin,
      demoPurchase: { id, tripId, status, createdAt },
    });
    await sendEmailSafe(
      purchaseConfirmationEmail({
        to: email,
        trip,
        amountCents: order.amountCents,
        accessLink,
        loginUrl: `${siteUrl(opts.origin)}/login`,
      }),
    );
  } catch (err) {
    console.error("purchase email failed:", (err as Error).name);
  }
  return result;
}

export async function fulfillRefund(order: OrderInput, opts: FulfillOptions = {}): Promise<RecordResult> {
  const result = await recordRefunded(order);
  if (!result.changed) return result;
  const { email, trip } = await resolve(order, opts);
  if (email && trip) {
    await sendEmailSafe(refundEmail({ to: email, trip, amountCents: result.purchase.amountCents }));
  }
  return result;
}

/** Šalje link za prijavu (ili „već imaš ovo putovanje"). Vraća `false` ako slanje nije uspelo. */
export async function sendLoginLink(input: {
  email: string;
  next: string;
  origin?: string;
  ownedTrip?: Pick<Trip, "title"> | null;
}): Promise<boolean> {
  try {
    const link = await createAccessLink({ email: input.email, next: input.next, origin: input.origin });
    return await sendEmailSafe(
      magicLinkEmail({ to: input.email, link, ownedTripTitle: input.ownedTrip?.title ?? undefined }),
    );
  } catch (err) {
    console.error("login link failed:", (err as Error).name);
    return false;
  }
}

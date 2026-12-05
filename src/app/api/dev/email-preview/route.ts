import { NextResponse, type NextRequest } from "next/server";
import { outboxEnabled } from "@/lib/email";
import { accountLockedEmail, magicLinkEmail, newDeviceEmail, purchaseConfirmationEmail, refundEmail } from "@/lib/email/templates";
import { env, siteUrl } from "@/lib/env";

export const dynamic = "force-dynamic";

/** Pregled šablona sa primer podacima: `?kind=purchase_confirmation|magic_link|already_owned|refund|account_locked|new_device`. Samo demo / lokalno. */
export async function GET(req: NextRequest) {
  if (!outboxEnabled() && env.NODE_ENV === "production") return NextResponse.json({ error: "not_found" }, { status: 404 });
  const base = siteUrl(req.nextUrl.origin);
  const to = "primer@example.com";
  const link = `${base}/auth/confirm?demo=primer&next=/moja-putovanja/rosa-khutor`;
  const trip = { title: "Rosa Khutor", slug: "rosa-khutor" };
  const kind = req.nextUrl.searchParams.get("kind") ?? "purchase_confirmation";
  const email =
    kind === "magic_link"
      ? magicLinkEmail({ to, link })
      : kind === "already_owned"
        ? magicLinkEmail({ to, link, ownedTripTitle: trip.title })
        : kind === "refund"
          ? refundEmail({ to, trip, amountCents: 2900 })
          : kind === "account_locked"
            ? accountLockedEmail({ to, reason: "rate", unlockLink: `${base}/api/account/unlock?token=primer`, hours: 24 })
            : kind === "new_device"
              ? newDeviceEmail({ to, deviceName: "iPhone · Safari", revokedNames: ["Windows · Chrome"], maxDevices: 3, accountUrl: `${base}/account` })
              : purchaseConfirmationEmail({ to, trip, amountCents: 2900, accessLink: link, loginUrl: `${base}/login` });
  return new NextResponse(email.html, { headers: { "Content-Type": "text/html; charset=utf-8" } });
}

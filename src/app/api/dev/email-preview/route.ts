import { NextResponse, type NextRequest } from "next/server";
import { outboxEnabled } from "@/lib/email";
import { accountLockedEmail, magicLinkEmail, newDeviceEmail, purchaseConfirmationEmail, refundEmail } from "@/lib/email/templates";
import { env, siteUrl } from "@/lib/env";
import { merchOrderBuyerEmail, merchOrderPartnerEmail, merchStatusEmail } from "@/lib/email/merch-templates";
import { sampleMerchOrder, samplePublicOrder } from "@/lib/merch/sample";

export const dynamic = "force-dynamic";

/** Pregled šablona sa primer podacima: `?kind=purchase_confirmation|magic_link|already_owned|refund|account_locked|new_device|merch_order_buyer|merch_order_partner|merch_status`. Samo demo / lokalno. */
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
            : kind === "merch_order_buyer"
              ? merchOrderBuyerEmail({ to, order: samplePublicOrder(), statusUrl: `${base}/merch/porudzbina/primer?t=primer` })
              : kind === "merch_order_partner"
                ? merchOrderPartnerEmail({ to, order: sampleMerchOrder(), consoleUrl: `${base}/partner/porudzbine/primer` })
                : kind === "merch_status"
                  ? merchStatusEmail({ to, order: samplePublicOrder("shipped"), statusUrl: `${base}/merch/porudzbina/primer?t=primer` })
                  : kind === "new_device"
              ? newDeviceEmail({ to, deviceName: "iPhone · Safari", revokedNames: ["Windows · Chrome"], maxDevices: 3, accountUrl: `${base}/account` })
              : purchaseConfirmationEmail({ to, trip, amountCents: 2900, accessLink: link, loginUrl: `${base}/login` });
  return new NextResponse(email.html, { headers: { "Content-Type": "text/html; charset=utf-8" } });
}

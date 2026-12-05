import { NextResponse, type NextRequest } from "next/server";
import { fulfillPaidOrder, fulfillRefund } from "@/lib/fulfillment";
import { isDemo } from "@/lib/env";
import { getPaymentProvider, WebhookSignatureError, type PaymentEvent } from "@/lib/payments";
import { setRefundEligibleAtRefund } from "@/lib/db/purchases";
import { getRefundEligibility } from "@/lib/protection/refund";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  // Sirovo telo je neophodno za proveru HMAC potpisa.
  const rawBody = await req.text();
  if (rawBody.length > 512 * 1024) return NextResponse.json({ error: "invalid_body" }, { status: 413 });
  const provider = getPaymentProvider();

  let event: PaymentEvent;
  try {
    event = await provider.verifyWebhook(rawBody, req.headers);
  } catch (err) {
    if (err instanceof WebhookSignatureError) {
      return NextResponse.json({ error: "invalid_signature" }, { status: 401 });
    }
    if (err instanceof SyntaxError) return NextResponse.json({ error: "invalid_json" }, { status: 400 });
    console.error("webhook verify failed:", (err as Error).name);
    return NextResponse.json({ error: "webhook_error" }, { status: 500 });
  }

  if (event.type === "ignored") return NextResponse.json({ ok: true, ignored: event.reason });
  // U demo režimu kupovine žive u kolačiću kupca, a webhook nema njegov zahtev.
  if (isDemo) return NextResponse.json({ ok: true, ignored: "demo mode" });

  const order = {
    provider: event.provider,
    providerOrderId: event.orderId,
    userId: event.userId,
    tripId: event.tripId,
    amountCents: event.amountCents,
    currency: event.currency,
    discountCode: event.discountCode ?? null,
  };

  try {
    const opts = { email: event.email, origin: req.nextUrl.origin };
    if (event.type === "order_paid") {
      const result = await fulfillPaidOrder(order, opts);
      return NextResponse.json({ ok: true, duplicate: !result.changed });
    }
    const result = await fulfillRefund(order, opts);
    // Provajder je već vratio novac; beležimo da li je povraćaj bio po pravilu (PDF, ≤ 2 dana, rok).
    let eligible: boolean | undefined;
    if (result.changed) {
      const { refund } = await getRefundEligibility({ ...result.purchase, status: "paid" });
      eligible = refund.eligible;
      await setRefundEligibleAtRefund(result.purchase.id, eligible);
      if (!eligible) console.warn(`refund outside policy: ${refund.reasons.join(",")}`);
    }
    return NextResponse.json({ ok: true, duplicate: !result.changed, ...(eligible === undefined ? {} : { eligible }) });
  } catch (err) {
    // 500 => provajder ponavlja isporuku; upis je idempotentan.
    console.error("webhook store failed:", (err as Error).message);
    return NextResponse.json({ error: "store_failed" }, { status: 500 });
  }
}

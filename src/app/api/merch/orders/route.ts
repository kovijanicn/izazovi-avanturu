import { NextResponse, type NextRequest } from "next/server";
import { checkLimits, clientIp, RULES } from "@/lib/rate-limit";
import { botGuard } from "@/lib/protection/bot";
import { invalid, merchErrorResponse } from "@/lib/merch/http";
import { placeOrder } from "@/lib/merch/orders";
import { orderRequestSchema } from "@/lib/merch/validation";

export const dynamic = "force-dynamic";

/** Porudžbina merch-a bez naloga. Cene sa servera; novac ide partneru (pouzeće / link / račun). */
export async function POST(req: NextRequest) {
  const bot = await botGuard();
  if (bot) return bot;
  const limited = await checkLimits([[RULES.merchOrderIp, clientIp(req.headers)]]);
  if (limited) return limited;
  const parsed = orderRequestSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return invalid(parsed.error);
  // Zamka za botove: tiho odbij (isti oblik greške kao loše telo).
  if (parsed.data.website) return invalid();
  try {
    const { items, customer, paymentMethod, expectedTotalCents } = parsed.data;
    const created = await placeOrder({ items, customer, paymentMethod, expectedTotalCents }, { origin: req.nextUrl.origin });
    return NextResponse.json(created, { status: 201, headers: { "Cache-Control": "no-store" } });
  } catch (err) {
    return merchErrorResponse(err);
  }
}

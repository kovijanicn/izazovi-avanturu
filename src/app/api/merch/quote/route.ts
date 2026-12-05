import { NextResponse, type NextRequest } from "next/server";
import { checkLimits, clientIp, RULES } from "@/lib/rate-limit";
import { invalid, merchErrorResponse } from "@/lib/merch/http";
import { quoteCart } from "@/lib/merch/orders";
import { quoteRequestSchema } from "@/lib/merch/validation";

export const dynamic = "force-dynamic";

/** Obračun korpe na serveru (cene, zalihe, isporuka, podaci partnera). */
export async function POST(req: NextRequest) {
  const limited = await checkLimits([[RULES.merchQuoteIp, clientIp(req.headers)]]);
  if (limited) return limited;
  const parsed = quoteRequestSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return invalid(parsed.error);
  try {
    return NextResponse.json(await quoteCart(parsed.data.items), { headers: { "Cache-Control": "no-store" } });
  } catch (err) {
    return merchErrorResponse(err);
  }
}

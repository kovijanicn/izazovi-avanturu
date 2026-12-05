import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import type { CheckoutQuote } from "@/types";
import { quoteTrip } from "@/lib/db/discounts";
import { getTripBySlug } from "@/lib/db/trips";
import { checkLimits, clientIp, RULES } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

const bodySchema = z.object({
  slug: z.string().min(1).max(100).regex(/^[a-z0-9-]+$/),
  code: z.string().max(60).optional(),
});

/** Cena sa (opcionim) kodom za popust, za prikaz pre plaćanja. */
export async function POST(req: NextRequest) {
  const limited = await checkLimits([[RULES.quoteIp, clientIp(req.headers)]]);
  if (limited) return limited;
  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "invalid_body" }, { status: 400 });
  const trip = await getTripBySlug(parsed.data.slug);
  if (!trip) return NextResponse.json({ error: "not_found" }, { status: 404 });
  const { evaluation: _evaluation, ...quote } = await quoteTrip(trip, parsed.data.code);
  void _evaluation;
  const body: CheckoutQuote = quote;
  return NextResponse.json(body, { headers: { "Cache-Control": "no-store" } });
}

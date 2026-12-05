import { NextResponse, type NextRequest } from "next/server";
import { checkLimits, clientIp, RULES } from "@/lib/rate-limit";
import { getOrderForBuyer } from "@/lib/merch/orders";

export const dynamic = "force-dynamic";

const HEADERS = { "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex" };

/** Status porudžbine za kupca: `?t=` je potpisan token iz mejla / potvrde. */
export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const limited = await checkLimits([[RULES.merchStatusIp, clientIp(req.headers)]]);
  if (limited) return limited;
  const { id } = await params;
  const order = await getOrderForBuyer(id, req.nextUrl.searchParams.get("t"));
  // Isti odgovor za pogrešan token i nepostojeću porudžbinu (ne otkriva da li postoji).
  if (!order) return NextResponse.json({ error: "not_found" }, { status: 404, headers: HEADERS });
  return NextResponse.json(order, { headers: HEADERS });
}

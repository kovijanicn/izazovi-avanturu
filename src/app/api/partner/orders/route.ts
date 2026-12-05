import type { NextRequest } from "next/server";
import type { PartnerOrdersResponse } from "@/types";
import { json, requirePartner } from "@/lib/merch/access";
import { invalid, merchErrorResponse } from "@/lib/merch/http";
import { countByStatus, listOrders, toSummary } from "@/lib/merch/orders";
import { listQuerySchema } from "@/lib/merch/validation";

export const dynamic = "force-dynamic";

/** Lista porudžbina za konzolu: `?status=&q=`; `counts` je uvek bez filtera. */
export async function GET(req: NextRequest) {
  const auth = await requirePartner();
  if ("response" in auth) return auth.response;
  const parsed = listQuerySchema.safeParse(Object.fromEntries(req.nextUrl.searchParams));
  if (!parsed.success) return invalid(parsed.error);
  try {
    const all = await listOrders();
    const filtered = await listOrders(parsed.data);
    const body: PartnerOrdersResponse = { orders: filtered.map(toSummary), counts: countByStatus(all) };
    return json(body);
  } catch (err) {
    return merchErrorResponse(err);
  }
}

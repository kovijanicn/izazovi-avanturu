import { json, requirePartner } from "@/lib/merch/access";
import { merchErrorResponse } from "@/lib/merch/http";
import { listOrders, salesOverview } from "@/lib/merch/orders";

export const dynamic = "force-dynamic";

/** Pregled prodaje (admin i partner). */
export async function GET() {
  const auth = await requirePartner();
  if ("response" in auth) return auth.response;
  try {
    return json(salesOverview(await listOrders({ limit: 5000 })));
  } catch (err) {
    return merchErrorResponse(err);
  }
}

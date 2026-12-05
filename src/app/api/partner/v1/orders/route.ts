import type { NextRequest } from "next/server";
import { invalid } from "@/lib/merch/http";
import { listOrders } from "@/lib/merch/orders";
import { apiJson, withPartnerApi } from "@/lib/merch/partner-api";
import { listQuerySchema } from "@/lib/merch/validation";

export const dynamic = "force-dynamic";

/** Partner API v1: `GET /api/partner/v1/orders?status=&since=&limit=` → `{ orders: MerchOrder[] }`. */
export async function GET(req: NextRequest) {
  return withPartnerApi(req, async () => {
    const parsed = listQuerySchema.safeParse(Object.fromEntries(req.nextUrl.searchParams));
    if (!parsed.success) return invalid(parsed.error);
    const orders = await listOrders({ status: parsed.data.status, since: parsed.data.since, limit: parsed.data.limit ?? 100 });
    return apiJson({ orders });
  });
}

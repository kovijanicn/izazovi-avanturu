import type { NextRequest } from "next/server";
import { invalid, merchErrorResponse } from "@/lib/merch/http";
import { updateOrder } from "@/lib/merch/orders";
import { apiJson, withPartnerApi } from "@/lib/merch/partner-api";
import { merchStore } from "@/lib/merch/store";
import { orderUpdateSchema } from "@/lib/merch/validation";

export const dynamic = "force-dynamic";
type Ctx = { params: Promise<{ id: string }> };

export async function GET(req: NextRequest, { params }: Ctx) {
  return withPartnerApi(req, async () => {
    const order = await merchStore().getOrder((await params).id);
    return order ? apiJson(order) : apiJson({ error: "not_found" }, 404);
  });
}

/** `{ status?, trackingNumber?, courier?, paymentLink?, note? }` → `MerchOrder`. */
export async function PATCH(req: NextRequest, { params }: Ctx) {
  return withPartnerApi(req, async () => {
    const parsed = orderUpdateSchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return invalid(parsed.error);
    try {
      return apiJson(await updateOrder((await params).id, parsed.data, "api", { origin: req.nextUrl.origin }));
    } catch (err) {
      return merchErrorResponse(err);
    }
  });
}

import type { NextRequest } from "next/server";
import { patchProducts } from "@/lib/merch/admin";
import { invalid, merchErrorResponse } from "@/lib/merch/http";
import { apiJson, withPartnerApi } from "@/lib/merch/partner-api";
import { merchStore } from "@/lib/merch/store";
import { productsPatchSchema } from "@/lib/merch/validation";

export const dynamic = "force-dynamic";

/** `{ products: MerchProduct[] }` (i skriveni). */
export async function GET(req: NextRequest) {
  return withPartnerApi(req, async () => apiJson({ products: await merchStore().listProducts({ includeInactive: true }) }));
}

/** Delimične izmene: zalihe, izrada po porudžbini, cena, aktivno (po `id`/`slug` i varijanti `id`/`sku`). */
export async function PUT(req: NextRequest) {
  return withPartnerApi(req, async () => {
    const parsed = productsPatchSchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return invalid(parsed.error);
    try {
      return apiJson({ products: await patchProducts(parsed.data) });
    } catch (err) {
      return merchErrorResponse(err);
    }
  });
}

import type { NextRequest } from "next/server";
import type { MerchProductInput } from "@/types";
import { json, requirePartner } from "@/lib/merch/access";
import { deleteProduct, updateProduct } from "@/lib/merch/admin";
import { invalid, merchErrorResponse } from "@/lib/merch/http";
import { merchStore } from "@/lib/merch/store";
import { productInputSchema } from "@/lib/merch/validation";

export const dynamic = "force-dynamic";
type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: NextRequest, { params }: Ctx) {
  const auth = await requirePartner();
  if ("response" in auth) return auth.response;
  const { id } = await params;
  const p = (await merchStore().listProducts({ includeInactive: true })).find((x) => x.id === id);
  return p ? json(p) : json({ error: "not_found" }, 404);
}

/** Zamenjuje ceo proizvod (varijante sa `id` se menjaju, bez `id` su nove, izostavljene se brišu). */
export async function PUT(req: NextRequest, { params }: Ctx) {
  const auth = await requirePartner({ write: true });
  if ("response" in auth) return auth.response;
  const parsed = productInputSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return invalid(parsed.error);
  try {
    return json(await updateProduct((await params).id, parsed.data as MerchProductInput));
  } catch (err) {
    return merchErrorResponse(err);
  }
}

/** 409 `has_orders` ako je proizvod već poručivan (tada ga sakrij: `active: false`). */
export async function DELETE(_req: NextRequest, { params }: Ctx) {
  const auth = await requirePartner({ write: true });
  if ("response" in auth) return auth.response;
  try {
    await deleteProduct((await params).id);
    return json({ ok: true });
  } catch (err) {
    return merchErrorResponse(err);
  }
}

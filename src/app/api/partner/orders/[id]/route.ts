import type { NextRequest } from "next/server";
import { json, requirePartner } from "@/lib/merch/access";
import { invalid, merchErrorResponse } from "@/lib/merch/http";
import { updateOrder } from "@/lib/merch/orders";
import { merchStore } from "@/lib/merch/store";
import { orderUpdateSchema } from "@/lib/merch/validation";

export const dynamic = "force-dynamic";
type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: NextRequest, { params }: Ctx) {
  const auth = await requirePartner();
  if ("response" in auth) return auth.response;
  const order = await merchStore().getOrder((await params).id);
  return order ? json(order) : json({ error: "not_found" }, 404);
}

/** Status (po pravilima prelaza), broj pošiljke, kurir, link za plaćanje. Samo partner. */
export async function PATCH(req: NextRequest, { params }: Ctx) {
  const auth = await requirePartner({ write: true });
  if ("response" in auth) return auth.response;
  const parsed = orderUpdateSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return invalid(parsed.error);
  try {
    return json(await updateOrder((await params).id, parsed.data, "partner", { origin: req.nextUrl.origin }));
  } catch (err) {
    return merchErrorResponse(err);
  }
}

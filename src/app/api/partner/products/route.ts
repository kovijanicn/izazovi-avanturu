import type { NextRequest } from "next/server";
import type { MerchProductInput } from "@/types";
import { json, requirePartner } from "@/lib/merch/access";
import { createProduct } from "@/lib/merch/admin";
import { invalid, merchErrorResponse } from "@/lib/merch/http";
import { merchStore } from "@/lib/merch/store";
import { productInputSchema } from "@/lib/merch/validation";

export const dynamic = "force-dynamic";

/** Svi proizvodi (i skriveni), po redosledu. */
export async function GET() {
  const auth = await requirePartner();
  if ("response" in auth) return auth.response;
  try {
    return json(await merchStore().listProducts({ includeInactive: true }));
  } catch (err) {
    return merchErrorResponse(err);
  }
}

export async function POST(req: NextRequest) {
  const auth = await requirePartner({ write: true });
  if ("response" in auth) return auth.response;
  const parsed = productInputSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return invalid(parsed.error);
  try {
    return json(await createProduct(parsed.data as MerchProductInput), 201);
  } catch (err) {
    return merchErrorResponse(err);
  }
}

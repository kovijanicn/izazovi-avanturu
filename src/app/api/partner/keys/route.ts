import type { NextRequest } from "next/server";
import type { PartnerKeysResponse } from "@/types";
import { json, requirePartner } from "@/lib/merch/access";
import { createApiKey, listApiKeys } from "@/lib/merch/api-keys";
import { invalid, merchErrorResponse } from "@/lib/merch/http";
import { merchStore } from "@/lib/merch/store";
import { apiKeyCreateSchema } from "@/lib/merch/validation";

export const dynamic = "force-dynamic";

/** Ključevi (bez tajni) + poslednjih 50 poziva API-ja. */
export async function GET() {
  const auth = await requirePartner();
  if ("response" in auth) return auth.response;
  try {
    const body: PartnerKeysResponse = { keys: await listApiKeys(), log: await merchStore().listLog(50) };
    return json(body);
  } catch (err) {
    return merchErrorResponse(err);
  }
}

/** Novi ključ: `secret` se vraća samo sada. */
export async function POST(req: NextRequest) {
  const auth = await requirePartner({ write: true });
  if ("response" in auth) return auth.response;
  const parsed = apiKeyCreateSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return invalid(parsed.error);
  try {
    return json(await createApiKey(parsed.data.name), 201);
  } catch (err) {
    return merchErrorResponse(err);
  }
}

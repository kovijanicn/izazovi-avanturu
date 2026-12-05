import type { NextRequest } from "next/server";
import type { MerchPartnerSettingsInput } from "@/types";
import { json, requirePartner } from "@/lib/merch/access";
import { getSettingsView, updateSettings } from "@/lib/merch/admin";
import { invalid, merchErrorResponse } from "@/lib/merch/http";
import { settingsInputSchema } from "@/lib/merch/validation";

export const dynamic = "force-dynamic";

/** Podešavanja partnera; tajne (Telegram token, webhook tajna) se nikad ne vraćaju. */
export async function GET() {
  const auth = await requirePartner();
  if ("response" in auth) return auth.response;
  try {
    return json(await getSettingsView());
  } catch (err) {
    return merchErrorResponse(err);
  }
}

export async function PUT(req: NextRequest) {
  const auth = await requirePartner({ write: true });
  if ("response" in auth) return auth.response;
  const parsed = settingsInputSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return invalid(parsed.error);
  try {
    return json(await updateSettings(parsed.data as MerchPartnerSettingsInput));
  } catch (err) {
    return merchErrorResponse(err);
  }
}

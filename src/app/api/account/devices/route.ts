import { NextResponse, type NextRequest } from "next/server";
import type { DevicesResponse } from "@/types";
import { getCurrentUser } from "@/lib/auth";
import { protectionConfig } from "@/lib/protection/config";
import { listDevicesForUser, touchCurrentDevice } from "@/lib/protection/devices";
import { jsonError, PRIVATE } from "@/lib/protection/materials-route";

export const dynamic = "force-dynamic";

/** Prijavljeni uređaji (najviše 3). Registruje i ovaj uređaj ako ga nema (stara sesija). */
export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return jsonError("unauthorized", 401);
  await touchCurrentDevice(user, req.headers.get("user-agent"), req.nextUrl.origin);
  const body: DevicesResponse = { devices: await listDevicesForUser(user.id), maxDevices: protectionConfig().maxDevices };
  return NextResponse.json(body, { headers: PRIVATE });
}

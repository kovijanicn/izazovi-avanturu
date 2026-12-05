import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { DEMO_USER_COOKIE } from "@/lib/demo";
import { hasSupabase } from "@/lib/env";
import { revokeAllDevices } from "@/lib/protection/devices";
import { jsonError, PRIVATE } from "@/lib/protection/materials-route";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

/** „Odjavi sve uređaje": odjavljuje sve uređaje naloga, uključujući ovaj. */
export async function POST() {
  const user = await getCurrentUser();
  if (!user) return jsonError("unauthorized", 401);
  await revokeAllDevices(user.id);
  if (hasSupabase) {
    const supabase = await createClient();
    // Gasi i sve Supabase sesije (refresh tokene) na svim uređajima.
    await supabase?.auth.signOut({ scope: "global" }).catch(() => undefined);
  }
  const res = NextResponse.json({ ok: true }, { headers: PRIVATE });
  if (!hasSupabase) res.cookies.delete(DEMO_USER_COOKIE);
  return res;
}

import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { revokeDevice } from "@/lib/protection/devices";
import { jsonError, PRIVATE } from "@/lib/protection/materials-route";

export const dynamic = "force-dynamic";

/** Odjavljuje jedan uređaj. */
export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await getCurrentUser();
  if (!user) return jsonError("unauthorized", 401);
  if (!/^[A-Za-z0-9-]{8,64}$/.test(id) || !(await revokeDevice(user.id, id))) return jsonError("not_found", 404);
  return NextResponse.json({ ok: true }, { headers: PRIVATE });
}

import type { NextRequest } from "next/server";
import { json, requirePartner } from "@/lib/merch/access";
import { merchErrorResponse } from "@/lib/merch/http";
import { merchStore } from "@/lib/merch/store";

export const dynamic = "force-dynamic";

/** Opoziva ključ (odmah prestaje da važi). */
export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requirePartner({ write: true });
  if ("response" in auth) return auth.response;
  try {
    const ok = await merchStore().revokeKey((await params).id, new Date().toISOString());
    return ok ? json({ ok: true }) : json({ error: "not_found" }, 404);
  } catch (err) {
    return merchErrorResponse(err);
  }
}

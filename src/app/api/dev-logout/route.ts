import { NextResponse } from "next/server";
import { DEMO_COOKIE } from "@/lib/auth";
import { demoAuthEnabled } from "@/lib/env";

export const dynamic = "force-dynamic";

export async function POST() {
  if (!demoAuthEnabled) return NextResponse.json({ error: "not_found" }, { status: 404 });
  const res = NextResponse.json({ ok: true });
  res.cookies.delete(DEMO_COOKIE);
  return res;
}

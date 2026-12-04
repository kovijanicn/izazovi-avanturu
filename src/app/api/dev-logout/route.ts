import { NextResponse } from "next/server";
import { DEMO_USER_COOKIE } from "@/lib/demo";
import { isDemo } from "@/lib/env";

export const dynamic = "force-dynamic";

/** Odjava iz demo-a. Kupovine ostaju u kolačiću (vezane za korisnika) do ponovne prijave. */
export async function POST() {
  if (!isDemo) return NextResponse.json({ error: "not_found" }, { status: 404 });
  const res = NextResponse.json({ ok: true });
  res.cookies.delete(DEMO_USER_COOKIE);
  return res;
}

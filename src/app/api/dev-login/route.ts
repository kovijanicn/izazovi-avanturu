import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { DEMO_COOKIE, demoUserId, emailSchema } from "@/lib/auth";
import { demoAuthEnabled } from "@/lib/env";

export const dynamic = "force-dynamic";

const bodySchema = z.object({ email: emailSchema });

/** Lokalna demo prijava (samo bez Supabase-a i van produkcije). */
export async function POST(req: NextRequest) {
  if (!demoAuthEnabled) return NextResponse.json({ error: "not_found" }, { status: 404 });

  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "invalid_email" }, { status: 400 });

  const { email } = parsed.data;
  const res = NextResponse.json({ user: { id: demoUserId(email), email } });
  res.cookies.set(DEMO_COOKIE, encodeURIComponent(email), {
    httpOnly: true,
    sameSite: "lax",
    secure: req.nextUrl.protocol === "https:",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
  return res;
}

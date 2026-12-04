import { NextResponse, type NextRequest } from "next/server";
import { sanitizeNextPath } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

/** Supabase magic link / OAuth: razmena `code` za sesiju, pa redirect na `next` (samo relativna putanja). */
export async function GET(req: NextRequest) {
  const code = req.nextUrl.searchParams.get("code");
  const next = sanitizeNextPath(req.nextUrl.searchParams.get("next"));

  const supabase = await createClient();
  if (supabase && code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) return NextResponse.redirect(new URL(`/login?error=auth&next=${encodeURIComponent(next)}`, req.url));
  }
  return NextResponse.redirect(new URL(next, req.url));
}

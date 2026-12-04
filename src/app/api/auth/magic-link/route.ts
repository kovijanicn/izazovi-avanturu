import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import type { MagicLinkResponse } from "@/types";
import { sanitizeNextPath } from "@/lib/auth";
import { emailSchema } from "@/lib/demo";
import { hasSupabaseAdmin, isDemo } from "@/lib/env";
import { sendLoginLink } from "@/lib/fulfillment";

export const dynamic = "force-dynamic";

const bodySchema = z.object({ email: z.string().max(254), next: z.string().max(500).optional() });

/**
 * Šalje link za prijavu kroz naš EmailProvider (naš šablon, Resend ili mock).
 * Uvek `{ ok: true }` kad je email ispravan, da se ne otkriva da li nalog postoji.
 */
export async function POST(req: NextRequest) {
  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "invalid_body" }, { status: 400 });
  const email = emailSchema.safeParse(parsed.data.email);
  if (!email.success) return NextResponse.json({ error: "invalid_email" }, { status: 400 });

  // Bez service role ključa (i van demo-a) ne možemo da napravimo link: frontend koristi Supabase signInWithOtp.
  if (!hasSupabaseAdmin && !isDemo) return NextResponse.json({ error: "email_failed" }, { status: 502 });

  const sent = await sendLoginLink({
    email: email.data,
    next: sanitizeNextPath(parsed.data.next, "/account"),
    origin: req.nextUrl.origin,
  });
  if (!sent) return NextResponse.json({ error: "email_failed" }, { status: 502 });
  const body: MagicLinkResponse = { ok: true };
  return NextResponse.json(body, { headers: { "Cache-Control": "no-store" } });
}

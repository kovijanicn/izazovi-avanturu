import { NextResponse } from "next/server";
import type { OutboxResponse } from "@/types";
import { outboxEnabled } from "@/lib/email";
import { clearOutbox, getOutbox } from "@/lib/email/mock";

export const dynamic = "force-dynamic";

/** Mock sanduče (samo demo / lokalno, i samo bez RESEND_API_KEY). Najnoviji mejl prvi. */
export async function GET() {
  if (!outboxEnabled()) return NextResponse.json({ error: "not_found" }, { status: 404 });
  const body: OutboxResponse = { emails: getOutbox() };
  return NextResponse.json(body, { headers: { "Cache-Control": "no-store" } });
}

/** Prazni sanduče. */
export async function DELETE() {
  if (!outboxEnabled()) return NextResponse.json({ error: "not_found" }, { status: 404 });
  clearOutbox();
  return NextResponse.json({ ok: true });
}

import { NextResponse, type NextRequest } from "next/server";
import { outboxEnabled } from "@/lib/email";
import { getOutbox } from "@/lib/email/mock";

export const dynamic = "force-dynamic";

/** HTML jednog mejla iz mock sandučeta (pregled šablona u browseru). `latest` = poslednji. */
export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!outboxEnabled()) return NextResponse.json({ error: "not_found" }, { status: 404 });
  const { id } = await params;
  const list = getOutbox();
  const email = id === "latest" ? list[0] : list.find((e) => e.id === id);
  if (!email) return NextResponse.json({ error: "not_found" }, { status: 404 });
  return new NextResponse(email.html, {
    headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" },
  });
}

import { NextResponse } from "next/server";
import type { MeResponse } from "@/types";
import { getCurrentUser } from "@/lib/auth";
import { getPurchasesForUser } from "@/lib/db/purchases";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getCurrentUser();
  const body: MeResponse = {
    user: user ? { id: user.id, email: user.email } : null,
    purchases: user ? await getPurchasesForUser(user.id) : [],
  };
  return NextResponse.json(body, { headers: { "Cache-Control": "private, no-store" } });
}

import { NextResponse } from "next/server";
import { env } from "@/lib/env";

/**
 * Vercel BotID (https://vercel.com/docs/botid). Uključuje se sa `NEXT_PUBLIC_BOTID_ENABLED=1`:
 * klijent (`src/instrumentation-client.ts`) dodaje izazov na zaštićene zahteve, a server ovde
 * proverava presudu. Lokalno (development) BotID uvek vraća „čovek". Greška → propušta (fail-open).
 */
export const botIdEnabled = () => env.NEXT_PUBLIC_BOTID_ENABLED === "1";

export async function botGuard(): Promise<NextResponse | null> {
  if (!botIdEnabled()) return null;
  try {
    const { checkBotId } = await import("botid/server");
    const verdict = await checkBotId();
    if (verdict.isBot) {
      return NextResponse.json({ error: "bot_detected" }, { status: 403, headers: { "Cache-Control": "no-store" } });
    }
  } catch (err) {
    console.error("botid check failed:", (err as Error).message);
  }
  return null;
}

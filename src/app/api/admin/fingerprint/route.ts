import { z } from "zod";
import { adminErrorResponse, adminJson, invalidBody, requireAdmin } from "@/lib/admin";
import { findLeaker } from "@/lib/protection/admin";

export const dynamic = "force-dynamic";

const bodySchema = z.object({ text: z.string().min(1).max(200_000) });

/** Zalepljen procureli tekst → nevidljivi otisci → kupac. */
export async function POST(req: Request) {
  const auth = await requireAdmin();
  if ("response" in auth) return auth.response;
  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return invalidBody(parsed.error);
  try {
    return adminJson(await findLeaker(parsed.data.text));
  } catch (err) {
    return adminErrorResponse(err);
  }
}

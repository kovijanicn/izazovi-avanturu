import { getPartnerStatus, json } from "@/lib/merch/access";

export const dynamic = "force-dynamic";

/** Uloga trenutnog korisnika u merch konzoli (radi i za neprijavljene: `role: null`). */
export async function GET() {
  return json(await getPartnerStatus());
}

import { readFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { NextResponse, type NextRequest } from "next/server";
import { verifyLocalAsset } from "@/lib/protection/signed-assets";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const TYPES: Record<string, string> = { jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp", avif: "image/avif" };

/** Jedina manja veličina: kružići na mapi vodiča (`&w=240`). */
const THUMB = 240;

/** HMAC-potpisan proxy za slike materijala (demo i lokalni fajlovi). Link ističe (`exp`). */
export async function GET(req: NextRequest, { params }: { params: Promise<{ path: string[] }> }) {
  const segments = (await params).path;
  const rel = `/${segments.join("/")}`;
  const qs = req.nextUrl.searchParams;
  if (!verifyLocalAsset(rel, qs.get("exp"), qs.get("sig"))) {
    return NextResponse.json({ error: "forbidden" }, { status: 403, headers: { "Cache-Control": "no-store" } });
  }
  const root = path.join(process.cwd(), "public");
  const file = path.join(root, rel);
  if (!file.startsWith(root + path.sep)) return NextResponse.json({ error: "not_found" }, { status: 404 });
  try {
    const original = await readFile(file);
    const thumb = qs.get("w") === String(THUMB);
    const bytes = new Uint8Array(thumb ? await sharp(original).resize(THUMB, THUMB, { fit: "cover" }).webp({ quality: 74 }).toBuffer() : original);
    const ext = thumb ? "webp" : rel.split(".").pop()!.toLowerCase();
    const left = Math.max(0, Number(qs.get("exp")) - Math.floor(Date.now() / 1000));
    return new NextResponse(bytes, {
      headers: {
        "Content-Type": TYPES[ext] ?? "application/octet-stream",
        "Cache-Control": `private, max-age=${Math.min(left, 3600)}`,
        "X-Robots-Tag": "noindex",
      },
    });
  } catch {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }
}

import { readFile, stat } from "node:fs/promises";
import path from "node:path";
import { hasSupabaseAdmin } from "@/lib/env";
import { createAdminClient } from "@/lib/supabase/server";
import { MATERIALS_BUCKET } from "@/lib/protection/signed-assets";

/**
 * Fajlovi za preuzimanje (PDF-ovi modula). Nikad nisu u `public/` i nemaju javni URL:
 * - sa Supabase service role ključem: privatni bucket `materials`, putanja `offroad-bih/<fajl>.pdf`;
 * - lokalno / demo (i kad fajla nema u bucket-u): `content/materials/<ista putanja>` iz repozitorijuma
 *   (u serverless paket ulazi preko `outputFileTracingIncludes` u `next.config.ts`).
 */
export const CONTENT_DIR = path.join(process.cwd(), "content", "materials");

/** Dozvoljena putanja: `<putovanje>/<fajl>.pdf`, samo mala slova, cifre, `-`, `_`, `.`. */
export const STORAGE_PATH_RE = /^[a-z0-9-]{1,100}\/[a-z0-9][a-z0-9._-]{0,150}\.pdf$/;

export function localMaterialPath(storagePath: string): string | null {
  if (!STORAGE_PATH_RE.test(storagePath) || storagePath.includes("..")) return null;
  return path.join(CONTENT_DIR, storagePath);
}

async function readLocal(storagePath: string): Promise<Uint8Array | null> {
  const file = localMaterialPath(storagePath);
  if (!file) return null;
  try {
    return new Uint8Array(await readFile(file));
  } catch {
    return null;
  }
}

/** Sadržaj fajla ili `null` kad ga nema (ni u bucket-u ni lokalno). */
export async function readMaterialFile(storagePath: string): Promise<Uint8Array | null> {
  if (!STORAGE_PATH_RE.test(storagePath)) return null;
  if (hasSupabaseAdmin) {
    const { data, error } = await createAdminClient()!.storage.from(MATERIALS_BUCKET).download(storagePath);
    if (!error && data) return new Uint8Array(await data.arrayBuffer());
  }
  return readLocal(storagePath);
}

const g = globalThis as typeof globalThis & { __iaFileSizes?: Map<string, number | null> };
const sizes = () => (g.__iaFileSizes ??= new Map());

/** Veličina lokalne kopije (bajtova), keširano po procesu; `null` kad je nema. */
export async function localMaterialSize(storagePath: string): Promise<number | null> {
  const cache = sizes();
  if (cache.has(storagePath)) return cache.get(storagePath)!;
  const file = localMaterialPath(storagePath);
  let size: number | null = null;
  if (file) {
    try {
      size = (await stat(file)).size;
    } catch {
      size = null;
    }
  }
  cache.set(storagePath, size);
  return size;
}

/**
 * `Content-Disposition` sa imenom fajla koje sme da ima č, ć, š, ž (RFC 5987/6266):
 * ASCII rezervno ime + `filename*=UTF-8''…`.
 */
export function contentDisposition(fileName: string): string {
  const ascii = fileName
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[đĐ]/g, (c) => (c === "đ" ? "dj" : "Dj"))
    .replace(/[^\x20-\x7e]/g, "_")
    .replace(/["\\]/g, "_");
  const encoded = encodeURIComponent(fileName).replace(/['()*]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`);
  return `attachment; filename="${ascii}"; filename*=UTF-8''${encoded}`;
}

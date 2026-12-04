import type { z } from "zod";
import { hmacHex, verifyHmacSignature } from "@/lib/payments/provider";

/** Potpisan token: base64url(JSON) + "." + HMAC-SHA256 hex. Nije šifrovan, samo zaštićen od izmene. */
export function signPayload(data: unknown, secret: string): string {
  const payload = Buffer.from(JSON.stringify(data), "utf8").toString("base64url");
  return `${payload}.${hmacHex(secret, payload)}`;
}

/** Vraća podatke ako je potpis ispravan i podaci prolaze šemu, inače `null`. */
export function verifyPayload<S extends z.ZodType>(token: string | undefined | null, secret: string, schema: S): z.infer<S> | null {
  if (!token) return null;
  const dot = token.lastIndexOf(".");
  if (dot <= 0) return null;
  const payload = token.slice(0, dot);
  if (!verifyHmacSignature(secret, payload, token.slice(dot + 1))) return null;
  try {
    const parsed = schema.safeParse(JSON.parse(Buffer.from(payload, "base64url").toString("utf8")));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

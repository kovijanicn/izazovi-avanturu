import { env, isDemo } from "@/lib/env";
import { mockEmailProvider } from "./mock";
import type { EmailMessage, EmailProvider } from "./provider";
import { resendEmailProvider } from "./resend";

export type { EmailMessage, EmailProvider } from "./provider";

/** Resend kad je `RESEND_API_KEY` postavljen, inače mock (sanduče u memoriji). */
export function getEmailProvider(): EmailProvider {
  return env.RESEND_API_KEY ? resendEmailProvider : mockEmailProvider;
}

/** `/api/dev/outbox` je dostupan samo uz mock mejl, i to u demo režimu ili van produkcije. */
export const outboxEnabled = (): boolean =>
  getEmailProvider().name === "mock" && (isDemo || env.NODE_ENV !== "production");

/** Šalje mejl; vraća `false` (i loguje samo tip greške) umesto da baci izuzetak. */
export async function sendEmailSafe(message: EmailMessage): Promise<boolean> {
  const provider = getEmailProvider();
  if (provider.name === "mock" && !outboxEnabled()) {
    console.warn(`email (${message.kind}) nije poslat: RESEND_API_KEY nije postavljen.`);
    return false;
  }
  try {
    await provider.send(message);
    return true;
  } catch (err) {
    console.error(`email (${message.kind}) failed:`, (err as Error).message);
    return false;
  }
}

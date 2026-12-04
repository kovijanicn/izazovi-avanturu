import { z } from "zod";
import { env } from "@/lib/env";
import type { EmailMessage, EmailProvider, SentEmail } from "./provider";

const API_URL = "https://api.resend.com/emails";
const responseSchema = z.object({ id: z.string() });

/** Resend preko HTTP API-ja (bez SDK-a). Potreban `RESEND_API_KEY`; pošiljalac iz `EMAIL_FROM`. */
export const resendEmailProvider: EmailProvider = {
  name: "resend",
  async send(message: EmailMessage): Promise<SentEmail> {
    const apiKey = env.RESEND_API_KEY;
    if (!apiKey) throw new Error("RESEND_API_KEY nije postavljen.");
    const res = await fetch(API_URL, {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: env.EMAIL_FROM,
        to: [message.to],
        subject: message.subject,
        html: message.html,
        text: message.text,
        ...(env.EMAIL_REPLY_TO ? { reply_to: env.EMAIL_REPLY_TO } : {}),
        tags: [{ name: "kind", value: message.kind }],
      }),
      cache: "no-store",
    });
    // Ne logujemo telo (sadrži email i link za prijavu); samo status.
    if (!res.ok) throw new Error(`Resend send failed: HTTP ${res.status}`);
    return responseSchema.parse(await res.json());
  },
};

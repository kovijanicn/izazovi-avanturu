import { randomUUID } from "node:crypto";
import type { OutboxEmail } from "@/types";
import type { EmailMessage, EmailProvider, SentEmail } from "./provider";

/**
 * Mock mejl: čuva poslednjih 50 mejlova u memoriji procesa (vidi `/api/dev/outbox`).
 * Na serverless-u (Vercel) svaka instanca ima svoje sanduče, pa se mejl ponekad ne vidi odmah.
 */
const MAX = 50;
const g = globalThis as typeof globalThis & { __iaOutbox?: OutboxEmail[] };
const box = () => (g.__iaOutbox ??= []);

/** Svi http(s) linkovi iz HTML-a (href), bez duplikata. */
export function extractLinks(html: string): string[] {
  const links = [...html.matchAll(/href="(https?:\/\/[^"]+)"/g)].map((m) => m[1].replaceAll("&amp;", "&"));
  return [...new Set(links)];
}

export const mockEmailProvider: EmailProvider = {
  name: "mock",
  async send(message: EmailMessage): Promise<SentEmail> {
    const email: OutboxEmail = {
      id: randomUUID(),
      to: message.to,
      subject: message.subject,
      kind: message.kind,
      html: message.html,
      text: message.text,
      links: extractLinks(message.html),
      createdAt: new Date().toISOString(),
    };
    const list = box();
    list.unshift(email);
    list.length = Math.min(list.length, MAX);
    return { id: email.id };
  },
};

/** Najnoviji prvi. */
export const getOutbox = (): OutboxEmail[] => [...box()];
export const clearOutbox = () => void (box().length = 0);

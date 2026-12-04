import type { EmailKind } from "@/types";

export interface EmailMessage {
  to: string;
  subject: string;
  html: string;
  text: string;
  kind: EmailKind;
}

export interface SentEmail {
  id: string;
}

export interface EmailProvider {
  readonly name: "mock" | "resend";
  /** Šalje mejl. Baca grešku ako provajder odbije (pozivalac odlučuje da li je to fatalno). */
  send(message: EmailMessage): Promise<SentEmail>;
}

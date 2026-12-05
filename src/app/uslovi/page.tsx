import type { Metadata } from "next";
import { sr } from "@/i18n/sr";
import { LegalPage } from "@/components/legal/LegalPage";

export const metadata: Metadata = { title: sr.legal.terms.title, description: sr.legal.terms.description };

export default function Page() {
  return <LegalPage doc={sr.legal.terms} />;
}

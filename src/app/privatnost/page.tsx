import type { Metadata } from "next";
import { sr } from "@/i18n/sr";
import { LegalPage } from "@/components/legal/LegalPage";

export const metadata: Metadata = { title: sr.legal.privacy.title, description: sr.legal.privacy.description };

export default function Page() {
  return <LegalPage doc={sr.legal.privacy} />;
}

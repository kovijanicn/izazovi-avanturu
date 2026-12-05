import type { Metadata } from "next";
import { sr } from "@/i18n/sr";
import { LegalPage } from "@/components/legal/LegalPage";

export const metadata: Metadata = { title: sr.legal.refund.title, description: sr.legal.refund.description };

export default function Page() {
  return <LegalPage doc={sr.legal.refund} />;
}

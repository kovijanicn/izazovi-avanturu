import type { Metadata } from "next";
import { merchTermsDoc } from "@/i18n/sr-legal";
import { getPartnerPublic } from "@/lib/merch/catalog";
import { LegalPage } from "@/components/legal/LegalPage";

export const revalidate = 300;

export async function generateMetadata(): Promise<Metadata> {
  const doc = merchTermsDoc(await getPartnerPublic());
  return { title: doc.title, description: doc.description };
}

export default async function MerchTermsPage() {
  return <LegalPage doc={merchTermsDoc(await getPartnerPublic())} />;
}

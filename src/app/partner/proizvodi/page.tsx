import type { Metadata } from "next";
import { partner } from "@/i18n/sr-merch";
import { PartnerProducts } from "@/components/partner/PartnerProducts";

export const metadata: Metadata = { title: partner.nav.products };

export default function PartnerProductsPage() {
  return <PartnerProducts />;
}

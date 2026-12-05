import type { Metadata } from "next";
import { partner } from "@/i18n/sr-merch";
import { PartnerOverview } from "@/components/partner/PartnerOverview";

export const metadata: Metadata = { title: partner.nav.overview };

export default function PartnerOverviewPage() {
  return <PartnerOverview />;
}

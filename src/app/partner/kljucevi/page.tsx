import type { Metadata } from "next";
import { partner } from "@/i18n/sr-merch";
import { PartnerKeys } from "@/components/partner/PartnerKeys";

export const metadata: Metadata = { title: partner.nav.keys };

export default function PartnerKeysPage() {
  return <PartnerKeys />;
}

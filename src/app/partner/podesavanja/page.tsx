import type { Metadata } from "next";
import { partner } from "@/i18n/sr-merch";
import { PartnerSettings } from "@/components/partner/PartnerSettings";

export const metadata: Metadata = { title: partner.nav.settings };

export default function PartnerSettingsPage() {
  return <PartnerSettings />;
}

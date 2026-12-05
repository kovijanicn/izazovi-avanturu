import type { Metadata } from "next";
import { partner } from "@/i18n/sr-merch";
import { PartnerShell } from "@/components/partner/PartnerShell";

export const metadata: Metadata = { title: { default: partner.title, template: `%s · ${partner.meta}` }, robots: { index: false, follow: false } };

export default function PartnerLayout({ children }: { children: React.ReactNode }) {
  return <PartnerShell>{children}</PartnerShell>;
}

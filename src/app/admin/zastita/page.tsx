import type { Metadata } from "next";
import { sr } from "@/i18n/sr";
import { AdminProtection } from "@/components/admin/AdminProtection";

export const metadata: Metadata = { title: sr.admin.protection.title, robots: { index: false, follow: false } };

export default function AdminProtectionPage() {
  return <AdminProtection />;
}

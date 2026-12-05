import type { Metadata } from "next";
import { sr } from "@/i18n/sr";
import { AdminTripList } from "@/components/admin/AdminTripList";

export const metadata: Metadata = { title: sr.admin.title, robots: { index: false, follow: false } };

export default function AdminPage() {
  return <AdminTripList />;
}

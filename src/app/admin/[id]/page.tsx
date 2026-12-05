import type { Metadata } from "next";
import { sr } from "@/i18n/sr";
import { AdminTripEditor } from "@/components/admin/AdminTripEditor";

export const metadata: Metadata = { title: sr.admin.title, robots: { index: false, follow: false } };

export default async function AdminTripPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <AdminTripEditor id={id} />;
}

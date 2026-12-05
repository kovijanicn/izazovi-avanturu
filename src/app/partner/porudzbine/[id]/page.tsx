import { PartnerOrderDetail } from "@/components/partner/PartnerOrderDetail";

export default async function PartnerOrderPage({ params }: { params: Promise<{ id: string }> }) {
  return <PartnerOrderDetail id={(await params).id} />;
}

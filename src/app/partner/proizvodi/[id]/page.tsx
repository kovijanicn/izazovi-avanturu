import { PartnerProductEditor } from "@/components/partner/PartnerProductEditor";

export default async function PartnerProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <PartnerProductEditor key={id} id={id === "novi" ? null : id} />;
}

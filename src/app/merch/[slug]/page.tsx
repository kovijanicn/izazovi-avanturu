import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getActiveProducts, getPartnerPublic, getProductBySlug } from "@/lib/merch/catalog";
import { formatPrice } from "@/lib/pricing";
import { buildMetadata } from "@/lib/seo";
import { MerchChrome } from "@/components/merch/MerchChrome";
import { ProductDetail } from "@/components/merch/ProductDetail";

export const revalidate = 300;
type Props = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  return (await getActiveProducts()).map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await getProductBySlug((await params).slug);
  if (!p) return {};
  return buildMetadata({
    title: p.name,
    description: `${p.description} ${formatPrice(p.priceCents, "RSD")}.`,
    path: `/merch/${p.slug}`,
    image: p.images[0]?.url,
    imageAlt: p.images[0]?.alt,
  });
}

export default async function ProductPage({ params }: Props) {
  const [product, partner] = await Promise.all([getProductBySlug((await params).slug), getPartnerPublic()]);
  if (!product) notFound();
  return (
    <MerchChrome bottomBar="md" photoTop>
      <ProductDetail product={product} partner={partner} />
    </MerchChrome>
  );
}

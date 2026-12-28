import type { Metadata } from "next";
import { merch } from "@/i18n/sr-merch";
import { getActiveProducts, getPartnerPublic } from "@/lib/merch/catalog";
import { buildMetadata } from "@/lib/seo";
import { MerchChrome } from "@/components/merch/MerchChrome";
import { ProductCard } from "@/components/merch/ProductCard";

export const revalidate = 300;

export const metadata: Metadata = buildMetadata({ title: merch.meta.title, description: merch.meta.description, path: "/merch" });

export default async function MerchPage() {
  const [products, partner] = await Promise.all([getActiveProducts(), getPartnerPublic()]);
  return (
    <MerchChrome switcher>
      <div className="mx-auto w-full max-w-[1240px] px-4 pt-6 pb-16 md:px-8 md:pt-16 md:pb-24">
        <header data-tab-item className="text-center">
          <h1 className="text-t1 font-semibold md:text-d1">{merch.title}</h1>
          <p className="mt-2 text-t5 text-ink-2 md:text-t4">{merch.madeBy(partner.company.name)}</p>
          {partner.isExample && <p className="mx-auto mt-2 max-w-[440px] text-t6 text-ink-2">{merch.exampleNote}</p>}
        </header>
        {products.length === 0 ? (
          <p className="mt-16 text-center text-t4 text-ink-2">{merch.empty}</p>
        ) : (
          <ul aria-label={merch.gridLabel} className="mt-8 grid grid-cols-2 gap-x-3 gap-y-8 md:mt-12 md:grid-cols-3 md:gap-x-6 md:gap-y-12 lg:grid-cols-4">
            {products.map((p, i) => (
              <li key={p.id} data-tab-item>
                <ProductCard product={p} priority={i < 2} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </MerchChrome>
  );
}

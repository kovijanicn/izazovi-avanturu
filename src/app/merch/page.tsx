import type { Metadata } from "next";
import { merch } from "@/i18n/sr-merch";
import { getActiveProducts, getPartnerPublic } from "@/lib/merch/catalog";
import { formatPrice } from "@/lib/pricing";
import { buildMetadata } from "@/lib/seo";
import { MerchChrome } from "@/components/merch/MerchChrome";
import { VanArt } from "@/components/merch/ProductArt";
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
          <p className="mt-2 text-t4 text-ink-2 md:text-t3 md:font-normal">{merch.lead}</p>
        </header>
        {products.length === 0 ? (
          <p className="mt-16 text-center text-t4 text-ink-2">{merch.empty}</p>
        ) : (
          <ul aria-label={merch.gridLabel} className="mt-7 grid grid-cols-2 gap-3 md:mt-12 md:grid-cols-3 md:gap-5">
            {products.map((p, i) => {
              // Telefon: jedna široka, pa dve uže. Računar: široka je naizmenično levo i desno.
              const phone = i % 3 === 0;
              const desk = i % 4 === 0 || i % 4 === 3;
              return (
                <li
                  key={p.id}
                  data-tab-item
                  className={`h-[250px] md:h-[clamp(380px,36vw,460px)] ${phone ? "col-span-2" : "col-span-1"} ${desk ? "md:col-span-2" : "md:col-span-1"}`}
                >
                  <ProductCard product={p} wide={phone} deskWide={desk} priority={i < 2} />
                </li>
              );
            })}
          </ul>
        )}
        <section data-tab-item className="mt-3 overflow-hidden rounded-[var(--radius-panel)] bg-[#a9cdd6] text-[#231a3d] md:mt-5">
          <div className="px-4 pt-5 text-center md:px-6 md:pt-9">
            <h2 className="text-[26px] leading-[1.1] font-semibold tracking-[-0.02em] text-balance md:text-d3">
              {merch.arrives(partner.delivery.daysMin, partner.delivery.daysMax)}
            </h2>
            <p className="mt-2 text-t5 md:text-t4">
              {merch.madeBy(partner.company.name.replace(/\.$/, ""))}.
              {partner.delivery.freeOverCents !== null && partner.delivery.priceCents > 0 && (
                <> {merch.cart.deliveryFreeOver(formatPrice(partner.delivery.freeOverCents, "RSD"))}</>
              )}
            </p>
          </div>
          <VanArt className="mt-2 h-[170px] w-full md:h-[290px]" />
        </section>
        {partner.isExample && <p className="mx-auto mt-6 max-w-[440px] text-center text-t6 text-ink-2">{merch.exampleNote}</p>}
      </div>
    </MerchChrome>
  );
}

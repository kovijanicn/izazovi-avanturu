import Image from "next/image";
import Link from "next/link";
import type { MerchProduct } from "@/types";
import { merch } from "@/i18n/sr-merch";
import { formatPrice } from "@/lib/pricing";
import { productFromPrice, productImageFor, productSoldOut } from "@/lib/merch/availability";
import { ART_GROUND, ART_INK, hasArt } from "./art";
import { ProductArt } from "./ProductArt";

/**
 * Kartica proizvoda: naziv i cena u gornjem uglu, ispod živi crtež na punoj boji. Prava fotografija ide preko cele
 * kartice, sa slovima na tamnom prelazu kao na karticama putovanja. `wide` je široka kartica na telefonu, `deskWide` na računaru.
 */
export function ProductCard({ product, wide = false, deskWide = false, priority = false }: { product: MerchProduct; wide?: boolean; deskWide?: boolean; priority?: boolean }) {
  const soldOut = productSoldOut(product);
  const price = productFromPrice(product);
  const color = product.colors[0]?.key ?? null;
  const img = productImageFor(product, color);
  const art = hasArt(product, img);
  const priceLabel = formatPrice(price.cents, "RSD");
  return (
    <Link
      href={`/merch/${product.slug}`}
      className="merch-card group relative block h-full overflow-hidden rounded-[var(--radius-panel)] bg-fill focus-visible:outline-offset-4"
      style={art ? { backgroundColor: ART_GROUND[product.slug], color: ART_INK[product.slug] } : { color: "#fff" }}
    >
      {art ? (
        <ProductArt
          slug={product.slug}
          color={color}
          className={`merch-card-art absolute inset-x-0 bottom-0 w-full ${wide ? "max-md:left-[26%] max-md:h-full max-md:w-[74%]" : "max-md:h-[80%]"} ${deskWide ? "md:left-[16%] md:h-full md:w-[84%]" : "md:left-0 md:h-[84%] md:w-full"}`}
        />
      ) : (
        img && (
          <>
            <Image
              src={img}
              alt={product.images[0]?.alt ?? ""}
              fill
              priority={priority}
              sizes={`(min-width: 1240px) ${deskWide ? 780 : 380}px, (min-width: 768px) ${deskWide ? 66 : 33}vw, ${wide ? 100 : 50}vw`}
              className={`object-cover ${soldOut ? "opacity-55" : ""}`}
            />
            <span aria-hidden className="absolute inset-x-0 top-0 h-2/5 bg-gradient-to-b from-black/65 to-transparent" />
          </>
        )
      )}
      <div className="relative p-4 md:p-6">
        <h2 className={`font-semibold text-balance ${wide ? "max-md:max-w-[45%] max-md:text-[26px] max-md:leading-[1.05] max-md:tracking-[-0.02em]" : "max-md:text-t4 max-md:leading-[1.15]"} ${deskWide ? "md:max-w-[34%] md:text-d3" : "md:text-t3"}`}>
          {product.name}
        </h2>
        {soldOut ? (
          <p className="mt-2 inline-flex h-7 items-center rounded-full bg-[#231a3d] px-3 text-t6 font-semibold text-white">{merch.soldOut}</p>
        ) : (
          <p className="mt-1 text-t5 tabular-nums md:text-t4">{price.varies ? merch.from(priceLabel) : priceLabel}</p>
        )}
      </div>
    </Link>
  );
}

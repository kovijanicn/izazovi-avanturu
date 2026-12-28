import Image from "next/image";
import Link from "next/link";
import type { MerchProduct } from "@/types";
import { merch } from "@/i18n/sr-merch";
import { formatPrice } from "@/lib/pricing";
import { productFromPrice, productImageFor, productSoldOut } from "@/lib/merch/availability";

/** Kartica proizvoda: fotografija (4:5, radius 28), naziv, cena. Rasprodato ostaje vidljivo sa oznakom. */
export function ProductCard({ product, priority = false }: { product: MerchProduct; priority?: boolean }) {
  const soldOut = productSoldOut(product);
  const price = productFromPrice(product);
  const img = productImageFor(product, product.colors[0]?.key ?? null);
  const priceLabel = formatPrice(price.cents, "RSD");
  return (
    <Link href={`/merch/${product.slug}`} className="group block rounded-[var(--radius-panel)] focus-visible:outline-offset-4">
      <div className="relative aspect-[4/5] overflow-hidden rounded-[var(--radius-panel)] bg-fill">
        {img && (
          <Image
            src={img}
            alt={product.images[0]?.alt ?? ""}
            fill
            priority={priority}
            sizes="(min-width: 1240px) 400px, (min-width: 768px) 33vw, 50vw"
            className={`object-cover transition-transform duration-500 ease-[var(--ease-spring-out)] group-hover:scale-[1.03] ${soldOut ? "opacity-55" : ""}`}
          />
        )}
        {soldOut && (
          <span className="absolute top-3 left-3 flex h-7 items-center rounded-full bg-elevated px-3 text-t6 font-semibold text-ink shadow-[inset_0_0_0_1px_var(--hairline)]">
            {merch.soldOut}
          </span>
        )}
      </div>
      <h2 className="mt-3 px-1 text-t4 font-semibold md:mt-4 md:text-t3">{product.name}</h2>
      <p className="px-1 text-t5 text-ink-2 tabular-nums md:text-t4">{price.varies ? merch.from(priceLabel) : priceLabel}</p>
    </Link>
  );
}

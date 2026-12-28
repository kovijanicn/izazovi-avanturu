"use client";

import { useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import type { MerchPartnerPublic, MerchProduct, MerchVariant } from "@/types";
import { merch } from "@/i18n/sr-merch";
import { formatPrice } from "@/lib/pricing";
import { variantAvailability, variantPrice } from "@/lib/merch/availability";
import { btnPrimary } from "@/components/ui/button";
import { ChevronLeftIcon } from "@/components/ui/icons";
import { glassCircle } from "@/components/ui/TopBar";
import { sr } from "@/i18n/sr";
import { BottomBar } from "./BottomBar";
import { CartButton } from "./CartButton";
import { cart } from "./cart";
import { ReturnIcon, RulerIcon, StoreIcon, TruckIcon } from "./icons";
import { ART_GROUND, hasArt } from "./art";
import { ProductArt } from "./ProductArt";
import { Sheet } from "./Sheet";

const t = merch.product;
const rsd = (c: number) => formatPrice(c, "RSD");

/** Stranica proizvoda: galerija, boja, veličina, tabela veličina, stanje, isporuka, lepljivo „Dodaj u korpu" na telefonu. */
export function ProductDetail({ product, partner }: { product: MerchProduct; partner: MerchPartnerPublic }) {
  const hasColors = product.colors.length > 0;
  const hasSizes = product.sizes.length > 0;
  const active = product.variants.filter((v) => v.active);

  const colorAvailable = (key: string) => active.some((v) => v.color === key && variantAvailability(v) !== "sold_out");
  const [color, setColor] = useState<string | null>(
    hasColors ? (product.colors.find((c) => colorAvailable(c.key)) ?? product.colors[0]).key : null,
  );
  const [size, setSize] = useState<string | null>(null);
  const [sizeError, setSizeError] = useState(false);
  /** Izabrano je upravo dodato: dugme postaje „Otvori korpu" dok se izbor ne promeni. */
  const [added, setAdded] = useState(false);
  const [chartOpen, setChartOpen] = useState(false);
  const sizesRef = useRef<HTMLDivElement>(null);

  const variantFor = (c: string | null, s: string | null): MerchVariant | undefined =>
    active.find((v) => v.color === (hasColors ? c : null) && v.size === (hasSizes ? s : null));
  const variant = hasSizes && !size ? undefined : variantFor(color, size);
  const availability = variant ? variantAvailability(variant) : null;

  // Cena: izabrana varijanta, inače najniža cena za boju.
  const priceCents = variant
    ? variantPrice(product, variant)
    : Math.min(...active.filter((v) => !hasColors || v.color === color).map((v) => variantPrice(product, v)), product.priceCents);

  const images = useMemo(() => {
    const own = color ? product.images.filter((i) => i.color === color) : [];
    const shared = product.images.filter((i) => i.color === null);
    const list = [...own, ...shared];
    return list.length ? list : product.images;
  }, [product.images, color]);
  const [slide, setSlide] = useState(0);
  const galleryRef = useRef<HTMLDivElement>(null);

  const selectColor = (key: string) => {
    setColor(key);
    setAdded(false);
    setSlide(0);
    galleryRef.current?.scrollTo({ left: 0 });
    if (size && !variantFor(key, size)) setSize(null);
  };

  const add = () => {
    if (hasSizes && !size) {
      setSizeError(true);
      sizesRef.current?.querySelector<HTMLButtonElement>("button:not([disabled])")?.focus();
      sizesRef.current?.scrollIntoView({ block: "center", behavior: "smooth" });
      return;
    }
    if (!variant || availability === "sold_out") return;
    cart.add(variant.id);
    setAdded(true);
  };

  const disabled = Boolean(variant && availability === "sold_out");
  const delivery = partner.delivery;
  const mto = availability === "made_to_order" || (!variant && active.every((v) => v.madeToOrder));
  const etaMin = delivery.daysMin + (mto ? partner.production.daysMin : 0);
  const etaMax = delivery.daysMax + (mto ? partner.production.daysMax : 0);

  const stockLine =
    availability === "made_to_order"
      ? t.madeToOrder(partner.production.daysMin, partner.production.daysMax)
      : availability === "in_stock"
        ? (variant!.stock ?? 0) <= 3
          ? t.lowStock(variant!.stock ?? 0)
          : t.inStock
        : availability === "sold_out"
          ? t.unavailable
          : null;

  const choice = [product.colors.find((c) => c.key === color)?.label, size].filter(Boolean).join(", ");
  const action = added ? (
    <Link href="/merch/korpa" className={`${btnPrimary} h-14 w-full`}>
      {t.openCart}
    </Link>
  ) : (
    <button type="button" onClick={add} disabled={disabled} className={`${btnPrimary} h-14 w-full gap-3`}>
      {t.add}
      <span className="tabular-nums md:hidden">{rsd(priceCents)}</span>
    </button>
  );

  return (
    <div className="mx-auto w-full max-w-[1240px] px-5 pb-16 md:px-8 md:pb-24">
      <Link href="/merch" className="-ml-1 hidden h-11 md:inline-flex items-center gap-1 pr-2 text-t5 text-ink-2 transition-colors hover:text-ink">
        <ChevronLeftIcon className="size-5" />
        {t.back}
      </Link>

      <div className="grid gap-6 md:mt-4 md:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] md:gap-12 lg:gap-16">
        {/* Galerija */}
        <section aria-label={t.galleryLabel(product.name)} className="relative -mx-5 md:sticky md:top-8 md:mx-0 md:self-start">
          {/* Telefon: ista fotografija preko cele širine i ista dugmad kao na stranici putovanja. */}
          <div className="absolute inset-x-0 top-0 z-10 flex items-center justify-between px-4 pt-[calc(var(--safe-top)+8px)] md:hidden">
            <Link href="/merch" className="flex h-11 items-center gap-1 rounded-full pr-4 pl-3 text-t5 font-semibold text-ink glass">
              <ChevronLeftIcon className="size-5" />
              {sr.nav.back}
            </Link>
            <CartButton className={glassCircle} />
          </div>
          <div
            ref={galleryRef}
            onScroll={(e) => {
              const el = e.currentTarget;
              setSlide(Math.round(el.scrollLeft / el.clientWidth));
            }}
            className="no-scrollbar flex snap-x snap-mandatory overflow-x-auto rounded-b-[var(--radius-panel)] md:rounded-[var(--radius-panel)]"
          >
            {images.map((img, i) => (
              <div key={img.url} className="w-full shrink-0 snap-center">
                <div className="relative aspect-[1/1.1] max-h-[62svh] w-full bg-fill md:aspect-square md:max-h-none">
                  {i === 0 && hasArt(product, img.url) ? (
                    <div key={color} className="art-pop absolute inset-0" style={{ backgroundColor: ART_GROUND[product.slug] }}>
                      <ProductArt slug={product.slug} color={color} label={img.alt || t.photo(1, images.length)} className="absolute inset-x-0 bottom-0 h-full w-full max-md:h-[90%]" />
                    </div>
                  ) : (
                    <Image
                      src={img.url}
                      alt={img.alt || t.photo(i + 1, images.length)}
                      fill
                      priority={i === 0}
                      sizes="(min-width: 768px) 55vw, 100vw"
                      className="object-cover"
                    />
                  )}
                </div>
              </div>
            ))}
          </div>
          {images.length > 1 && (
            <div className="mt-1 flex justify-center md:mt-4 md:justify-start md:gap-3">
              {images.map((img, i) => (
                <button
                  key={img.url}
                  type="button"
                  aria-label={t.photo(i + 1, images.length)}
                  aria-current={i === slide ? "true" : undefined}
                  onClick={() => {
                    const el = galleryRef.current;
                    if (el) el.scrollTo({ left: i * el.clientWidth, behavior: "smooth" });
                    setSlide(i);
                  }}
                  className="grid size-9 place-items-center md:size-auto"
                >
                  <span className={`block h-2 w-2 rounded-full transition-colors md:hidden ${i === slide ? "bg-ink" : "bg-fill-2"}`} />
                  <span
                    className={`relative hidden size-18 overflow-hidden rounded-[var(--radius-inner)] bg-fill md:block ${
                      i === slide ? "shadow-[0_0_0_2px_var(--ink)]" : "opacity-70 hover:opacity-100"
                    }`}
                  >
                    <Image src={img.url} alt="" fill sizes="72px" className="object-cover" />
                  </span>
                </button>
              ))}
            </div>
          )}
        </section>

        {/* Izbor i kupovina */}
        <section className="min-w-0">
          {product.isExample && (
            <p className="mb-2 inline-flex h-7 items-center rounded-full bg-fill px-3 text-t6 font-semibold text-ink-2">{merch.example}</p>
          )}
          <h1 className="text-[36px] leading-[1.05] font-semibold tracking-[-0.02em] md:text-d2">{product.name}</h1>
          <p className="mt-2 text-t3 font-normal tabular-nums md:text-d3 md:font-normal">{rsd(priceCents)}</p>
          <p className="mt-4 max-w-[520px] text-t4 text-pretty">{product.description}</p>

          {hasColors && (
            <fieldset className="mt-8">
              <legend className="text-t5 text-ink-2">
                {t.color}: <span className="font-semibold text-ink">{product.colors.find((c) => c.key === color)?.label}</span>
              </legend>
              <div className="mt-3 flex flex-wrap gap-4">
                {product.colors.map((c) => {
                  const on = c.key === color;
                  const out = !colorAvailable(c.key);
                  return (
                    <label key={c.key} className="flex w-16 cursor-pointer flex-col items-center gap-2">
                      <input type="radio" name="color" value={c.key} checked={on} onChange={() => selectColor(c.key)} className="peer sr-only" />
                      <span
                        className={`grid size-12 place-items-center rounded-full transition-shadow peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ink ${
                          on ? "shadow-[0_0_0_2px_var(--ink)]" : "shadow-[0_0_0_1px_var(--hairline)]"
                        }`}
                      >
                        <span className="size-9 rounded-full shadow-[inset_0_0_0_1px_var(--hairline)]" style={{ backgroundColor: c.hex }} />
                      </span>
                      <span className={`text-center text-t6 ${on ? "font-semibold text-ink" : "text-ink-2"} ${out ? "line-through" : ""}`}>
                        {c.label}
                      </span>
                    </label>
                  );
                })}
              </div>
            </fieldset>
          )}

          {hasSizes && (
            <fieldset className="mt-8" aria-describedby={sizeError ? "size-error" : undefined}>
              <div className="flex items-center justify-between gap-4">
                <legend className="text-t5 text-ink-2">
                  {t.size}
                  {size && <span className="font-semibold text-ink">: {size}</span>}
                </legend>
                {product.sizeChart && (
                  <button
                    type="button"
                    onClick={() => setChartOpen(true)}
                    className="-mr-2 flex h-11 items-center gap-2 px-2 text-t5 text-ink underline decoration-hairline underline-offset-4 hover:decoration-ink"
                  >
                    <RulerIcon className="size-5" />
                    {t.sizeChart}
                  </button>
                )}
              </div>
              <div ref={sizesRef} className={`mt-3 grid gap-2 ${product.sizes.some((x) => x.length > 3) ? "grid-cols-[repeat(auto-fill,minmax(96px,1fr))]" : "grid-cols-[repeat(auto-fill,minmax(56px,1fr))]"}`}>
                {product.sizes.map((s) => {
                  const v = variantFor(color, s);
                  const out = !v || variantAvailability(v) === "sold_out";
                  const on = s === size;
                  return (
                    <button
                      key={s}
                      type="button"
                      disabled={out}
                      aria-pressed={on}
                      aria-label={out ? t.soldOutVariant(s) : s}
                      onClick={() => {
                        setSize(s);
                        setAdded(false);
                        setSizeError(false);
                      }}
                      className={`relative h-14 overflow-hidden rounded-[var(--radius-inner)] text-t4 font-semibold tabular-nums transition-colors ${
                        on
                          ? "bg-ink text-bg"
                          : out
                            ? "bg-transparent text-ink-2 shadow-[inset_0_0_0_1px_var(--hairline)]"
                            : "bg-fill text-ink hover:bg-fill-2"
                      }`}
                    >
                      {s}
                      {out && (
                        <span aria-hidden className="pointer-events-none absolute inset-0 grid place-items-center">
                          <span className="block h-px w-[140%] -rotate-[24deg] bg-ink-2 opacity-60" />
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
              {sizeError && (
                <p id="size-error" role="alert" className="mt-2 text-t5 text-danger">
                  {t.chooseSizeFirst}
                </p>
              )}
            </fieldset>
          )}

          <p className="mt-6 hidden min-h-6 text-t5 font-semibold md:block" aria-live="polite">
            {added ? merch.cart.added : (stockLine ?? (hasSizes ? t.chooseSize : ""))}
          </p>

          <div className="mt-4 hidden md:block">{action}</div>

          <ul className="mt-10 space-y-5 md:mt-12">
            <li className="flex gap-4">
              <TruckIcon className="mt-0.5 size-5 shrink-0 text-ink-2" />
              <p className="text-t5">
                {delivery.priceCents === 0 ? t.deliveryFree(etaMin, etaMax) : t.delivery(rsd(delivery.priceCents), etaMin, etaMax)}
                {delivery.freeOverCents !== null && delivery.priceCents > 0 && (
                  <span className="text-ink-2"> {merch.cart.deliveryFreeOver(rsd(delivery.freeOverCents))}</span>
                )}
              </p>
            </li>
            <li className="flex gap-4">
              <ReturnIcon className="mt-0.5 size-5 shrink-0 text-ink-2" />
              <p className="text-t5">
                {partner.returnsSummary}{" "}
                <Link href="/merch/uslovi" className="text-ink-2 underline underline-offset-4 hover:text-ink">
                  {merch.checkout.termsLink}
                </Link>
              </p>
            </li>
            <li className="flex gap-4">
              <StoreIcon className="mt-0.5 size-5 shrink-0 text-ink-2" />
              <p className="text-t5">
                {t.soldBy(partner.company.name)}
                <span className="block text-t5 text-ink-2">
                  {partner.company.address} · {merch.order.sellerLine(partner.company.pib, partner.company.mb)}
                </span>
              </p>
            </li>
          </ul>

          {product.details.length > 0 && (
            <div className="mt-8">
              <h2 className="text-t4 font-semibold">{t.details}</h2>
              <ul className="mt-2 space-y-1">
                {product.details.map((d) => (
                  <li key={d} className="text-t5 text-ink-2">
                    {d}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      </div>

      <BottomBar hideFrom="md" note={<span aria-live="polite">{added ? merch.cart.added : (stockLine && [choice, stockLine].filter(Boolean).join(" · ")) || (hasSizes ? t.chooseSize : t.inStock)}</span>}>
        {action}
      </BottomBar>

      {product.sizeChart && (
        <Sheet open={chartOpen} onClose={() => setChartOpen(false)} title={t.sizeChartTitle} closeLabel={t.close}>
          <table className="w-full text-left text-t5 tabular-nums">
            <thead>
              <tr className="text-ink-2">
                <th scope="col" className="py-2 pr-4 font-normal">
                  {t.sizeChartSize}
                </th>
                {product.sizeChart.columns.map((c) => (
                  <th key={c} scope="col" className="py-2 pr-4 font-normal">
                    {c}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {product.sizeChart.rows.map((r) => (
                <tr key={r.size} className={`border-t border-hairline ${r.size === size ? "font-semibold" : ""}`}>
                  <th scope="row" className="py-3 pr-4 font-semibold">
                    {r.size}
                  </th>
                  {r.values.map((v, i) => (
                    <td key={i} className="py-3 pr-4">
                      {v}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
          {product.sizeChart.note && <p className="mt-4 text-t5 text-ink-2">{product.sizeChart.note}</p>}
        </Sheet>
      )}
    </div>
  );
}

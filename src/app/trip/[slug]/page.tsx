import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getPublishedTrips, getTripBySlug } from "@/lib/db/trips";
import { formatPrice, getEffectivePrice, savingsFactor } from "@/lib/pricing";
import { sr } from "@/i18n/sr";
import { BlurredBackdrop } from "@/components/carousel/BlurredBackdrop";
import { GlassPanel } from "@/components/ui/GlassPanel";
import { ChevronLeftIcon, CheckIcon, StatIcon, UserIcon } from "@/components/ui/icons";
import { Markdown } from "@/components/trip/Markdown";
import { Gallery } from "@/components/trip/Gallery";
import { Faq } from "@/components/trip/Faq";
import { YouTubeEmbed } from "@/components/trip/YouTubeEmbed";
import { BuyButton, PriceTag, PurchaseProvider } from "@/components/checkout/Purchase";
import { priceInfo } from "@/components/checkout/price";

export const revalidate = 300;

export async function generateStaticParams() {
  const trips = await getPublishedTrips();
  return trips.map((t) => ({ slug: t.slug }));
}

type Params = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const trip = await getTripBySlug(slug);
  if (!trip) return {};
  return {
    title: trip.title,
    description: sr.meta.tripDescription(trip.title, trip.summary),
    openGraph: { title: trip.title, description: trip.summary, images: [{ url: trip.coverImage }] },
  };
}

export default async function TripPage({ params }: Params) {
  const { slug } = await params;
  const trip = await getTripBySlug(slug);
  if (!trip) notFound();

  const price = priceInfo(trip);
  const effective = getEffectivePrice(trip);
  const diyTotal = trip.diyBudgetCents + effective.cents;
  const savings = Math.max(0, trip.agencyPriceCents - diyTotal);
  const factor = savingsFactor(trip);

  return (
    <PurchaseProvider
      trip={{ id: trip.id, slug: trip.slug, title: trip.title, region: trip.region, coverImage: trip.coverImage }}
      price={price}
    >
      <main className="relative isolate min-h-dvh pb-[calc(var(--safe-bottom)+104px)] lg:pb-24">
        <BlurredBackdrop src={trip.coverImage} id={trip.id} fixed />

        {/* Hero: ista fotografija kao na kartici. */}
        <div className="relative h-[68svh] min-h-[420px] w-full overflow-hidden lg:mx-auto lg:mt-6 lg:h-[62vh] lg:max-h-[640px] lg:w-[calc(100%-64px)] lg:max-w-[1240px] lg:rounded-[var(--radius-card)]">
          <Image
            src={trip.coverImage}
            alt={sr.trip.coverAlt(trip.title, trip.region)}
            fill
            priority
            sizes="(max-width: 1023px) 100vw, 1240px"
            className="hero-in object-cover"
          />
          <div className="absolute inset-0 bg-[linear-gradient(to_bottom,rgb(0_0_0/0.35)_0%,transparent_22%,transparent_45%,rgb(11_11_13/0.85)_100%)]" />

          <div className="absolute inset-x-0 top-0 flex items-center justify-between px-4 pt-[calc(var(--safe-top)+10px)] lg:px-6 lg:pt-6">
            <Link
              href="/"
              aria-label={sr.nav.back}
              className="glass grid size-11 place-items-center rounded-full text-white transition-colors hover:bg-white/15"
            >
              <ChevronLeftIcon className="size-5" />
            </Link>
            <Link
              href="/account"
              aria-label={sr.nav.account}
              className="glass grid size-11 place-items-center rounded-full text-white transition-colors hover:bg-white/15"
            >
              <UserIcon className="size-5" />
            </Link>
          </div>

          <div className="absolute inset-x-0 bottom-0 px-5 pb-6 lg:px-10 lg:pb-10">
            <p className="text-[13px] text-white/70">
              {trip.country} · {trip.dateLabel}
            </p>
            <h1 className="mt-1 text-[40px] leading-[1.02] font-semibold title-tight lg:text-[64px]">{trip.title}</h1>
            <p className="mt-1.5 text-[15px] text-white/70">{trip.region}</p>
            <ul className="no-scrollbar -mx-5 mt-4 flex gap-2 overflow-x-auto px-5" aria-label={sr.home.statsLabel}>
              {trip.stats.map((s, i) => (
                <li
                  key={`${s.icon}-${i}`}
                  aria-label={`${s.label}: ${s.value}`}
                  className="glass flex h-8 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-[13px] font-medium tabular-nums"
                >
                  <StatIcon icon={s.icon} className="size-[15px] text-white/75" />
                  {s.value}
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mx-auto mt-5 grid max-w-[1240px] gap-5 px-4 lg:mt-8 lg:grid-cols-[minmax(0,1fr)_360px] lg:gap-8 lg:px-8">
          <div className="min-w-0 space-y-5">
            <p className="px-1 text-[17px] leading-relaxed text-white/85 lg:text-[19px]">{trip.summary}</p>

            <GlassPanel title={sr.trip.includesTitle} id="includes">
              <ul className="space-y-3">
                {trip.includes.map((item) => (
                  <li key={item} className="flex gap-3 text-[15px] leading-snug text-white/85">
                    <span className="mt-px grid size-6 shrink-0 place-items-center rounded-full bg-accent/15 text-accent">
                      <CheckIcon className="size-3.5" />
                    </span>
                    {item}
                  </li>
                ))}
              </ul>
            </GlassPanel>

            <GlassPanel title={sr.trip.compareTitle} id="compare">
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-[20px] bg-white/[0.05] p-4">
                  <p className="text-[13px] text-white/60">{sr.trip.agency}</p>
                  <p className="mt-2 text-[24px] font-semibold tabular-nums title-tight text-white/60 line-through decoration-white/40 md:text-[28px]">
                    {formatPrice(trip.agencyPriceCents, trip.currency)}
                  </p>
                  <p className="mt-1 text-[12px] text-white/45">{sr.trip.agencyHint}</p>
                </div>
                <div className="rounded-[20px] bg-accent/12 p-4 ring-1 ring-accent/40 ring-inset">
                  <p className="text-[13px] text-white/80">{sr.trip.diy}</p>
                  <p className="mt-2 text-[24px] font-semibold tabular-nums title-tight md:text-[28px]">
                    {formatPrice(diyTotal, trip.currency)}
                  </p>
                  <p className="mt-1 text-[12px] text-white/55">
                    {sr.trip.diyHint(formatPrice(trip.diyBudgetCents, trip.currency), price.current)}
                  </p>
                </div>
              </div>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-[20px] bg-accent px-4 py-3 text-black">
                <span className="text-[17px] font-semibold tabular-nums title-tight">
                  {sr.trip.savings(formatPrice(savings, trip.currency))}
                </span>
                <span className="rounded-full bg-black/12 px-3 py-1 text-[13px] font-semibold">{sr.trip.factor(factor)}</span>
              </div>
            </GlassPanel>

            {trip.descriptionMd && (
              <GlassPanel title={sr.trip.aboutTitle} id="about">
                <Markdown source={trip.descriptionMd} />
              </GlassPanel>
            )}

            {trip.youtubeUrl && (
              <GlassPanel title={sr.trip.episodeTitle} id="episode">
                <YouTubeEmbed url={trip.youtubeUrl} title={trip.title} poster={trip.coverImage} />
              </GlassPanel>
            )}

            {trip.gallery.length > 0 && (
              <GlassPanel title={sr.trip.galleryTitle} id="gallery" className="overflow-hidden">
                <Gallery images={trip.gallery} title={trip.title} />
              </GlassPanel>
            )}

            <GlassPanel title={sr.trip.faqTitle} id="faq">
              <Faq />
            </GlassPanel>
          </div>

          {/* Desktop: lepljivi desni panel. */}
          <aside className="hidden lg:block">
            <div className="glass-strong sticky top-6 rounded-[var(--radius-card)] p-6">
              <p className="text-[13px] text-white/60">{sr.trip.price}</p>
              {price.onSale && (
                <span className="mt-2 inline-block rounded-full bg-accent/15 px-2.5 py-1 text-[12px] font-semibold text-accent">
                  {sr.trip.sale}
                </span>
              )}
              <div className="mt-3">
                <PriceTag size="lg" />
              </div>
              {price.saleEnds && <p className="mt-2 text-[13px] text-white/55">{sr.trip.saleEnds(price.saleEnds)}</p>}
              <BuyButton className="mt-6 w-full" />
              <p className="mt-3 text-center text-[12px] text-white/45">{sr.trip.oneTime}</p>
            </div>
          </aside>
        </div>

        {/* Mobilni / tablet: lepljiva donja traka. */}
        <div className="fixed inset-x-0 bottom-0 z-50 border-t border-white/15 bg-[#121216]/90 backdrop-blur-2xl px-5 pt-3 pb-[calc(var(--safe-bottom)+12px)] lg:hidden">
          <div className="mx-auto flex max-w-[720px] items-center justify-between gap-4">
            <div className="min-w-0">
              <p className="text-[12px] text-white/55">{price.onSale ? sr.trip.sale : sr.trip.price}</p>
              <div className="mt-1">
                <PriceTag />
              </div>
            </div>
            <BuyButton className="shrink-0" />
          </div>
        </div>
      </main>
    </PurchaseProvider>
  );
}

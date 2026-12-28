import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getPublishedTrips, getTripBySlug } from "@/lib/db/trips";
import { getMaterialsPreview } from "@/lib/db/materials";
import { jsonLdScript, tripJsonLd, tripMetadata } from "@/lib/seo";
import { formatPrice, getEffectivePrice, savingsFactor } from "@/lib/pricing";
import { sr } from "@/i18n/sr";
import { Panel } from "@/components/ui/Panel";
import { Footer } from "@/components/ui/Footer";
import { glassCircle } from "@/components/ui/TopBar";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { ShieldIcon, UserIcon, StatIcon } from "@/components/ui/icons";
import { Markdown } from "@/components/trip/Markdown";
import { Gallery } from "@/components/trip/Gallery";
import { Faq } from "@/components/trip/Faq";
import { YouTubeEmbed } from "@/components/trip/YouTubeEmbed";
import { TrailerButton, TrailerHero } from "@/components/trip/Trailer";
import { BuyButton, PriceTag, PurchaseProvider } from "@/components/checkout/Purchase";
import { priceInfo } from "@/components/checkout/price";
import { IncludesList } from "@/components/trip/IncludesList";
import { MapPreview } from "@/components/trip/MapPreview";
import { BackToTrips } from "@/components/trip/BackToTrips";
import { TripOpenTracker } from "@/components/trip/TripOpenTracker";
import { DayCard } from "@/components/materials/DayCard";
import { FactsGrid, FreeModule, ModuleOutline } from "@/components/trip/ModuleOutline";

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
  // Slika za deljenje dolazi iz opengraph-image.tsx (stil B), ne sirova naslovna fotografija.
  const meta = tripMetadata(trip);
  const { images: _og, ...openGraph } = meta.openGraph ?? {};
  const { images: _tw, ...twitter } = meta.twitter ?? {};
  void _og;
  void _tw;
  return { ...meta, openGraph, twitter: { ...twitter, card: "summary_large_image" } };
}

export default async function TripPage({ params }: Params) {
  const { slug } = await params;
  const trip = await getTripBySlug(slug);
  if (!trip) notFound();
  const preview = await getMaterialsPreview(slug).catch(() => null);

  const price = priceInfo(trip);
  const effective = getEffectivePrice(trip);
  const diyTotal = trip.diyBudgetCents + effective.cents;
  const savings = Math.max(0, trip.agencyPriceCents - diyTotal);
  const factor = savingsFactor(trip);

  const diyShare = trip.agencyPriceCents > 0 ? Math.min(100, (diyTotal / trip.agencyPriceCents) * 100) : 100;
  // Blueprint sa modulima (poglavlja + dani): činjenice, besplatni modul i spisak modula umesto starih delova.
  const modules = preview?.modules ?? [];
  const hasModules = modules.length > 0;
  const facts = preview?.facts ?? [];

  return (
    <PurchaseProvider
      trip={{ id: trip.id, slug: trip.slug, title: trip.title, region: trip.region, coverImage: trip.coverImage }}
      price={price}
    >
      <TripOpenTracker slug={trip.slug} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdScript(tripJsonLd(trip)) }} />
      <main className="relative isolate min-h-dvh bg-bg pb-[calc(var(--safe-bottom)+88px)] lg:pb-0">
        {/* Hero: ista fotografija kao na kartici; prelazi u boju pozadine. */}
        <div data-trip-hero={trip.slug} className="relative h-[60svh] min-h-[420px] w-full overflow-hidden lg:mx-auto lg:mt-6 lg:h-[62vh] lg:max-h-[640px] lg:w-[calc(100%-64px)] lg:max-w-[1240px] lg:rounded-[var(--radius-panel)]">
          <Image
            src={trip.coverImage}
            alt={sr.trip.coverAlt(trip.title, trip.region)}
            fill
            priority
            sizes="(max-width: 1023px) 100vw, 1240px"
            className="object-cover"
          />
          {/* Najava: tiha petlja preko fotografije (ili samo poster), kad putovanje ima najavu. */}
          {trip.trailer && <TrailerHero trailer={trip.trailer} />}
          {/* Gore: blago zatamnjenje ispod plutajućih dugmadi. Dole: prelaz u pozadinu, ispod teksta (na desktopu ranije,
              da red sa regionom ostane čitljiv i preko svetlog snimka). */}
          <div className="absolute inset-x-0 top-0 h-32 bg-[linear-gradient(180deg,rgb(0_0_0/0.35),transparent)]" />
          <div className="absolute inset-0 bg-[linear-gradient(180deg,transparent_40%,color-mix(in_srgb,var(--bg)_80%,transparent)_72%,var(--bg)_100%)] lg:bg-[linear-gradient(180deg,transparent_25%,color-mix(in_srgb,var(--bg)_85%,transparent)_62%,var(--bg)_100%)]" />

          <div className="absolute inset-x-0 top-0 flex items-center justify-between px-4 pt-[calc(var(--safe-top)+8px)] lg:px-6 lg:pt-6">
            <BackToTrips slug={trip.slug} className={glassCircle} />
            <div className="flex items-center gap-2">
              <ThemeToggle className={glassCircle} />
              <Link href="/account" aria-label={sr.nav.account} className={glassCircle}>
                <UserIcon className="size-5" />
              </Link>
            </div>
          </div>

          <div className="absolute inset-x-0 bottom-0 px-4 pb-2 lg:px-12 lg:pb-12">
            <p className="text-t5 text-ink-2">
              {trip.region} · {trip.country}
            </p>
            <h1 className="trip-hero-title mt-1 w-fit text-t1 font-semibold lg:text-d1">{trip.title}</h1>
            <p className="mt-1 text-t5 tabular-nums lg:text-t4">{trip.dateLabel}</p>
            {trip.trailer && <TrailerButton trailer={trip.trailer} title={trip.title} />}
          </div>
        </div>

        <div className="mx-auto mt-4 grid max-w-[1240px] gap-4 lg:mt-8 lg:grid-cols-[minmax(0,1fr)_360px] lg:gap-8 lg:px-8">
          <div className="min-w-0 space-y-3 lg:space-y-4">
            {facts.length > 0 ? (
              <div className="px-4 lg:px-0">
                <FactsGrid facts={facts} />
              </div>
            ) : (
              <ul className="no-scrollbar flex gap-2 overflow-x-auto px-4 lg:px-0" aria-label={sr.home.statsLabel}>
                {trip.stats.map((s, i) => (
                  <li
                    key={`${s.icon}-${i}`}
                    aria-label={`${s.label}: ${s.value}`}
                    className="panel flex h-9 shrink-0 items-center gap-2 rounded-full px-4 text-t5 tabular-nums"
                  >
                    <StatIcon icon={s.icon} className="size-[18px]" />
                    {s.value}
                  </li>
                ))}
              </ul>
            )}

            <div className="space-y-3 px-4 lg:space-y-4 lg:px-0">
              <p className="max-w-[640px] px-1 pt-2 pb-2 text-t4">{trip.summary}</p>

              {trip.youtubeUrl && (
                <Panel title={sr.trip.episodeTitle} id="episode">
                  <YouTubeEmbed url={trip.youtubeUrl} title={trip.title} poster={trip.coverImage} />
                </Panel>
              )}

              {preview?.previewModule && (
                <Panel title={sr.trip.freeModuleTitle} id="free-module">
                  <FreeModule
                    module={preview.previewModule}
                    poster={preview.previewModule.posterUrl || trip.coverImage}
                    tripTitle={trip.title}
                  />
                </Panel>
              )}

              {hasModules && (
                <Panel title={sr.trip.modulesTitle} id="modules">
                  <ModuleOutline modules={modules} downloads={preview?.downloads ?? []} comingSoonMd={preview?.comingSoonMd ?? null} />
                </Panel>
              )}

              {trip.agencyPriceCents > 0 && (
                <Panel title={sr.trip.compareTitle} id="compare">
                  <div className="flex items-baseline justify-between gap-4 text-t5">
                    <span className="text-ink-2">{sr.trip.agency}</span>
                    <span className="tabular-nums">{formatPrice(trip.agencyPriceCents, trip.currency)}</span>
                  </div>
                  <div className="mt-2 mb-4 h-2 rounded-full bg-fill-2" />
                  <div className="flex items-baseline justify-between gap-4 text-t5">
                    <span className="text-ink-2">{sr.trip.diy}</span>
                    <span className="tabular-nums">{formatPrice(diyTotal, trip.currency)}</span>
                  </div>
                  <div className="mt-2 mb-4 h-2 rounded-full bg-fill">
                    <div className="h-full rounded-full bg-ink" style={{ width: `${diyShare}%` }} />
                  </div>
                  <p className="text-t6 text-ink-2 tabular-nums">
                    {sr.trip.diyHint(formatPrice(trip.diyBudgetCents, trip.currency), price.current)}
                  </p>
                  <p className="mt-4 text-t4 font-semibold tabular-nums">{sr.trip.savings(formatPrice(savings, trip.currency))}</p>
                  <p className="text-t5 text-ink-2">{sr.trip.factor(factor)}</p>
                </Panel>
              )}

              <Panel title={sr.trip.includesTitle} id="includes">
                <IncludesList includes={trip.includes} counts={hasModules ? null : (preview?.counts ?? null)} />
              </Panel>

              {preview?.day && (
                <Panel id="sample">
                  <div className="mb-6 flex items-baseline justify-between gap-4">
                    <h2 id="sample-title" className="text-t3 font-semibold md:text-d3">
                      {sr.trip.sampleTitle}
                    </h2>
                    {preview.isExample && <span className="shrink-0 text-t6 text-ink-2">{sr.trip.exampleBadge}</span>}
                  </div>
                  <p className="-mt-4 mb-6 max-w-[640px] text-t5 text-ink-2">{sr.trip.sampleText}</p>
                  <DayCard day={preview.day} places={preview.dayPlaces} totalDays={preview.counts.days} />
                </Panel>
              )}

              {preview && preview.counts.places > 0 && (
                <Panel title={sr.trip.mapTitle} id="map">
                  <MapPreview preview={preview} />
                </Panel>
              )}

              {trip.descriptionMd && (
                <Panel title={sr.trip.aboutTitle} id="about">
                  <Markdown source={trip.descriptionMd} />
                </Panel>
              )}

              {trip.gallery.length > 0 && (
                <Panel title={sr.trip.galleryTitle} id="gallery" className="overflow-hidden">
                  <Gallery images={trip.gallery} title={trip.title} />
                </Panel>
              )}

              <Panel title={sr.trip.faqTitle} id="faq">
                <Faq />
              </Panel>
            </div>
          </div>

          {/* Desktop: lepljivi desni panel. */}
          <aside className="hidden lg:block">
            <div className="panel sticky top-6 p-6">
              <p className="text-t5 text-ink-2">{sr.trip.price}</p>
              <div className="mt-2">
                <PriceTag size="lg" />
              </div>
              {price.saleEnds && <p className="mt-2 text-t5 text-ink-2">{sr.trip.saleEnds(price.saleEnds)}</p>}
              <BuyButton className="mt-6 h-14 w-full" />
              <p className="mt-3 text-center text-t6 text-ink-2">{sr.trip.oneTime}</p>
              <p className="mt-4 flex items-start gap-2 border-t border-hairline pt-4 text-t6 text-ink-2">
                <ShieldIcon className="size-4 shrink-0" />
                {sr.checkout.guarantee}
              </p>
            </div>
          </aside>
        </div>

        <Footer className="mt-20 lg:mt-32" />

        {/* Telefon / tablet: plutajuća traka sa cenom, jak veo da se sadržaj ispod ne čita. */}
        <div className="glass-solid fixed inset-x-4 bottom-[calc(var(--safe-bottom)+16px)] z-50 mx-auto flex h-18 max-w-[720px] items-center justify-between gap-4 rounded-full pr-3 pl-6 lg:hidden">
          <div className="min-w-0">
            <PriceTag />
            <p className="truncate text-t6 text-ink-2">
              {price.saleEndsShort ? sr.trip.saleEnds(price.saleEndsShort) : sr.trip.guaranteeShort}
            </p>
          </div>
          <BuyButton />
        </div>
      </main>
    </PurchaseProvider>
  );
}

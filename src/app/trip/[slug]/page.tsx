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
import { TopBar, iconButton } from "@/components/ui/TopBar";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { ChevronLeftIcon } from "@/components/ui/icons";
import { Markdown } from "@/components/trip/Markdown";
import { Gallery } from "@/components/trip/Gallery";
import { Faq } from "@/components/trip/Faq";
import { YouTubeEmbed } from "@/components/trip/YouTubeEmbed";
import { TrailerButton, TrailerHero } from "@/components/trip/Trailer";
import { BuyButton, PriceTag, PurchaseProvider } from "@/components/checkout/Purchase";
import { priceInfo } from "@/components/checkout/price";
import { IncludesList } from "@/components/trip/IncludesList";
import { MapPreview } from "@/components/trip/MapPreview";
import { TripOpenTracker } from "@/components/trip/TripOpenTracker";
import { DayCard } from "@/components/materials/DayCard";
import { FactsGrid, FreeModule, ModuleOutline } from "@/components/trip/ModuleOutline";
import { tripExtras } from "@/content/trip-extras";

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
  // Slika za deljenje dolazi iz opengraph-image.tsx, ne sirova naslovna fotografija.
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
  const extras = tripExtras[slug];
  // Starija putovanja nemaju činjenice, pa isti tehnički list dobijaju iz statistike.
  const facts = preview?.facts?.length ? preview.facts : trip.stats.map((x) => ({ title: x.label, value: x.value, note: "" }));

  return (
    <PurchaseProvider
      trip={{ id: trip.id, slug: trip.slug, title: trip.title, region: trip.region, coverImage: trip.coverImage }}
      price={price}
    >
      <TripOpenTracker slug={trip.slug} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdScript(tripJsonLd(trip)) }} />
      <main className="min-h-dvh bg-bg">
        <div className="hidden md:block">
          <TopBar tabs={false} />
        </div>
        {/* Telefon: povratak sa nazivom, ne samo strelica. */}
        <div className="flex h-14 items-center justify-between border-b border-hairline pt-[var(--safe-top)] pr-1 pl-2 md:hidden">
          <Link href="/" className="flex h-12 items-center gap-1 pr-3 text-t4 font-semibold">
            <ChevronLeftIcon className="size-6" />
            {sr.nav.home}
          </Link>
          <ThemeToggle className={iconButton} />
        </div>

        {/* Telefon: fotografija, pa naslov ispod nje. Desktop: naslov na fotografiji. */}
        <div className="relative lg:text-on-photo">
          <div className="relative aspect-[4/5] max-h-[62svh] w-full overflow-hidden bg-fill lg:aspect-auto lg:h-[min(72vh,760px)] lg:max-h-none">
            <Image
              src={trip.coverImage}
              alt={sr.trip.coverAlt(trip.title, trip.region)}
              fill
              priority
              sizes="100vw"
              className="hero-in object-cover"
            />
            {/* Najava: tiha petlja preko fotografije, kad putovanje ima najavu. */}
            {trip.trailer && <TrailerHero trailer={trip.trailer} />}
            <div className="absolute inset-0 hidden bg-[linear-gradient(180deg,transparent_40%,var(--color-photo-shade)_100%)] lg:block" />
            {trip.trailer && (
              <div className="absolute bottom-4 left-4 lg:right-[max(32px,calc((100vw-1240px)/2))] lg:bottom-12 lg:left-auto">
                <TrailerButton trailer={trip.trailer} title={trip.title} />
              </div>
            )}
          </div>
          <div className="px-4 pt-6 lg:pointer-events-none lg:absolute lg:inset-x-0 lg:bottom-0 lg:mx-auto lg:max-w-[1304px] lg:px-8 lg:pb-11">
            <h1 className="font-display text-[80px] leading-[0.86] font-extrabold lg:text-[152px] lg:leading-[0.82]">{trip.title}</h1>
            <p className="mt-3 text-t4 lg:mt-5 lg:text-t3">
              {trip.region}, {trip.country}
              <span className="block text-ink-2 lg:inline lg:text-on-photo"> <span className="hidden lg:inline">· </span>{trip.dateLabel}</span>
            </p>
          </div>
        </div>

        <div className="mx-auto grid max-w-[1304px] gap-12 px-4 pt-6 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-20 lg:px-8 lg:pt-14">
          <div className="min-w-0">
            <p className="max-w-[680px] text-[21px] leading-[1.42] lg:text-[26px]">{trip.summary}</p>
            <div className="mt-8">
              <FactsGrid facts={facts} />
            </div>

            <div className="mt-14 space-y-14 lg:mt-20 lg:space-y-20">
              {hasModules && (
                <Panel title={sr.trip.modulesTitle} id="modules">
                  <ModuleOutline modules={modules} downloads={preview?.downloads ?? []} comingSoonMd={preview?.comingSoonMd ?? null} extras={extras} />
                </Panel>
              )}

              {trip.youtubeUrl && (
                <Panel title={sr.trip.episodeTitle} id="episode">
                  <YouTubeEmbed url={trip.youtubeUrl} title={trip.title} poster={trip.coverImage} />
                </Panel>
              )}

              {/* Besplatni modul se prikazuje tek kad snimak postoji: prazan plejer ne prodaje. */}
              {preview?.previewModule?.youtubeId && (
                <Panel title={sr.trip.freeModuleTitle} id="free-module">
                  <FreeModule
                    module={preview.previewModule}
                    youtubeId={preview.previewModule.youtubeId}
                    poster={preview.previewModule.posterUrl || trip.coverImage}
                    tripTitle={trip.title}
                  />
                </Panel>
              )}

              {trip.gallery.length > 0 && (
                <Panel title={extras ? sr.trip.photosTitle : sr.trip.galleryTitle} id="gallery">
                  <Gallery images={trip.gallery} title={trip.title} captions={extras?.captions} />
                </Panel>
              )}

              {trip.agencyPriceCents > 0 && (
                <Panel title={sr.trip.compareTitle} id="compare">
                  <div className="flex items-baseline justify-between gap-4 text-t5">
                    <span className="text-ink-2">{sr.trip.agency}</span>
                    <span className="tabular-nums">{formatPrice(trip.agencyPriceCents, trip.currency)}</span>
                  </div>
                  <div className="mt-2 mb-4 h-2 rounded-[var(--radius-control)] bg-fill-2" />
                  <div className="flex items-baseline justify-between gap-4 text-t5">
                    <span className="text-ink-2">{sr.trip.diy}</span>
                    <span className="tabular-nums">{formatPrice(diyTotal, trip.currency)}</span>
                  </div>
                  <div className="mt-2 mb-4 h-2 rounded-[var(--radius-control)] bg-fill">
                    <div className="h-full rounded-[var(--radius-control)] bg-ink" style={{ width: `${diyShare}%` }} />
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
                    <h2 id="sample-title" className="text-t2 md:text-d2">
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


              <Panel title={sr.trip.faqTitle} id="faq">
                <Faq />
              </Panel>
            </div>
          </div>

          {/* Desktop: lepljiva kupovina desno. */}
          <aside className="hidden lg:block">
            <div className="sticky top-8 border-t-[3px] border-ink pt-5">
              <p className="text-t5 text-ink-2">{sr.trip.price}</p>
              <div className="mt-1">
                <PriceTag size="lg" />
              </div>
              {price.saleEnds && <p className="mt-2 text-t5 text-ink-2">{sr.trip.saleEnds(price.saleEnds)}</p>}
              <BuyButton className="mt-5 h-15 w-full" />
              <p className="mt-4 text-t5">{sr.trip.oneTime}</p>
              <p className="mt-1 text-t5 text-ink-2">{sr.checkout.guarantee}</p>
            </div>
          </aside>
        </div>

        <Footer className="mt-20 lg:mt-28" pad="pb-[calc(var(--safe-bottom)+104px)] lg:pb-8" />

        {/* Telefon / tablet: traka za kupovinu uz donju ivicu. */}
        <div className="bar fixed inset-x-0 bottom-0 z-50 border-t border-hairline lg:hidden">
          <div className="mx-auto flex max-w-[720px] items-center justify-between gap-4 px-4 pt-3 pb-[calc(var(--safe-bottom)+12px)]">
            <div className="min-w-0">
              <PriceTag />
              <p className="text-t6 text-ink-2">
                {price.saleEndsShort ? sr.trip.saleEnds(price.saleEndsShort) : sr.trip.guaranteeShort}
              </p>
            </div>
            <BuyButton />
          </div>
        </div>
      </main>
    </PurchaseProvider>
  );
}

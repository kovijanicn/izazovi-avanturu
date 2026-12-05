"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import type { TripMaterials } from "@/types";
import { sr } from "@/i18n/sr";
import { BlurredBackdrop } from "@/components/carousel/BlurredBackdrop";
import { glassCircle } from "@/components/ui/TopBar";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { ChevronLeftIcon, DownloadIcon } from "@/components/ui/icons";
import { btnPrimary } from "@/components/ui/button";
import { DaysStories } from "./DaysStories";
import { MaterialsMap } from "./MaterialsMap";
import { VideoLessons } from "./VideoLessons";
import { BudgetTable } from "./BudgetTable";
import { PackingList } from "./PackingList";

export type MaterialsTrip = {
  slug: string;
  title: string;
  region: string;
  country: string;
  coverImage: string;
  gallery: string[];
};

type Tab = keyof typeof sr.materials.tabs;
const TABS: Tab[] = ["days", "map", "videos", "budget", "packing"];

/** Prazan deo (npr. još nema video lekcija). */
export function EmptySection() {
  return <p className="panel p-6 text-t5 text-ink-2">{sr.materials.emptySection}</p>;
}

/** Platforma materijala: zaglavlje, segmentirani izbor delova, sadržaj. Stanje taba je u URL hash-u (#map…). */
export function MaterialsView({ materials, trip }: { materials: TripMaterials; trip: MaterialsTrip }) {
  const [tab, setTab] = useState<Tab>("days");
  const [videoId, setVideoId] = useState<string | null>(null);

  useEffect(() => {
    const fromHash = () => {
      const h = window.location.hash.slice(1) as Tab;
      if (TABS.includes(h)) setTab(h);
    };
    fromHash();
    window.addEventListener("hashchange", fromHash);
    return () => window.removeEventListener("hashchange", fromHash);
  }, []);

  const select = useCallback((t: Tab) => {
    setTab(t);
    window.history.replaceState(null, "", t === "days" ? window.location.pathname : `#${t}`);
    window.scrollTo({ top: 0 });
  }, []);

  const openVideo = useCallback(
    (id: string) => {
      setVideoId(id);
      select("videos");
    },
    [select],
  );

  const m = materials;
  const isEmpty =
    m.days.length === 0 && m.places.length === 0 && m.videos.length === 0 && m.budget.length === 0 && m.packing.length === 0;

  return (
    <main className="relative isolate min-h-dvh pb-[calc(var(--safe-bottom)+48px)]">
      <BlurredBackdrop src={trip.coverImage} id={trip.slug} fixed />

      <header className="sticky top-0 z-30 px-4 pt-[calc(var(--safe-top)+8px)] pb-2">
        <div className="mx-auto flex max-w-[720px] items-center justify-between gap-2">
          <Link href="/account" aria-label={sr.materials.back} className={glassCircle}>
            <ChevronLeftIcon className="size-5" />
          </Link>
          <div className="min-w-0 text-center">
            <h1 className="truncate text-t5 font-semibold">{trip.title}</h1>
            {m.isExample && <p className="text-t6 text-ink-2">{sr.materials.example}</p>}
          </div>
          <div className="flex items-center gap-2">
            {m.pdfUrl ? (
              <a href={m.pdfUrl} aria-label={sr.materials.pdf} className={glassCircle} download>
                <DownloadIcon className="size-5" />
              </a>
            ) : (
              <ThemeToggle className={glassCircle} />
            )}
          </div>
        </div>

        {!isEmpty && (
          <nav
            aria-label={sr.materials.tabsLabel}
            className="glass no-scrollbar mx-auto mt-3 flex max-w-[720px] overflow-x-auto rounded-full p-1"
          >
            {TABS.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => select(t)}
                aria-current={tab === t ? "page" : undefined}
                className={`h-10 flex-1 shrink-0 rounded-full px-2 text-t5 md:px-4 whitespace-nowrap transition-colors ${
                  tab === t ? "bg-fill-2 font-semibold text-ink" : "text-ink-2 hover:text-ink"
                }`}
              >
                {sr.materials.tabs[t]}
              </button>
            ))}
          </nav>
        )}
      </header>

      <div className="mx-auto max-w-[720px] px-4 pt-4">
        {m.isExample && tab === "days" && !isEmpty && (
          <p className="mb-4 px-1 text-t6 text-ink-2">{sr.materials.exampleNote}</p>
        )}

        {isEmpty ? (
          <div className="panel mt-8 p-6 text-center md:p-8">
            <h2 className="text-t3 font-semibold">{sr.materials.emptyTitle}</h2>
            <p className="mx-auto mt-2 max-w-[400px] text-t5 text-ink-2">{sr.materials.emptyText}</p>
            <Link href={`/trip/${trip.slug}`} className={`${btnPrimary} mt-6`}>
              {sr.materials.forbiddenCta}
            </Link>
          </div>
        ) : (
          <>
            {tab === "days" &&
              (m.days.length ? <DaysStories materials={m} trip={trip} onOpenVideo={openVideo} /> : <EmptySection />)}
            {tab === "map" && (m.places.length ? <MaterialsMap materials={m} /> : <EmptySection />)}
            {tab === "videos" &&
              (m.videos.length ? (
                <VideoLessons materials={m} poster={trip.gallery[0] ?? trip.coverImage} initialId={videoId} />
              ) : (
                <EmptySection />
              ))}
            {tab === "budget" && (m.budget.length ? <BudgetTable materials={m} /> : <EmptySection />)}
            {tab === "packing" && (m.packing.length ? <PackingList materials={m} /> : <EmptySection />)}
          </>
        )}

        {m.pdfUrl && (
          <a href={m.pdfUrl} download className="mt-8 flex h-12 items-center justify-center gap-2 text-t5 text-ink-2 hover:text-ink">
            <DownloadIcon className="size-5" />
            {sr.materials.pdf}
          </a>
        )}
      </div>
    </main>
  );
}

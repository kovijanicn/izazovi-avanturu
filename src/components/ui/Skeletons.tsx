import { TopBar } from "./TopBar";
import { sr } from "@/i18n/sr";

/** Skeleton površina (bez animacije: mirna površina čita se kao „učitava se", bez treperenja). */
function Bone({ className = "" }: { className?: string }) {
  return <div aria-hidden className={`bg-fill ${className}`} />;
}

/** Početna i sve ostalo: jedna velika kartica. */
export function HomeSkeleton() {
  return (
    <main role="status" aria-label={sr.loading.page} className="relative flex min-h-dvh flex-col items-center bg-bg">
      <TopBar className="absolute! inset-x-0 top-0" />
      <div className="picker-scene flex h-dvh w-full flex-col px-(--side) pt-[calc(var(--safe-top)+73px)] pb-[calc(var(--safe-bottom)+172px)] md:min-h-[600px] md:pt-[calc(var(--safe-top)+88px)] md:pb-[calc(var(--safe-bottom)+136px)]">
        <div data-tab-skeleton className="flex flex-1 flex-col">
          <Bone className="flex-1 rounded-[var(--radius-panel)]" />
        </div>
      </div>
    </main>
  );
}

/** Merch: mreža proizvoda (bez kartice sa početne, da pri prelasku ništa ne trepne). */
export function MerchSkeleton() {
  return (
    <main role="status" aria-label={sr.loading.page} className="clean-page relative min-h-dvh bg-bg px-4 pt-[calc(var(--safe-top)+230px)] md:px-8">
      <TopBar className="absolute! inset-x-0 top-0" />
      <div data-tab-skeleton className="mx-auto grid max-w-[1240px] grid-cols-2 gap-3 md:grid-cols-3 md:gap-5">
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <Bone
            key={i}
            className={`h-[250px] rounded-[var(--radius-panel)] md:h-[clamp(380px,36vw,460px)] ${i % 3 === 0 ? "col-span-2" : "col-span-1"} ${i % 4 === 0 || i % 4 === 3 ? "md:col-span-2" : "md:col-span-1"}`}
          />
        ))}
      </div>
    </main>
  );
}

/** Stranica putovanja: hero, pill-ovi, paneli. */
export function TripSkeleton() {
  return (
    <main role="status" aria-label={sr.loading.page} className="trip-page min-h-dvh bg-bg lg:pt-6">
      <Bone className="h-[66svh] min-h-[380px] w-full rounded-b-[var(--radius-panel)] lg:mx-auto lg:h-[62vh] lg:max-h-[640px] lg:w-[calc(100%-64px)] lg:max-w-[1240px] lg:rounded-[var(--radius-panel)]" />
      <div className="mx-auto mt-4 grid max-w-[1240px] gap-4 px-4 lg:mt-8 lg:grid-cols-[minmax(0,1fr)_360px] lg:gap-8 lg:px-8">
        <div className="space-y-3">
          <div className="flex gap-2">
            {[0, 1, 2].map((i) => (
              <Bone key={i} className="h-9 w-24 rounded-full" />
            ))}
          </div>
          <Bone className="h-4 w-4/5 rounded-full" />
          <div className="panel h-64" />
          <div className="panel h-80" />
        </div>
        <div className="panel hidden h-64 lg:block" />
      </div>
    </main>
  );
}

/** Kupljena putovanja: velike kartice sa fotografijom. */
export function ListSkeleton() {
  return (
    <div className="mt-6 grid gap-4 md:mt-8 md:grid-cols-2 md:gap-6" role="status" aria-label={sr.loading.page}>
      <Bone className="aspect-[5/4] rounded-[var(--radius-panel)]" />
      <Bone className="hidden aspect-[5/4] rounded-[var(--radius-panel)] md:block" />
    </div>
  );
}

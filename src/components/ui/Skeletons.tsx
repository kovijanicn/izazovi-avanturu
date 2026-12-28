import { sr } from "@/i18n/sr";

/** Skeleton površina (bez animacije: mirna površina čita se kao „učitava se", bez treperenja). */
function Bone({ className = "" }: { className?: string }) {
  return <div aria-hidden className={`bg-fill ${className}`} />;
}

/** Početna i sve ostalo: na telefonu velika kartica, na desktopu naslov i centralna kartica. */
export function HomeSkeleton() {
  return (
    <main role="status" aria-label={sr.loading.page} className="flex min-h-dvh flex-col items-center bg-bg">
      <div className="flex h-dvh w-full flex-col px-[26px] pt-[calc(var(--safe-top)+73px)] pb-[calc(var(--safe-bottom)+172px)] md:hidden">
        <Bone className="flex-1 rounded-[var(--radius-panel)]" />
      </div>
      <div className="hidden flex-col items-center md:flex">
        <Bone className="mt-28 h-16 w-80 rounded-full" />
        <Bone className="mt-3 h-4 w-40 rounded-full" />
        <div className="carousel-height mt-6 grid place-items-center">
          <Bone className="card-size rounded-[var(--radius-panel)]" />
        </div>
      </div>
    </main>
  );
}

/** Merch: mreža proizvoda (bez kartice sa početne, da pri prelasku ništa ne trepne). */
export function MerchSkeleton() {
  return (
    <main role="status" aria-label={sr.loading.page} className="min-h-dvh bg-bg px-4 pt-[calc(var(--safe-top)+230px)] md:px-8">
      <div className="mx-auto grid max-w-[1240px] grid-cols-2 gap-x-3 gap-y-8 md:grid-cols-3 md:gap-x-6 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <Bone key={i} className="aspect-[4/5] rounded-[var(--radius-panel)]" />
        ))}
      </div>
    </main>
  );
}

/** Stranica putovanja: hero, pill-ovi, paneli. */
export function TripSkeleton() {
  return (
    <main role="status" aria-label={sr.loading.page} className="trip-page min-h-dvh bg-bg">
      <Bone className="h-[66svh] min-h-[380px] w-full rounded-b-[var(--radius-panel)] lg:mx-auto lg:mt-6 lg:h-[62vh] lg:max-h-[640px] lg:w-[calc(100%-64px)] lg:max-w-[1240px] lg:rounded-[var(--radius-panel)]" />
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

/** Lista kupljenih putovanja (nalog). */
export function ListSkeleton({ rows = 2 }: { rows?: number }) {
  return (
    <ul className="mt-6 space-y-3" role="status" aria-label={sr.loading.page}>
      {Array.from({ length: rows }, (_, i) => (
        <li key={i} className="panel flex gap-4 p-3">
          <Bone className="size-24 shrink-0 rounded-[var(--radius-inner)]" />
          <div className="flex-1 pt-3">
            <Bone className="h-4 w-3/5 rounded-full" />
            <Bone className="mt-3 h-3 w-2/5 rounded-full" />
          </div>
        </li>
      ))}
    </ul>
  );
}

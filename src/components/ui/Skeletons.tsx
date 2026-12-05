import { sr } from "@/i18n/sr";

/** Skeleton površina (bez animacije: mirna površina čita se kao „učitava se", bez treperenja). */
function Bone({ className = "" }: { className?: string }) {
  return <div aria-hidden className={`bg-fill ${className}`} />;
}

/** Početna: naslov, centralna kartica i pill-ovi na mestima gde će stajati. */
export function HomeSkeleton() {
  return (
    <main role="status" aria-label={sr.loading.page} className="flex min-h-dvh flex-col items-center bg-bg">
      <div className="h-[calc(var(--safe-top)+68px)] md:h-[calc(var(--safe-top)+88px)]" />
      <Bone className="mt-6 h-11 w-48 rounded-full md:h-16 md:w-80" />
      <Bone className="mt-3 h-4 w-40 rounded-full" />
      <div className="carousel-height mt-6 grid place-items-center">
        <Bone className="card-size rounded-[var(--radius-panel)]" />
      </div>
      <div className="mt-4 flex gap-2">
        {[0, 1, 2].map((i) => (
          <Bone key={i} className="h-9 w-24 rounded-full" />
        ))}
      </div>
    </main>
  );
}

/** Stranica putovanja: hero, pill-ovi, paneli. */
export function TripSkeleton() {
  return (
    <main role="status" aria-label={sr.loading.page} className="min-h-dvh bg-bg">
      <Bone className="h-[60svh] min-h-[420px] w-full lg:mx-auto lg:mt-6 lg:h-[62vh] lg:max-h-[640px] lg:w-[calc(100%-64px)] lg:max-w-[1240px] lg:rounded-[var(--radius-panel)]" />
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

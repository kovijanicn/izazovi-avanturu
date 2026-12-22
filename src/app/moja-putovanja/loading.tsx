import { sr } from "@/i18n/sr";
import { StepSkeleton } from "@/components/materials/MaterialsShell";

/** Skeleton istog oblika kao materijali: gornja traka, koraci, sadržaj koraka, „Šta danas radiš". */
export default function Loading() {
  return (
    <main aria-label={sr.loading.page} className="min-h-dvh bg-bg">
      <div className="border-b border-hairline pt-[var(--safe-top)]">
        <div className="mx-auto flex h-16 max-w-[1440px] items-center gap-4 px-4 md:h-[72px] md:px-6">
          <div className="h-5 w-24 rounded-[var(--radius-control)] bg-fill" />
          <div className="h-5 w-40 flex-1 rounded-[var(--radius-control)] bg-fill md:flex-none" />
        </div>
      </div>
      <StepSkeleton />
    </main>
  );
}

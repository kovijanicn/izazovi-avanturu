import { sr } from "@/i18n/sr";

/** Skeleton istog oblika kao materijali: zaglavlje, trake dana, kartica dana. */
export default function Loading() {
  return (
    <main role="status" aria-label={sr.loading.page} className="min-h-dvh bg-bg px-4 pt-[calc(var(--safe-top)+8px)]">
      <div className="mx-auto max-w-[720px]">
        <div className="flex items-center gap-3">
          <div className="size-11 rounded-full bg-fill" />
          <div className="h-4 w-40 rounded-full bg-fill" />
        </div>
        <div className="mt-4 h-11 rounded-full bg-fill" />
        <div className="mt-6 flex gap-1">
          {Array.from({ length: 8 }, (_, i) => (
            <div key={i} className="h-0.5 flex-1 rounded-full bg-fill" />
          ))}
        </div>
        <div className="panel mt-8 h-[560px]" />
      </div>
    </main>
  );
}

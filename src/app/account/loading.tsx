import { TopBar } from "@/components/ui/TopBar";
import { ListSkeleton } from "@/components/ui/Skeletons";

export default function Loading() {
  return (
    <main className="min-h-dvh bg-bg">
      <TopBar />
      <div className="mx-auto max-w-[720px] px-4 pt-4 md:pt-12">
        <div aria-hidden className="h-9 w-56 rounded-[var(--radius-control)] bg-fill md:h-12" />
        <ListSkeleton />
      </div>
    </main>
  );
}

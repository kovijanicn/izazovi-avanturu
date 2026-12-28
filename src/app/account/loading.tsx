import { TopBar } from "@/components/ui/TopBar";
import { ListSkeleton } from "@/components/ui/Skeletons";

export default function Loading() {
  return (
    <main className="clean-page min-h-dvh bg-bg">
      <TopBar />
      <div className="mx-auto max-w-[1000px] px-5 pt-4 md:pt-12">
        <div aria-hidden className="h-9 w-56 rounded-full bg-fill md:h-12" />
        <ListSkeleton />
      </div>
    </main>
  );
}

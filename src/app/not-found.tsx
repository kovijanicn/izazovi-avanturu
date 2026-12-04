import Link from "next/link";
import { sr } from "@/i18n/sr";
import { TopBar } from "@/components/ui/TopBar";
import { btnSecondary } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="flex min-h-dvh flex-col bg-bg">
      <TopBar />
      <div className="m-auto max-w-sm px-6 text-center">
        <p className="text-t6 tabular-nums text-ink-2">404</p>
        <h1 className="mt-1 text-t2 font-semibold">{sr.notFound.title}</h1>
        <p className="mt-2 text-t5 text-ink-2">{sr.notFound.text}</p>
        <Link href="/" className={`${btnSecondary} mt-6`}>
          {sr.notFound.cta}
        </Link>
      </div>
    </main>
  );
}

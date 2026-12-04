import Link from "next/link";
import { sr } from "@/i18n/sr";
import { TopBar } from "@/components/ui/TopBar";

export default function NotFound() {
  return (
    <main className="flex min-h-dvh flex-col bg-[radial-gradient(ellipse_at_top,#26262c_0%,#0b0b0d_60%)]">
      <TopBar />
      <div className="m-auto max-w-sm px-6 text-center">
        <h1 className="text-[32px] font-semibold title-tight">{sr.notFound.title}</h1>
        <p className="mt-2 text-[15px] text-white/65">{sr.notFound.text}</p>
        <Link
          href="/"
          className="mt-6 inline-flex h-12 items-center rounded-[var(--radius-button)] bg-white/10 px-6 text-[15px] font-medium transition-colors hover:bg-white/15"
        >
          {sr.notFound.cta}
        </Link>
      </div>
    </main>
  );
}

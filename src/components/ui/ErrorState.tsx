import Link from "next/link";
import { sr } from "@/i18n/sr";
import { CloudOffIcon } from "@/components/ui/icons";
import { btnPrimary, btnSecondary } from "@/components/ui/button";

/** Stanje greške za ceo ekran: šta se desilo, šta je sigurno, šta dalje. */
export function ErrorState({ onRetry, digest }: { onRetry?: () => void; digest?: string }) {
  return (
    <div className="m-auto w-full max-w-sm px-6 py-20 text-center">
      <CloudOffIcon className="mx-auto size-8 text-ink-2" />
      <h1 className="mt-4 text-t2 font-semibold">{sr.error.title}</h1>
      <p className="mt-2 text-t5 text-ink-2">{sr.error.text}</p>
      <div className="mt-6 flex flex-col items-center gap-3">
        {onRetry && (
          <button type="button" onClick={onRetry} className={btnPrimary}>
            {sr.error.retry}
          </button>
        )}
        <Link href="/" className={onRetry ? "flex h-11 items-center text-t5 text-ink-2 hover:text-ink" : btnSecondary}>
          {sr.error.home}
        </Link>
      </div>
      {digest && <p className="mt-6 text-t6 text-ink-2 tabular-nums">{sr.error.code(digest)}</p>}
    </div>
  );
}

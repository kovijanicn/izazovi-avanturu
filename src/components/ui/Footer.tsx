import Link from "next/link";
import { sr } from "@/i18n/sr";

const f = sr.legal.footer;

/** Futer: pravne stranice i kontakt. Tanka linija, bez kutije. */
export function Footer({ className = "" }: { className?: string }) {
  const year = new Date().getFullYear();
  return (
    <footer className={`mx-auto w-full max-w-[1240px] px-4 pb-[calc(var(--safe-bottom)+16px)] md:px-8 ${className}`}>
      <div className="border-t border-hairline pt-4">
        <nav aria-label={f.label} className="-mx-2 flex flex-wrap">
          {[
            ["/uslovi", f.terms],
            ["/privatnost", f.privacy],
            ["/povracaj", f.refund],
            ["/merch/uslovi", f.merchTerms],
          ].map(([href, label]) => (
            <Link
              key={href}
              href={href}
              className="flex h-11 items-center px-2 text-t5 text-ink-2 transition-colors hover:text-ink"
            >
              {label}
            </Link>
          ))}
          <a
            href={`mailto:${sr.legal.contactEmail}`}
            className="flex h-11 items-center px-2 text-t5 text-ink-2 transition-colors hover:text-ink"
          >
            {f.contact}
          </a>
        </nav>
        <p className="mt-2 text-t6 text-ink-2">{f.copyright(year)}</p>
      </div>
    </footer>
  );
}

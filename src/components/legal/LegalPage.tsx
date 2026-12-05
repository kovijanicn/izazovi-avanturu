import type { LegalDoc } from "@/i18n/sr-legal";
import { sr } from "@/i18n/sr";
import { TopBar } from "@/components/ui/TopBar";
import { Footer } from "@/components/ui/Footer";

/** Pravna stranica: čitljiv tekst (do ~70 znakova u redu), naslovi t3, bez kutija oko sekcija. */
export function LegalPage({ doc }: { doc: LegalDoc }) {
  return (
    <main className="flex min-h-dvh flex-col bg-bg">
      <TopBar />
      <article className="mx-auto w-full max-w-[680px] flex-1 px-4 pt-8 pb-20 md:pt-16 md:pb-32">
        <h1 className="text-t2 font-semibold md:text-d2">{doc.title}</h1>
        <p className="mt-2 text-t6 text-ink-2">{sr.legal.updated}</p>
        <p className="mt-6 text-t4">{doc.intro}</p>
        <p className="mt-4 text-t5 text-ink-2">{sr.legal.draftNote}</p>
        {doc.sections.map((s) => (
          <section key={s.heading} className="mt-12">
            <h2 className="text-t3 font-semibold">{s.heading}</h2>
            <div className="mt-2 space-y-3">
              {s.paragraphs.map((p) => (
                <p key={p} className="text-t4">
                  {p}
                </p>
              ))}
            </div>
          </section>
        ))}
      </article>
      <Footer />
    </main>
  );
}

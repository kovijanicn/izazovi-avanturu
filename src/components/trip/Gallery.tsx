import Image from "next/image";
import { sr } from "@/i18n/sr";

/**
 * Fotografije kao putopis: telefon jedna ispod druge, od tableta prva preko cele širine pa parovi.
 * Bez prevlačenja, svaka se vidi cela. Potpisi dolaze iz `content/trip-extras.ts`.
 */
export function Gallery({ images, title, captions = [] }: { images: string[]; title: string; captions?: string[] }) {
  return (
    <div className="grid gap-x-4 gap-y-6 md:grid-cols-2">
      {images.map((src, i) => {
        // Prva je široka; ako ostane neparan broj, i poslednja, da ne visi sama.
        const wide = i === 0 || (i === images.length - 1 && images.length % 2 === 0);
        return (
          <figure key={src} className={wide ? "md:col-span-2" : ""}>
            <div className={`relative -mx-4 aspect-[3/2] overflow-hidden bg-fill md:mx-0 md:rounded-[var(--radius-panel)] ${wide ? "md:aspect-[2/1]" : ""}`}>
              <Image
                src={src}
                alt={captions[i] ? `${captions[i]}, ${title}` : sr.trip.galleryAlt(title, i + 1)}
                fill
                sizes={wide ? "(max-width: 767px) 100vw, 860px" : "(max-width: 767px) 100vw, 430px"}
                className="object-cover"
              />
            </div>
            {captions[i] && <figcaption className="mt-2 text-t5 text-ink-2">{captions[i]}</figcaption>}
          </figure>
        );
      })}
    </div>
  );
}

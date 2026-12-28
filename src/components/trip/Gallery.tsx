import Image from "next/image";
import { sr } from "@/i18n/sr";

/** Fotografije: na telefonu se prevlače, na računaru su sve odmah vidljive u mreži. */
export function Gallery({ images, title }: { images: string[]; title: string }) {
  return (
    <div className="no-scrollbar flex snap-x snap-mandatory scroll-px-5 gap-3 overflow-x-auto px-5 lg:grid lg:grid-cols-3 lg:px-0">
      {images.map((src, i) => (
        <div
          key={src}
          className="relative aspect-[4/3] w-[78%] shrink-0 snap-start overflow-hidden rounded-[var(--radius-inner)] bg-fill md:w-[46%] lg:w-auto"
        >
          <Image src={src} alt={sr.trip.galleryAlt(title, i + 1)} fill sizes="(max-width: 767px) 78vw, 380px" className="object-cover" />
        </div>
      ))}
    </div>
  );
}

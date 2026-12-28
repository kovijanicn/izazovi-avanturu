import Image from "next/image";
import { sr } from "@/i18n/sr";

/** Horizontalna galerija sa scroll-snap-om. */
export function Gallery({ images, title, className = "-mx-6 scroll-px-6 px-6 md:-mx-8 md:scroll-px-8 md:px-8" }: { images: string[]; title: string; className?: string }) {
  return (
    <div className={`no-scrollbar flex snap-x snap-mandatory gap-3 overflow-x-auto ${className}`}>
      {images.map((src, i) => (
        <div
          key={src}
          className="relative aspect-[4/3] w-[78%] shrink-0 snap-start overflow-hidden rounded-[var(--radius-inner)] bg-fill md:w-[46%]"
        >
          <Image src={src} alt={sr.trip.galleryAlt(title, i + 1)} fill sizes="(max-width: 767px) 78vw, 360px" className="object-cover" />
        </div>
      ))}
    </div>
  );
}

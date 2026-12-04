import Image from "next/image";
import { sr } from "@/i18n/sr";

/** Horizontalna galerija sa scroll-snap-om. */
export function Gallery({ images, title }: { images: string[]; title: string }) {
  return (
    <div className="no-scrollbar -mx-5 flex snap-x snap-mandatory gap-3 overflow-x-auto px-5 md:-mx-7 md:px-7">
      {images.map((src, i) => (
        <div
          key={src}
          className="relative aspect-[4/3] w-[78%] shrink-0 snap-start overflow-hidden rounded-[20px] bg-white/5 md:w-[46%]"
        >
          <Image src={src} alt={sr.trip.galleryAlt(title, i + 1)} fill sizes="(max-width: 767px) 78vw, 360px" className="object-cover" />
        </div>
      ))}
    </div>
  );
}

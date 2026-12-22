"use client";

import { useState } from "react";
import Image from "next/image";
import { sr } from "@/i18n/sr";
import { PlayIcon } from "@/components/ui/icons";

export function youtubeId(url: string): string | null {
  const m = url.match(/(?:youtu\.be\/|v=|embed\/|shorts\/|live\/)([A-Za-z0-9_-]{11})/);
  return m ? m[1] : null;
}

/** Lagan embed: poster + dugme, iframe (youtube-nocookie) se učitava tek na klik. */
export function YouTubeEmbed({ url, title, poster }: { url: string; title: string; poster: string }) {
  const [play, setPlay] = useState(false);
  const id = youtubeId(url);
  if (!id) return null;

  return (
    <div className="relative aspect-video overflow-hidden rounded-[var(--radius-inner)] bg-fill">
      {play ? (
        <iframe
          className="absolute inset-0 size-full"
          src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&modestbranding=1`}
          title={sr.trip.episodeIframeTitle(title)}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          allowFullScreen
        />
      ) : (
        <button
          type="button"
          onClick={() => setPlay(true)}
          aria-label={sr.trip.episodeTitle}
          className="group absolute inset-0 grid place-items-center"
        >
          <Image src={poster} alt="" fill sizes="(max-width: 1023px) 100vw, 720px" className="object-cover opacity-70" />
          <span className="bg-elevated relative grid size-16 place-items-center rounded-[var(--radius-control)] text-ink transition-transform group-hover:scale-105">
            <PlayIcon className="ml-1 size-7" />
          </span>
        </button>
      )}
    </div>
  );
}

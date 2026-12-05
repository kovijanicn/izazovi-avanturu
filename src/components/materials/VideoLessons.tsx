"use client";

import { useState } from "react";
import Image from "next/image";
import type { TripMaterials, TripVideo } from "@/types";
import { sr } from "@/i18n/sr";
import { formatMinutes, formatTimecode } from "@/components/ui/format";
import { PlayIcon, VideoIcon } from "@/components/ui/icons";
import { SectionLabel } from "./DayCard";

function embedUrl(v: TripVideo, start: number): string {
  const s = Math.max(0, Math.floor(start));
  if (v.provider === "vimeo") return `https://player.vimeo.com/video/${encodeURIComponent(v.videoId)}?autoplay=1#t=${s}s`;
  return `https://www.youtube-nocookie.com/embed/${encodeURIComponent(v.videoId)}?autoplay=1&rel=0&modestbranding=1&start=${s}`;
}

/**
 * Video lekcije: plejer se učitava tek na klik (lazy), poglavlja skaču na vreme.
 * Primer sadržaja (izmišljeni id-jevi) prikazuje poster sa napomenom umesto plejera.
 */
export function VideoLessons({
  materials,
  poster,
  initialId,
}: {
  materials: TripMaterials;
  poster: string;
  initialId: string | null;
}) {
  const videos = materials.videos;
  const [current, setCurrent] = useState(() => Math.max(0, videos.findIndex((v) => v.id === initialId)));
  const [start, setStart] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [chapter, setChapter] = useState(0);

  const v = videos[current];
  const placeholder = materials.isExample;

  function pick(i: number) {
    setCurrent(i);
    setStart(0);
    setChapter(0);
    setPlaying(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function jump(i: number) {
    setChapter(i);
    setStart(v.chapters[i].startSec);
    if (!placeholder) setPlaying(true);
  }

  return (
    <div>
      <div className="relative aspect-video overflow-hidden rounded-[var(--radius-panel)] bg-fill">
        {playing && !placeholder ? (
          <iframe
            key={`${v.id}-${start}`}
            className="absolute inset-0 size-full"
            src={embedUrl(v, start)}
            title={sr.materials.videoIframe(v.title)}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowFullScreen
          />
        ) : (
          <>
            <Image src={poster} alt="" fill sizes="(max-width: 767px) 100vw, 720px" className="object-cover" />
            <div className="absolute inset-0 bg-photo-shade/50" />
            {placeholder ? (
              <p className="absolute inset-x-6 bottom-6 text-center text-t5 text-on-photo">{sr.materials.videoPlaceholder}</p>
            ) : (
              <button
                type="button"
                onClick={() => setPlaying(true)}
                aria-label={sr.materials.play(v.title)}
                className="group absolute inset-0 grid place-items-center"
              >
                <span className="glass grid size-16 place-items-center rounded-full text-ink transition-transform group-hover:scale-105">
                  <PlayIcon className="ml-1 size-7" />
                </span>
              </button>
            )}
          </>
        )}
      </div>

      <div className="px-1 pt-4">
        <p className="text-t6 text-ink-2 uppercase tabular-nums">
          {sr.materials.lesson(current + 1, videos.length, formatMinutes(v.durationSec))}
        </p>
        <h2 className="mt-1 text-t3 font-semibold">{v.title}</h2>
      </div>

      {v.chapters.length > 0 && (
        <section aria-label={sr.materials.chapters} className="panel mt-4 p-2">
          <ol>
            {v.chapters.map((c, i) => {
              const active = i === chapter;
              return (
                <li key={`${c.startSec}-${c.title}`}>
                  <button
                    type="button"
                    onClick={() => jump(i)}
                    aria-current={active ? "true" : undefined}
                    aria-label={sr.materials.chapterAt(formatTimecode(c.startSec), c.title)}
                    className={`flex h-12 w-full items-center gap-4 rounded-[20px] px-3 text-left text-t4 transition-colors ${
                      active ? "bg-fill-2 font-semibold" : "hover:bg-fill"
                    }`}
                  >
                    <span className={`w-12 shrink-0 text-t5 tabular-nums ${active ? "" : "text-ink-2"}`}>
                      {formatTimecode(c.startSec)}
                    </span>
                    {c.title}
                  </button>
                </li>
              );
            })}
          </ol>
        </section>
      )}

      {videos.length > 1 && (
        <div className="mt-8">
          <div className="px-1">
            <SectionLabel>{sr.materials.tabs.videos}</SectionLabel>
          </div>
          <ul className="panel mt-2 divide-y divide-hairline px-4">
            {videos.map((item, i) => (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => pick(i)}
                  aria-current={i === current ? "true" : undefined}
                  className="flex min-h-14 w-full items-center gap-4 py-3 text-left"
                >
                  <VideoIcon className={`size-6 shrink-0 ${i === current ? "text-ink" : "text-ink-2"}`} />
                  <span className="min-w-0 flex-1">
                    <span className={`block text-t5 ${i === current ? "font-semibold" : ""}`}>{item.title}</span>
                    {item.dayNumber !== null && (
                      <span className="block text-t6 text-ink-2">{sr.materials.videoForDay(item.dayNumber)}</span>
                    )}
                  </span>
                  <span className="shrink-0 text-t6 text-ink-2 tabular-nums">{formatMinutes(item.durationSec)}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

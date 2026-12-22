"use client";

import { useState } from "react";
import Image from "next/image";
import type { LockedError, TripVideoSummary, VideoEmbed } from "@/types";
import { sr } from "@/i18n/sr";
import { formatMinutes, formatTimecode } from "@/components/ui/format";
import { PlayIcon, VideoIcon } from "@/components/ui/icons";
import { VideoWatermark } from "./Watermark";
import { materialsFetch } from "./api";

type Player = { status: "idle" } | { status: "loading" } | { status: "error" } | { status: "ready"; embed: VideoEmbed };

/**
 * Video koraka: veliko dugme „Pogledaj video" (bez automatskog puštanja), naslov ispod.
 * Link za plejer stiže sa servera tek na klik (Bunny potpisan i kratkog veka, Vimeo privatni, YouTube
 * samo za besplatno), a preko plejera luta vodeni žig kupca. Primer sadržaja (izmišljeni id-jevi)
 * prikazuje poster sa napomenom umesto plejera. Više snimaka uz isti korak: spisak ispod.
 */
export function StepVideo({
  slug,
  videos,
  poster,
  isExample,
  watermark,
  onLocked,
  showMeta = true,
}: {
  slug: string;
  videos: TripVideoSummary[];
  /** Rezervna slika kad video nema svoju sličicu (`posterUrl`). */
  poster: string;
  isExample: boolean;
  watermark: string;
  onLocked: (lock: LockedError) => void;
  /** Naslov i trajanje ispod plejera (moduli ih prikazuju sami, ispod linkova). */
  showMeta?: boolean;
}) {
  const [current, setCurrent] = useState(0);
  const [player, setPlayer] = useState<Player>({ status: "idle" });
  const [chapter, setChapter] = useState(0);
  const v = videos[Math.min(current, videos.length - 1)];
  // Sličica videa (potpisana, sa servera), a bez nje fotografija dana / putovanja.
  const posterSrc = v.posterUrl || poster;

  async function play(start = 0) {
    if (isExample) return;
    setPlayer({ status: "loading" });
    const r = await materialsFetch<VideoEmbed>(
      `/api/materials/${encodeURIComponent(slug)}/video/${encodeURIComponent(v.id)}?start=${Math.floor(start)}`,
    );
    if (r.ok) setPlayer({ status: "ready", embed: r.data });
    else if ("locked" in r) onLocked(r.locked);
    else setPlayer({ status: "error" });
  }

  function pick(i: number) {
    setCurrent(i);
    setChapter(0);
    setPlayer({ status: "idle" });
  }

  function jump(i: number) {
    setChapter(i);
    void play(v.chapters[i].startSec);
  }

  return (
    <section aria-label={sr.materials.videoIframe(v.title)}>
      <div className="relative aspect-video overflow-hidden rounded-[var(--radius-panel)] bg-fill">
        {player.status === "ready" && !isExample ? (
          <>
            <iframe
              key={player.embed.embedUrl}
              className="absolute inset-0 size-full"
              src={player.embed.embedUrl}
              title={sr.materials.videoIframe(v.title)}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
            <VideoWatermark text={player.embed.watermark} />
          </>
        ) : (
          <>
            <Image
              key={posterSrc}
              src={posterSrc}
              alt=""
              fill
              priority
              unoptimized={posterSrc.includes("?")}
              sizes="(max-width: 1023px) 100vw, 720px"
              className="object-cover"
            />
            <div className="absolute inset-0 bg-photo-shade/40" />
            {isExample ? (
              <>
                <VideoWatermark text={watermark} />
                <div className="absolute inset-0 grid place-items-center p-6">
                  <span className="bg-elevated inline-flex h-14 items-center gap-3 rounded-[var(--radius-control)] px-6 text-t4 font-semibold text-ink opacity-80">
                    <PlayIcon className="size-6" />
                    {sr.materials.watchVideo}
                  </span>
                </div>
                <p className="absolute inset-x-6 bottom-4 text-center text-t5 text-on-photo">{sr.materials.videoPlaceholder}</p>
              </>
            ) : (
              <button
                type="button"
                onClick={() => void play(v.chapters[chapter]?.startSec ?? 0)}
                disabled={player.status === "loading"}
                className="group absolute inset-0 grid place-items-center p-6"
              >
                <span className="bg-elevated inline-flex h-14 items-center gap-3 rounded-[var(--radius-control)] px-6 text-t4 font-semibold text-ink transition-transform group-hover:scale-105">
                  <PlayIcon className="size-6" />
                  {player.status === "loading" ? sr.materials.videoLoading : sr.materials.watchVideo}
                </span>
                {player.status === "error" && (
                  <span role="alert" className="absolute inset-x-6 bottom-4 text-center text-t5 text-on-photo">
                    {sr.materials.videoError}
                  </span>
                )}
              </button>
            )}
          </>
        )}
      </div>

      {showMeta && (
        <div className="mt-3 flex items-baseline justify-between gap-4">
          <p className="text-t4 font-semibold">{v.title}</p>
          <p className="shrink-0 text-t5 text-ink-2 tabular-nums">{formatMinutes(v.durationSec)}</p>
        </div>
      )}

      {v.chapters.length > 0 && (
        <ol aria-label={sr.materials.chapters} className="mt-2 divide-y divide-hairline border-y border-hairline">
          {v.chapters.map((c, i) => {
            const active = player.status !== "idle" && i === chapter;
            return (
              <li key={`${c.startSec}-${c.title}`}>
                <button
                  type="button"
                  onClick={() => jump(i)}
                  aria-current={active ? "true" : undefined}
                  aria-label={sr.materials.chapterAt(formatTimecode(c.startSec), c.title)}
                  className={`flex min-h-12 w-full items-center gap-4 py-2 text-left text-t4 transition-colors hover:text-ink ${
                    active ? "font-semibold" : ""
                  }`}
                >
                  <span className="w-14 shrink-0 text-t5 text-ink-2 tabular-nums">{formatTimecode(c.startSec)}</span>
                  {c.title}
                </button>
              </li>
            );
          })}
        </ol>
      )}

      {videos.length > 1 && (
        <div className="mt-6">
          <p className="text-t5 font-semibold text-ink-2">{sr.materials.moreVideos}</p>
          <ul className="mt-2 divide-y divide-hairline border-y border-hairline">
            {videos.map((item, i) => (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => pick(i)}
                  aria-current={i === current ? "true" : undefined}
                  className="flex min-h-14 w-full items-center gap-4 py-2 text-left"
                >
                  <VideoIcon className={`size-6 shrink-0 ${i === current ? "text-ink" : "text-ink-2"}`} />
                  <span className={`min-w-0 flex-1 text-t4 ${i === current ? "font-semibold" : ""}`}>{item.title}</span>
                  <span className="shrink-0 text-t5 text-ink-2 tabular-nums">{formatMinutes(item.durationSec)}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}

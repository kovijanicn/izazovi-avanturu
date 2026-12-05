import { createHash } from "node:crypto";
import type { TripVideo, VideoProviderName } from "@/types";
import { env } from "@/lib/env";

/**
 * Video bez DRM-a: izbor servisa po snimku (`TripVideo.provider`).
 * - `youtube`: besplatne epizode i primeri (običan embed, ne ističe).
 * - `bunny`: Bunny Stream sa „Token authentication" (SHA-256 potpis, link ističe). Env:
 *   `BUNNY_STREAM_LIBRARY_ID`, `BUNNY_STREAM_TOKEN_KEY`.
 * - `vimeo`: privatni (unlisted) video sa hash-om (`videoId` = `123456789:abcdef1234`); domen se
 *   ograničava u Vimeo podešavanjima (Vimeo nema linkove koji ističu za embed).
 * Vodeni žig sa emailom kupca crta plejer preko `<iframe>`.
 */
export interface VideoEmbedResult {
  provider: VideoProviderName;
  embedUrl: string;
  expiresAt: string | null;
}

export class VideoConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "VideoConfigError";
  }
}

export interface VideoProvider {
  readonly name: VideoProviderName;
  embed(videoId: string, opts: { startSec: number; now: Date; ttlSec: number }): VideoEmbedResult;
}

const SAFE_ID = /^[A-Za-z0-9_-]{1,100}$/;

export const youtubeProvider: VideoProvider = {
  name: "youtube",
  embed(videoId, { startSec }) {
    if (!SAFE_ID.test(videoId)) throw new VideoConfigError("invalid youtube id");
    const qs = new URLSearchParams({ autoplay: "1", rel: "0", modestbranding: "1", start: String(startSec) });
    return { provider: "youtube", embedUrl: `https://www.youtube-nocookie.com/embed/${videoId}?${qs}`, expiresAt: null };
  },
};

/** Bunny Stream embed token: SHA256_HEX(tokenKey + videoId + expires). */
export function bunnyToken(tokenKey: string, videoId: string, expires: number): string {
  return createHash("sha256").update(`${tokenKey}${videoId}${expires}`).digest("hex");
}

export function bunnyProvider(libraryId = env.BUNNY_STREAM_LIBRARY_ID, tokenKey = env.BUNNY_STREAM_TOKEN_KEY): VideoProvider {
  return {
    name: "bunny",
    embed(videoId, { startSec, now, ttlSec }) {
      if (!libraryId || !tokenKey) throw new VideoConfigError("BUNNY_STREAM_LIBRARY_ID / BUNNY_STREAM_TOKEN_KEY nisu postavljeni");
      if (!SAFE_ID.test(videoId)) throw new VideoConfigError("invalid bunny id");
      const expires = Math.floor(now.getTime() / 1000) + ttlSec;
      const qs = new URLSearchParams({
        token: bunnyToken(tokenKey, videoId, expires),
        expires: String(expires),
        autoplay: "true",
        preload: "true",
        t: String(startSec),
      });
      return {
        provider: "bunny",
        embedUrl: `https://iframe.mediadelivery.net/embed/${encodeURIComponent(libraryId)}/${videoId}?${qs}`,
        expiresAt: new Date(expires * 1000).toISOString(),
      };
    },
  };
}

export const vimeoProvider: VideoProvider = {
  name: "vimeo",
  embed(videoId, { startSec }) {
    const [id, hash] = videoId.split(":");
    if (!/^\d{1,15}$/.test(id) || (hash !== undefined && !/^[A-Za-z0-9]{1,40}$/.test(hash))) {
      throw new VideoConfigError("invalid vimeo id");
    }
    const qs = new URLSearchParams({ autoplay: "1", dnt: "1", ...(hash ? { h: hash } : {}) });
    return { provider: "vimeo", embedUrl: `https://player.vimeo.com/video/${id}?${qs}#t=${startSec}s`, expiresAt: null };
  },
};

export function getVideoProvider(name: VideoProviderName): VideoProvider {
  if (name === "bunny") return bunnyProvider();
  if (name === "vimeo") return vimeoProvider;
  return youtubeProvider;
}

/** Link za plejer za dati snimak. Baca `VideoConfigError` kad servis nije podešen. */
export function buildVideoEmbed(video: Pick<TripVideo, "provider" | "videoId">, opts: { startSec?: number; now?: Date; ttlSec?: number } = {}) {
  const startSec = Math.max(0, Math.floor(opts.startSec ?? 0));
  return getVideoProvider(video.provider).embed(video.videoId, { startSec, now: opts.now ?? new Date(), ttlSec: opts.ttlSec ?? 3600 });
}

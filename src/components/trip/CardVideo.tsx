"use client";

import { useEffect, useRef, useState } from "react";
import { frameFor } from "@/components/ui/morph";
import { useIsoLayoutEffect } from "@/components/ui/useIsoLayoutEffect";
import type { CardVideoSrc } from "@/content/home-story";

/** Snimak za ovaj ekran, ili ništa: „smanji pokrete", štednja podataka ili nema snimka u tom odnosu strana. */
function pick(tall?: string, wide?: string) {
  const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
  if (saveData || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return undefined;
  return window.matchMedia("(min-width: 768px) and (orientation: landscape)").matches ? wide : tall;
}

/**
 * Tihi snimak putovanja: na kartici početne i (na telefonu) na vrhu stranice putovanja. Kad se kartica otvori ili
 * zatvori, snimak nastavlja od istog kadra. Kad snimka nema ili ne može da se pusti, ostaje naslovna fotografija.
 */
export function CardVideo({
  slug,
  tall,
  wide,
  canvas,
  onPlaying,
}: CardVideoSrc & {
  slug: string;
  /** Sitno platno na koje se snimak precrtava (zamućena pozadina početne). */
  canvas?: React.RefObject<HTMLCanvasElement | null>;
  onPlaying?: (on: boolean) => void;
}) {
  const video = useRef<HTMLVideoElement>(null);
  const still = useRef<HTMLCanvasElement>(null);
  const [visible, setVisible] = useState(false);
  const report = useRef(onPlaying);
  useEffect(() => {
    report.current = onPlaying;
  });

  // Kadar na kom je prethodna stranica stala, dok se snimak ne pokrene.
  useIsoLayoutEffect(() => {
    const frame = frameFor(slug);
    const el = still.current;
    if (!frame || !el || !pick(tall, wide)) return;
    el.width = frame.still.width;
    el.height = frame.still.height;
    el.getContext("2d")?.drawImage(frame.still, 0, 0);
    el.style.display = "block";
  }, [slug, tall, wide]);

  useEffect(() => {
    const el = video.current;
    const src = pick(tall, wide);
    // Početna ima i raspored za telefon i za računar; sakriveni ne učitava snimak.
    if (!el || !src || el.getClientRects().length === 0) return;

    let onScreen = true;
    const draw = () => {
      const ctx = canvas?.current?.getContext("2d");
      if (ctx && el.readyState >= 2 && !el.paused) ctx.drawImage(el, 0, 0, ctx.canvas.width, ctx.canvas.height);
    };
    const onPlay = () => {
      draw();
      setVisible(true);
      report.current?.(true);
    };
    const sync = () => {
      if (onScreen && document.visibilityState === "visible") el.play().catch(() => {});
      else el.pause();
    };
    el.addEventListener("playing", onPlay);
    el.src = src;
    const from = frameFor(slug)?.time;
    if (from) el.currentTime = from;
    sync();
    // Deset sličica u sekundi je dovoljno: pozadina je potpuno zamućena.
    const timer = canvas ? window.setInterval(draw, 100) : undefined;
    const seen = new IntersectionObserver(([e]) => {
      onScreen = e.isIntersecting;
      sync();
    });
    seen.observe(el);
    document.addEventListener("visibilitychange", sync);
    return () => {
      window.clearInterval(timer);
      seen.disconnect();
      document.removeEventListener("visibilitychange", sync);
      el.removeEventListener("playing", onPlay);
      el.removeAttribute("src");
      el.load();
      report.current?.(false);
    };
  }, [slug, tall, wide, canvas]);

  return (
    <>
      <canvas ref={still} aria-hidden className="absolute inset-0 hidden size-full object-cover" />
      <video
        ref={video}
        muted
        loop
        playsInline
        preload="none"
        aria-hidden
        tabIndex={-1}
        className={`absolute inset-0 size-full object-cover transition-opacity duration-500 ${visible ? "opacity-100" : "opacity-0"}`}
      />
    </>
  );
}

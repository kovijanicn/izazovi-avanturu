"use client";

import { useEffect, useRef } from "react";
import { useIsoLayoutEffect } from "@/components/ui/useIsoLayoutEffect";
import type { CardVideoSrc } from "@/content/home-story";
import { clipVideo, holdClip, stillFor } from "./clips";

/** Snimak za ovaj ekran, ili ništa: „smanji pokrete", štednja podataka ili nema snimka u tom odnosu strana. */
function pick(tall?: string, wide?: string) {
  const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
  if (saveData || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return undefined;
  return window.matchMedia("(min-width: 768px) and (orientation: landscape)").matches ? wide : tall;
}

/** Pozadina se osvežava 15 puta u sekundi i svaki put samo delom, pa se i rez u snimku pretoči umesto da trepne. */
const BACKDROP_MS = 66;
const BACKDROP_MIX = 0.14;

/**
 * Tihi snimak putovanja: na kartici početne i na vrhu stranice putovanja. Kad se kartica vrati u sredinu, snimak
 * najpre miruje na kadru na kom je stao (`hold`), pa nastavi odatle. Prvi put se blago pretopi preko fotografije.
 */
export function CardVideo({
  slug,
  tall,
  wide,
  active = true,
  hold = 1000,
  canvas,
  onFrame,
}: CardVideoSrc & {
  slug: string;
  /** Kartica je u sredini. Bočna zadržava kadar na kom je snimak stao. */
  active?: boolean;
  /** Koliko dugo miruje pre nego što krene (ms). */
  hold?: number;
  /** Sitno platno na koje se snimak precrtava (zamućena pozadina početne). */
  canvas?: React.RefObject<HTMLCanvasElement | null>;
  /** Snimak ima šta da pokaže (kadar), pa platno sme da pokrije fotografiju u pozadini. */
  onFrame?: (slug: string) => void;
}) {
  const host = useRef<HTMLDivElement>(null);
  const cover = useRef<HTMLCanvasElement>(null);
  const report = useRef(onFrame);
  useEffect(() => {
    report.current = onFrame;
  });

  useIsoLayoutEffect(() => {
    const box = host.current;
    const top = cover.current;
    const src = pick(tall, wide);
    // Početna ima i raspored za telefon i za računar; sakriveni ne dira snimak.
    if (!active || !box || !top || !src || box.getClientRects().length === 0) return;

    const el = clipVideo(src);
    const still = stillFor(slug);
    if (still) {
      top.width = still.width;
      top.height = still.height;
      top.getContext("2d")?.drawImage(still, 0, 0);
      top.style.display = "block";
      // Zapamćen kadar stoji tu od prvog trenutka; pretapanje je samo za prvo puštanje preko fotografije.
      box.style.transition = "none";
      box.style.opacity = "1";
    }
    if (el.parentNode !== box) box.prepend(el);

    let running = Boolean(still);
    let onScreen = true;
    let held = true;

    const paint = () => {
      const target = canvas?.current;
      const ctx = target?.getContext("2d");
      if (!target || !ctx || !running) return;
      // Dok se platno ne vidi, uzmi kadar odmah; posle toga se novi kadar postepeno meša u stari.
      ctx.globalAlpha = Number(getComputedStyle(target).opacity) < 0.05 ? 1 : BACKDROP_MIX;
      const from = top.style.display === "block" ? top : el;
      if (from !== el || el.readyState >= 2) ctx.drawImage(from, 0, 0, target.width, target.height);
    };
    const onPlay = () => {
      const show = () => {
        // Snimak sada pokazuje isti kadar kao slika preko njega: slika može da nestane.
        top.style.display = "none";
        box.style.opacity = "1";
        const first = !running;
        running = true;
        if (first) {
          paint();
          report.current?.(slug);
        }
      };
      if ("requestVideoFrameCallback" in el) el.requestVideoFrameCallback(show);
      else show();
    };
    const sync = () => {
      if (!held && onScreen && document.visibilityState === "visible") el.play().catch(() => {});
      else el.pause();
    };

    el.addEventListener("playing", onPlay);
    if (still && canvas?.current) {
      const ctx = canvas.current.getContext("2d");
      // Nova stranica: platno je prazno, pa odmah dobija zapamćen kadar.
      if (ctx && !canvas.current.dataset.drawn) ctx.drawImage(still, 0, 0, canvas.current.width, canvas.current.height);
      canvas.current.dataset.drawn = "1";
      paint();
      report.current?.(slug);
    }
    const start = window.setTimeout(() => {
      held = false;
      sync();
    }, hold);
    const timer = canvas ? window.setInterval(paint, BACKDROP_MS) : undefined;
    const seen = new IntersectionObserver(([e]) => {
      onScreen = e.isIntersecting;
      sync();
    });
    seen.observe(box);
    document.addEventListener("visibilitychange", sync);
    return () => {
      window.clearTimeout(start);
      window.clearInterval(timer);
      seen.disconnect();
      document.removeEventListener("visibilitychange", sync);
      el.removeEventListener("playing", onPlay);
      // Snimak je možda već preuzela sledeća stranica.
      if (el.parentNode === box) holdClip(slug, el);
    };
  }, [slug, tall, wide, active, hold, canvas]);

  return (
    <div ref={host} aria-hidden className="absolute inset-0 opacity-0 transition-opacity duration-900 ease-in-out">
      <canvas ref={cover} className="absolute inset-0 hidden size-full object-cover" />
    </div>
  );
}

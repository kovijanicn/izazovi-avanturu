"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import type { TripTrailer } from "@/types";
import { sr } from "@/i18n/sr";
import { CloseIcon, PlayIcon } from "@/components/ui/icons";
import { btnSecondary } from "@/components/ui/button";

/** Događaji na `document`: hero petlja staje dok je cela najava otvorena. */
const OPEN_EVENT = "ia:trailer-open";
const CLOSE_EVENT = "ia:trailer-close";

const REDUCED = "(prefers-reduced-motion: reduce)";
/** Telefon u uspravnom položaju: tu ide vertikalna verzija (9:16), ako postoji. */
const PORTRAIT_PHONE = "(orientation: portrait) and (max-width: 767px)";

type HeroMode = "none" | "poster" | "video";

/**
 * Sloj preko hero fotografije: tiha petlja najave (`loopSrc`). Ispod ostaje naslovna fotografija
 * (server je renderuje sa `priority`, pa LCP ne čeka video). Petlja se pretapa tek kad krene.
 * Sa `prefers-reduced-motion` ili bez `loopSrc`: samo `poster`. Van ekrana i dok je najava otvorena: pauza.
 */
export function TrailerHero({ trailer }: { trailer: TripTrailer }) {
  const [mode, setMode] = useState<HeroMode>("none");
  const [visible, setVisible] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const mq = window.matchMedia(REDUCED);
    const update = () => setMode(mq.matches || !trailer.loopSrc ? "poster" : "video");
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, [trailer.loopSrc]);

  useEffect(() => {
    const v = videoRef.current;
    if (mode !== "video" || !v) return;
    let onScreen = true;
    let dialogOpen = false;
    const sync = () => {
      if (onScreen && !dialogOpen) void v.play().catch(() => {});
      else v.pause();
    };
    const io = new IntersectionObserver(([e]) => {
      onScreen = e.isIntersecting;
      sync();
    });
    io.observe(v);
    const onOpen = () => {
      dialogOpen = true;
      sync();
    };
    const onClose = () => {
      dialogOpen = false;
      sync();
    };
    document.addEventListener(OPEN_EVENT, onOpen);
    document.addEventListener(CLOSE_EVENT, onClose);
    return () => {
      io.disconnect();
      document.removeEventListener(OPEN_EVENT, onOpen);
      document.removeEventListener(CLOSE_EVENT, onClose);
    };
  }, [mode]);

  if (mode === "none") return null;
  const fade = `absolute inset-0 size-full object-cover transition-opacity duration-500 ${visible ? "opacity-100" : "opacity-0"}`;

  if (mode === "poster") {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- poster najave je već pripremljen (import-media), bez optimizacije
      <img src={trailer.poster} alt="" aria-hidden="true" decoding="async" onLoad={() => setVisible(true)} className={fade} />
    );
  }
  return (
    <video
      ref={videoRef}
      src={trailer.loopSrc ?? undefined}
      poster={trailer.poster}
      muted
      playsInline
      loop
      autoPlay
      preload="metadata"
      aria-hidden="true"
      tabIndex={-1}
      disablePictureInPicture
      onPlaying={() => setVisible(true)}
      className={`pointer-events-none ${fade}`}
    />
  );
}

/** Dugme „Pogledaj najavu" + prikaz preko celog ekrana sa zvukom. */
export function TrailerButton({ trailer, title }: { trailer: TripTrailer; title: string }) {
  const [src, setSrc] = useState<string | null>(null);

  const open = () => {
    const vertical = trailer.verticalSrc && window.matchMedia(PORTRAIT_PHONE).matches;
    setSrc(vertical ? trailer.verticalSrc : trailer.fullSrc);
    document.dispatchEvent(new Event(OPEN_EVENT));
  };
  const close = useCallback(() => {
    setSrc(null);
    document.dispatchEvent(new Event(CLOSE_EVENT));
  }, []);

  return (
    <>
      <button type="button" onClick={open} aria-haspopup="dialog" className={`${btnSecondary} pl-5`}>
        <PlayIcon className="size-5" />
        {sr.trip.trailer.watch}
      </button>
      <TrailerDialog src={src} poster={trailer.poster} title={title} onClose={close} />
    </>
  );
}

function TrailerDialog({ src, poster, title, onClose }: { src: string | null; poster: string; title: string; onClose: () => void }) {
  const reduceMotion = useReducedMotion();
  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const open = src !== null;
  // Fajl najave ne postoji ili ne može da se učita: poruka umesto praznog plejera.
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const failed = open && failedSrc === src;

  // Fokus na „Zatvori", Esc, zarobljen Tab, zaključan skrol; fokus se vraća na dugme koje je otvorilo.
  useEffect(() => {
    if (!open) return;
    const returnFocus = document.activeElement as HTMLElement | null;
    const html = document.documentElement;
    const prevOverflow = html.style.overflow;
    html.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      }
      if (e.key === "Tab" && panelRef.current) {
        const items = panelRef.current.querySelectorAll<HTMLElement>('button:not([disabled]), video[controls], [tabindex]:not([tabindex="-1"])');
        if (items.length === 0) return;
        const first = items[0];
        const last = items[items.length - 1];
        const inside = panelRef.current.contains(document.activeElement);
        if (e.shiftKey && (document.activeElement === first || !inside)) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && (document.activeElement === last || !inside)) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    // Capture: ugrađene kontrole videa inače progutaju Esc kad je fokus na plejeru.
    window.addEventListener("keydown", onKey, true);
    closeRef.current?.focus();
    return () => {
      window.removeEventListener("keydown", onKey, true);
      html.style.overflow = prevOverflow;
      returnFocus?.focus?.();
    };
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          ref={panelRef}
          role="dialog"
          aria-modal="true"
          aria-label={sr.trip.trailer.dialogLabel(title)}
          className="fixed inset-0 z-[300] grid place-items-center overscroll-contain bg-black"
          initial={{ opacity: 0, scale: reduceMotion ? 1 : 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0 }}
          transition={{ type: "spring", duration: 0.5, bounce: 0 }}
        >
          <video
            key={src}
            src={src}
            poster={poster}
            onError={() => setFailedSrc(src)}
            controls={!failed}
            autoPlay
            playsInline
            preload="auto"
            controlsList="nodownload"
            className="size-full max-h-dvh object-contain"
          >
            {sr.trip.trailer.unsupported}
          </video>
          {failed && (
            <p role="status" className="absolute inset-x-0 bottom-[calc(var(--safe-bottom)+48px)] px-4 text-center text-t3 font-bold text-white">
              {sr.trip.trailer.soon}
            </p>
          )}
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            className="bg-elevated absolute top-[calc(var(--safe-top)+8px)] right-4 inline-flex h-11 items-center gap-2 rounded-[var(--radius-control)] pr-5 pl-4 text-t5 font-semibold text-ink lg:top-6 lg:right-6"
          >
            <CloseIcon className="size-5" />
            {sr.trip.trailer.close}
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

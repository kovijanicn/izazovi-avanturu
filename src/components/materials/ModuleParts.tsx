"use client";

import { useState } from "react";
import Image from "next/image";
import type { LockedError, PdfDownloadLink, TripDownloadStatus, TripModuleLink, TripModuleSummary } from "@/types";
import { sr } from "@/i18n/sr";
import { formatBytes } from "@/components/ui/format";
import { DocIcon, DownloadIcon, ExternalIcon, MapPinIcon, VideoIcon } from "@/components/ui/icons";
import { useToast } from "@/components/ui/Toast";
import { StepVideo } from "./StepVideo";
import { materialsFetch } from "./api";

/** Mala sekundarna dugmad u redovima (48 px, uvek sa tekstom). */
const rowButton =
  "inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-full bg-fill px-5 text-t5 font-semibold whitespace-nowrap text-ink transition-colors hover:bg-fill-2 active:bg-fill-2 disabled:opacity-60";

/**
 * Video modula: plejer kad video postoji (isti potpisani tok kao dani), inače poster sa
 * „Video stiže uskoro" (nikad greška).
 */
export function ModuleVideo({
  slug,
  module,
  poster,
  watermark,
  onLocked,
}: {
  slug: string;
  module: TripModuleSummary;
  poster: string;
  watermark: string;
  onLocked: (lock: LockedError) => void;
}) {
  const v = module.video;
  if (v?.ready) {
    return (
      <StepVideo
        key={module.id}
        slug={slug}
        videos={[{ id: module.id, title: module.title, provider: v.provider, durationSec: v.durationSec, chapters: [], dayNumber: module.dayNumber }]}
        poster={poster}
        isExample={false}
        watermark={watermark}
        onLocked={onLocked}
        showMeta={false}
      />
    );
  }
  return <VideoSoon poster={poster} />;
}

/** Poster sa „Video stiže uskoro" (i za besplatni modul na prodajnoj stranici). */
export function VideoSoon({ poster, priority = true }: { poster: string; priority?: boolean }) {
  return (
    <div className="relative aspect-video overflow-hidden rounded-[var(--radius-panel)] bg-fill">
      <Image
        src={poster}
        alt=""
        fill
        priority={priority}
        unoptimized={poster.includes("?")}
        sizes="(max-width: 1023px) 100vw, 720px"
        className="object-cover"
      />
      <div className="absolute inset-0 bg-photo-shade/50" />
      <div className="absolute inset-0 grid place-items-center p-6">
        <div className="text-center">
          <span className="glass inline-flex h-14 items-center gap-3 rounded-full px-6 text-t4 font-semibold text-ink">
            <VideoIcon className="size-6" />
            {sr.materials.videoSoon}
          </span>
          <p className="mx-auto mt-4 max-w-[420px] text-t5 text-on-photo">{sr.materials.videoSoonText}</p>
        </div>
      </div>
    </div>
  );
}

function linkIcon(kind: TripModuleLink["kind"]) {
  if (kind === "gpx") return <MapPinIcon className="mt-3 size-6 shrink-0 text-ink-2" />;
  return <ExternalIcon className="mt-3 size-6 shrink-0 text-ink-2" />;
}

const linkKind = (kind: TripModuleLink["kind"]) =>
  kind === "gpx" ? sr.materials.linkGpx : kind === "gear" ? sr.materials.linkGear : sr.materials.linkOther;

/** Jedan red: ikonica, naslov sa opisom ispod i dugme desno (na uskom ekranu dugme ide ispod). */
function Row({ icon, title, meta, action }: { icon: React.ReactNode; title: string; meta: React.ReactNode; action: React.ReactNode }) {
  return (
    <li className="flex gap-4 py-3">
      {icon}
      <div className="flex min-w-0 flex-1 flex-col gap-2 sm:flex-row sm:items-center sm:gap-4">
        <div className="min-w-0 flex-1">
          <p className="text-t4 font-semibold text-balance">{title}</p>
          <p className="text-t5 text-ink-2 tabular-nums">{meta}</p>
        </div>
        {action}
      </div>
    </li>
  );
}

/** Dugme za jedan PDF: jednokratan link sa servera, pa preuzimanje; posle 5 preuzimanja nema dugmeta. */
export function DownloadAction({
  slug,
  file,
  left,
  onLeft,
  onLocked,
}: {
  slug: string;
  file: TripDownloadStatus;
  left: number;
  onLeft: (id: string, left: number) => void;
  onLocked: (lock: LockedError) => void;
}) {
  const [state, setState] = useState<"idle" | "preparing" | "error">("idle");
  const toast = useToast();

  async function download() {
    setState("preparing");
    const r = await materialsFetch<PdfDownloadLink>(
      `/api/materials/${encodeURIComponent(slug)}/download/${encodeURIComponent(file.id)}`,
      { method: "POST" },
    );
    if (r.ok) {
      onLeft(file.id, r.data.downloadsLeft);
      setState("idle");
      toast.show({ title: sr.materials.pdfDone });
      window.location.href = r.data.url;
    } else if ("locked" in r) {
      onLocked(r.locked);
    } else if (r.status === 409) {
      onLeft(file.id, 0);
      setState("idle");
    } else {
      setState("error");
    }
  }

  if (left <= 0) return <p className="shrink-0 text-t5 text-ink-2">{sr.materials.downloadNone}</p>;
  return (
    <div className="shrink-0">
      <button
        type="button"
        onClick={download}
        disabled={state === "preparing"}
        aria-label={sr.materials.downloadPdf(file.title)}
        className={rowButton}
      >
        <DownloadIcon className="size-5" />
        {state === "preparing" ? sr.materials.downloading : sr.materials.downloadPdfShort}
      </button>
      {state === "error" && (
        <p role="alert" className="mt-2 text-t5 text-danger">
          {sr.materials.downloadError}
        </p>
      )}
    </div>
  );
}

/** Meta red fajla: „PDF · 12 KB · Preostalo 5 od 5". */
function fileMeta(file: TripDownloadStatus, left: number) {
  const parts = [file.sizeBytes ? sr.materials.pdfSize(formatBytes(file.sizeBytes)) : "PDF", sr.materials.downloadLeft(left, file.maxDownloads)];
  return parts.join(" · ");
}

/** Spisak PDF-ova (dugme za svaki) + napomena o povraćaju. */
export function DownloadList({
  slug,
  files,
  left,
  onLeft,
  onLocked,
}: {
  slug: string;
  files: TripDownloadStatus[];
  left: Record<string, number>;
  onLeft: (id: string, left: number) => void;
  onLocked: (lock: LockedError) => void;
}) {
  return (
    <ul className="divide-y divide-hairline">
      {files.map((f) => (
        <Row
          key={f.id}
          icon={<DocIcon className="mt-3 size-6 shrink-0 text-ink-2" />}
          title={f.title}
          meta={fileMeta(f, left[f.id] ?? f.downloadsLeft)}
          action={<DownloadAction slug={slug} file={f} left={left[f.id] ?? f.downloadsLeft} onLeft={onLeft} onLocked={onLocked} />}
        />
      ))}
    </ul>
  );
}

/**
 * Odmah ispod plejera: linkovi (GPX, oprema; samo oni sa URL-om) i PDF-ovi uz modul
 * (dodatak modula + kompletan vodič). Video na kraju kaže da su linkovi ispod.
 */
export function ModuleResources({
  slug,
  links,
  files,
  left,
  onLeft,
  onLocked,
}: {
  slug: string;
  links: (TripModuleLink & { url: string })[];
  files: TripDownloadStatus[];
  left: Record<string, number>;
  onLeft: (id: string, left: number) => void;
  onLocked: (lock: LockedError) => void;
}) {
  if (links.length === 0 && files.length === 0) return null;
  return (
    <section aria-label={sr.materials.linksTitle} className="mt-6">
      <p className="text-t5 font-semibold text-ink-2">{sr.materials.linksTitle}</p>
      <ul className="mt-2 divide-y divide-hairline border-y border-hairline">
        {links.map((l) => (
          <Row
            key={`${l.kind}-${l.url}`}
            icon={linkIcon(l.kind)}
            title={l.title}
            meta={linkKind(l.kind)}
            action={
              <a href={l.url} target="_blank" rel="noopener noreferrer" className={rowButton}>
                {sr.materials.openLink}
                <ExternalIcon className="size-[18px]" />
                <span className="sr-only">: {l.title}</span>
              </a>
            }
          />
        ))}
        {files.map((f) => (
          <Row
            key={f.id}
            icon={<DocIcon className="mt-3 size-6 shrink-0 text-ink-2" />}
            title={f.title}
            meta={fileMeta(f, left[f.id] ?? f.downloadsLeft)}
            action={<DownloadAction slug={slug} file={f} left={left[f.id] ?? f.downloadsLeft} onLeft={onLeft} onLocked={onLocked} />}
          />
        ))}
      </ul>
      {files.length > 0 && <p className="mt-3 text-t5 text-ink-2">{sr.materials.pdfRefundNote}</p>}
    </section>
  );
}

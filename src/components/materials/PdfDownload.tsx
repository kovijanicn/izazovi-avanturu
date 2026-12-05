"use client";

import { useState } from "react";
import type { LockedError, PdfDownloadLink, PdfStatus } from "@/types";
import { sr } from "@/i18n/sr";
import { DownloadIcon } from "@/components/ui/icons";
import { btnSecondary } from "@/components/ui/button";
import { useToast } from "@/components/ui/Toast";
import { materialsFetch } from "./api";

type State = "idle" | "preparing" | "error";

/**
 * PDF po kupcu: server pravi jednokratan link (10 min), pa browser preuzima fajl.
 * Pokazuje preostala preuzimanja i napomenu da preuzimanje gasi garanciju povraćaja.
 */
export function PdfDownload({ slug, pdf, onLocked }: { slug: string; pdf: PdfStatus; onLocked: (lock: LockedError) => void }) {
  const [state, setState] = useState<State>("idle");
  const [left, setLeft] = useState(pdf.downloadsLeft);
  const toast = useToast();

  if (!pdf.available) return null;

  async function download() {
    setState("preparing");
    const r = await materialsFetch<PdfDownloadLink>(`/api/materials/${encodeURIComponent(slug)}/pdf`, { method: "POST" });
    if (r.ok) {
      setLeft(r.data.downloadsLeft);
      setState("idle");
      toast.show({ title: sr.materials.pdfDone });
      window.location.href = r.data.url;
    } else if ("locked" in r) {
      onLocked(r.locked);
    } else if (r.status === 409) {
      setLeft(0);
      setState("idle");
    } else {
      setState("error");
    }
  }

  return (
    <section aria-label={sr.materials.pdf} className="mt-12 border-t border-hairline px-1 pt-6">
      {left > 0 ? (
        <button type="button" onClick={download} disabled={state === "preparing"} className={`${btnSecondary} w-full md:w-auto`}>
          <DownloadIcon className="size-5" />
          {state === "preparing" ? sr.materials.pdfPreparing : sr.materials.pdfDownload}
        </button>
      ) : (
        <p className="text-t5">{sr.materials.pdfNone}</p>
      )}
      {state === "error" && (
        <p role="alert" className="mt-3 text-t5 text-danger">
          {sr.materials.pdfError}
        </p>
      )}
      <p className="mt-3 text-t5 text-ink-2 tabular-nums">{sr.materials.pdfLeft(left, pdf.maxDownloads)}</p>
      <p className="mt-1 text-t5 text-ink-2">{sr.materials.pdfRefundNote}</p>
    </section>
  );
}

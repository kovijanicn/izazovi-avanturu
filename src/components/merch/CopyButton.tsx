"use client";

import { useState } from "react";
import { partner } from "@/i18n/sr-merch";
import { CheckIcon } from "@/components/ui/icons";
import { CopyIcon } from "./icons";

/** Malo dugme „Kopiraj" (broj računa, poziv na broj, broj pošiljke). */
export function CopyButton({ value, label }: { value: string; label: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      aria-label={`${partner.keys.copy}: ${label}`}
      onClick={() => {
        navigator.clipboard?.writeText(value).then(
          () => {
            setDone(true);
            window.setTimeout(() => setDone(false), 1600);
          },
          () => undefined,
        );
      }}
      className="grid size-11 shrink-0 place-items-center rounded-[var(--radius-control)] text-ink-2 transition-colors hover:bg-fill hover:text-ink"
    >
      {done ? <CheckIcon className="size-5 text-ink" /> : <CopyIcon className="size-5" />}
      <span className="sr-only" aria-live="polite">
        {done ? partner.keys.copied : ""}
      </span>
    </button>
  );
}

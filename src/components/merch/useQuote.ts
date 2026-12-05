"use client";

import { useEffect, useState } from "react";
import type { MerchCartLine, MerchQuote } from "@/types";

export type QuoteState = { status: "loading" } | { status: "error" } | { status: "ok"; quote: MerchQuote };

/** Obračun korpe sa servera (cene, zalihe, isporuka) pri svakoj promeni stavki. */
export function useQuote(lines: MerchCartLine[] | null, retryKey = 0): [QuoteState, (q: MerchQuote) => void] {
  const [state, setState] = useState<QuoteState>({ status: "loading" });
  const key = lines ? JSON.stringify(lines) : null;

  useEffect(() => {
    if (key === null) return;
    const items = JSON.parse(key) as MerchCartLine[];
    if (items.length === 0) return;
    const ctrl = new AbortController();
    const timer = window.setTimeout(() => {
      fetch("/api/merch/quote", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items }),
        signal: ctrl.signal,
      })
        .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
        .then((quote: MerchQuote) => setState({ status: "ok", quote }))
        .catch((err) => {
          if ((err as Error)?.name !== "AbortError") setState({ status: "error" });
        });
    }, 150);
    return () => {
      ctrl.abort();
      window.clearTimeout(timer);
    };
  }, [key, retryKey]);

  return [state, (quote) => setState({ status: "ok", quote })];
}

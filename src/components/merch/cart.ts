"use client";

import { useSyncExternalStore } from "react";
import type { MerchCartLine } from "@/types";

/**
 * Korpa za merch u localStorage (`ia_merch_cart`). Čuva samo varijantu i količinu: cene i zalihe
 * uvek dolaze sa servera (`POST /api/merch/quote`). Merch korpa nikad ne sadrži blueprintove.
 */
const KEY = "ia_merch_cart";
const MAX_QTY = 10;
const MAX_LINES = 20;
const EMPTY: MerchCartLine[] = [];

let cache: MerchCartLine[] | null = null;
const listeners = new Set<() => void>();

function read(): MerchCartLine[] {
  if (cache) return cache;
  try {
    const raw = JSON.parse(window.localStorage.getItem(KEY) ?? "[]") as unknown;
    cache = Array.isArray(raw)
      ? raw
          .filter((l): l is MerchCartLine => typeof l?.variantId === "string" && Number.isInteger(l?.quantity) && l.quantity > 0)
          .slice(0, MAX_LINES)
          .map((l) => ({ variantId: l.variantId, quantity: Math.min(MAX_QTY, l.quantity) }))
      : [];
  } catch {
    cache = [];
  }
  return cache;
}

function write(lines: MerchCartLine[]) {
  cache = lines.slice(0, MAX_LINES);
  try {
    window.localStorage.setItem(KEY, JSON.stringify(cache));
  } catch {
    // privatni režim / pun storage: korpa ostaje u memoriji taba
  }
  listeners.forEach((l) => l());
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) {
      cache = null;
      cb();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", onStorage);
  };
}

export const cart = {
  lines: read,
  add(variantId: string, quantity = 1) {
    const lines = [...read()];
    const i = lines.findIndex((l) => l.variantId === variantId);
    if (i >= 0) lines[i] = { variantId, quantity: Math.min(MAX_QTY, lines[i].quantity + quantity) };
    else lines.push({ variantId, quantity: Math.min(MAX_QTY, quantity) });
    write(lines);
  },
  set(variantId: string, quantity: number) {
    write(
      read()
        .map((l) => (l.variantId === variantId ? { variantId, quantity: Math.min(MAX_QTY, quantity) } : l))
        .filter((l) => l.quantity > 0),
    );
  },
  remove(variantId: string) {
    write(read().filter((l) => l.variantId !== variantId));
  },
  clear() {
    write([]);
  },
};

/** Stavke korpe; `null` dok se ne pročita localStorage (server render / prvi frame). */
export function useCart(): MerchCartLine[] | null {
  return useSyncExternalStore<MerchCartLine[] | null>(subscribe, read, () => null);
}

export function useCartCount(): number {
  const lines = useSyncExternalStore(subscribe, read, () => EMPTY);
  return lines.reduce((s, l) => s + l.quantity, 0);
}

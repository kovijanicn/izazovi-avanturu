"use client";

import { useCallback, useEffect, useState } from "react";

export class ApiFail extends Error {
  constructor(
    public status: number,
    public body: { error?: string; issues?: { path: string; message: string }[] } & Record<string, unknown>,
  ) {
    super(body.error ?? `http_${status}`);
  }
}

/** JSON poziv konzole: baca `ApiFail` sa telom greške. */
export async function api<T>(url: string, init?: { method?: string; body?: unknown }): Promise<T> {
  const res = await fetch(url, {
    method: init?.method ?? "GET",
    cache: "no-store",
    headers: init?.body !== undefined ? { "Content-Type": "application/json" } : undefined,
    body: init?.body !== undefined ? JSON.stringify(init.body) : undefined,
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiFail(res.status, body);
  return body as T;
}

/** Učitavanje sa ponovnim pokušajem: `null` = učitava, `"error"` = greška. */
export function useLoad<T>(url: string | null) {
  const [data, setData] = useState<T | null | "error">(null);
  const [tick, setTick] = useState(0);
  useEffect(() => {
    if (!url) return;
    let alive = true;
    api<T>(url)
      .then((d) => alive && setData(d))
      .catch(() => alive && setData("error"));
    return () => {
      alive = false;
    };
  }, [url, tick]);
  const reload = useCallback(() => setTick((n) => n + 1), []);
  return [data, setData, reload] as const;
}

import type { LockedError } from "@/types";

export type MaterialsResult<T> = { ok: true; data: T } | { ok: false; locked: LockedError } | { ok: false; status: number };

/** Poziv API-ja materijala: 423 (zaključan nalog) se vraća posebno, da stranica pokaže ekran za otključavanje. */
export async function materialsFetch<T>(url: string, init?: RequestInit): Promise<MaterialsResult<T>> {
  try {
    const res = await fetch(url, { cache: "no-store", ...init });
    if (res.status === 423) return { ok: false, locked: (await res.json()) as LockedError };
    if (!res.ok) return { ok: false, status: res.status };
    return { ok: true, data: (await res.json()) as T };
  } catch (err) {
    if ((err as Error).name === "AbortError") throw err;
    return { ok: false, status: 0 };
  }
}

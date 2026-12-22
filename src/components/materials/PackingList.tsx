"use client";

import { useEffect, useState } from "react";
import type { PackingCategory, TripMaterialsOverview } from "@/types";
import { sr } from "@/i18n/sr";
import { CheckIcon } from "@/components/ui/icons";
import { btnSecondary } from "@/components/ui/button";

const ORDER: PackingCategory[] = ["documents", "clothes", "gear", "tech", "health", "other"];

/** Spisak za pakovanje: štikliranje se čuva u localStorage (po putovanju), na ovom uređaju. */
export function PackingList({ materials }: { materials: TripMaterialsOverview }) {
  const key = `ia_packing_${materials.slug}`;
  const [done, setDone] = useState<Set<string>>(new Set());

  useEffect(() => {
    try {
      const raw = localStorage.getItem(key);
      if (raw) setDone(new Set(JSON.parse(raw) as string[]));
    } catch {
      // oštećen zapis ili privatni režim: kreni od nule
    }
  }, [key]);

  function save(next: Set<string>) {
    setDone(next);
    try {
      localStorage.setItem(key, JSON.stringify([...next]));
    } catch {
      // privatni režim: važi do osvežavanja
    }
  }

  function toggle(id: string) {
    const next = new Set(done);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    save(next);
  }

  const total = materials.packing.length;
  const count = materials.packing.filter((p) => done.has(p.id)).length;
  const groups = ORDER.map((cat) => ({ cat, items: materials.packing.filter((p) => p.category === cat) })).filter(
    (g) => g.items.length > 0,
  );

  return (
    <div className="space-y-4">
      <div className="panel p-6">
        <p className="text-t4 font-semibold tabular-nums" aria-live="polite">
          {sr.materials.packed(count, total)}
        </p>
        <div className="mt-3 h-2 rounded-[var(--radius-control)] bg-fill">
          <div className="h-full rounded-[var(--radius-control)] bg-ink transition-[width] duration-300" style={{ width: `${(count / total) * 100}%` }} />
        </div>
        <p className="mt-3 text-t5 text-ink-2">{sr.materials.packingSaved}</p>
      </div>

      {groups.map((g) => (
        <fieldset key={g.cat} className="panel px-6 pt-4 pb-2">
          <legend className="sr-only">{sr.materials.packingCategories[g.cat]}</legend>
          <p aria-hidden className="text-t5 font-semibold">
            {sr.materials.packingCategories[g.cat]}
          </p>
          <ul className="mt-1 divide-y divide-hairline">
            {g.items.map((p) => {
              const checked = done.has(p.id);
              return (
                <li key={p.id}>
                  <label className="flex min-h-12 cursor-pointer items-center gap-4 py-2">
                    <input type="checkbox" checked={checked} onChange={() => toggle(p.id)} className="peer sr-only" />
                    <span
                      aria-hidden
                      className={`grid size-6 shrink-0 place-items-center rounded-full peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ink ${
                        checked ? "bg-ink text-bg" : "shadow-[inset_0_0_0_1.5px_var(--ink-2)]"
                      }`}
                    >
                      {checked && <CheckIcon className="size-4" />}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className={`block text-t4 ${checked ? "text-ink-2 line-through" : ""}`}>{p.label}</span>
                      {p.note && <span className="block text-t5 text-ink-2">{p.note}</span>}
                    </span>
                    {p.essential && <span className="shrink-0 text-t5 text-ink-2">{sr.materials.essential}</span>}
                  </label>
                </li>
              );
            })}
          </ul>
        </fieldset>
      ))}

      {count > 0 && (
        <button type="button" onClick={() => save(new Set())} className={`${btnSecondary} w-full`}>
          {sr.materials.resetPacking}
        </button>
      )}
    </div>
  );
}

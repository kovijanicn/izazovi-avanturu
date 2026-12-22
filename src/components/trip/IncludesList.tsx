import type { MaterialsCounts } from "@/types";
import { sr } from "@/i18n/sr";
import { countLabel, formatMinutes } from "@/components/ui/format";

type Row = { key: string; text: string };

/**
 * „Šta dobijaš": prvo brojevi iz materijala (dani, tačke, video, budžet, pakovanje),
 * pa stavke iz opisa putovanja koje brojevi ne pokrivaju.
 */
export function IncludesList({ includes, counts }: { includes: string[]; counts: MaterialsCounts | null }) {
  const u = sr.units;
  const r = sr.trip.includesRows;
  const rows: Row[] = [];
  if (counts) {
    if (counts.days > 0)
      rows.push({ key: "days", text: r.days(countLabel(counts.days, u.days)) });
    if (counts.places > 0)
      rows.push({ key: "places", text: r.places(countLabel(counts.places, u.places)) });
    if (counts.videos > 0)
      rows.push({
        key: "videos",
        text: r.videos(countLabel(counts.videos, u.videos), formatMinutes(counts.videoMinutes * 60)),
      });
    if (counts.budgetItems > 0)
      rows.push({
        key: "budget",
        text: r.budget(countLabel(counts.budgetItems, u.items)),
      });
    if (counts.packingItems > 0)
      rows.push({
        key: "packing",
        text: r.packing(countLabel(counts.packingItems, u.things)),
      });
  }
  // Slobodne stavke: preskoči one koje brojevi već pokrivaju (ruta, budžet, oprema).
  const covered = (t: string) =>
    (counts?.days ? /^ruta\b|ruta za \d/i.test(t) : false) ||
    (counts?.budgetItems ? /budžet/i.test(t) : false) ||
    (counts?.packingItems ? /lista opreme|pakovan/i.test(t) : false);
  for (const t of includes) {
    if (!covered(t)) rows.push({ key: t, text: t });
  }

  return (
    <ul className="border-t border-hairline md:columns-2 md:gap-10 md:border-t-0">
      {rows.map((row) => (
        <li key={row.key} className="break-inside-avoid border-b border-hairline py-3 text-t4 tabular-nums">
          {row.text}
        </li>
      ))}
    </ul>
  );
}

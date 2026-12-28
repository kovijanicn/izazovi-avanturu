import type { MaterialsCounts } from "@/types";
import { sr } from "@/i18n/sr";
import { countLabel, formatMinutes } from "@/components/ui/format";
import { ChecklistIcon, DocIcon, MapPinIcon, StatIcon, VideoIcon } from "@/components/ui/icons";

type Row = { key: string; icon: React.ReactNode; text: string };

const iconCls = "mt-0.5 size-5 shrink-0 text-ink-2";

/** Ikonica po smislu stavke iz `Trip.includes` (slobodan tekst iz admina). */
function iconFor(text: string) {
  if (/snim|vide|epizod/i.test(text)) return <VideoIcon className={iconCls} />;
  if (/rut|mapa|gpx|trek/i.test(text)) return <MapPinIcon className={iconCls} />;
  if (/budžet/i.test(text)) return <StatIcon icon="budget" className={iconCls} />;
  if (/lista opreme|pakov/i.test(text)) return <ChecklistIcon className={iconCls} />;
  return <DocIcon className={iconCls} />;
}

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
      rows.push({ key: "days", icon: <StatIcon icon="days" className={iconCls} />, text: r.days(countLabel(counts.days, u.days)) });
    if (counts.places > 0)
      rows.push({ key: "places", icon: <MapPinIcon className={iconCls} />, text: r.places(countLabel(counts.places, u.places)) });
    if (counts.videos > 0)
      rows.push({
        key: "videos",
        icon: <VideoIcon className={iconCls} />,
        text: r.videos(countLabel(counts.videos, u.videos), formatMinutes(counts.videoMinutes * 60)),
      });
    if (counts.budgetItems > 0)
      rows.push({
        key: "budget",
        icon: <StatIcon icon="budget" className={iconCls} />,
        text: r.budget(countLabel(counts.budgetItems, u.items)),
      });
    if (counts.packingItems > 0)
      rows.push({
        key: "packing",
        icon: <ChecklistIcon className={iconCls} />,
        text: r.packing(countLabel(counts.packingItems, u.things)),
      });
  }
  // Slobodne stavke: preskoči one koje brojevi već pokrivaju (ruta, budžet, oprema).
  const covered = (t: string) =>
    (counts?.days ? /^ruta\b|ruta za \d/i.test(t) : false) ||
    (counts?.budgetItems ? /budžet/i.test(t) : false) ||
    (counts?.packingItems ? /lista opreme|pakovan/i.test(t) : false);
  for (const t of includes) {
    if (!covered(t)) rows.push({ key: t, icon: iconFor(t), text: t });
  }

  return (
    <ul className="divide-y divide-hairline">
      {rows.map((row) => (
        <li key={row.key} className="flex gap-4 py-3 text-t5 tabular-nums lg:text-t4 first:pt-0 last:pb-0">
          {row.icon}
          {row.text}
        </li>
      ))}
    </ul>
  );
}

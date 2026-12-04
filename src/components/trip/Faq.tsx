import { sr } from "@/i18n/sr";
import { PlusIcon } from "@/components/ui/icons";

export function Faq() {
  return (
    <div className="divide-y divide-hairline">
      {sr.trip.faq.map((item) => (
        <details key={item.q} className="group">
          <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-4 py-3 text-t4 font-semibold [&::-webkit-details-marker]:hidden">
            {item.q}
            <PlusIcon className="size-5 shrink-0 text-ink-2 transition-transform group-open:rotate-45" />
          </summary>
          <p className="max-w-[640px] pb-4 text-t5 text-ink-2">{item.a}</p>
        </details>
      ))}
    </div>
  );
}

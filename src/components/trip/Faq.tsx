import { sr } from "@/i18n/sr";

export function Faq() {
  return (
    <div className="divide-y divide-white/10">
      {sr.trip.faq.map((item) => (
        <details key={item.q} className="group py-1">
          <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-4 py-2 text-[15px] font-medium text-white [&::-webkit-details-marker]:hidden">
            {item.q}
            <span aria-hidden className="text-xl leading-none text-white/50 transition-transform group-open:rotate-45">
              +
            </span>
          </summary>
          <p className="pb-3 text-[14px] leading-relaxed text-white/70">{item.a}</p>
        </details>
      ))}
    </div>
  );
}

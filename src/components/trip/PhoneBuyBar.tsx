import { BuyButton } from "@/components/checkout/Purchase";

/** Telefon i tablet: isto dugme kao na početnoj, uvek na dnu; sadržaj ispod njega se pretapa u pozadinu. */
export function PhoneBuyBar({ note }: { note: string }) {
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-50 bg-[linear-gradient(180deg,transparent,var(--bg)_28px)] px-5 pt-10 pb-[calc(var(--safe-bottom)+10px)] lg:hidden">
      <div className="mx-auto max-w-[560px]">
        <BuyButton withPrice className="pointer-events-auto w-full gap-3" />
        <p className="mt-2 text-center text-t5">{note}</p>
      </div>
    </div>
  );
}

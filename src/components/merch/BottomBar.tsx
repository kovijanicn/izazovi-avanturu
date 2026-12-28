/** Telefon: jedno dugme na dnu, isto kao na početnoj i na stranici putovanja; sadržaj se ispod njega pretapa. */
export function BottomBar({ children, note, hideFrom }: { children: React.ReactNode; note?: React.ReactNode; hideFrom: "md" | "lg" }) {
  return (
    <div
      className={`pointer-events-none fixed inset-x-0 bottom-0 z-40 bg-[linear-gradient(180deg,transparent,var(--bg)_28px)] px-5 pt-10 pb-[calc(var(--safe-bottom)+10px)] ${hideFrom === "md" ? "md:hidden" : "lg:hidden"}`}
    >
      <div className="mx-auto max-w-[560px]">
        <div className="pointer-events-auto">{children}</div>
        {note && <p className="mt-2 text-center text-t5">{note}</p>}
      </div>
    </div>
  );
}

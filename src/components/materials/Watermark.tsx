/**
 * Vodeni žig kupca („Pripremljeno za ana@…"). Tekst stiže sa servera (iz sesije), nikad iz klijenta.
 * Tiho: t6, --ink-2, bez akcenta; ne može se označiti, pa ne ulazi u kopirani tekst.
 */
export function Watermark({ text, className = "" }: { text: string; className?: string }) {
  return <p className={`select-none text-t6 text-ink-2 ${className}`}>{text}</p>;
}

/** Poluprovidan žig koji polako luta preko video plejera (ne hvata klikove). */
export function VideoWatermark({ text }: { text: string }) {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      <div className="watermark-drift absolute inset-0">
        <span className="absolute top-0 left-0 select-none text-t6 whitespace-nowrap text-on-photo/40">{text}</span>
      </div>
    </div>
  );
}

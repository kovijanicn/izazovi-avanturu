/**
 * Planinarska markacija (bela tačka u crvenom krugu): znak sajta i oznaka pređenog koraka.
 * Boje su iste u obe teme, kao na drvetu ili kamenu.
 */
export function Blaze({ className = "size-6" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={className}>
      <circle cx="12" cy="12" r="11" fill="var(--accent)" />
      <circle cx="12" cy="12" r="5.2" fill="#fff" />
    </svg>
  );
}

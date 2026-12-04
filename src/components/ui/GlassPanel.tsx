/** Stakleni panel sa naslovom (sekcije na stranici putovanja). */
export function GlassPanel({
  title,
  id,
  children,
  className = "",
}: {
  title?: string;
  id?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section
      aria-labelledby={title && id ? `${id}-title` : undefined}
      className={`glass rounded-[var(--radius-card)] p-5 md:p-7 ${className}`}
    >
      {title && (
        <h2 id={id ? `${id}-title` : undefined} className="mb-4 text-[20px] font-semibold title-tight md:text-[22px]">
          {title}
        </h2>
      )}
      {children}
    </section>
  );
}

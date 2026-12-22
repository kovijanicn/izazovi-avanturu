/** Celina na stranici putovanja: tanka linija, naslov i vazduh. Bez kutije. */
export function Panel({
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
    <section aria-labelledby={id ? `${id}-title` : undefined} className={`border-t border-hairline pt-8 md:pt-10 ${className}`}>
      {title && (
        <h2 id={id ? `${id}-title` : undefined} className="mb-5 text-t2 md:mb-6 md:text-d2">
          {title}
        </h2>
      )}
      {children}
    </section>
  );
}

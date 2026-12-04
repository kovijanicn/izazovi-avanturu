/** Sadržajni panel (stranica putovanja): puna uzdignuta površina + tanka linija, bez stakla. */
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
    <section
      aria-labelledby={title && id ? `${id}-title` : undefined}
      className={`panel p-6 md:p-8 ${className}`}
    >
      {title && (
        <h2 id={id ? `${id}-title` : undefined} className="mb-4 text-t3 font-semibold md:text-d3">
          {title}
        </h2>
      )}
      {children}
    </section>
  );
}

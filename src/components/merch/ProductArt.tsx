"use client";

import { useEffect, useRef } from "react";
import { productArt, vanArt } from "./art";

/** Živi crtež: kreće se samo dok se vidi na ekranu (globals.css, `.art[data-live]`). */
function LiveSvg({ markup, viewBox, align, label, className }: { markup: string; viewBox: string; align: string; label?: string; className: string }) {
  const ref = useRef<SVGSVGElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const seen = new IntersectionObserver(([e]) => el.toggleAttribute("data-live", e.isIntersecting), { threshold: 0.25 });
    seen.observe(el);
    return () => seen.disconnect();
  }, []);
  return (
    <svg
      ref={ref}
      viewBox={viewBox}
      preserveAspectRatio={align}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={`art ${className}`}
      dangerouslySetInnerHTML={{ __html: markup }}
    />
  );
}

export function ProductArt({ slug, color, label, className = "" }: { slug: string; color: string | null; label?: string; className?: string }) {
  return <LiveSvg markup={productArt(slug, color) ?? ""} viewBox="0 0 400 500" align="xMidYMid meet" label={label} className={className} />;
}

export function VanArt({ className = "" }: { className?: string }) {
  return <LiveSvg markup={vanArt()} viewBox="0 0 800 260" align="xMidYMax slice" className={className} />;
}

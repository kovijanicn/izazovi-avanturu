import type { MapBounds, TripPlace } from "@/types";

/**
 * Mapa rute bez ključeva i bez spoljnih pločica: tačke (lat/lng) projektovane u SVG,
 * ruta kao glatka linija kroz tačke redom. Pozadina su apstraktne izohipse (dekor, ne podatak).
 */

type Pt = { x: number; y: number };

export type ProjectedPlace = TripPlace & Pt & { n: number };

const PAD = 40;

export function projectPlaces(
  places: TripPlace[],
  bounds: MapBounds | null,
  width: number,
  height: number,
): ProjectedPlace[] {
  if (places.length === 0) return [];
  const b = bounds ?? {
    north: Math.max(...places.map((p) => p.lat)),
    south: Math.min(...places.map((p) => p.lat)),
    east: Math.max(...places.map((p) => p.lng)),
    west: Math.min(...places.map((p) => p.lng)),
  };
  const k = Math.cos((((b.north + b.south) / 2) * Math.PI) / 180);
  const spanX = Math.max((b.east - b.west) * k, 1e-4);
  const spanY = Math.max(b.north - b.south, 1e-4);
  const scale = Math.min((width - PAD * 2) / spanX, (height - PAD * 2) / spanY);
  const offX = (width - spanX * scale) / 2;
  const offY = (height - spanY * scale) / 2;
  return places.map((p, i) => ({
    ...p,
    n: i + 1,
    x: offX + (p.lng - b.west) * k * scale,
    y: offY + (b.north - p.lat) * scale,
  }));
}

/** Glatka linija (Catmull-Rom → Bézier) kroz tačke. */
function smoothPath(pts: Pt[]): string {
  if (pts.length < 2) return "";
  const f = (n: number) => n.toFixed(1);
  let d = `M${f(pts[0].x)} ${f(pts[0].y)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[i + 2] ?? p2;
    const c1 = { x: p1.x + (p2.x - p0.x) / 6, y: p1.y + (p2.y - p0.y) / 6 };
    const c2 = { x: p2.x - (p3.x - p1.x) / 6, y: p2.y - (p3.y - p1.y) / 6 };
    d += ` C${f(c1.x)} ${f(c1.y)} ${f(c2.x)} ${f(c2.y)} ${f(p2.x)} ${f(p2.y)}`;
  }
  return d;
}

/** Dekorativne izohipse oko „vrha" (determinističke). */
function contours(width: number, height: number): string[] {
  const cx = width * 0.62;
  const cy = height * 0.38;
  const out: string[] = [];
  for (let r = 1; r <= 10; r++) {
    const rx = r * width * 0.075;
    const ry = r * height * 0.07;
    const pts: Pt[] = [];
    for (let a = 0; a < 12; a++) {
      const t = (a / 12) * Math.PI * 2;
      const wobble = 1 + 0.08 * Math.sin(t * 3 + r) + 0.05 * Math.cos(t * 5 - r * 0.7);
      pts.push({ x: cx + Math.cos(t) * rx * wobble, y: cy + Math.sin(t) * ry * wobble });
    }
    pts.push(pts[0], pts[1]);
    out.push(smoothPath(pts));
  }
  return out;
}

export function RouteMap({
  places,
  bounds,
  width = 640,
  height = 400,
  activeId = null,
  showRoute = true,
  label,
  className = "",
}: {
  places: TripPlace[];
  bounds: MapBounds | null;
  width?: number;
  height?: number;
  activeId?: string | null;
  showRoute?: boolean;
  label: string;
  className?: string;
}) {
  const pts = projectPlaces(places, bounds, width, height);
  // Linija rute ide samo kroz tačke vezane za dan (opšte tačke, npr. radnja, nisu deo rute).
  const route = pts.filter((p) => p.dayNumber !== null);
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={label}
      className={`block h-full w-full ${className}`}
      preserveAspectRatio="xMidYMid slice"
    >
      <rect width={width} height={height} fill="var(--fill)" />
      <g fill="none" stroke="var(--hairline)" strokeWidth={1.5}>
        {contours(width, height).map((d, i) => (
          <path key={i} d={d} />
        ))}
      </g>
      {showRoute && route.length > 1 && (
        <path
          d={smoothPath(route)}
          fill="none"
          stroke="var(--ink)"
          strokeWidth={3}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
      {pts.map((p) => {
        const active = p.id === activeId;
        return (
          <g key={p.id} transform={`translate(${p.x.toFixed(1)} ${p.y.toFixed(1)})`}>
            <circle
              r={active ? 17 : 14}
              fill={active ? "var(--accent)" : "var(--ink)"}
              stroke="var(--fill)"
              strokeWidth={3}
            />
            <text
              textAnchor="middle"
              dominantBaseline="central"
              fontSize={active ? 15 : 13}
              fontWeight={600}
              fill={active ? "var(--on-accent)" : "var(--bg)"}
              style={{ fontVariantNumeric: "tabular-nums" }}
            >
              {p.n}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

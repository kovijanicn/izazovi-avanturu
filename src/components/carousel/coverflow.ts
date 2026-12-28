// Geometrija coverflow vrteške (vidi docs/art-direction.md, „Bočne kartice").

export type Geometry = {
  /** Širina kartice u px (pre skaliranja). 0 dok se ne izmeri. */
  cardWidth: number;
  /** Pomeraj po x za pozicije 0, 1, 2 (u delovima širine kartice). */
  offsets: [number, number, number];
  /** Koliko pozicija sa svake strane je vidljivo (1 ili 2). */
  visible: 1 | 2;
  ready: boolean;
};

export type CardTransform = {
  x: number;
  scale: number;
  rotateY: number;
  /** Vidljivost (0 samo kad kartica izlazi iz vidljivog opsega). */
  opacity: number;
  /** Zatamnjenje bočnih kartica (crni sloj), umesto providnosti da se kartice ne prozirne jedna kroz drugu. */
  dim: number;
  zIndex: number;
  /** 1 = aktivna kartica, 0 = bočna (za crossfade velikog/malog naslova). */
  focus: number;
};

const SCALE = [1, 0.82, 0.68];
const ROTATE = [0, 18, 28];
const OPACITY = [1, 0.9, 0.75];

export const SPRING = { type: "spring", stiffness: 260, damping: 30 } as const;

/**
 * Kartice stoje jedna iza druge, a svaka viri podjednako: spoljna ivica druge bočne kartice
 * dođe do ivice ekrana (na vrlo širokom ekranu do 1,5 širine kartice).
 */
export function geometryFor(viewportWidth: number, cardWidth: number): Geometry {
  if (!cardWidth) return initialGeometry;
  const outer = Math.min(viewportWidth / 2 - 24, cardWidth * 1.5);
  const inner = (cardWidth / 2 + outer) / 2;
  return {
    cardWidth,
    offsets: [0, inner / cardWidth - SCALE[1] / 2, outer / cardWidth - SCALE[2] / 2],
    visible: 2,
    ready: true,
  };
}

export const initialGeometry: Geometry = { cardWidth: 0, offsets: [0, 0.3, 0.5], visible: 2, ready: false };

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

/** Pozitivan ostatak: indeks u nizu od `n` za proizvoljnu (i negativnu) poziciju. */
export function mod(i: number, n: number) {
  return ((i % n) + n) % n;
}

/**
 * Kružna vrteška: najkraća udaljenost kartice od aktivne pozicije, u opsegu [−n/2, n/2).
 * Npr. za 20 kartica i aktivnu 0, kartica 19 je na −1 (levo).
 */
export function wrapDelta(d: number, n: number) {
  if (n <= 1) return d;
  return mod(d + n / 2, n) - n / 2;
}

/** Linearna interpolacija kroz tačke 0, 1, 2 za |d|. */
function lerp3(values: readonly number[], a: number) {
  if (a <= 1) return values[0] + (values[1] - values[0]) * a;
  if (a <= 2) return values[1] + (values[2] - values[1]) * (a - 1);
  return values[2] + (values[2] - values[1]) * (a - 2);
}

/** Transformacija kartice na udaljenosti `d` od aktivne (d < 0 levo, d > 0 desno). */
export function cardTransform(d: number, g: Geometry, total = Infinity): CardTransform {
  const a = Math.abs(d);
  const sign = Math.sign(d);

  // Pre merenja (SSR, prvi frejm) vidi se samo aktivna kartica.
  if (!g.ready) {
    return { x: 0, scale: 1, rotateY: 0, opacity: a < 0.5 ? 1 : 0, dim: 0, zIndex: 100, focus: a < 0.5 ? 1 : 0 };
  }

  const x = sign * lerp3(g.offsets, a) * g.cardWidth;
  const scale = Math.max(0.5, lerp3(SCALE, Math.min(a, 2)));
  // Levo od centra okreće se ka centru (+), desno (−).
  const rotateY = -sign * lerp3(ROTATE, Math.min(a, 2));

  // Opacitet iz art direkcije (0.9 / 0.75) primenjujemo kao zatamnjenje; providnost samo za izlazak.
  const dim = 1 - lerp3(OPACITY, Math.min(a, 2));
  // Kod malog broja kartica kartica prelazi sa jedne strane na drugu na |d| = n/2; tada mora biti nevidljiva.
  const opacity = clamp01(Math.min(g.visible + 1 - a, (total / 2 - a) * 2));

  return {
    x,
    scale,
    rotateY,
    opacity,
    dim,
    zIndex: 100 - Math.round(a * 10),
    focus: Math.max(0, 1 - a),
  };
}

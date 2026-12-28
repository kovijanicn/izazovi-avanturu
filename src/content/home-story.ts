/**
 * Snimak na kartici putovanja na početnoj, bez zvuka, 10–15 s, do ~3 MB:
 * `tall` je uspravan 9:16 (telefon), `wide` položen 16:9 (računar).
 * Isti snimak je i zamućena pozadina. Bez snimka (ili ako ne može da se učita) ostaje naslovna fotografija.
 */
export type CardVideoSrc = { tall?: string; wide?: string };

export const cardVideo: Record<string, CardVideoSrc | undefined> = {
  "offroad-bih": { tall: "/video/offroad-bih/card.mp4", wide: "/video/offroad-bih/card-wide.mp4" },
};

import { ImageResponse } from "next/og";
import { getPublishedTrips } from "@/lib/db/trips";
import { sr } from "@/i18n/sr";
import { OG, OG_SIZE, OgCard, ogFonts, ogImageSrc } from "@/components/og/og";

export const alt = sr.og.homeAlt;
export const size = OG_SIZE;
export const contentType = "image/png";
export const revalidate = 300;

/** Početna: naslov levo, tri kartice u dubini desno (kao vrteška). */
export default async function Image() {
  const trips = (await getPublishedTrips()).slice(0, 3);
  const covers = await Promise.all(trips.map((t) => ogImageSrc(t.coverImage)));
  const [center, left, right] = [0, 1, 2].map((i) => ({ trip: trips[i], src: covers[i] ?? null }));

  return new ImageResponse(
    (
      <div style={{ display: "flex", width: "100%", height: "100%", backgroundColor: OG.bg, fontFamily: "Onest", color: OG.ink }}>
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 64, width: 600 }}>
          <div style={{ fontSize: 22, fontWeight: 600 }}>{sr.meta.siteName}</div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ fontSize: 76, fontWeight: 600, lineHeight: 1.02, letterSpacing: "-0.025em" }}>{sr.og.homeTitle}</div>
            <div style={{ fontSize: 28, color: OG.ink2, marginTop: 24, lineHeight: 1.2 }}>{sr.home.tagline}</div>
          </div>
          <div style={{ fontSize: 22, color: OG.ink2 }}>{sr.og.blueprint}</div>
        </div>
        <div style={{ display: "flex", position: "relative", flex: 1, alignItems: "center", justifyContent: "center" }}>
          {left.trip && (
            <div style={{ position: "absolute", left: 0, top: 140, display: "flex" }}>
              <OgCard src={left.src} width={230} height={322} opacity={0.6} />
            </div>
          )}
          {right.trip && (
            <div style={{ position: "absolute", right: 0, top: 140, display: "flex" }}>
              <OgCard src={right.src} width={230} height={322} opacity={0.6} />
            </div>
          )}
          {center.trip && (
            <OgCard src={center.src} width={330} height={462} title={center.trip.title} subtitle={center.trip.region} />
          )}
        </div>
      </div>
    ),
    { ...size, fonts: await ogFonts() },
  );
}

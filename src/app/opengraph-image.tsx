import { ImageResponse } from "next/og";
import { getPublishedTrips } from "@/lib/db/trips";
import { sr } from "@/i18n/sr";
import { OG, OG_SIZE, OgLogo, ogFonts, ogImageSrc } from "@/components/og/og";

export const alt = sr.og.homeAlt;
export const size = OG_SIZE;
export const contentType = "image/png";
export const revalidate = 300;

/** Početna: fotografija prvog putovanja preko cele slike, znak gore, rečenica dole. */
export default async function Image() {
  const [trip] = await getPublishedTrips();
  const cover = trip ? await ogImageSrc(trip.coverImage) : null;
  return new ImageResponse(
    (
      <div style={{ display: "flex", width: "100%", height: "100%", backgroundColor: OG.bg, fontFamily: "Sofia Sans", color: "#FFFFFF" }}>
        {cover && <img src={cover} width={1200} height={630} style={{ position: "absolute", objectFit: "cover" }} alt="" />}
        <div style={{ position: "absolute", inset: 0, display: "flex", backgroundImage: "linear-gradient(180deg, rgba(0,0,0,.45) 0%, rgba(0,0,0,.1) 35%, rgba(0,0,0,.78) 100%)" }} />
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 56, width: "100%" }}>
          <OgLogo />
          <div style={{ fontFamily: "Sofia Display", fontSize: 136, lineHeight: 0.88, maxWidth: 900 }}>{sr.home.headline}</div>
        </div>
      </div>
    ),
    { ...size, fonts: await ogFonts() },
  );
}

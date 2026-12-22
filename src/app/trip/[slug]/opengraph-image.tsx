import { ImageResponse } from "next/og";
import { getPublishedTrips, getTripBySlug } from "@/lib/db/trips";
import { sr } from "@/i18n/sr";
import { priceInfo } from "@/components/checkout/price";
import { OG, OG_SIZE, OgLogo, ogFonts, ogImageSrc } from "@/components/og/og";

export const alt = sr.meta.title;
export const size = OG_SIZE;
export const contentType = "image/png";
export const revalidate = 300;

export async function generateStaticParams() {
  const trips = await getPublishedTrips();
  return trips.map((t) => ({ slug: t.slug }));
}

/** Putovanje: fotografija preko cele slike, naziv, ruta i cena dole. */
export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const trip = await getTripBySlug(slug);
  const fonts = await ogFonts();
  if (!trip) {
    return new ImageResponse(
      (
        <div style={{ display: "flex", width: "100%", height: "100%", backgroundColor: OG.bg, color: OG.ink, fontFamily: "Sofia Display", fontSize: 120, alignItems: "center", justifyContent: "center" }}>
          {sr.meta.siteName}
        </div>
      ),
      { ...size, fonts },
    );
  }
  const cover = await ogImageSrc(trip.coverImage);
  const price = priceInfo(trip);

  return new ImageResponse(
    (
      <div style={{ display: "flex", width: "100%", height: "100%", backgroundColor: OG.bg, fontFamily: "Sofia Sans", color: "#FFFFFF" }}>
        {cover && <img src={cover} width={1200} height={630} style={{ position: "absolute", objectFit: "cover" }} alt="" />}
        <div style={{ position: "absolute", inset: 0, display: "flex", backgroundImage: "linear-gradient(180deg, rgba(0,0,0,.45) 0%, rgba(0,0,0,.1) 35%, rgba(0,0,0,.78) 100%)" }} />
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 56, width: "100%" }}>
          <OgLogo />
          <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between" }}>
            <div style={{ display: "flex", flexDirection: "column", maxWidth: 860 }}>
              <div style={{ fontFamily: "Sofia Display", fontSize: trip.title.length > 16 ? 124 : 172, lineHeight: 0.86 }}>{trip.title}</div>
              <div style={{ fontSize: 32, marginTop: 20 }}>{`${trip.region} · ${trip.dateLabel}`}</div>
            </div>
            <div style={{ fontFamily: "Sofia Display", fontSize: 104, lineHeight: 0.9 }}>{price.current}</div>
          </div>
        </div>
      </div>
    ),
    { ...size, fonts },
  );
}

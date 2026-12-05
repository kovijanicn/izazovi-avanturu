import { ImageResponse } from "next/og";
import { getPublishedTrips, getTripBySlug } from "@/lib/db/trips";
import { sr } from "@/i18n/sr";
import { priceInfo } from "@/components/checkout/price";
import { OG, OG_SIZE, OgCard, ogFonts, ogImageSrc } from "@/components/og/og";

export const alt = sr.meta.title;
export const size = OG_SIZE;
export const contentType = "image/png";
export const revalidate = 300;

export async function generateStaticParams() {
  const trips = await getPublishedTrips();
  return trips.map((t) => ({ slug: t.slug }));
}

/** Putovanje: zemlja, naslov, trajanje i cena levo; kartica sa fotografijom desno. */
export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const trip = await getTripBySlug(slug);
  const fonts = await ogFonts();
  if (!trip) {
    return new ImageResponse(
      (
        <div style={{ display: "flex", width: "100%", height: "100%", backgroundColor: OG.bg, color: OG.ink, fontFamily: "Onest", fontSize: 76, fontWeight: 600, alignItems: "center", justifyContent: "center" }}>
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
      <div style={{ display: "flex", width: "100%", height: "100%", backgroundColor: OG.bg, fontFamily: "Onest", color: OG.ink }}>
        {cover && (
          // Zamućena fotografija kao scena (stil B): umesto blur-a, jako zatamnjena i uvećana.
          // eslint-disable-next-line @next/next/no-img-element
          <img src={cover} width={1200} height={1600} style={{ position: "absolute", top: -485, left: 0, objectFit: "cover", opacity: 0.28 }} alt="" />
        )}
        <div style={{ position: "absolute", inset: 0, display: "flex", backgroundImage: "linear-gradient(90deg, rgba(0,0,0,.92) 0%, rgba(0,0,0,.6) 60%, rgba(0,0,0,.4) 100%)" }} />
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 64, width: 760, position: "relative" }}>
          <div style={{ fontSize: 22, fontWeight: 600 }}>{sr.meta.siteName}</div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ fontSize: 22, color: OG.ink2 }}>{`${trip.region} · ${trip.country}`}</div>
            <div style={{ fontSize: 76, fontWeight: 600, lineHeight: 1.02, letterSpacing: "-0.025em", marginTop: 8 }}>{trip.title}</div>
            <div style={{ fontSize: 28, marginTop: 16 }}>{trip.dateLabel}</div>
          </div>
          <div style={{ display: "flex", alignItems: "baseline" }}>
            <div style={{ fontSize: 44, fontWeight: 600 }}>{price.current}</div>
            {price.original && (
              <div style={{ fontSize: 22, color: OG.ink2, marginLeft: 16, textDecoration: "line-through" }}>{price.original}</div>
            )}
            <div style={{ fontSize: 22, color: OG.ink2, marginLeft: 24 }}>{sr.og.blueprint}</div>
          </div>
        </div>
        <div style={{ display: "flex", flex: 1, alignItems: "center", justifyContent: "center", position: "relative" }}>
          <OgCard src={cover} width={340} height={476} />
        </div>
      </div>
    ),
    { ...size, fonts },
  );
}

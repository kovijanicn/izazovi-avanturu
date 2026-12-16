import { describe, expect, it } from "vitest";
import { seedTrips } from "@/lib/db/seed-data";
import { buildMetadata, jsonLdScript, tripJsonLd, tripMetadata } from "./seo";
import sitemap from "@/app/sitemap";
import robots from "@/app/robots";

const rosa = seedTrips.find((t) => t.slug === "rosa-khutor")!;

describe("seo", () => {
  it("Product JSON-LD uses the server sale price and no fake ratings", () => {
    const ld = tripJsonLd(rosa, new Date("2026-12-05T00:00:00Z"));
    expect(ld["@type"]).toBe("Product");
    expect(ld.offers).toMatchObject({ price: "29.00", priceCurrency: "EUR", priceValidUntil: "2027-01-03" });
    expect(ld).not.toHaveProperty("aggregateRating");
    const after = tripJsonLd(rosa, new Date("2027-02-01T00:00:00Z"));
    expect(after.offers).toMatchObject({ price: "49.00" });
    expect(after.offers).not.toHaveProperty("priceValidUntil");
    expect((ld.image as string[])[0]).toMatch(/^http.*\/images\/trips\/rosa-khutor\/cover\.jpg$/);
  });

  it("escapes </script> in JSON-LD", () => {
    expect(jsonLdScript({ a: "</script>" })).not.toContain("</script>");
  });

  it("metadata has canonical, OG and noindex option", () => {
    const m = tripMetadata(rosa);
    expect(m.alternates?.canonical).toMatch(/\/trip\/rosa-khutor$/);
    expect(m.openGraph).toMatchObject({ siteName: "Izazovi avanturu", locale: "sr_RS" });
    expect(buildMetadata({ description: "x", path: "/account", noIndex: true }).robots).toEqual({ index: false, follow: false });
  });

  it("sitemap lists published trips; robots blocks everything in demo", async () => {
    const urls = (await sitemap()).map((e) => e.url);
    expect(urls.some((u) => u.endsWith("/trip/stara-planina"))).toBe(true);
    expect(robots().rules).toEqual([{ userAgent: "*", disallow: "/" }]);
  });
});

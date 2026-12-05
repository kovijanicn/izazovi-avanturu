import type { MetadataRoute } from "next";
import { isDemo } from "@/lib/env";
import { absoluteUrl } from "@/lib/seo";

/** Demo (preview bez ključeva) se ne indeksira; produkcija dozvoljava sve osim privatnih putanja. */
export default function robots(): MetadataRoute.Robots {
  if (isDemo) return { rules: [{ userAgent: "*", disallow: "/" }] };
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/api/", "/api/materials/", "/api/downloads/", "/account", "/login", "/checkout/", "/moja-putovanja/", "/admin", "/auth/", "/partner", "/merch/korpa", "/merch/porudzbina"],
      },
    ],
    sitemap: absoluteUrl("/sitemap.xml"),
    host: absoluteUrl("/"),
  };
}

import type { NextConfig } from "next";
import { securityHeaders } from "./src/lib/security-headers";

const nextConfig: NextConfig = {
  // Poseban izlazni folder (npr. `.next-merch`) kad dva dev servera rade u istom repou (paralelni agenti).
  distDir: process.env.NEXT_DIST_DIR || ".next",
  // Dev indikator prekriva stat pill-ove na snimcima ekrana.
  devIndicators: false,
  poweredByHeader: false,
  images: {
    remotePatterns: [{ protocol: "https", hostname: "*.supabase.co", pathname: "/storage/v1/object/public/**" }],
  },
  // PDF po kupcu čita font, a proxy potpisanih slika fajlove iz public/ (serverless paket ih inače nema).
  // PDF-ovi modula žive u content/materials (ne u public/, bez javnog URL-a): čita ih ruta za preuzimanje,
  // a stranice materijala i putovanja samo njihovu veličinu.
  outputFileTracingIncludes: {
    "/api/downloads/pdf/[token]": ["./src/assets/fonts/*.ttf"],
    "/api/downloads/file": ["./src/assets/fonts/*.ttf", "./content/materials/**/*.pdf"],
    "/api/materials/[slug]": ["./content/materials/**/*.pdf"],
    "/api/materials/[slug]/preview": ["./content/materials/**/*.pdf"],
    "/moja-putovanja/[slug]/**": ["./content/materials/**/*.pdf"],
    "/trip/[slug]": ["./content/materials/**/*.pdf"],
    "/api/assets/[...path]": ["./public/images/**/*"],
  },
  async headers() {
    const noIndex = [{ key: "X-Robots-Tag", value: "noindex, nofollow, noarchive" }];
    return [
      { source: "/:path*", headers: securityHeaders(process.env.NODE_ENV !== "production") },
      // Plaćeni sadržaj se nikad ne indeksira (uz robots.txt i <meta robots>).
      { source: "/moja-putovanja/:path*", headers: noIndex },
      { source: "/api/materials/:path*", headers: noIndex },
      { source: "/api/downloads/:path*", headers: noIndex },
      { source: "/api/assets/:path*", headers: noIndex },
    ];
  },
};

export default nextConfig;

import type { Metadata, Viewport } from "next";
import { Sofia_Sans, Sofia_Sans_Extra_Condensed } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import { Providers } from "@/components/ui/Providers";
import { THEME_COLORS, themeScript } from "@/components/ui/theme";
import { sr } from "@/i18n/sr";
import "./globals.css";

const sofia = Sofia_Sans({
  variable: "--font-sofia",
  subsets: ["latin", "latin-ext"],
  display: "swap",
});

const sofiaDisplay = Sofia_Sans_Extra_Condensed({
  variable: "--font-sofia-display",
  subsets: ["latin", "latin-ext"],
  weight: "800",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"),
  title: { default: sr.meta.title, template: sr.meta.titleTemplate },
  description: sr.meta.description,
  applicationName: sr.meta.siteName,
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, title: sr.meta.shortName, statusBarStyle: "black-translucent" },
  formatDetection: { telephone: false },
  icons: {
    icon: [
      { url: "/icons/icon.svg", type: "image/svg+xml" },
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
    ],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180" }],
  },
  openGraph: {
    type: "website",
    locale: "sr_RS",
    siteName: sr.meta.siteName,
    title: sr.meta.title,
    description: sr.meta.description,
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: THEME_COLORS.light },
    { media: "(prefers-color-scheme: dark)", color: THEME_COLORS.dark },
  ],
  colorScheme: "dark light",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    // data-theme postavlja inline skript pre iscrtavanja, pa se atribut razlikuje od serverskog HTML-a.
    <html lang="sr-Latn" className={`${sofia.variable} ${sofiaDisplay.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-dvh antialiased">
        <Providers>{children}</Providers>
        {/* Vercel Web Analytics: bez kolačića, pa bez banera. Događaji: components/analytics/track.ts. */}
        <Analytics />
      </body>
    </html>
  );
}

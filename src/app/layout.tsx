import type { Metadata, Viewport } from "next";
import { Onest } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import { Providers } from "@/components/ui/Providers";
import { THEME_COLORS, themeScript } from "@/components/ui/theme";
import { sr } from "@/i18n/sr";
import "./globals.css";

const onest = Onest({
  variable: "--font-onest",
  subsets: ["latin", "latin-ext"],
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
    <html lang="sr-Latn" className={onest.variable} suppressHydrationWarning>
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

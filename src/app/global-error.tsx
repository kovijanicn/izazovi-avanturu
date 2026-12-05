"use client";

import { themeScript } from "@/components/ui/theme";
import { ErrorState } from "@/components/ui/ErrorState";
import "./globals.css";

/** Greška u samom layout-u: sopstveni <html>, bez Providers-a (tema iz istog inline skripta). */
export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="sr-Latn" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="flex min-h-dvh flex-col antialiased">
        <ErrorState onRetry={reset} digest={error.digest} />
      </body>
    </html>
  );
}

/**
 * Bezbednosna zaglavlja za sve odgovore (koristi ih next.config.ts).
 * CSP je osnovni: Next.js bez nonce-a traži 'unsafe-inline' za skripte; zabranjuje strane
 * skripte, okvire (osim YouTube/Vimeo) i ugrađivanje sajta u tuđe okvire.
 */
export function contentSecurityPolicy(dev: boolean): string {
  const directives: Record<string, string[]> = {
    "default-src": ["'self'"],
    "script-src": ["'self'", "'unsafe-inline'", ...(dev ? ["'unsafe-eval'"] : []), "https://va.vercel-scripts.com"],
    "style-src": ["'self'", "'unsafe-inline'"],
    "img-src": ["'self'", "data:", "blob:", "https:"],
    "font-src": ["'self'", "data:"],
    "connect-src": [
      "'self'",
      "https://*.supabase.co",
      "wss://*.supabase.co",
      "https://vitals.vercel-insights.com",
      "https://va.vercel-scripts.com",
      ...(dev ? ["ws:"] : []),
    ],
    // Najava putovanja: sopstveni `/video/...` fajlovi; `https:` ostaje za CDN (npr. Bunny) kad najava pređe tamo.
    "media-src": ["'self'", "blob:", "https:"],
    "frame-src": [
      "https://www.youtube-nocookie.com",
      "https://www.youtube.com",
      "https://player.vimeo.com",
      "https://iframe.mediadelivery.net",
      "https://*.lemonsqueezy.com",
    ],
    "frame-ancestors": ["'none'"],
    "form-action": ["'self'", "https://*.lemonsqueezy.com"],
    "base-uri": ["'self'"],
    "object-src": ["'none'"],
    "worker-src": ["'self'", "blob:"],
    "manifest-src": ["'self'"],
  };
  const csp = Object.entries(directives).map(([k, v]) => `${k} ${v.join(" ")}`);
  if (!dev) csp.push("upgrade-insecure-requests");
  return csp.join("; ");
}

export function securityHeaders(dev: boolean): { key: string; value: string }[] {
  return [
    { key: "Content-Security-Policy", value: contentSecurityPolicy(dev) },
    { key: "X-Frame-Options", value: "DENY" },
    { key: "X-Content-Type-Options", value: "nosniff" },
    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(self), payment=(), usb=()" },
    ...(dev ? [] : [{ key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" }]),
  ];
}

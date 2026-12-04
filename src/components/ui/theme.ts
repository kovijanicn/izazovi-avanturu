// Tema: svetla / tamna. Izbor korisnika se pamti u localStorage („theme"); bez izbora prati se uređaj.

export type Theme = "light" | "dark";

export const THEME_KEY = "theme";
export const THEME_COLORS: Record<Theme, string> = { dark: "#000000", light: "#f5f5f7" };

/**
 * Inline skript za <head>: postavlja data-theme pre prvog iscrtavanja (bez treptanja).
 * Mora da bude samostalan (bez importa), jer se ubacuje kao tekst.
 */
export const themeScript = `(function(){try{var s=localStorage.getItem("${THEME_KEY}");var t=s==="light"||s==="dark"?s:(window.matchMedia("(prefers-color-scheme: light)").matches?"light":"dark");document.documentElement.setAttribute("data-theme",t);}catch(e){document.documentElement.setAttribute("data-theme","dark");}})();`;

export function readTheme(): Theme {
  return document.documentElement.getAttribute("data-theme") === "light" ? "light" : "dark";
}

export function storedTheme(): Theme | null {
  try {
    const v = localStorage.getItem(THEME_KEY);
    return v === "light" || v === "dark" ? v : null;
  } catch {
    return null;
  }
}

export function systemTheme(): Theme {
  return window.matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark";
}

/** Usklađuje <meta name="theme-color"> sa aktivnom temom (i kad se razlikuje od teme uređaja). */
export function syncThemeColor(theme: Theme) {
  document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]').forEach((m) => {
    m.content = THEME_COLORS[theme];
  });
}

/** Primeni temu; uz `animate` boje se pretapaju 200 ms (osim uz prefers-reduced-motion). */
export function applyTheme(theme: Theme, animate = false) {
  const html = document.documentElement;
  if (html.getAttribute("data-theme") === theme) return;
  const fade = animate && !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (fade) {
    html.classList.add("theme-fade");
    window.setTimeout(() => html.classList.remove("theme-fade"), 260);
  }
  html.setAttribute("data-theme", theme);
  syncThemeColor(theme);
}

/** Klik na prekidač: obrni temu i zapamti izbor. */
export function toggleTheme() {
  const next: Theme = readTheme() === "dark" ? "light" : "dark";
  try {
    localStorage.setItem(THEME_KEY, next);
  } catch {
    // privatni režim: tema važi do osvežavanja
  }
  applyTheme(next, true);
}

/** Pretplata na promene data-theme (za useSyncExternalStore). */
export function subscribeTheme(onChange: () => void) {
  const mo = new MutationObserver(onChange);
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  return () => mo.disconnect();
}

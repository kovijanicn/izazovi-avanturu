"use client";

import { useSyncExternalStore } from "react";
import { sr } from "@/i18n/sr";
import { MoonIcon, SunIcon } from "./icons";
import { readTheme, subscribeTheme, toggleTheme, type Theme } from "./theme";

/**
 * Prekidač sunce/mesec. Klik menja svetla↔tamna i pamti izbor.
 * Ikonica zavisi samo od data-theme (CSS), pa nema treptanja ni razlike pri hidrataciji.
 */
export function ThemeToggle({ className = "" }: { className?: string }) {
  const theme = useSyncExternalStore<Theme | null>(subscribeTheme, readTheme, () => null);
  const label = theme === null ? sr.nav.theme : theme === "dark" ? sr.nav.themeToLight : sr.nav.themeToDark;

  return (
    <button type="button" onClick={toggleTheme} aria-label={label} title={label} className={className}>
      {/* U tamnoj temi nudi sunce (prelazak na svetlu), u svetloj mesec. */}
      <SunIcon className="size-5 light:hidden" />
      <MoonIcon className="hidden size-5 light:block" />
    </button>
  );
}

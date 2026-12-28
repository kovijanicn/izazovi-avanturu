"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { MotionConfig } from "framer-motion";
import { settle } from "./morph";
import { arrive } from "./tab-switch";
import { useIsoLayoutEffect } from "./useIsoLayoutEffect";
import { MainTabs } from "./MainTabs";
import { SharedLogo } from "./Logo";
import { ToastProvider } from "./Toast";
import { THEME_KEY, applyTheme, readTheme, storedTheme, syncThemeColor, systemTheme } from "./theme";

/** Dok korisnik ne izabere temu, sajt uživo prati podešavanje uređaja. */
function useThemeSync() {
  useEffect(() => {
    syncThemeColor(readTheme());
    const mq = window.matchMedia("(prefers-color-scheme: light)");
    const onSystem = () => {
      if (!storedTheme()) applyTheme(systemTheme(), true);
    };
    // Izbor iz drugog taba.
    const onStorage = (e: StorageEvent) => {
      if (e.key === THEME_KEY) applyTheme(storedTheme() ?? systemTheme(), true);
    };
    mq.addEventListener("change", onSystem);
    window.addEventListener("storage", onStorage);
    return () => {
      mq.removeEventListener("change", onSystem);
      window.removeEventListener("storage", onStorage);
    };
  }, []);
}

/** Globalna podešavanja: animacije poštuju prefers-reduced-motion; tema prati uređaj. */
export function Providers({ children }: { children: React.ReactNode }) {
  useThemeSync();
  const pathname = usePathname();
  useEffect(() => void settle(pathname), [pathname]);
  useIsoLayoutEffect(() => arrive(pathname), [pathname]);
  return (
    <MotionConfig reducedMotion="user">
      <ToastProvider>
        <SharedLogo />
        {children}
        <MainTabs />
      </ToastProvider>
    </MotionConfig>
  );
}

"use client";

import { MotionConfig } from "framer-motion";

/** Globalna podešavanja animacija: poštuje prefers-reduced-motion. */
export function Providers({ children }: { children: React.ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}

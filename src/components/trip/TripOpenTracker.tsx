"use client";

import { useEffect } from "react";
import { track } from "@/components/analytics/track";

/** Beleži otvaranje stranice putovanja (stranica ostaje statička; događaj ide sa klijenta). */
export function TripOpenTracker({ slug }: { slug: string }) {
  useEffect(() => {
    track("trip_open", { trip: slug });
  }, [slug]);
  return null;
}

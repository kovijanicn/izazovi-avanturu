import { useEffect, useLayoutEffect } from "react";

/** `useLayoutEffect` bez upozorenja pri iscrtavanju na serveru. */
export const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

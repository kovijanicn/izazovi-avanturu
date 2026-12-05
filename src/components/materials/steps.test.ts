import { describe, expect, it } from "vitest";
import type { TripDaySummary } from "@/types";
import { buildSteps, countDone, parseProgress, stepFromPath, toggleDone } from "./steps";

const day = (n: number): TripDaySummary => ({
  id: `d${n}`,
  dayNumber: n,
  title: `Dan ${n}`,
  routeFrom: "A",
  routeTo: "B",
  transport: [],
  costCents: 0,
  distanceKm: null,
});

describe("koraci materijala", () => {
  const steps = buildSteps("rosa-khutor", [day(1), day(2), day(3)], true);

  it("redom: pre puta, dani, cela ruta", () => {
    expect(steps.map((s) => s.id)).toEqual(["priprema", "dan-1", "dan-2", "dan-3", "ruta"]);
    expect(steps[2].href).toBe("/moja-putovanja/rosa-khutor/dan/2");
    expect(buildSteps("x", [day(1)], false).map((s) => s.id)).toEqual(["priprema", "dan-1"]);
  });

  it("korak iz putanje", () => {
    expect(stepFromPath("/moja-putovanja/rosa-khutor", "rosa-khutor", steps)).toBeNull();
    expect(stepFromPath("/moja-putovanja/rosa-khutor/", "rosa-khutor", steps)).toBeNull();
    expect(stepFromPath("/moja-putovanja/rosa-khutor/dan/3", "rosa-khutor", steps)).toMatchObject({ id: "dan-3" });
    expect(stepFromPath("/moja-putovanja/rosa-khutor/ruta", "rosa-khutor", steps)).toMatchObject({ id: "ruta" });
    expect(stepFromPath("/moja-putovanja/rosa-khutor/dan/9", "rosa-khutor", steps)).toBe("unknown");
  });

  it("napredak: čitanje, oštećen zapis, stari ključ", () => {
    expect(parseProgress('{"done":["dan-1","dan-1","x"],"last":"dan-2"}')).toEqual({ done: ["dan-1"], last: "dan-2" });
    expect(parseProgress("{oštećeno")).toEqual({ done: [], last: null });
    expect(parseProgress(null, "2")).toEqual({ done: [], last: "dan-3" });
    expect(parseProgress(null, null)).toEqual({ done: [], last: null });
  });

  it("broji samo postojeće korake i menja oznaku", () => {
    const p = toggleDone({ done: ["dan-1", "dan-9"], last: null }, "priprema", true);
    expect(countDone(p, steps)).toBe(2);
    expect(countDone(toggleDone(p, "dan-1", false), steps)).toBe(1);
  });
});

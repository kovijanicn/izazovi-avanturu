import { describe, expect, it } from "vitest";
import type { TripDaySummary } from "@/types";
import { buildSteps, countDone, mergeProgress, parseProgress, progressPayload, stepFromPath, toggleDone } from "./steps";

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

  it("spajanje sa serverom: unija pređenih, noviji poslednji korak", () => {
    const local = { done: ["priprema", "dan-1"] as const, last: "dan-2" as const, at: "2026-12-01T10:00:00.000Z" };
    const newer = { completed: ["dan-1", "dan-2"] as ("dan-1" | "dan-2")[], lastStep: "dan-3" as const, updatedAt: "2026-12-02T10:00:00.000Z" };
    const older = { ...newer, updatedAt: "2026-11-30T10:00:00.000Z" };
    expect(mergeProgress({ ...local, done: [...local.done] }, newer)).toEqual({
      done: ["priprema", "dan-1", "dan-2"],
      last: "dan-3",
      at: "2026-12-02T10:00:00.000Z",
    });
    expect(mergeProgress({ ...local, done: [...local.done] }, older).last).toBe("dan-2");
    // Stari lokalni zapis bez vremena: server je noviji.
    expect(mergeProgress({ done: [], last: "dan-1" }, newer).last).toBe("dan-3");
    // Server bez napretka ne briše lokalni.
    expect(mergeProgress({ done: ["dan-1"], last: "dan-1" }, { completed: [], lastStep: null, updatedAt: null })).toEqual({
      done: ["dan-1"],
      last: "dan-1",
    });
  });

  it("telo za server sadrži samo postojeće korake", () => {
    expect(progressPayload({ done: ["dan-1", "dan-9", "ruta"], last: "dan-9" }, steps)).toEqual({
      completed: ["dan-1", "ruta"],
      lastStep: null,
    });
  });
});

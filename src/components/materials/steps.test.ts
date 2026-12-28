import { describe, expect, it } from "vitest";
import type { TripDaySummary, TripModuleSummary } from "@/types";
import { buildStages, buildSteps, nextStep, comingSoonLabel, countDone, mergeProgress, parseProgress, progressPayload, stepFromPath, toggleDone } from "./steps";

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

  it("mapa: priprema i put su odvojeni, a sledeći je prvi nepređen", () => {
    const stages = buildStages(steps);
    expect(stages.map((s) => [s.id, s.steps.map((x) => x.id)])).toEqual([
      ["home", ["priprema"]],
      ["road", ["dan-1", "dan-2", "dan-3", "ruta"]],
    ]);
    expect(nextStep(steps, new Set())?.id).toBe("priprema");
    expect(nextStep(steps, new Set(["priprema", "dan-2"] as const))?.id).toBe("dan-1");
    expect(nextStep(steps, new Set(steps.map((s) => s.id)))).toBeNull();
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

const mod = (id: string, sortOrder: number, extra: Partial<TripModuleSummary> = {}): TripModuleSummary => ({
  id,
  number: String(sortOrder).padStart(2, "0"),
  label: `Poglavlje ${sortOrder}`,
  title: id,
  group: "prep",
  video: { provider: "bunny", durationSec: 60, ready: false },
  attachmentId: null,
  freePreview: false,
  dayNumber: null,
  sortOrder,
  ...extra,
});

describe("koraci sa modulima", () => {
  const modules = [mod("06_dan_1", 7, { group: "route", dayNumber: 1 }), mod("00_uvod", 0, { freePreview: true }), mod("02_vozilo", 2)];
  const steps = buildSteps("offroad-bih", [day(1)], false, modules, true);

  it("moduli po redosledu, pa Preuzimanja; bez Pre puta i dana", () => {
    expect(steps.map((s) => s.id)).toEqual(["modul-00_uvod", "modul-02_vozilo", "modul-06_dan_1", "preuzimanja"]);
    expect(steps[1].href).toBe("/moja-putovanja/offroad-bih/modul/02_vozilo");
    expect(steps[3].href).toBe("/moja-putovanja/offroad-bih/preuzimanja");
    expect(buildSteps("offroad-bih", [], false, modules, false).map((s) => s.id)).not.toContain("preuzimanja");
  });

  it("bez modula ostaje stari raspored", () => {
    expect(buildSteps("x", [day(1)], true, [], true).map((s) => s.id)).toEqual(["priprema", "dan-1", "ruta"]);
  });

  it("putanje modula i napredak sa id-jevima modula", () => {
    expect(stepFromPath("/moja-putovanja/offroad-bih/modul/02_vozilo", "offroad-bih", steps)).toMatchObject({ id: "modul-02_vozilo" });
    expect(stepFromPath("/moja-putovanja/offroad-bih/preuzimanja", "offroad-bih", steps)).toMatchObject({ kind: "downloads" });
    expect(stepFromPath("/moja-putovanja/offroad-bih/modul/99_nema", "offroad-bih", steps)).toBe("unknown");
    expect(stepFromPath("/moja-putovanja/offroad-bih/priprema", "offroad-bih", steps)).toBe("unknown");
    expect(parseProgress('{"done":["modul-00_uvod","preuzimanja","modul-X"],"last":"modul-02_vozilo"}')).toEqual({
      done: ["modul-00_uvod", "preuzimanja"],
      last: "modul-02_vozilo",
    });
    expect(progressPayload({ done: ["modul-00_uvod", "dan-1"], last: "modul-06_dan_1" }, steps)).toEqual({
      completed: ["modul-00_uvod"],
      lastStep: "modul-06_dan_1",
    });
  });

  it("kratak naziv „Uskoro\" iz teksta", () => {
    expect(comingSoonLabel("Dani 3–8 (Treskavica, Kalinovik …): video i PDF stižu uskoro.")).toBe("Dani 3–8");
    expect(comingSoonLabel(null)).toBeNull();
  });
});

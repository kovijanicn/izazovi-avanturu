import { describe, expect, it } from "vitest";
import { cardTransform, geometryFor, mod, wrapDelta } from "./coverflow";

describe("kružna vrteška", () => {
  it("mod je uvek pozitivan", () => {
    expect(mod(-1, 20)).toBe(19);
    expect(mod(20, 20)).toBe(0);
    expect(mod(-21, 20)).toBe(19);
  });

  it("poslednje kartice stoje levo od prve", () => {
    expect(wrapDelta(19 - 0, 20)).toBe(-1);
    expect(wrapDelta(18 - 0, 20)).toBe(-2);
    expect(wrapDelta(1 - 0, 20)).toBe(1);
    // aktivna je 19, kartica 0 je desno
    expect(wrapDelta(0 - 19, 20)).toBe(1);
  });

  it("kartica na suprotnoj strani kruga je nevidljiva (nema skoka)", () => {
    const g = geometryFor(1440, 340);
    expect(cardTransform(wrapDelta(3, 6), g, 6).opacity).toBe(0);
    expect(cardTransform(2, g, 6).opacity).toBeGreaterThan(0);
  });
});

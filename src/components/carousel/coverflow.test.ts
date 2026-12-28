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

  it("bočne kartice vire, ali ne izlaze iz ekrana", () => {
    for (const [vw, card] of [
      [1440, 845],
      [1920, 1070],
      [1024, 614],
    ]) {
      const g = geometryFor(vw, card);
      const edge = (d: number) => {
        const t = cardTransform(d, g, 6);
        return t.x + (t.scale * card) / 2;
      };
      expect(edge(1)).toBeGreaterThan(card / 2 + 30);
      expect(edge(2)).toBeGreaterThan(edge(1) + 30);
      expect(edge(2)).toBeLessThanOrEqual(vw / 2);
    }
  });
});

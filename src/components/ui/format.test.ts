import { describe, expect, it } from "vitest";
import { SEED_SALE_ENDS_AT } from "@/lib/db/seed-data";
import { countLabel, formatDateLong, formatDuration, formatKm, formatMinutes, formatTimecode, plural } from "./format";

describe("format (sr-Latn)", () => {
  it("datum u genitivu", () => {
    expect(formatDateLong("2026-12-04T10:00:00Z")).toBe("4. decembra 2026.");
    expect(formatDateLong("2027-01-03T23:59:59Z")).toBe("4. januara 2027."); // Beograd je UTC+1
    expect(formatDateLong("2026-01-03T22:59:59Z")).toBe("3. januara 2026."); // ponoć − 1 s u Beogradu
    expect(formatDateLong("2026-01-03T22:59:59Z", false)).toBe("3. januara");
    expect(formatDateLong("2026-01-03T23:00:00Z")).toBe("4. januara 2026.");
    expect(formatDateLong(SEED_SALE_ENDS_AT)).toBe("3. januara 2027."); // akcija iz seed-a
    expect(formatDateLong("2026-07-03T21:59:59Z")).toBe("3. jula 2026."); // leti UTC+2
    expect(formatDateLong("2026-03-22T10:00:00Z", false)).toBe("22. marta");
  });
  it("množina", () => {
    const f = ["dan", "dana", "dana"] as const;
    expect(plural(1, f)).toBe("dan");
    expect(plural(21, f)).toBe("dan");
    expect(plural(11, f)).toBe("dana");
    const t = ["tačka", "tačke", "tačaka"] as const;
    expect(countLabel(2, t)).toBe("2 tačke");
    expect(countLabel(12, t)).toBe("12 tačaka");
    expect(countLabel(16, t)).toBe("16 tačaka");
    expect(countLabel(22, t)).toBe("22 tačke");
  });
  it("vreme i kilometri", () => {
    expect(formatTimecode(72)).toBe("01:12");
    expect(formatTimecode(3725)).toBe("1:02:05");
    expect(formatMinutes(500)).toBe("8 min");
    expect(formatKm(1240)).toMatch(/^1\.240 km$/);
    expect(formatDuration(50)).toBe("50\u00a0min");
    expect(formatDuration(120)).toBe("2\u00a0h");
    expect(formatDuration(135)).toBe("2\u00a0h 15\u00a0min");
  });
});

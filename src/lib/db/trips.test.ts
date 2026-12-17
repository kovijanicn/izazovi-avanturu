import { describe, expect, it } from "vitest";
import { rowToTrailer } from "./trips";
import { seedTrips } from "./seed-data";

describe("rowToTrailer", () => {
  it("maps a complete trailer and keeps optional sources null", () => {
    expect(rowToTrailer({ fullSrc: "/video/a/full.mp4", poster: "/video/a/poster.jpg" })).toEqual({
      loopSrc: null,
      fullSrc: "/video/a/full.mp4",
      verticalSrc: null,
      poster: "/video/a/poster.jpg",
    });
  });

  it("returns null for missing or incomplete values (nothing is shown)", () => {
    for (const v of [null, undefined, "x", 1, {}, { fullSrc: "/video/a.mp4" }, { poster: "/video/a.jpg" }, { fullSrc: "", poster: "/p.jpg" }]) {
      expect(rowToTrailer(v)).toBeNull();
    }
  });
});

describe("seed trailers", () => {
  it("are off until the real media is imported", () => {
    for (const t of seedTrips) expect(t.trailer ?? null).toBeNull();
  });
});

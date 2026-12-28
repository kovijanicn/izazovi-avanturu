import { describe, expect, it } from "vitest";
import { rowToTrailer } from "./trips";
import { existsSync } from "node:fs";
import path from "node:path";
import { seedTrips } from "./seed-data";
import { seedMaterials } from "./seed-materials";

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
  it("only offroad-bih may have a trailer, with local paths under its own folder", () => {
    for (const t of seedTrips) {
      if (t.slug !== "offroad-bih") {
        expect(t.trailer ?? null).toBeNull();
        continue;
      }
      const tr = t.trailer;
      if (!tr) continue; // isključena dok ne stigne nova montaža
      for (const src of [tr.loopSrc, tr.fullSrc, tr.verticalSrc, tr.poster]) expect(src).toMatch(/^\/video\/offroad-bih\/[a-z0-9-]+\.(mp4|jpg)$/);
    }
  });
});

describe("seed images", () => {
  it("offroad-bih cover, gallery, day photos and module posters exist in public/", () => {
    const offroad = seedTrips.find((t) => t.slug === "offroad-bih")!;
    expect(offroad.gallery).toHaveLength(6);
    const m = seedMaterials.find((x) => x.slug === "offroad-bih")!;
    const paths = [
      offroad.coverImage,
      ...(offroad.trailer ? [offroad.trailer.poster] : []),
      ...offroad.gallery,
      ...m.days.map((d) => d.imageUrl),
      ...m.modules.map((x) => x.posterUrl),
    ];
    for (const p of paths) {
      expect(p, String(p)).toBeTruthy();
      expect(existsSync(path.join(process.cwd(), "public", p!)), p!).toBe(true);
    }
  });
});

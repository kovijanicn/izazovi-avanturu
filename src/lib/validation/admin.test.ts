import { describe, expect, it } from "vitest";
import { adminMaterialsSchema, adminTripPatchSchema, tripTrailerSchema } from "./admin";

const base = { previewDay: null, mapsUrl: null, pdfPath: null, isExample: false, places: [], budget: [], packing: [] };
const dayWith = (imageUrl?: unknown) => ({
  dayNumber: 1, title: "Dan", routeFrom: "A", routeTo: "B", transport: [], descriptionMd: "", costCents: 0, costNote: null, distanceKm: null,
  ...(imageUrl === undefined ? {} : { imageUrl }),
});
const videoWith = (posterUrl: unknown) => ({ title: "V", provider: "bunny", videoId: "abc", durationSec: 60, chapters: [], dayNumber: 1, posterUrl });

describe("adminMaterialsSchema: day images and video posters", () => {
  it("accepts local, bucket and https images; missing → null", () => {
    for (const v of ["/images/trips/rosa-khutor/dan-1.jpg", "rosa-khutor/dan-1.webp", "https://cdn.example.com/a.png", null]) {
      const r = adminMaterialsSchema.safeParse({ ...base, days: [dayWith(v)], videos: [videoWith(v)] });
      expect(r.success, String(v)).toBe(true);
    }
    const r = adminMaterialsSchema.parse({ ...base, days: [dayWith()], videos: [] });
    expect(r.days[0].imageUrl).toBeNull();
  });

  it("rejects other schemes, non-images and path traversal", () => {
    for (const v of ["http://example.com/a.jpg", "javascript:alert(1)", "/images/../secret.jpg", "rosa-khutor/vodic.pdf"]) {
      expect(adminMaterialsSchema.safeParse({ ...base, days: [dayWith(v)], videos: [] }).success, v).toBe(false);
      expect(adminMaterialsSchema.safeParse({ ...base, days: [], videos: [videoWith(v)] }).success, v).toBe(false);
    }
  });
});

describe("tripTrailerSchema", () => {
  const ok = {
    loopSrc: "/video/offroad-bih/trailer-loop-720.mp4",
    fullSrc: "/video/offroad-bih/trailer-1080.mp4",
    verticalSrc: "https://cdn.example.com/offroad/vertical.mp4",
    poster: "/video/offroad-bih/trailer-poster.jpg",
  };

  it("accepts local /video and /images paths and https URLs; optional sources default to null", () => {
    expect(tripTrailerSchema.safeParse(ok).success).toBe(true);
    const r = tripTrailerSchema.parse({ fullSrc: ok.fullSrc, poster: "/images/trips/offroad-bih/cover.jpg" });
    expect(r.loopSrc).toBeNull();
    expect(r.verticalSrc).toBeNull();
    expect(adminTripPatchSchema.safeParse({ trailer: null }).success).toBe(true);
    expect(adminTripPatchSchema.safeParse({ trailer: ok }).success).toBe(true);
  });

  it("rejects other schemes, other folders, wrong file types and path traversal", () => {
    const bad = [
      { ...ok, fullSrc: "http://example.com/a.mp4" },
      { ...ok, fullSrc: "javascript:alert(1)" },
      { ...ok, fullSrc: "/api/assets/video/a.mp4" },
      { ...ok, fullSrc: "/video/../secret.mp4" },
      { ...ok, fullSrc: "/video/offroad-bih/trailer.exe" },
      { ...ok, poster: "/video/offroad-bih/trailer-1080.mp4" },
      { ...ok, loopSrc: "offroad-bih/loop.mp4" },
      { ...ok, fullSrc: "" },
    ];
    for (const v of bad) expect(tripTrailerSchema.safeParse(v).success, JSON.stringify(v)).toBe(false);
  });
});

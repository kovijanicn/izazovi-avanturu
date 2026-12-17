import { describe, expect, it } from "vitest";
import { adminMaterialsSchema } from "./admin";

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

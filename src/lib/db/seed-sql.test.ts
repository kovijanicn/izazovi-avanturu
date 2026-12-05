import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { generateSeedSql } from "../../../supabase/generate-seed.mjs";

describe("supabase/seed.sql", () => {
  it("is in sync with the TypeScript seed data (run: node --experimental-strip-types supabase/generate-seed.mjs)", () => {
    const file = readFileSync(path.resolve(__dirname, "../../../supabase/seed.sql"), "utf8");
    expect(file).toBe(generateSeedSql());
  });

  it("marks example materials", () => {
    expect(generateSeedSql()).toContain("materials_example");
    expect(generateSeedSql()).toContain("Primer sadržaja");
  });
});

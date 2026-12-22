import { readFile } from "node:fs/promises";
import path from "node:path";
import { sr } from "@/i18n/sr";

/** OG slike (next/og): 1200×630, boje su iz tamne teme (docs/art-direction.md). */
export const OG_SIZE = { width: 1200, height: 630 };
export const OG = {
  bg: "#101613",
  elevated: "#18201C",
  ink: "#EEF0EA",
  ink2: "#A7B2AB",
  hairline: "rgba(238,240,234,.16)",
  accent: "#CB3820",
  onAccent: "#FFFFFF",
} as const;

export async function ogFonts() {
  const dir = path.join(process.cwd(), "src/components/og/fonts");
  const [regular, bold, display] = await Promise.all(
    ["SofiaSans-400", "SofiaSans-700", "SofiaSansExtraCondensed-800"].map((f) => readFile(path.join(dir, `${f}.ttf`))),
  );
  return [
    { name: "Sofia Sans", data: regular, weight: 400 as const, style: "normal" as const },
    { name: "Sofia Sans", data: bold, weight: 700 as const, style: "normal" as const },
    { name: "Sofia Display", data: display, weight: 800 as const, style: "normal" as const },
  ];
}

/** Znak (markacija) i ime sajta. */
export function OgLogo() {
  return (
    <div style={{ display: "flex", alignItems: "center" }}>
      <div style={{ display: "flex", width: 48, height: 48, borderRadius: 24, backgroundColor: OG.accent, alignItems: "center", justifyContent: "center" }}>
        <div style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: "#FFFFFF" }} />
      </div>
      <div style={{ fontFamily: "Sofia Display", fontSize: 44, marginLeft: 16 }}>{sr.meta.siteName}</div>
    </div>
  );
}

/** Lokalna slika iz /public kao data URI (satori ne čita relativne putanje); udaljene ostaju URL. */
export async function ogImageSrc(src: string): Promise<string | null> {
  if (/^https?:\/\//.test(src)) return src;
  try {
    const file = await readFile(path.join(process.cwd(), "public", src.replace(/^\//, "")));
    const ext = path.extname(src).slice(1).toLowerCase();
    const mime = ext === "png" ? "image/png" : ext === "webp" ? "image/webp" : "image/jpeg";
    return `data:${mime};base64,${file.toString("base64")}`;
  } catch {
    return null;
  }
}

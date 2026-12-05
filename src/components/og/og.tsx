import { readFile } from "node:fs/promises";
import path from "node:path";

/** OG slike (next/og): 1200×630, stil B. Boje su iz tamne teme (docs/art-direction.md). */
export const OG_SIZE = { width: 1200, height: 630 };
export const OG = {
  bg: "#000000",
  elevated: "#1C1C1E",
  ink: "#F5F5F7",
  ink2: "#A1A1A6",
  hairline: "rgba(255,255,255,.12)",
  accent: "#F2B35B",
  onAccent: "#000000",
} as const;

export async function ogFonts() {
  const dir = path.join(process.cwd(), "src/components/og/fonts");
  const [regular, semibold] = await Promise.all([
    readFile(path.join(dir, "Onest-400.ttf")),
    readFile(path.join(dir, "Onest-600.ttf")),
  ]);
  return [
    { name: "Onest", data: regular, weight: 400 as const, style: "normal" as const },
    { name: "Onest", data: semibold, weight: 600 as const, style: "normal" as const },
  ];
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

/** Kartica sa fotografijom (radius 28, tamni sloj ispod teksta kao na vrtešci). */
export function OgCard({
  src,
  width,
  height,
  title,
  subtitle,
  opacity = 1,
}: {
  src: string | null;
  width: number;
  height: number;
  title?: string;
  subtitle?: string;
  opacity?: number;
}) {
  return (
    <div
      style={{
        display: "flex",
        position: "relative",
        width,
        height,
        borderRadius: 28,
        overflow: "hidden",
        backgroundColor: OG.elevated,
        opacity,
        flexShrink: 0,
      }}
    >
      {src && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} width={width} height={height} style={{ objectFit: "cover", position: "absolute" }} alt="" />
      )}
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          bottom: 0,
          height: height * 0.55,
          backgroundImage: "linear-gradient(180deg, rgba(0,0,0,0) 0%, rgba(0,0,0,.7) 100%)",
        }}
      />
      {title && (
        <div style={{ position: "absolute", left: 24, right: 24, bottom: 24, display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 30, fontWeight: 600, color: OG.ink, letterSpacing: "-0.015em", lineHeight: 1.13 }}>
            {title}
          </div>
          {subtitle && <div style={{ fontSize: 15, color: "rgba(245,245,247,.72)", marginTop: 4 }}>{subtitle}</div>}
        </div>
      )}
    </div>
  );
}

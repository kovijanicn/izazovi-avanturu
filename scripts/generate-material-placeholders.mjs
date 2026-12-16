// Generiše placeholder PDF-ove za preuzimanja dok ne stignu pravi fajlovi.
// Pokretanje: node scripts/generate-material-placeholders.mjs
// Kad stigne pravi PDF, samo zameni fajl istog imena u content/materials/<putovanje>/ (i u Supabase bucket-u
// `materials`, ista putanja). Mapa „ime fajla → putanja" je u src/lib/db/seed-materials.ts (`storagePath`).
import { mkdir, writeFile, readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import fontkit from "@pdf-lib/fontkit";
import { PDFDocument, rgb } from "pdf-lib";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const fonts = path.join(root, "src", "assets", "fonts");

/** storagePath → naslov (isti kao `TripDownload.title`) i broj strana. */
const files = [
  ["offroad-bih/kompletan-vodic.pdf", "Blueprint – Offroad BiH: kompletan vodič", 6],
  ["offroad-bih/checklista-za-pakovanje.pdf", "Checklista za pakovanje", 2],
  ["offroad-bih/dan-1.pdf", "Dan 1: Sarajevo – Igman – Bjelašnica", 3],
  ["offroad-bih/dan-2.pdf", "Dan 2: Bjelašnica – Lukomir – Čuhovići – Blace", 3],
];

const A4 = [595.28, 841.89];
const INK = rgb(0.114, 0.114, 0.122);
const INK2 = rgb(0.431, 0.431, 0.451);
const FILL = rgb(0.91, 0.91, 0.929);
const fixed = new Date("2026-12-16T00:00:00Z");

const [reg, bold] = await Promise.all([readFile(path.join(fonts, "Onest-400.ttf")), readFile(path.join(fonts, "Onest-600.ttf"))]);

for (const [rel, title, pages] of files) {
  const pdf = await PDFDocument.create();
  pdf.registerFontkit(fontkit);
  const f = await pdf.embedFont(reg, { subset: true });
  const b = await pdf.embedFont(bold, { subset: true });
  pdf.setTitle(title);
  pdf.setAuthor("Izazovi avanturu");
  pdf.setCreator("Izazovi avanturu");
  pdf.setProducer("Izazovi avanturu");
  pdf.setCreationDate(fixed);
  pdf.setModificationDate(fixed);
  for (let i = 1; i <= pages; i++) {
    const page = pdf.addPage(A4);
    const M = 56;
    page.drawText("IZAZOVI AVANTURU · OFFROAD BiH", { x: M, y: A4[1] - M - 9, size: 9, font: f, color: INK2 });
    page.drawText(title, { x: M, y: A4[1] - M - 48, size: 22, font: b, color: INK, maxWidth: A4[0] - 2 * M, lineHeight: 28 });
    page.drawRectangle({ x: M, y: A4[1] - 300, width: A4[0] - 2 * M, height: 160, color: FILL });
    page.drawText("Primer — pravi PDF stiže uskoro", { x: M + 24, y: A4[1] - 210, size: 18, font: b, color: INK });
    page.drawText("Ovaj fajl čuva mesto za pravi vodič; zameniće ga bez izmene koda.", { x: M + 24, y: A4[1] - 240, size: 11, font: f, color: INK2 });
    for (let l = 0; l < 14; l++) {
      page.drawRectangle({ x: M, y: A4[1] - 350 - l * 26, width: (A4[0] - 2 * M) * (l % 4 === 3 ? 0.6 : 1), height: 8, color: FILL });
    }
    page.drawText(`Strana ${i} od ${pages}`, { x: M, y: 80, size: 9, font: f, color: INK2 });
  }
  const out = path.join(root, "content", "materials", rel);
  await mkdir(path.dirname(out), { recursive: true });
  await writeFile(out, await pdf.save());
  console.log(`✓ ${rel}`);
}

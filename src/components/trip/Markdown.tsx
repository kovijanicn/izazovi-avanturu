import { Fragment } from "react";

/** Inline: **podebljano**. */
function inline(text: string) {
  return text.split(/(\*\*[^*]+\*\*)/g).map((part, i) =>
    part.startsWith("**") && part.endsWith("**") ? (
      <strong key={i} className="font-semibold text-white">
        {part.slice(2, -2)}
      </strong>
    ) : (
      <Fragment key={i}>{part}</Fragment>
    ),
  );
}

type Block =
  | { kind: "h2" | "h3" | "p"; text: string }
  | { kind: "ul"; items: string[] };

function parse(source: string): Block[] {
  const blocks: Block[] = [];
  let para: string[] = [];
  const flush = () => {
    if (para.length) blocks.push({ kind: "p", text: para.join(" ") });
    para = [];
  };
  for (const raw of source.split("\n")) {
    const line = raw.trim();
    if (!line) {
      flush();
    } else if (line.startsWith("### ")) {
      flush();
      blocks.push({ kind: "h3", text: line.slice(4) });
    } else if (line.startsWith("## ")) {
      flush();
      blocks.push({ kind: "h2", text: line.slice(3) });
    } else if (line.startsWith("- ")) {
      flush();
      const prev = blocks[blocks.length - 1];
      if (prev?.kind === "ul") prev.items.push(line.slice(2));
      else blocks.push({ kind: "ul", items: [line.slice(2)] });
    } else {
      para.push(line);
    }
  }
  flush();
  return blocks;
}

/**
 * Minimalan markdown (naslovi ##/###, liste „- ", pasusi, **bold**) bez HTML-a iz podataka.
 * Naslovi se spuštaju za jedan nivo jer je sekcija već pod h2.
 */
export function Markdown({ source }: { source: string }) {
  return (
    <div className="space-y-3 text-[15px] leading-relaxed text-white/75">
      {parse(source).map((b, i) => {
        if (b.kind === "ul") {
          return (
            <ul key={i} className="space-y-2">
              {b.items.map((item, j) => (
                <li
                  key={j}
                  className="relative pl-4 before:absolute before:top-[0.65em] before:left-0 before:size-1.5 before:rounded-full before:bg-accent"
                >
                  {inline(item)}
                </li>
              ))}
            </ul>
          );
        }
        if (b.kind === "h2") {
          return (
            <h3 key={i} className="text-[18px] font-semibold title-tight text-white">
              {b.text}
            </h3>
          );
        }
        if (b.kind === "h3") {
          return (
            <h4 key={i} className="pt-3 text-[16px] font-semibold text-white">
              {b.text}
            </h4>
          );
        }
        return <p key={i}>{inline(b.text)}</p>;
      })}
    </div>
  );
}

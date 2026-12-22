/**
 * Extracts readable plain text from a BlockNote document without
 * depending on the editor instance. Blocks become lines.
 */

type Json = Record<string, unknown>;

const isObject = (v: unknown): v is Json => typeof v === "object" && v !== null;

function inlineText(content: unknown): string {
  if (typeof content === "string") return content;
  if (Array.isArray(content)) return content.map(inlineText).join("");
  if (!isObject(content)) return "";
  if (typeof content.text === "string") return content.text;
  // Links and custom inline nodes nest their own content.
  if ("content" in content) return inlineText(content.content);
  // Tables: { type: "tableContent", rows: [{ cells: [...] }] }
  if (Array.isArray(content.rows)) {
    return content.rows
      .map((row) =>
        isObject(row) && Array.isArray(row.cells)
          ? row.cells.map((cell) => inlineText(isObject(cell) && "content" in cell ? cell.content : cell)).join("\t")
          : "",
      )
      .join("\n");
  }
  return "";
}

function collect(blocks: unknown, lines: string[]) {
  if (!Array.isArray(blocks)) return;
  for (const block of blocks) {
    if (!isObject(block)) continue;
    const text = inlineText(block.content);
    const caption = isObject(block.props) && typeof block.props.caption === "string" ? block.props.caption : "";
    if (text) lines.push(text);
    if (caption) lines.push(caption);
    collect(block.children, lines);
  }
}

export function blocksToText(blocks: unknown[]): string {
  const lines: string[] = [];
  collect(blocks, lines);
  return lines.join("\n").trim();
}

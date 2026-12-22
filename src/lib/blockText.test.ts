import { describe, expect, it } from "vitest";
import { blocksToText } from "./blockText";

describe("blocksToText", () => {
  it("flattens inline content, links, children and tables", () => {
    const doc = [
      { type: "heading", content: [{ type: "text", text: "Título" }], children: [] },
      {
        type: "paragraph",
        content: [
          { type: "text", text: "Veja " },
          { type: "link", href: "https://x", content: [{ type: "text", text: "isto" }] },
        ],
        children: [{ type: "paragraph", content: [{ type: "text", text: "filho" }], children: [] }],
      },
      {
        type: "table",
        content: {
          type: "tableContent",
          rows: [{ cells: [{ type: "tableCell", content: [{ type: "text", text: "a" }] }, [{ type: "text", text: "b" }]] }],
        },
        children: [],
      },
      { type: "image", props: { caption: "legenda" }, children: [] },
    ];
    expect(blocksToText(doc)).toBe("Título\nVeja isto\nfilho\na\tb\nlegenda");
  });

  it("returns empty text for empty paragraphs", () => {
    expect(blocksToText([{ type: "paragraph", content: [], children: [] }])).toBe("");
  });
});

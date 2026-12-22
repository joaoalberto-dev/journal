import { describe, expect, it } from "vitest";
import { blocksToText } from "./blockText";

describe("blocksToText", () => {
  it("flattens inline content, links, children and tables", () => {
    const doc = [
      { type: "heading", content: [{ type: "text", text: "Title" }], children: [] },
      {
        type: "paragraph",
        content: [
          { type: "text", text: "See " },
          { type: "link", href: "https://x", content: [{ type: "text", text: "this" }] },
        ],
        children: [{ type: "paragraph", content: [{ type: "text", text: "child" }], children: [] }],
      },
      {
        type: "table",
        content: {
          type: "tableContent",
          rows: [{ cells: [{ type: "tableCell", content: [{ type: "text", text: "a" }] }, [{ type: "text", text: "b" }]] }],
        },
        children: [],
      },
      { type: "image", props: { caption: "caption" }, children: [] },
    ];
    expect(blocksToText(doc)).toBe("Title\nSee this\nchild\na\tb\ncaption");
  });

  it("returns empty text for empty paragraphs", () => {
    expect(blocksToText([{ type: "paragraph", content: [], children: [] }])).toBe("");
  });
});

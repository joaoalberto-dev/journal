import { describe, expect, it } from "vitest";
import { matches, parseQuery, snippet } from "./search";

describe("search", () => {
  it("ignores case and accents", () => {
    expect(matches("Crème Brûlée at the Café", parseQuery("creme cafe"))).toBe(true);
    expect(matches("Crème Brûlée at the Café", parseQuery("thé glacé"))).toBe(false);
  });

  it("requires every term", () => {
    expect(matches("one two three", parseQuery("one three"))).toBe(true);
    expect(matches("one two three", parseQuery("one four"))).toBe(false);
  });

  it("highlights hits in the original text", () => {
    const segs = snippet("A naïve café visit today", parseQuery("cafe naive"));
    expect(segs.filter((s) => s.hit).map((s) => s.text)).toEqual(["naïve", "café"]);
    expect(segs.map((s) => s.text).join("")).toBe("A naïve café visit today");
  });

  it("trims long text around the first hit", () => {
    const text = `${"a ".repeat(200)}target${" b".repeat(200)}`;
    const segs = snippet(text, ["target"], 20);
    const joined = segs.map((s) => s.text).join("");
    expect(joined.startsWith("… ")).toBe(true);
    expect(joined.endsWith(" …")).toBe(true);
    expect(joined).toContain("target");
  });
});

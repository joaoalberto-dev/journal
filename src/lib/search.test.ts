import { describe, expect, it } from "vitest";
import { matches, parseQuery, snippet } from "./search";

describe("search", () => {
  it("ignores case and accents", () => {
    expect(matches("Café com Açúcar", parseQuery("cafe acucar"))).toBe(true);
    expect(matches("Café com Açúcar", parseQuery("chá"))).toBe(false);
  });

  it("requires every term", () => {
    expect(matches("um dois três", parseQuery("um tres"))).toBe(true);
    expect(matches("um dois três", parseQuery("um quatro"))).toBe(false);
  });

  it("highlights hits in the original text", () => {
    const segs = snippet("Tomei um café ótimo hoje", parseQuery("cafe otimo"));
    expect(segs.filter((s) => s.hit).map((s) => s.text)).toEqual(["café", "ótimo"]);
    expect(segs.map((s) => s.text).join("")).toBe("Tomei um café ótimo hoje");
  });

  it("trims long text around the first hit", () => {
    const text = `${"a ".repeat(200)}alvo${" b".repeat(200)}`;
    const segs = snippet(text, ["alvo"], 20);
    const joined = segs.map((s) => s.text).join("");
    expect(joined.startsWith("… ")).toBe(true);
    expect(joined.endsWith(" …")).toBe(true);
    expect(joined).toContain("alvo");
  });
});

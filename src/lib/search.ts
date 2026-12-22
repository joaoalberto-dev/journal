/**
 * Accent- and case-insensitive search over plain text.
 * A query matches when every term appears somewhere in the text.
 */

/** Lowercase and strip diacritics while keeping a 1:1 index map to the source. */
function fold(text: string): { folded: string; map: number[] } {
  let folded = "";
  const map: number[] = [];
  for (let i = 0; i < text.length; i++) {
    const base = text[i].normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
    for (const ch of base) {
      folded += ch;
      map.push(i);
    }
  }
  return { folded, map };
}

export function normalize(text: string): string {
  return text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
}

export function parseQuery(query: string): string[] {
  return normalize(query).split(/\s+/).filter(Boolean);
}

export function matches(text: string, terms: string[]): boolean {
  if (terms.length === 0) return true;
  const haystack = normalize(text);
  return terms.every((t) => haystack.includes(t));
}

export interface Segment {
  text: string;
  hit: boolean;
}

/**
 * A short excerpt around the first hit, split into highlighted segments.
 */
export function snippet(text: string, terms: string[], radius = 90): Segment[] {
  const clean = text.replace(/\s+/g, " ").trim();
  if (terms.length === 0) return [{ text: clean.slice(0, radius * 2), hit: false }];

  const { folded, map } = fold(clean);
  const ranges: [number, number][] = [];
  for (const term of terms) {
    let from = 0;
    let at: number;
    while ((at = folded.indexOf(term, from)) !== -1) {
      ranges.push([map[at], map[at + term.length - 1] + 1]);
      from = at + term.length;
    }
  }
  if (ranges.length === 0) return [{ text: clean.slice(0, radius * 2), hit: false }];
  ranges.sort((a, b) => a[0] - b[0]);

  const first = ranges[0][0];
  let start = Math.max(0, first - radius);
  let end = Math.min(clean.length, first + radius * 2);
  if (start > 0) start = clean.indexOf(" ", start) + 1 || start;
  if (end < clean.length) end = clean.lastIndexOf(" ", end) || end;

  const segments: Segment[] = [];
  let cursor = start;
  for (const [a, b] of ranges) {
    if (b <= cursor || a >= end) continue;
    const s = Math.max(a, cursor);
    if (s > cursor) segments.push({ text: clean.slice(cursor, s), hit: false });
    segments.push({ text: clean.slice(s, Math.min(b, end)), hit: true });
    cursor = Math.min(b, end);
  }
  if (cursor < end) segments.push({ text: clean.slice(cursor, end), hit: false });
  if (start > 0) segments.unshift({ text: "… ", hit: false });
  if (end < clean.length) segments.push({ text: " …", hit: false });
  return segments;
}

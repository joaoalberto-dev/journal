import { describe, expect, it } from "vitest";
import { addDays, addMonths, isDayKey, monthGrid, monthOf, toDayKey } from "./date";

describe("date", () => {
  it("adds days across month and year boundaries", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2024-03-01", -1)).toBe("2024-02-29");
  });

  it("validates keys", () => {
    expect(isDayKey("2026-02-28")).toBe(true);
    expect(isDayKey("2026-02-30")).toBe(false);
    expect(isDayKey("hoje")).toBe(false);
  });

  it("uses the local calendar", () => {
    expect(toDayKey(new Date(2026, 0, 5, 23, 59))).toBe("2026-01-05");
  });
});

describe("calendar", () => {
  it("builds a Sunday-first grid", () => {
    // December 2026 starts on a Tuesday and has 31 days.
    const weeks = monthGrid("2026-12-15");
    expect(weeks[0]).toEqual([null, null, "2026-12-01", "2026-12-02", "2026-12-03", "2026-12-04", "2026-12-05"]);
    expect(weeks.flat().filter(Boolean)).toHaveLength(31);
    expect(weeks.at(-1)?.at(-1)).toBe(null);
  });

  it("moves between months", () => {
    expect(addMonths("2026-12-01", 1)).toBe("2027-01-01");
    expect(addMonths("2026-03-01", -1)).toBe("2026-02-01");
    expect(monthOf("2026-07-19")).toBe("2026-07-01");
  });
});

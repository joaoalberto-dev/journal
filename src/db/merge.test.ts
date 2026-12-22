import { describe, expect, it } from "vitest";
import { planMerge, type Versioned } from "./merge";

const local = (...entries: Versioned[]) => new Map(entries.map((e) => [e.id, e]));
const tombs = (...pairs: [string, number][]) => new Map(pairs);

describe("planMerge", () => {
  it("adds entries that only exist remotely", () => {
    const plan = planMerge(local(), tombs(), [{ id: "a", updatedAt: 1 }], []);
    expect(plan.put.map((e) => e.id)).toEqual(["a"]);
  });

  it("keeps the most recently updated copy", () => {
    const mine = local({ id: "a", updatedAt: 5 }, { id: "b", updatedAt: 5 });
    const plan = planMerge(mine, tombs(), [{ id: "a", updatedAt: 9 }, { id: "b", updatedAt: 2 }], []);
    expect(plan.put.map((e) => e.id)).toEqual(["a"]);
  });

  it("does not revive entries deleted locally", () => {
    const plan = planMerge(local(), tombs(["a", 10]), [{ id: "a", updatedAt: 8 }], []);
    expect(plan.put).toEqual([]);
  });

  it("revives an entry edited after it was deleted elsewhere", () => {
    const plan = planMerge(local(), tombs(["a", 10]), [{ id: "a", updatedAt: 12 }], []);
    expect(plan.put.map((e) => e.id)).toEqual(["a"]);
  });

  it("applies remote deletions to older local entries", () => {
    const mine = local({ id: "a", updatedAt: 3 }, { id: "b", updatedAt: 20 });
    const plan = planMerge(mine, tombs(), [], [
      { id: "a", deletedAt: 10 },
      { id: "b", deletedAt: 10 },
    ]);
    expect(plan.remove).toEqual(["a"]);
    expect(plan.tombstones.map((t) => t.id)).toEqual(["a", "b"]);
  });

  it("ignores tombstones it already knows", () => {
    const plan = planMerge(local(), tombs(["a", 10]), [], [{ id: "a", deletedAt: 10 }]);
    expect(plan.tombstones).toEqual([]);
  });
});

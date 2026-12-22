/**
 * Pure merge rules shared by backup import and folder sync.
 *
 * - An entry present on one side only is kept, unless the other side
 *   deleted it at or after the entry's last update.
 * - When both sides have an entry, the most recently updated wins.
 * - Tombstones are unioned, keeping the latest deletion time.
 */

export interface Versioned {
  id: string;
  updatedAt: number;
}

export interface Deletion {
  id: string;
  deletedAt: number;
}

export interface MergePlan<E extends Versioned> {
  /** Incoming entries to write locally. */
  put: E[];
  /** Local entry ids to delete. */
  remove: string[];
  /** Incoming tombstones to record locally. */
  tombstones: Deletion[];
}

export function planMerge<E extends Versioned>(
  local: Map<string, Versioned>,
  localTombstones: Map<string, number>,
  incoming: E[],
  incomingTombstones: Deletion[],
): MergePlan<E> {
  const plan: MergePlan<E> = { put: [], remove: [], tombstones: [] };

  const deletedAt = new Map(localTombstones);
  for (const t of incomingTombstones) {
    if ((deletedAt.get(t.id) ?? -Infinity) < t.deletedAt) {
      deletedAt.set(t.id, t.deletedAt);
      plan.tombstones.push(t);
    }
  }

  for (const entry of incoming) {
    const mine = local.get(entry.id);
    const deleted = deletedAt.get(entry.id);
    if (deleted !== undefined && deleted >= entry.updatedAt) continue;
    if (!mine || mine.updatedAt < entry.updatedAt) plan.put.push(entry);
  }

  for (const t of plan.tombstones) {
    const mine = local.get(t.id);
    if (mine && mine.updatedAt <= t.deletedAt && !plan.put.some((e) => e.id === t.id)) {
      plan.remove.push(t.id);
    }
  }

  return plan;
}

import { Dexie } from "dexie";
import { useLiveQuery } from "dexie-react-hooks";
import { db, type Entry } from "./db";
import type { DayKey } from "../lib/date";

export interface EntryPayload {
  content: unknown[];
  text: string;
  html: string;
}

/**
 * Inserts or updates an entry. Using a single upsert keeps the first
 * save of a new block and later saves free of ordering races.
 */
export async function saveEntry(
  id: string,
  date: DayKey,
  createdAt: number,
  payload: EntryPayload,
): Promise<void> {
  await db.entries.put({ id, date, createdAt, updatedAt: Date.now(), ...payload });
}

export async function deleteEntry(id: string): Promise<void> {
  await db.transaction("rw", db.entries, db.tombstones, async () => {
    await db.entries.delete(id);
    await db.tombstones.put({ id, deletedAt: Date.now() });
  });
}

/** Entries of one day, oldest first. `undefined` while loading. */
export function useDayEntries(date: DayKey): Entry[] | undefined {
  return useLiveQuery(
    () =>
      db.entries
        .where("[date+createdAt]")
        .between([date, Dexie.minKey], [date, Dexie.maxKey])
        .toArray(),
    [date],
  );
}

/** Every entry, newest day first and oldest-first within a day. */
export function useAllEntries(): Entry[] | undefined {
  return useLiveQuery(async () => {
    const all = await db.entries.orderBy("[date+createdAt]").toArray();
    return groupOrderNewestDayFirst(all);
  });
}

/** Sorted list of the distinct days that have at least one entry. */
export function useDaysWithEntries(): DayKey[] | undefined {
  return useLiveQuery(async () => (await db.entries.orderBy("date").uniqueKeys()) as DayKey[]);
}

function groupOrderNewestDayFirst(sorted: Entry[]): Entry[] {
  const days: Entry[][] = [];
  for (const entry of sorted) {
    const last = days[days.length - 1];
    if (last && last[0].date === entry.date) last.push(entry);
    else days.push([entry]);
  }
  return days.reverse().flat();
}

import { Dexie } from "dexie";
import { useLiveQuery } from "dexie-react-hooks";
import { db, type Entry } from "./db";
import type { DayKey } from "../lib/date";

export interface EntryPayload {
  content: unknown[];
  text: string;
  html: string;
}

export async function createEntry(
  date: DayKey,
  payload: EntryPayload,
  id: string = crypto.randomUUID(),
): Promise<Entry> {
  const now = Date.now();
  const entry: Entry = { id, date, createdAt: now, updatedAt: now, ...payload };
  await db.entries.add(entry);
  return entry;
}

export async function updateEntry(id: string, payload: EntryPayload): Promise<void> {
  await db.entries.update(id, { ...payload, updatedAt: Date.now() });
}

export async function deleteEntry(id: string): Promise<void> {
  await db.entries.delete(id);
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

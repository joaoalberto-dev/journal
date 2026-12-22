import { Dexie, type EntityTable } from "dexie";
import type { DayKey } from "../lib/date";

/**
 * One insertion block inside a day. A day is the set of entries
 * that share the same `date`, ordered by `createdAt`.
 */
export interface Entry {
  id: string;
  date: DayKey;
  createdAt: number;
  updatedAt: number;
  /** BlockNote document (source of truth). */
  content: unknown[];
  /** Plain-text projection, used for search and snippets. */
  text: string;
  /** HTML projection, used to render read-only views cheaply. */
  html: string;
}

/** Marks a deleted entry so merges from other copies do not revive it. */
export interface Tombstone {
  id: string;
  deletedAt: number;
}

/** Small key/value store for app settings (e.g. the sync folder handle). */
export interface Setting {
  key: string;
  value: unknown;
}

export const db = new Dexie("journal") as Dexie & {
  entries: EntityTable<Entry, "id">;
  tombstones: EntityTable<Tombstone, "id">;
  settings: EntityTable<Setting, "key">;
};

db.version(1).stores({
  entries: "id, date, createdAt, [date+createdAt]",
});

db.version(2).stores({
  tombstones: "id",
  settings: "key",
});

/** Ask the browser not to evict our data under storage pressure. */
export async function requestPersistentStorage(): Promise<boolean> {
  if (!navigator.storage?.persist) return false;
  if (await navigator.storage.persisted()) return true;
  return navigator.storage.persist();
}

import { BlockNoteEditor, type PartialBlock } from "@blocknote/core";
import { blocksToText } from "../lib/blockText";
import { isDayKey, todayKey } from "../lib/date";
import { db, type Entry, type Tombstone } from "./db";
import { planMerge } from "./merge";

const FORMAT = "journal-backup";
const VERSION = 2;

type StoredEntry = Pick<Entry, "id" | "date" | "createdAt" | "updatedAt" | "content">;

export interface Backup {
  format: typeof FORMAT;
  version: number;
  exportedAt: string;
  entries: StoredEntry[];
  /** Added in version 2. */
  tombstones?: Tombstone[];
}

/** Snapshot of the database. Derived fields are rebuilt on import. */
export async function createBackup(): Promise<Backup> {
  const [entries, tombstones] = await Promise.all([
    db.entries.orderBy("[date+createdAt]").toArray(),
    db.tombstones.toArray(),
  ]);
  return {
    format: FORMAT,
    version: VERSION,
    exportedAt: new Date().toISOString(),
    entries: entries.map(({ id, date, createdAt, updatedAt, content }) => ({
      id,
      date,
      createdAt,
      updatedAt,
      content,
    })),
    tombstones,
  };
}

export function serializeBackup(backup: Backup): string {
  return JSON.stringify(backup, null, 2);
}

export function parseBackup(json: string): Backup {
  const data = JSON.parse(json) as Partial<Backup>;
  if (data.format !== FORMAT || !Array.isArray(data.entries)) {
    throw new Error("Arquivo não reconhecido como backup do Journal.");
  }
  return {
    format: FORMAT,
    version: typeof data.version === "number" ? data.version : 1,
    exportedAt: String(data.exportedAt ?? ""),
    entries: data.entries.filter(isEntryLike).map((e) => ({
      ...e,
      updatedAt: typeof e.updatedAt === "number" ? e.updatedAt : e.createdAt,
    })),
    tombstones: Array.isArray(data.tombstones) ? data.tombstones.filter(isTombstoneLike) : [],
  };
}

function isEntryLike(value: unknown): value is StoredEntry {
  if (typeof value !== "object" || value === null) return false;
  const e = value as Record<string, unknown>;
  return (
    typeof e.id === "string" &&
    typeof e.date === "string" &&
    isDayKey(e.date) &&
    typeof e.createdAt === "number" &&
    Array.isArray(e.content)
  );
}

function isTombstoneLike(value: unknown): value is Tombstone {
  if (typeof value !== "object" || value === null) return false;
  const t = value as Record<string, unknown>;
  return typeof t.id === "string" && typeof t.deletedAt === "number";
}

let htmlEditor: BlockNoteEditor | undefined;

/** Rebuilds the text and HTML projections from the stored document. */
function hydrate(entry: StoredEntry): Entry {
  htmlEditor ??= BlockNoteEditor.create();
  return {
    ...entry,
    text: blocksToText(entry.content),
    html: htmlEditor.blocksToHTMLLossy(entry.content as PartialBlock[]),
  };
}

export interface MergeResult {
  written: number;
  removed: number;
}

/** Merges a backup into the database following the rules in merge.ts. */
export async function mergeBackup(backup: Backup): Promise<MergeResult> {
  return db.transaction("rw", db.entries, db.tombstones, async () => {
    const [entries, tombstones] = await Promise.all([db.entries.toArray(), db.tombstones.toArray()]);
    const plan = planMerge(
      new Map(entries.map((e) => [e.id, e])),
      new Map(tombstones.map((t) => [t.id, t.deletedAt])),
      backup.entries,
      backup.tombstones ?? [],
    );
    // Skip empty writes: every mutation wakes the folder sync up again.
    if (plan.put.length) await db.entries.bulkPut(plan.put.map(hydrate));
    if (plan.remove.length) await db.entries.bulkDelete(plan.remove);
    if (plan.tombstones.length) await db.tombstones.bulkPut(plan.tombstones);
    return { written: plan.put.length, removed: plan.remove.length };
  });
}

export async function exportBackup(): Promise<void> {
  const blob = new Blob([serializeBackup(await createBackup())], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `journal-${todayKey()}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Returns how many entries were written. */
export async function importBackup(file: File): Promise<number> {
  const { written } = await mergeBackup(parseBackup(await file.text()));
  return written;
}

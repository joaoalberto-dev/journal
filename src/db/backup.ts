import { BlockNoteEditor, type PartialBlock } from "@blocknote/core";
import { blocksToText } from "../lib/blockText";
import { isDayKey, todayKey } from "../lib/date";
import { db, type Entry } from "./db";

const FORMAT = "journal-backup";
const VERSION = 1;

interface Backup {
  format: typeof FORMAT;
  version: number;
  exportedAt: string;
  entries: Pick<Entry, "id" | "date" | "createdAt" | "updatedAt" | "content">[];
}

export async function exportBackup(): Promise<void> {
  const entries = await db.entries.orderBy("[date+createdAt]").toArray();
  const backup: Backup = {
    format: FORMAT,
    version: VERSION,
    exportedAt: new Date().toISOString(),
    // Derived fields are rebuilt on import, so only the source is kept.
    entries: entries.map(({ id, date, createdAt, updatedAt, content }) => ({
      id,
      date,
      createdAt,
      updatedAt,
      content,
    })),
  };
  const blob = new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `journal-${todayKey()}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function isEntryLike(value: unknown): value is Backup["entries"][number] {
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

/**
 * Merges a backup into the database. Entries with the same id are
 * replaced only when the backup copy is newer. Returns how many
 * entries were written.
 */
export async function importBackup(file: File): Promise<number> {
  const data = JSON.parse(await file.text()) as Partial<Backup>;
  if (data.format !== FORMAT || !Array.isArray(data.entries)) {
    throw new Error("Arquivo não reconhecido como backup do Journal.");
  }

  const editor = BlockNoteEditor.create();
  const incoming: Entry[] = data.entries.filter(isEntryLike).map((e) => ({
    id: e.id,
    date: e.date,
    createdAt: e.createdAt,
    updatedAt: typeof e.updatedAt === "number" ? e.updatedAt : e.createdAt,
    content: e.content,
    text: blocksToText(e.content),
    html: editor.blocksToHTMLLossy(e.content as PartialBlock[]),
  }));

  let written = 0;
  await db.transaction("rw", db.entries, async () => {
    const existing = await db.entries.bulkGet(incoming.map((e) => e.id));
    const toWrite = incoming.filter((e, i) => !existing[i] || existing[i]!.updatedAt < e.updatedAt);
    await db.entries.bulkPut(toWrite);
    written = toWrite.length;
  });
  return written;
}

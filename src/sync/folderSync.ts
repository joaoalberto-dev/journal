import { Dexie } from "dexie";
import { createBackup, mergeBackup, parseBackup, serializeBackup, type Backup } from "../db/backup";
import { getSyncState, setSyncState, type SyncFolderHandle } from "./state";

export const SYNC_FILE = "journal.json";
const CHANGE_DELAY_MS = 1500;
const POLL_MS = 2 * 60 * 1000;

let active: { handle: SyncFolderHandle; stop: () => void } | null = null;
let running = false;
let rerun = false;

/** The content that matters for change detection (ignores the timestamp). */
const fingerprint = (b: Backup) => JSON.stringify([b.entries, b.tombstones]);

async function readRemote(handle: SyncFolderHandle): Promise<Backup | null> {
  try {
    const file = await (await handle.getFileHandle(SYNC_FILE)).getFile();
    return parseBackup(await file.text());
  } catch (err) {
    if (err instanceof DOMException && err.name === "NotFoundError") return null;
    throw err;
  }
}

async function writeRemote(handle: SyncFolderHandle, backup: Backup) {
  const fileHandle = await handle.getFileHandle(SYNC_FILE, { create: true });
  const writable = await fileHandle.createWritable();
  await writable.write(serializeBackup(backup));
  await writable.close();
}

/**
 * One round: pull the folder copy into the database, then write the
 * merged result back if it differs. Serialized across tabs with a lock.
 */
async function syncOnce(handle: SyncFolderHandle) {
  const remote = await readRemote(handle);
  if (remote) await mergeBackup(remote);
  const local = await createBackup();
  if (!remote || fingerprint(remote) !== fingerprint(local)) await writeRemote(handle, local);
}

export async function syncNow(): Promise<void> {
  if (!active) return;
  if (running) {
    rerun = true;
    return;
  }
  const { handle } = active;
  running = true;
  const previous = getSyncState();
  const lastSync = "lastSync" in previous ? previous.lastSync : undefined;
  setSyncState({ status: "syncing", folder: handle.name, lastSync });
  try {
    if (navigator.locks) await navigator.locks.request("journal-folder-sync", () => syncOnce(handle));
    else await syncOnce(handle);
    if (active?.handle === handle) setSyncState({ status: "idle", folder: handle.name, lastSync: Date.now() });
  } catch (err) {
    const message =
      err instanceof DOMException && err.name === "NotAllowedError"
        ? "Permissão de acesso à pasta perdida."
        : err instanceof Error
          ? err.message
          : "Falha ao sincronizar.";
    if (active?.handle === handle) setSyncState({ status: "error", folder: handle.name, message, lastSync });
  } finally {
    running = false;
    if (rerun) {
      rerun = false;
      void syncNow();
    }
  }
}

export async function startFolderSync(handle: SyncFolderHandle) {
  stopFolderSync();

  let timer: number | undefined;
  const schedule = () => {
    window.clearTimeout(timer);
    timer = window.setTimeout(() => void syncNow(), CHANGE_DELAY_MS);
  };
  const onVisible = () => document.visibilityState === "visible" && void syncNow();

  // Local edits (in any tab) push soon after; the folder is re-read when
  // the app regains focus and periodically for changes from other devices.
  Dexie.on("storagemutated", schedule);
  document.addEventListener("visibilitychange", onVisible);
  window.addEventListener("focus", onVisible);
  const poll = window.setInterval(() => void syncNow(), POLL_MS);

  active = {
    handle,
    stop: () => {
      window.clearTimeout(timer);
      window.clearInterval(poll);
      Dexie.on.storagemutated.unsubscribe(schedule);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("focus", onVisible);
    },
  };
  await syncNow();
}

export function stopFolderSync() {
  active?.stop();
  active = null;
}

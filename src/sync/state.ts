import { useSyncExternalStore } from "react";
import { db } from "../db/db";

/**
 * Optional sync with a folder on disk (File System Access API). The
 * folder can live in Dropbox, iCloud Drive, Syncthing, etc. to carry the
 * journal across devices. Chromium-based browsers only.
 */

export type SyncState =
  | { status: "unsupported" }
  | { status: "off" }
  | { status: "needs-permission"; folder: string }
  | { status: "syncing" | "idle"; folder: string; lastSync?: number }
  | { status: "error"; folder: string; message: string; lastSync?: number };

// Members of the File System Access API missing from TypeScript's DOM lib.
type PermissionMode = { mode: "readwrite" };
export interface SyncFolderHandle extends FileSystemDirectoryHandle {
  queryPermission(options: PermissionMode): Promise<PermissionState>;
  requestPermission(options: PermissionMode): Promise<PermissionState>;
}
declare global {
  interface Window {
    showDirectoryPicker?: (options?: { id?: string; mode?: "readwrite" }) => Promise<SyncFolderHandle>;
  }
}

const HANDLE_KEY = "syncFolder";
const READWRITE: PermissionMode = { mode: "readwrite" };

let state: SyncState = { status: "off" };
const listeners = new Set<() => void>();

export function setSyncState(next: SyncState) {
  state = next;
  listeners.forEach((l) => l());
}

export function getSyncState(): SyncState {
  return state;
}

export function useSyncState(): SyncState {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => state,
  );
}

export const syncSupported = () => typeof window.showDirectoryPicker === "function";

async function storedHandle(): Promise<SyncFolderHandle | undefined> {
  return (await db.settings.get(HANDLE_KEY))?.value as SyncFolderHandle | undefined;
}

async function start(handle: SyncFolderHandle) {
  const { startFolderSync } = await import("./folderSync");
  await startFolderSync(handle);
}

/** Resumes sync on startup when a folder was connected before. */
export async function initSync() {
  if (!syncSupported()) return setSyncState({ status: "unsupported" });
  const handle = await storedHandle();
  if (!handle) return setSyncState({ status: "off" });
  if ((await handle.queryPermission(READWRITE)) === "granted") await start(handle);
  else setSyncState({ status: "needs-permission", folder: handle.name });
}

/** Asks the user for a folder and starts syncing with it. */
export async function connectFolder() {
  let handle: SyncFolderHandle;
  try {
    handle = await window.showDirectoryPicker!({ id: "journal", mode: "readwrite" });
  } catch {
    return; // Picker dismissed.
  }
  await db.settings.put({ key: HANDLE_KEY, value: handle });
  await start(handle);
}

/** Browsers may drop the grant between visits; this must run from a click. */
export async function reconnectFolder() {
  const handle = await storedHandle();
  if (!handle) return setSyncState({ status: "off" });
  if ((await handle.requestPermission(READWRITE)) === "granted") await start(handle);
}

export async function disconnectFolder() {
  const { stopFolderSync } = await import("./folderSync");
  stopFolderSync();
  await db.settings.delete(HANDLE_KEY);
  setSyncState({ status: "off" });
}

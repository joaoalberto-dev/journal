import { formatTime } from "../../lib/date";
import {
  connectFolder,
  disconnectFolder,
  reconnectFolder,
  useSyncState,
} from "../../sync/state";

export function SyncControls() {
  const state = useSyncState();

  if (state.status === "unsupported") {
    return (
      <p className="sync-note">
        Syncing with a folder on your computer is available in Chrome and Edge.
      </p>
    );
  }

  if (state.status === "off") {
    return (
      <div className="sync">
        <p>
          Sync with a folder on your computer (for example, in Dropbox or iCloud Drive) to keep a
          copy outside the browser and use the journal on other devices.
        </p>
        <button type="button" className="text-button" onClick={connectFolder}>
          Choose a folder to sync
        </button>
      </div>
    );
  }

  if (state.status === "needs-permission") {
    return (
      <div className="sync">
        <p>
          Sync with <strong>{state.folder}</strong> is paused: the browser is asking for permission
          again.
        </p>
        <div className="backup-actions">
          <button type="button" className="text-button" onClick={reconnectFolder}>
            Allow access
          </button>
          <button type="button" className="text-button" onClick={disconnectFolder}>
            Disconnect
          </button>
        </div>
      </div>
    );
  }

  const detail =
    state.status === "syncing"
      ? "syncing…"
      : state.status === "error"
        ? state.message
        : state.lastSync
          ? `synced at ${formatTime(state.lastSync)}`
          : "";

  return (
    <div className="sync" data-status={state.status}>
      <p role="status">
        Sync folder: <strong>{state.folder}</strong>
        {detail && <> · {detail}</>}
      </p>
      <div className="backup-actions">
        {state.status === "error" && (
          <button type="button" className="text-button" onClick={reconnectFolder}>
            Try again
          </button>
        )}
        <button type="button" className="text-button" onClick={disconnectFolder}>
          Disconnect
        </button>
      </div>
    </div>
  );
}

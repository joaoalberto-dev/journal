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
        A sincronização com uma pasta do computador está disponível no Chrome e no Edge.
      </p>
    );
  }

  if (state.status === "off") {
    return (
      <div className="sync">
        <p>
          Sincronize com uma pasta do computador (por exemplo, no Dropbox ou iCloud Drive) para
          manter uma cópia fora do navegador e usar o diário em outros dispositivos.
        </p>
        <button type="button" className="text-button" onClick={connectFolder}>
          Escolher pasta para sincronizar
        </button>
      </div>
    );
  }

  if (state.status === "needs-permission") {
    return (
      <div className="sync">
        <p>
          Sincronização com <strong>{state.folder}</strong> pausada: o navegador pede permissão de
          novo.
        </p>
        <div className="backup-actions">
          <button type="button" className="text-button" onClick={reconnectFolder}>
            Permitir acesso
          </button>
          <button type="button" className="text-button" onClick={disconnectFolder}>
            Desconectar
          </button>
        </div>
      </div>
    );
  }

  const detail =
    state.status === "syncing"
      ? "sincronizando…"
      : state.status === "error"
        ? state.message
        : state.lastSync
          ? `sincronizado às ${formatTime(state.lastSync)}`
          : "";

  return (
    <div className="sync" data-status={state.status}>
      <p role="status">
        Pasta de sincronização: <strong>{state.folder}</strong>
        {detail && <> · {detail}</>}
      </p>
      <div className="backup-actions">
        {state.status === "error" && (
          <button type="button" className="text-button" onClick={reconnectFolder}>
            Tentar de novo
          </button>
        )}
        <button type="button" className="text-button" onClick={disconnectFolder}>
          Desconectar
        </button>
      </div>
    </div>
  );
}

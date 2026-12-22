import { useRef, useState } from "react";
import { SyncControls } from "./SyncControls";

export function BackupControls() {
  const fileRef = useRef<HTMLInputElement>(null);
  const [status, setStatus] = useState<string | null>(null);

  // Loaded on demand: the backup module pulls in a headless editor.
  const onExport = async () => {
    const { exportBackup } = await import("../../db/backup");
    await exportBackup();
  };

  const onImport = async (file: File | undefined) => {
    if (!file) return;
    try {
      const { importBackup } = await import("../../db/backup");
      const count = await importBackup(file);
      setStatus(count === 1 ? "1 bloco importado." : `${count} blocos importados.`);
    } catch (err) {
      setStatus(err instanceof Error ? err.message : "Não foi possível importar o arquivo.");
    } finally {
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  return (
    <footer className="backup">
      <SyncControls />
      <p>Os registros ficam guardados neste navegador. Faça backups de vez em quando.</p>
      <div className="backup-actions">
        <button type="button" className="text-button" onClick={onExport}>
          Exportar backup
        </button>
        <button type="button" className="text-button" onClick={() => fileRef.current?.click()}>
          Importar backup
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          hidden
          onChange={(e) => onImport(e.target.files?.[0])}
        />
      </div>
      {status && <p role="status">{status}</p>}
    </footer>
  );
}

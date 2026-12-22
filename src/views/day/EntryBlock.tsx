import { useCallback, useEffect, useRef } from "react";
import { deleteEntry, saveEntry, type EntryPayload } from "../../db/entries";
import { Editor } from "../../editor/Editor";
import { isEmptyDocument } from "../../lib/blockText";
import { formatTime, type DayKey } from "../../lib/date";

interface EntryBlockProps {
  id: string;
  date: DayKey;
  createdAt: number;
  initialContent?: unknown[];
  /** Whether the entry already exists in storage. */
  persisted: boolean;
  autoFocus?: boolean;
  /** Whether a delete control should be offered. */
  deletable: boolean;
  /** Called after the user removes the block. */
  onRemoved?: (id: string) => void;
}

/**
 * One insertion block of a day. New blocks live only in memory until
 * they get their first content, so empty blocks never reach storage.
 */
export function EntryBlock({
  id,
  date,
  createdAt,
  initialContent,
  persisted,
  autoFocus,
  deletable,
  onRemoved,
}: EntryBlockProps) {
  const stored = useRef(persisted);
  const empty = useRef(!initialContent || isEmptyDocument(initialContent));
  const removed = useRef(false);
  // A draft's time is when writing starts, not when it was opened.
  const createdAtRef = useRef(createdAt);

  const onSave = useCallback(
    (payload: EntryPayload) => {
      if (removed.current) return;
      empty.current = isEmptyDocument(payload.content);
      if (!stored.current && empty.current) return;
      if (!stored.current) createdAtRef.current = Date.now();
      stored.current = true;
      void saveEntry(id, date, createdAtRef.current, payload);
    },
    [id, date],
  );

  // A block cleared out and left behind is discarded. Deferred so the
  // editor's own final flush (also on unmount) is accounted for first.
  useEffect(
    () => () => {
      window.setTimeout(() => {
        if (stored.current && empty.current && !removed.current) void deleteEntry(id);
      });
    },
    [id],
  );

  const remove = () => {
    if (empty.current || window.confirm("Excluir este bloco? Esta ação não pode ser desfeita.")) {
      removed.current = true;
      if (stored.current) void deleteEntry(id);
      onRemoved?.(id);
    }
  };

  return (
    <article className="entry-block">
      <header className="entry-block-meta">
        {persisted ? (
          <time dateTime={new Date(createdAt).toISOString()}>{formatTime(createdAt)}</time>
        ) : (
          <span>Novo bloco</span>
        )}
        {deletable && (
          <button type="button" className="text-button entry-block-delete" onClick={remove}>
            Excluir
          </button>
        )}
      </header>
      <Editor initialContent={initialContent} autoFocus={autoFocus} onSave={onSave} />
    </article>
  );
}

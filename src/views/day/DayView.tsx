import { useEffect, useMemo, useState } from "react";
import { Navigate, useNavigate, useParams } from "react-router";
import { useDayEntries, useDaysWithEntries } from "../../db/entries";
import { isDayKey, todayKey, type DayKey } from "../../lib/date";
import { DayNav } from "./DayNav";
import { EntryBlock } from "./EntryBlock";
import "./day.css";

interface Draft {
  id: string;
  createdAt: number;
  autoFocus: boolean;
}

const newDraft = (autoFocus: boolean): Draft => ({
  id: crypto.randomUUID(),
  createdAt: Date.now(),
  autoFocus,
});

export function DayView() {
  const { date } = useParams();
  if (!isDayKey(date)) return <Navigate to={`/dia/${todayKey()}`} replace />;
  // Remount per day so drafts and editors never leak between days.
  return <Day key={date} date={date} />;
}

function Day({ date }: { date: DayKey }) {
  const entries = useDayEntries(date);
  const days = useDaysWithEntries();
  const navigate = useNavigate();
  const [draft, setDraft] = useState<Draft | null>(null);

  // An empty day always offers a block to start writing in.
  useEffect(() => {
    if (entries && entries.length === 0 && !draft) setDraft(newDraft(date === todayKey()));
  }, [entries, draft, date]);

  const blocks = useMemo(() => {
    if (!entries) return [];
    const list = entries.map((e) => ({
      id: e.id,
      createdAt: e.createdAt,
      content: e.content as unknown[] | undefined,
      persisted: true,
      autoFocus: false,
    }));
    if (draft && !entries.some((e) => e.id === draft.id)) {
      list.push({ ...draft, content: undefined, persisted: false });
    } else if (draft) {
      // Keep focus on the block that was a draft a moment ago.
      const item = list.find((b) => b.id === draft.id);
      if (item) item.autoFocus = draft.autoFocus;
    }
    return list;
  }, [entries, draft]);

  const draftPending = draft !== null && !entries?.some((e) => e.id === draft.id);

  return (
    <main className="page day">
      <DayNav date={date} days={days ?? []} onNavigate={(d) => navigate(`/dia/${d}`)} />

      {entries === undefined ? null : (
        <div className="entry-list">
          {blocks.map((b) => (
            <EntryBlock
              key={b.id}
              id={b.id}
              date={date}
              createdAt={b.createdAt}
              initialContent={b.content}
              persisted={b.persisted}
              autoFocus={b.autoFocus}
              deletable={b.persisted || blocks.length > 1}
              onRemoved={(id) => draft?.id === id && setDraft(null)}
            />
          ))}
        </div>
      )}

      {entries !== undefined && !draftPending && (
        <button type="button" className="add-block" onClick={() => setDraft(newDraft(true))}>
          <span aria-hidden="true">+</span> Novo bloco
        </button>
      )}
    </main>
  );
}

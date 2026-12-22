import { useCallback, useMemo, useState } from "react";
import { Navigate, useNavigate, useParams } from "react-router";
import { useDayEntries, useDaysWithEntries } from "../../db/entries";
import { formatLong, isDayKey, todayKey, type DayKey } from "../../lib/date";
import { useDocumentTitle } from "../../lib/useDocumentTitle";
import { DayNav } from "./DayNav";
import { EntryBlock } from "./EntryBlock";
import { useDayShortcuts } from "./useDayShortcuts";
import "./day.css";

interface Draft {
  id: string;
  createdAt: number;
  autoFocus: boolean;
  /** Explicitly asked for with "Novo bloco" (otherwise only shown on empty days). */
  requested: boolean;
}

const newDraft = (autoFocus: boolean, requested = false): Draft => ({
  id: crypto.randomUUID(),
  createdAt: Date.now(),
  autoFocus,
  requested,
});

export function DayView() {
  const { date } = useParams();
  const days = useDaysWithEntries() ?? NO_DAYS;
  const navigate = useNavigate();
  const goTo = useCallback((d: DayKey) => navigate(`/dia/${d}`), [navigate]);
  // Lives outside the per-day subtree so it survives day changes.
  useDayShortcuts(isDayKey(date) ? date : undefined, days, goTo);

  if (!isDayKey(date)) return <Navigate to={`/dia/${todayKey()}`} replace />;
  // Remount per day so drafts and editors never leak between days.
  return <Day key={date} date={date} days={days} onNavigate={goTo} />;
}

const NO_DAYS: DayKey[] = [];

interface DayProps {
  date: DayKey;
  days: DayKey[];
  onNavigate: (date: DayKey) => void;
}

function Day({ date, days, onNavigate }: DayProps) {
  const entries = useDayEntries(date);
  useDocumentTitle(formatLong(date));
  // There is always a draft ready; it is shown on empty days or on request.
  const [draft, setDraft] = useState<Draft>(() => newDraft(date === todayKey()));
  const draftSaved = entries?.some((e) => e.id === draft.id) ?? false;
  const draftVisible = entries !== undefined && !draftSaved && (draft.requested || entries.length === 0);

  const blocks = useMemo(() => {
    if (!entries) return [];
    const list = entries.map((e) => ({
      id: e.id,
      createdAt: e.createdAt,
      content: e.content as unknown[] | undefined,
      persisted: true,
      autoFocus: false,
    }));
    if (draftVisible) {
      list.push({ ...draft, content: undefined, persisted: false });
    } else {
      // Keep focus on the block that was a draft a moment ago.
      const item = list.find((b) => b.id === draft.id);
      if (item) item.autoFocus = draft.autoFocus;
    }
    return list;
  }, [entries, draft, draftVisible]);

  return (
    <main className="page day">
      <DayNav date={date} days={days} onNavigate={onNavigate} />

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
              onRemoved={(id) => draft.id === id && setDraft(newDraft(false))}
            />
          ))}
        </div>
      )}

      {entries !== undefined && !draftVisible && (
        <button type="button" className="add-block" onClick={() => setDraft(newDraft(true, true))}>
          <span aria-hidden="true">+</span> Novo bloco
        </button>
      )}
    </main>
  );
}

import { useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router";
import type { Entry } from "../../db/db";
import { useAllEntries } from "../../db/entries";
import { formatMonthYear, todayKey, type DayKey } from "../../lib/date";
import { matches, parseQuery } from "../../lib/search";
import { useDocumentTitle } from "../../lib/useDocumentTitle";
import { BackupControls } from "./BackupControls";
import { DaySection } from "./DaySection";
import { MonthCalendar } from "./MonthCalendar";
import "./all.css";

const PAGE_SIZE = 20;

interface DayGroup {
  date: DayKey;
  entries: Entry[];
}

function groupByDay(entries: Entry[]): DayGroup[] {
  const groups: DayGroup[] = [];
  for (const entry of entries) {
    const last = groups[groups.length - 1];
    if (last?.date === entry.date) last.entries.push(entry);
    else groups.push({ date: entry.date, entries: [entry] });
  }
  return groups;
}

export function AllView() {
  const entries = useAllEntries();
  useDocumentTitle("Todos os registros");
  const [params, setParams] = useSearchParams();
  // The input owns the query; the URL mirrors it so searches survive reloads.
  const [query, setQuery] = useState(() => params.get("q") ?? "");
  const deferredQuery = useDeferredValue(query);
  const terms = useMemo(() => parseQuery(deferredQuery), [deferredQuery]);
  const searching = terms.length > 0;
  // Pagination restarts whenever the query changes.
  const [page, setPage] = useState({ query: deferredQuery, limit: PAGE_SIZE });
  const limit = page.query === deferredQuery ? page.limit : PAGE_SIZE;
  const sentinel = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  // Blocks left empty (e.g. cleared but not yet discarded) are not shown.
  const visible = useMemo(
    () => (entries ?? []).filter((e) => e.text.trim() || e.html.includes("<img")),
    [entries],
  );
  const written = useMemo(() => new Set(visible.map((e) => e.date)), [visible]);
  const groups = useMemo(
    () => groupByDay(searching ? visible.filter((e) => matches(e.text, terms)) : visible),
    [visible, terms, searching],
  );

  const totalEntries = groups.reduce((n, g) => n + g.entries.length, 0);
  const shown = useMemo(
    () =>
      groups.slice(0, limit).map((group, i, list) => {
        const month = formatMonthYear(group.date);
        const previous = i > 0 ? formatMonthYear(list[i - 1].date) : null;
        return { ...group, month: month !== previous ? month : null };
      }),
    [groups, limit],
  );

  // Render more days as the end of the list comes into view.
  useEffect(() => {
    const el = sentinel.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([e]) => e.isIntersecting && setPage({ query: deferredQuery, limit: limit + PAGE_SIZE }),
      { rootMargin: "800px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [deferredQuery, limit, shown.length, groups.length]);

  useEffect(() => {
    if ((params.get("q") ?? "") === deferredQuery) return;
    const next = new URLSearchParams(params);
    if (deferredQuery) next.set("q", deferredQuery);
    else next.delete("q");
    setParams(next, { replace: true });
  }, [deferredQuery, params, setParams]);

  // "/" focuses the search field.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (e.key === "/" && !t.isContentEditable && !/^(INPUT|TEXTAREA)$/.test(t.tagName)) {
        e.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);


  return (
    <main className="page all">
      <header className="all-header">
        <h1>Todos os registros</h1>
        <div className="search">
          <svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true">
            <circle cx="11" cy="11" r="6.5" fill="none" stroke="currentColor" strokeWidth="1.5" />
            <path d="m16 16 4.5 4.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
          <input
            ref={searchRef}
            type="search"
            placeholder="Buscar nos registros…"
            aria-label="Buscar nos registros"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => e.key === "Escape" && setQuery("")}
          />
          <kbd aria-hidden="true">/</kbd>
        </div>
        {entries && (
          <p className="all-summary">
            {searching
              ? totalEntries === 0
                ? "Nenhum resultado."
                : `${totalEntries} ${totalEntries === 1 ? "bloco" : "blocos"} em ${groups.length} ${groups.length === 1 ? "dia" : "dias"}`
              : `${groups.length} ${groups.length === 1 ? "dia" : "dias"} · ${totalEntries} ${totalEntries === 1 ? "bloco" : "blocos"}`}
          </p>
        )}
      </header>

      {entries && !searching && <MonthCalendar written={written} />}

      {entries && groups.length === 0 && !searching && (
        <div className="empty">
          <p>Nenhum registro ainda.</p>
          <Link to={`/dia/${todayKey()}`}>Escrever o primeiro →</Link>
        </div>
      )}

      <div className="timeline">
        {shown.map((group) => (
          <div key={group.date}>
            {group.month && <h2 className="month-heading">{group.month}</h2>}
            <DaySection date={group.date} entries={group.entries} terms={terms} />
          </div>
        ))}
      </div>

      {shown.length < groups.length && <div ref={sentinel} className="sentinel" />}

      {entries && <BackupControls />}
    </main>
  );
}

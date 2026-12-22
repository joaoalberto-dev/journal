import { memo } from "react";
import { Link } from "react-router";
import type { Entry } from "../../db/db";
import { formatDayMonth, formatTime, formatWeekday, relativeLabel, type DayKey } from "../../lib/date";
import { snippet } from "../../lib/search";

interface DaySectionProps {
  date: DayKey;
  entries: Entry[];
  terms: string[];
}

export const DaySection = memo(function DaySection({ date, entries, terms }: DaySectionProps) {
  const searching = terms.length > 0;
  const relative = relativeLabel(date);

  return (
    <section className="day-section" aria-labelledby={`day-${date}`}>
      <h3 id={`day-${date}`} className="day-section-title">
        <Link to={`/day/${date}`}>
          <span className="day-section-date">{formatDayMonth(date)}</span>
          <span className="day-section-weekday">{relative ?? formatWeekday(date)}</span>
        </Link>
      </h3>

      {entries.map((entry) => (
        <article key={entry.id} className="day-section-entry">
          <time className="day-section-time" dateTime={new Date(entry.createdAt).toISOString()}>
            {formatTime(entry.createdAt)}
          </time>
          {searching ? (
            <Link to={`/day/${date}`} className="snippet">
              {snippet(entry.text, terms).map((seg, i) =>
                seg.hit ? <mark key={i}>{seg.text}</mark> : <span key={i}>{seg.text}</span>,
              )}
            </Link>
          ) : (
            // HTML is produced by the editor from the user's own document.
            <div className="prose" dangerouslySetInnerHTML={{ __html: entry.html }} />
          )}
        </article>
      ))}
    </section>
  );
});

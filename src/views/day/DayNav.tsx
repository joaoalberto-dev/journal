import { useRef } from "react";
import { Link } from "react-router";
import {
  addDays,
  formatDayMonth,
  formatLong,
  relativeLabel,
  todayKey,
  type DayKey,
} from "../../lib/date";

interface DayNavProps {
  date: DayKey;
  /** Sorted days that have entries, used to jump between written days. */
  days: DayKey[];
  onNavigate: (date: DayKey) => void;
}

export function DayNav({ date, days, onNavigate }: DayNavProps) {
  const pickerRef = useRef<HTMLInputElement>(null);
  const today = todayKey();
  const relative = relativeLabel(date);
  const prevWritten = days.findLast((d) => d < date);
  const nextWritten = days.find((d) => d > date);

  const openPicker = () => {
    const input = pickerRef.current;
    if (!input) return;
    try {
      input.showPicker();
    } catch {
      input.focus();
    }
  };

  return (
    <header className="day-header">
      <div className="day-stepper">
        <Link
          className="step-button"
          to={`/day/${addDays(date, -1)}`}
          aria-label="Previous day"
          title="Previous day (←)"
        >
          ‹
        </Link>

        <div className="day-title">
          <p className="day-eyebrow">{relative ?? "\u00a0"}</p>
          <h1>
            <button type="button" className="day-title-button" onClick={openPicker} title="Pick a date">
              {formatLong(date)}
            </button>
          </h1>
          <input
            ref={pickerRef}
            type="date"
            className="visually-hidden"
            tabIndex={-1}
            aria-label="Go to date"
            value={date}
            onChange={(e) => e.target.value && onNavigate(e.target.value)}
          />
        </div>

        <Link
          className="step-button"
          to={`/day/${addDays(date, 1)}`}
          aria-label="Next day"
          title="Next day (→)"
        >
          ›
        </Link>
      </div>

      <div className="day-jumps">
        {prevWritten ? (
          <Link to={`/day/${prevWritten}`} title="Previous entry (Shift + ←)">
            ← {formatDayMonth(prevWritten)}
          </Link>
        ) : (
          <span />
        )}
        {date !== today && <Link to={`/day/${today}`}>Today</Link>}
        {nextWritten ? (
          <Link to={`/day/${nextWritten}`} title="Next entry (Shift + →)">
            {formatDayMonth(nextWritten)} →
          </Link>
        ) : (
          <span />
        )}
      </div>
    </header>
  );
}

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
          to={`/dia/${addDays(date, -1)}`}
          aria-label="Dia anterior"
          title="Dia anterior (←)"
        >
          ‹
        </Link>

        <div className="day-title">
          <p className="day-eyebrow">{relative ?? "\u00a0"}</p>
          <h1>
            <button type="button" className="day-title-button" onClick={openPicker} title="Escolher data">
              {formatLong(date)}
            </button>
          </h1>
          <input
            ref={pickerRef}
            type="date"
            className="visually-hidden"
            tabIndex={-1}
            aria-label="Ir para a data"
            value={date}
            onChange={(e) => e.target.value && onNavigate(e.target.value)}
          />
        </div>

        <Link
          className="step-button"
          to={`/dia/${addDays(date, 1)}`}
          aria-label="Próximo dia"
          title="Próximo dia (→)"
        >
          ›
        </Link>
      </div>

      <div className="day-jumps">
        {prevWritten ? (
          <Link to={`/dia/${prevWritten}`} title="Registro anterior (Shift + ←)">
            ← {formatDayMonth(prevWritten)}
          </Link>
        ) : (
          <span />
        )}
        {date !== today && <Link to={`/dia/${today}`}>Hoje</Link>}
        {nextWritten ? (
          <Link to={`/dia/${nextWritten}`} title="Próximo registro (Shift + →)">
            {formatDayMonth(nextWritten)} →
          </Link>
        ) : (
          <span />
        )}
      </div>
    </header>
  );
}

import { useEffect, useRef } from "react";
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

function isTyping(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName);
}

export function DayNav({ date, days, onNavigate }: DayNavProps) {
  const pickerRef = useRef<HTMLInputElement>(null);
  const today = todayKey();
  const relative = relativeLabel(date);
  const prevWritten = [...days].reverse().find((d) => d < date);
  const nextWritten = days.find((d) => d > date);

  // ← / → move one day; Shift jumps to the nearest written day; T is today.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // Esc leaves the editor so the arrow keys navigate again.
      if (e.key === "Escape" && !e.defaultPrevented && e.target instanceof HTMLElement && e.target.isContentEditable) {
        e.target.blur();
        return;
      }
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey || isTyping(e.target)) return;
      let target: DayKey | undefined;
      if (e.key === "ArrowLeft") target = e.shiftKey ? prevWritten : addDays(date, -1);
      else if (e.key === "ArrowRight") target = e.shiftKey ? nextWritten : addDays(date, 1);
      else if (e.key.toLowerCase() === "t" && !e.shiftKey) target = today;
      if (target && target !== date) {
        e.preventDefault();
        onNavigate(target);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [date, prevWritten, nextWritten, today, onNavigate]);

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

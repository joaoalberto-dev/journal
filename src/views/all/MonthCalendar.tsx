import { useState } from "react";
import { Link } from "react-router";
import {
  addMonths,
  formatLong,
  formatMonthYear,
  monthGrid,
  monthOf,
  todayKey,
  type DayKey,
} from "../../lib/date";
import "./calendar.css";

const WEEKDAYS = ["D", "S", "T", "Q", "Q", "S", "S"];

interface MonthCalendarProps {
  /** Days that have at least one entry. */
  written: Set<DayKey>;
}

/** Month at a glance: written days are marked and every day links to its page. */
export function MonthCalendar({ written }: MonthCalendarProps) {
  const today = todayKey();
  const [month, setMonth] = useState(() => monthOf(today));
  const weeks = monthGrid(month);
  const writtenThisMonth = weeks.flat().filter((d) => d && written.has(d)).length;
  const isCurrentMonth = month === monthOf(today);

  return (
    <section className="calendar" aria-label="Calendário">
      <header className="calendar-header">
        <button
          type="button"
          className="icon-button"
          onClick={() => setMonth(addMonths(month, -1))}
          aria-label="Mês anterior"
        >
          ‹
        </button>
        <div className="calendar-title">
          <h2>{formatMonthYear(month)}</h2>
          <p>
            {writtenThisMonth === 0
              ? "Nenhum dia escrito"
              : `${writtenThisMonth} ${writtenThisMonth === 1 ? "dia escrito" : "dias escritos"}`}
            {!isCurrentMonth && (
              <>
                {" · "}
                <button type="button" className="link-button" onClick={() => setMonth(monthOf(today))}>
                  mês atual
                </button>
              </>
            )}
          </p>
        </div>
        <button
          type="button"
          className="icon-button"
          onClick={() => setMonth(addMonths(month, 1))}
          aria-label="Próximo mês"
        >
          ›
        </button>
      </header>

      <table className="calendar-grid">
        <thead>
          <tr>
            {WEEKDAYS.map((d, i) => (
              <th key={i} scope="col" aria-hidden="true">
                {d}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {weeks.map((week, i) => (
            <tr key={i}>
              {week.map((day, j) => (
                <td key={j}>
                  {day && (
                    <Link
                      to={`/dia/${day}`}
                      className="calendar-day"
                      data-written={written.has(day) || undefined}
                      data-today={day === today || undefined}
                      data-future={day > today || undefined}
                      aria-label={`${formatLong(day)}${written.has(day) ? ", com registro" : ""}`}
                    >
                      {Number(day.slice(8))}
                    </Link>
                  )}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

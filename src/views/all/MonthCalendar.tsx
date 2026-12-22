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

const WEEKDAYS = ["S", "M", "T", "W", "T", "F", "S"];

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
    <section className="calendar" aria-label="Calendar">
      <header className="calendar-header">
        <button
          type="button"
          className="icon-button"
          onClick={() => setMonth(addMonths(month, -1))}
          aria-label="Previous month"
        >
          ‹
        </button>
        <div className="calendar-title">
          <h2>{formatMonthYear(month)}</h2>
          <p>
            {writtenThisMonth === 0
              ? "No days written"
              : `${writtenThisMonth} ${writtenThisMonth === 1 ? "day" : "days"} written`}
            {!isCurrentMonth && (
              <>
                {" · "}
                <button type="button" className="link-button" onClick={() => setMonth(monthOf(today))}>
                  this month
                </button>
              </>
            )}
          </p>
        </div>
        <button
          type="button"
          className="icon-button"
          onClick={() => setMonth(addMonths(month, 1))}
          aria-label="Next month"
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
                      to={`/day/${day}`}
                      className="calendar-day"
                      data-written={written.has(day) || undefined}
                      data-today={day === today || undefined}
                      data-future={day > today || undefined}
                      aria-label={`${formatLong(day)}${written.has(day) ? ", has entries" : ""}`}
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

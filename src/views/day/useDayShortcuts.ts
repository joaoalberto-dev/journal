import { useEffect, useLayoutEffect, useRef } from "react";
import { addDays, todayKey, type DayKey } from "../../lib/date";

function isTyping(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName);
}

/**
 * Keyboard navigation between days:
 * ← / → one day, Shift + ← / → nearest written day, T today,
 * Esc leaves the editor so the arrows apply.
 *
 * The listener is registered once and reads the latest state from a ref
 * that is advanced on every navigation, so quick repeated presses are
 * never lost while the next day renders.
 */
export function useDayShortcuts(
  date: DayKey | undefined,
  days: DayKey[],
  navigate: (date: DayKey) => void,
) {
  const latest = useRef({ date, days, navigate });
  useLayoutEffect(() => {
    latest.current = { date, days, navigate };
  }, [date, days, navigate]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !e.defaultPrevented && e.target instanceof HTMLElement && e.target.isContentEditable) {
        e.target.blur();
        return;
      }
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey || isTyping(e.target)) return;

      const { date: current, days: written, navigate: go } = latest.current;
      if (!current) return;
      let target: DayKey | undefined;
      if (e.key === "ArrowLeft") {
        target = e.shiftKey ? written.findLast((d) => d < current) : addDays(current, -1);
      } else if (e.key === "ArrowRight") {
        target = e.shiftKey ? written.find((d) => d > current) : addDays(current, 1);
      } else if (e.key.toLowerCase() === "t" && !e.shiftKey) {
        target = todayKey();
      }
      if (target && target !== current) {
        e.preventDefault();
        latest.current = { ...latest.current, date: target };
        go(target);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
}

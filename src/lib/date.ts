/**
 * Day keys are local-calendar dates in ISO form (YYYY-MM-DD).
 * They sort lexicographically and never depend on UTC offsets.
 */
export type DayKey = string;

const DAY_KEY_RE = /^\d{4}-\d{2}-\d{2}$/;

const pad = (n: number) => String(n).padStart(2, "0");

export function toDayKey(date: Date): DayKey {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function todayKey(): DayKey {
  return toDayKey(new Date());
}

export function isDayKey(value: string | undefined): value is DayKey {
  if (!value || !DAY_KEY_RE.test(value)) return false;
  return toDayKey(fromDayKey(value)) === value;
}

/** Parses a key as local midday, which is safe across DST transitions. */
export function fromDayKey(key: DayKey): Date {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, m - 1, d, 12);
}

export function addDays(key: DayKey, amount: number): DayKey {
  const date = fromDayKey(key);
  date.setDate(date.getDate() + amount);
  return toDayKey(date);
}

const LOCALE = "pt-BR";

const longFormatter = new Intl.DateTimeFormat(LOCALE, {
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
});
const weekdayFormatter = new Intl.DateTimeFormat(LOCALE, { weekday: "long" });
const dayMonthFormatter = new Intl.DateTimeFormat(LOCALE, {
  day: "numeric",
  month: "long",
});
const monthYearFormatter = new Intl.DateTimeFormat(LOCALE, {
  month: "long",
  year: "numeric",
});
const timeFormatter = new Intl.DateTimeFormat(LOCALE, {
  hour: "2-digit",
  minute: "2-digit",
});

const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export const formatLong = (key: DayKey) => capitalize(longFormatter.format(fromDayKey(key)));
export const formatWeekday = (key: DayKey) => capitalize(weekdayFormatter.format(fromDayKey(key)));
export const formatDayMonth = (key: DayKey) => dayMonthFormatter.format(fromDayKey(key));
export const formatMonthYear = (key: DayKey) => capitalize(monthYearFormatter.format(fromDayKey(key)));
export const formatTime = (timestamp: number) => timeFormatter.format(new Date(timestamp));

/** A human label relative to today: "Hoje", "Ontem", "Amanhã" or null. */
export function relativeLabel(key: DayKey): string | null {
  const today = todayKey();
  if (key === today) return "Hoje";
  if (key === addDays(today, -1)) return "Ontem";
  if (key === addDays(today, 1)) return "Amanhã";
  return null;
}

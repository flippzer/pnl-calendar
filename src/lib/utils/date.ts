import {
  startOfDay,
  endOfDay,
  startOfWeek,
  endOfWeek,
  startOfMonth,
  endOfMonth,
  eachDayOfInterval,
  format,
} from "date-fns";
import { toZonedTime, fromZonedTime } from "date-fns-tz";

/** Get start and end of day in the given timezone */
export function getDayBoundary(
  date: Date,
  timezone: string
): { start: Date; end: Date } {
  const zonedDate = toZonedTime(date, timezone);
  const start = fromZonedTime(startOfDay(zonedDate), timezone);
  const end = fromZonedTime(endOfDay(zonedDate), timezone);
  return { start, end };
}

/** Get start (Monday) and end (Sunday) of week in the given timezone */
export function getWeekBoundary(
  date: Date,
  timezone: string
): { start: Date; end: Date } {
  const zonedDate = toZonedTime(date, timezone);
  const start = fromZonedTime(
    startOfWeek(zonedDate, { weekStartsOn: 1 }),
    timezone
  );
  const end = fromZonedTime(
    endOfWeek(zonedDate, { weekStartsOn: 1 }),
    timezone
  );
  return { start, end };
}

/** Get first and last day of month in the given timezone */
export function getMonthBoundary(
  date: Date,
  timezone: string
): { start: Date; end: Date } {
  const zonedDate = toZonedTime(date, timezone);
  const start = fromZonedTime(startOfMonth(zonedDate), timezone);
  const end = fromZonedTime(endOfMonth(zonedDate), timezone);
  return { start, end };
}

/** Get array of all day start dates in a month */
export function getDaysInMonth(
  year: number,
  month: number,
  timezone: string
): Date[] {
  const base = new Date(Date.UTC(year, month - 1, 1));
  const zonedBase = toZonedTime(base, timezone);
  const monthStart = startOfMonth(zonedBase);
  const monthEnd = endOfMonth(zonedBase);
  const days = eachDayOfInterval({ start: monthStart, end: monthEnd });
  return days.map((d) => fromZonedTime(startOfDay(d), timezone));
}

/** Format date for display: "Jan 15, 2026" */
export function formatDateForDisplay(date: Date, timezone: string): string {
  const zonedDate = toZonedTime(date, timezone);
  return format(zonedDate, "MMM d, yyyy");
}

/** Format date as ISO date string: "2026-01-15" */
export function toISODateString(date: Date, timezone: string): string {
  const zonedDate = toZonedTime(date, timezone);
  return format(zonedDate, "yyyy-MM-dd");
}

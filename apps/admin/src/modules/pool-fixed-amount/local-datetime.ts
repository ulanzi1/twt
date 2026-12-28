// Dates on the amount page: the text a `datetime-local` input shows — Story 11b.24 code review, 2026-12-27 (closes `11b.24-B1`).

/**
 * A `Date` N days from `from`, as the LOCAL wall time a `datetime-local` input shows (`YYYY-MM-DDTHH:mm`).
 * ⚠ Built from local date parts, ⛔ not `toISOString()`: that is UTC, and the field reads its text as local time, so in India the
 * text would be 5 h 30 min early.
 */
export function localDatetimeInDays(days: number, from: Date = new Date()): string {
  const d = new Date(from.getTime());
  d.setDate(d.getDate() + days);
  const pad = (n: number): string => String(n).padStart(2, '0');
  return `${String(d.getFullYear())}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

const INDIA = { timeZone: 'Asia/Kolkata' } as const;

/** A date as staff read it, in India time. */
export const indiaDate = (iso: string): string => new Date(iso).toLocaleDateString('en-IN', { ...INDIA, dateStyle: 'medium' });

/** A date and a time, in India time. */
export const indiaDateTime = (iso: string): string => new Date(iso).toLocaleString('en-IN', { ...INDIA, dateStyle: 'medium', timeStyle: 'short' });

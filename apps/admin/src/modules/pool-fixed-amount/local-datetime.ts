// The text a `datetime-local` input shows — Story 11b.24 code review, 2026-12-27 (closes `11b.24-B1`).

/**
 * A `Date` N days from `from`, as the LOCAL wall time a `datetime-local` input shows (`YYYY-MM-DDTHH:mm`).
 * ⚠ Built from local date parts, ⛔ not `toISOString()`: that is UTC, and the field reads its text as local time, so in India the
 * suggestion opened 5 h 30 min early. With the reset after a save, that made a second emergency change in a row refusable: the
 * date put back was earlier than the amount the first change had just put in force.
 */
export function localDatetimeInDays(days: number, from: Date = new Date()): string {
  const d = new Date(from.getTime());
  d.setDate(d.getDate() + days);
  const pad = (n: number): string => String(n).padStart(2, '0');
  return `${String(d.getFullYear())}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

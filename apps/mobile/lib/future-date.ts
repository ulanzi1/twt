// A date the field worker types for a visit — Story 13.3c (Task 6.1; AC8; QC2 (a)).
//
// `DD-MM-YYYY` (Latin or Devanagari digits — `asciiDigits`, ⛔ a digit range of its own here: TR17) → `YYYY-MM-DD` when it is a REAL
// calendar date from `todayIst` to `todayIst + maxDays` (both ends allowed), else `null`. The same separators and real-date check as the
// member's past-date field (`parseDisplayDate` — the shared `displayDateToIso`); only the bound differs. `todayIst` comes from
// `todayInIst(now)` (a fixed +05:30). The SERVER judges the window again by the database's IST day (TR9): a phone a little past midnight
// can be refused there, and the form shows that refusal's own line.

import { displayDateToIso } from './peer-request'

/** How far ahead a visit may be planned (the server's `FIELD_WORKER_VISIT_WINDOW_DAYS`). */
export const VISIT_WINDOW_DAYS = 90

/** `YYYY-MM-DD` + `days` (UTC arithmetic on a calendar date — no clock, no time zone). */
export function addDays(iso: string, days: number): string {
  const d = new Date(`${iso}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() + days)
  return d.toISOString().slice(0, 10)
}

export function parseFutureDisplayDate(input: string, todayIst: string, maxDays: number = VISIT_WINDOW_DAYS): string | null {
  const iso = displayDateToIso(input)
  if (iso === null) return null
  if (iso < todayIst || iso > addDays(todayIst, maxDays)) return null
  return iso
}

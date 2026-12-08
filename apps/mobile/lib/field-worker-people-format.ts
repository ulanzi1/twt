// The people page's formatters — Story 13.3b (Task 3.4; AC10, AC11). Kept out of the screen file (the house convention; the microcopy
// gate flags an inline `toLocaleString('hi…')` in a screen).
//   · `formatJoinedOn` — the day a person pressed Submit, `YYYY-MM-DD` (an IST calendar day from the server): Latin digits in both
//     languages (`hi-IN-u-nu-latn`), the locale's month name, and ⭐ `timeZone: 'UTC'` — a date-only value parsed as UTC midnight and
//     formatted in the DEVICE zone would show the PREVIOUS day on any phone behind UTC (the `console-view.ts` precedent). try/catch: an
//     engine without the locale data falls back to the ISO day.
//   · counts use the existing `formatCount` (`lib/format-count.ts` — Latin digits, en-IN grouping).

export function formatJoinedOn(day: string, locale: string): string {
  const d = new Date(`${day}T00:00:00.000Z`)
  if (Number.isNaN(d.getTime())) return day
  try {
    return d.toLocaleDateString(locale === 'hi' ? 'hi-IN-u-nu-latn' : 'en-IN', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
  } catch {
    return day
  }
}

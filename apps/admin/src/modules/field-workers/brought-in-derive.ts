// Pure derivations for "Members brought in" — Story 13.4 (Task 6.2; AC9). No React, no fetch. The two shares are WHOLE percentages
// rounded DOWN (`Math.floor` — 199 of 200 never reads "100%"), "—" when nothing is there to divide by. The shape is copied from
// `optionSharePct` (`modules/surveys/derive.ts`) — ⛔ a shared helper (one other caller, a different rounding).
// The standing comes from the server, computed on the database clock (I3) — the client ⛔ recomputes it.

import type { FieldWorkerBroughtInStanding } from '@twt/contracts';

import { resolveEn as t } from './i18n-en.js';

/** "—" for a zero divisor, else the whole percentage rounded down, e.g. "99%". */
export function wholeSharePct(count: number, of: number): string {
  if (of <= 0) return '—';
  return `${Math.floor((count * 100) / of)}%`;
}

/** The three standings' screen labels ("Names" — fixed by the story). */
export function standingLabel(standing: FieldWorkerBroughtInStanding): string {
  if (standing === 'meets_all') return t('fw.broughtIn.meetsAll');
  if (standing === 'can_still_meet') return t('fw.broughtIn.canStillMeet');
  return t('fw.broughtIn.canNoLongerMeet');
}

/** `YYYY-MM-DD` (an IST calendar day from the server) → "1 Dec 2026", without moving it across a day boundary. */
export function formatDay(day: string): string {
  const [y, m, d] = day.split('-').map(Number) as [number, number, number];
  return new Intl.DateTimeFormat('en-IN', { timeZone: 'UTC', day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(Date.UTC(y, m - 1, d)));
}

/** The fee cell: paid within 30 days, paid after them (the `-515` Q4 (b) members), or not paid. */
export function feeLine(line: { fee_paid: boolean; fee_paid_on: string | null; fee_within_30_days: boolean }): string {
  if (!line.fee_paid || line.fee_paid_on === null) return t('fw.broughtIn.line.feeNotPaid');
  return t(line.fee_within_30_days ? 'fw.broughtIn.line.feePaidWithin' : 'fw.broughtIn.line.feePaidLate', { date: formatDay(line.fee_paid_on) });
}

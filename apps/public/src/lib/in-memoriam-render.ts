// The PURE render module of the public In Memoriam roll — Story 11b.6 (Task 6; AC4, AC5, AC6). Trustee-ratified
// `2026-12-24-625` (who, which name, what else) and `-626`; the build is `2026-12-24-627` (items 8, 10, 13).
//
// ⭐ DB-free, KMS-free, `t()`-free: it turns the API's wire answer into what the page draws. The page frontmatter supplies
// the words; this module decides only SHAPE — the one quiet line per member, the page links, the empty / past-end /
// outage split. Unit-tested in `tests/in-memoriam-render.test.ts`.
//
// ═══════════════════════════════════════════════════════════════════════════════════════════════
// ⭐ THE INVARIANT THE IN MEMORIAM ROLL EXISTS UNDER: REMEMBRANCE, NOT ANALYTICS
// (Story 11b.6 AC6 — one of the THREE places this block is recorded, alongside
//  `apps/public/src/pages/in-memoriam.astro` and `packages/contracts/public-pages/directory-abuse-rules.yaml`)
// ═══════════════════════════════════════════════════════════════════════════════════════════════
// The roll exists so the Trust remembers its members in public as an institution: one quiet line per member — the
// name, and only the ruled details — newest drive first. ⛔ It is NOT a statistic, NOT a feed, NOT a lookup.
// ⛔ EXPLICITLY PROHIBITED DIRECTIONS — reject these at DESIGN time, ⛔ not at review time:
//   (a) COUNTS of any kind — "N members have died", per district, per month, per year
//   (b) RANKINGS or orderings by anything but the drive's spawn instant
//   (c) SOCIAL ACTIONS — share, like, react, light-a-candle counters
//   (d) POPULARITY METRICS — most-viewed entries, trending names, view counts, analytics beacons
//   (e) LINKS from an entry to the per-claim Sahyog Vivran page (its address is unguessable on purpose, 11b.10)
// ⭐ THE TEST A PROPOSAL MUST PASS: *"Does this serve remembrance, transparency or claim discoverability?"* If the
// honest answer is ENGAGEMENT, COUNTING or SOCIAL PERFORMANCE, the proposal is REJECTED.
// ⛔⛔ AND THE ORDER IS NOT A RANKING: newest drive first, a member-id tie-break — ⛔ never by a count, ⛔ never by name.
// There is ⛔ no sort control and ⛔ no total anywhere in this module's output.
// ═══════════════════════════════════════════════════════════════════════════════════════════════

import { PUBLIC_IN_MEMORIAM_PAGE_HORIZON, type PublicInMemoriamResponse } from '@twt/contracts';
import type { Locale } from '@twt/i18n';

import { pageHref, type PaginationAccepted } from './pagination.js';

export const IN_MEMORIAM_ROUTE = '/in-memoriam';

/** The separator between the details on one line. ⛔ Not copy — punctuation (`-627` item 13). */
export const DETAIL_SEPARATOR = ' · ';

const MONTH_YEAR = /^(\d{4})-(0[1-9]|1[0-2])$/;

/**
 * `YYYY-MM` → the month and year in the page's language — `मार्च 2026` / `March 2026` — by the platform's month names
 * (`Intl`, UTC, so no time zone can move the month). ⛔ No copy key: month names are ⛔ not Trust wording (`-627`
 * item 13). Latin digits (operational data). `null` for anything that is not a `YYYY-MM`.
 *
 * ⚠ THE YEAR IS THE YEAR SUPPLIED (code review round 1, CR1-P6): `Date.UTC(year, …)` maps years 0–99 to 1900–1999,
 * so it is ⛔ used for the year — `setUTCFullYear` sets it exactly. Year 0000 has ⛔ no faithful rendering (the calendar
 * `Intl` writes has no year 0 and would print "1", meaning 1 BC, with no era) ⇒ `null`, left out like any absent detail.
 */
export function formatMonthYear(ym: string, locale: Locale): string | null {
  const m = MONTH_YEAR.exec(ym);
  if (m === null) return null;
  const year = Number(m[1]);
  if (year === 0) return null;
  const date = new Date(Date.UTC(2000, Number(m[2]) - 1, 1));
  date.setUTCFullYear(year);
  return new Intl.DateTimeFormat(locale === 'hi' ? 'hi-IN-u-nu-latn' : 'en-IN', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date);
}

export interface MemorialDetails {
  readonly district?: string | undefined;
  readonly monthYear?: string | undefined;
  readonly workplaceName?: string | undefined;
  readonly designation?: string | undefined;
}

/**
 * The ONE detail line under a name: district · month and year · school / office · designation, in the Panel's order,
 * each LEFT OUT when absent — ⛔ never a placeholder, ⛔ never an empty separator. `null` when nothing is left.
 */
export function memorialDetailLine(d: MemorialDetails): string | null {
  const parts = [d.district, d.monthYear, d.workplaceName, d.designation]
    .map((p) => p?.trim() ?? '')
    .filter((p) => p !== '');
  return parts.length === 0 ? null : parts.join(DETAIL_SEPARATOR);
}

/** One entry, ready for `<MemorialRecord>` — the ruled fields, the month already written out. */
export interface InMemoriamEntryView extends MemorialDetails {
  readonly name: string;
}

export interface InMemoriamView {
  /** The API could not be reached or answered badly ⇒ the outage notice (503), ⛔ never "no names". */
  readonly apiUnavailable: boolean;
  readonly entries: readonly InMemoriamEntryView[];
  /** A page past the first that came back empty AND with nothing behind it ⇒ "nothing on this page" + a link to the first page. */
  readonly pastEnd: boolean;
  /**
   * ⭐ The API says more follows AND the page can carry the visitor there (`hasMore` and a Next link inside the horizon) —
   * code review rounds 2 / 3, CR2-P5 / CR3-P1. The API LEAVES OUT an entry whose name cannot be resolved, so a page can come
   * back with ⛔ no entry and still have a roll behind it. ⛔ Such a page must not say "no names are listed" or "you have
   * reached the end": with `continues` the empty line and the past-end notice are ⛔ not drawn and the Next link carries the
   * visitor on. ⚠ At the horizon there is ⛔ no Next link, so `continues` is false there and the past-end notice stands —
   * ⛔ never a page with neither a statement nor a way forward.
   */
  readonly continues: boolean;
  readonly previousHref: string | null;
  readonly nextHref: string | null;
}

/** The API's answer (or `null` for an outage) → the page's view. ⛔ No count, ⛔ no total, ⛔ no sort key. */
export function buildInMemoriamView(
  paging: PaginationAccepted,
  params: URLSearchParams,
  apiData: PublicInMemoriamResponse | null,
  locale: Locale,
  /**
   * ⭐ CR3-P2: the matrix says whether the NAME may be drawn. A roll whose name is hidden is ⛔ not a roll with a blank list:
   * it is the EMPTY roll — the one answer that discloses nothing — so the API's items and `hasMore` are ⛔ not read.
   */
  nameVisible = true,
): InMemoriamView {
  const data: PublicInMemoriamResponse | null =
    apiData !== null && !nameVisible ? { items: [], hasMore: false } : apiData;
  if (data === null) {
    return { apiUnavailable: true, entries: [], pastEnd: false, continues: false, previousHref: null, nextHref: null };
  }
  const entries = data.items.map((item): InMemoriamEntryView => {
    const monthYear = item.deathMonthYear === undefined ? undefined : (formatMonthYear(item.deathMonthYear, locale) ?? undefined);
    return {
      name: item.name,
      ...(item.district === undefined ? {} : { district: item.district }),
      ...(monthYear === undefined ? {} : { monthYear }),
      ...(item.workplaceName === undefined ? {} : { workplaceName: item.workplaceName }),
      ...(item.designation === undefined ? {} : { designation: item.designation }),
    };
  });
  const canGoForward = data.hasMore && paging.page < PUBLIC_IN_MEMORIAM_PAGE_HORIZON;
  return {
    apiUnavailable: false,
    entries,
    pastEnd: entries.length === 0 && paging.page > 1 && !canGoForward,
    continues: canGoForward,
    previousHref: paging.page > 1 ? pageHref(IN_MEMORIAM_ROUTE, params, paging.page - 1) : null,
    nextHref: canGoForward ? pageHref(IN_MEMORIAM_ROUTE, params, paging.page + 1) : null,
  };
}

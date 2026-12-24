// Story 11b.6 (AC4, AC6; `2026-12-24-627` item 13) — the roll's PURE render module: the one quiet line, the month and
// year in the page's language, and the page links from `hasMore` (⛔ never a total). Every absence has a presence first.

import type { PublicInMemoriamResponse } from '@twt/contracts';
import { describe, expect, it } from 'vitest';

import {
  DETAIL_SEPARATOR,
  IN_MEMORIAM_ROUTE,
  buildInMemoriamView,
  formatMonthYear,
  memorialDetailLine,
} from '../src/lib/in-memoriam-render.js';
import type { PaginationAccepted } from '../src/lib/pagination.js';

const paging = (page: number, limit = 25): PaginationAccepted => ({ ok: true, page, limit, offset: (page - 1) * limit });
const params = (qs = '') => new URLSearchParams(qs);

describe('the month and year — the platform’s month names, ⛔ no copy key, ⛔ never the day', () => {
  it('Hindi and English', () => {
    expect(formatMonthYear('2026-03', 'hi')).toBe('मार्च 2026');
    expect(formatMonthYear('2026-01', 'hi')).toBe('जनवरी 2026');
    expect(formatMonthYear('2026-03', 'en')).toBe('March 2026');
    expect(formatMonthYear('2025-12', 'en')).toBe('December 2025');
  });

  it('a month never moves with the time zone (UTC), and Latin digits in Hindi', () => {
    expect(formatMonthYear('2026-12', 'hi')).toMatch(/2026$/);
    expect(formatMonthYear('2026-12', 'hi')).not.toMatch(/[०-९]/);
  });

  // ⭐ Code review round 1, CR1-P6: `Date.UTC(year, …)` maps years 0–99 to 1900–1999, so an accepted `0099-03` was
  // published as "March 1999" — the renderer CHANGED the data. Every year 0001–9999 is now the year it was given.
  // ⚠ Year 0000 has ⛔ no faithful rendering (the calendar `Intl` writes has no year 0 — it prints "1", meaning 1 BC,
  // with ⛔ no era) ⇒ `null`, and the line leaves the date out like any absent detail.
  it('the year is the year SUPPLIED — ⛔ never shifted into the 1900s (CR1-P6)', () => {
    expect(formatMonthYear('0099-03', 'en')).toBe('March 99');
    expect(formatMonthYear('0099-03', 'hi')).toBe('मार्च 99');
    expect(formatMonthYear('0001-01', 'en')).toBe('January 1');
    expect(formatMonthYear('0100-12', 'en')).toBe('December 100');
    expect(formatMonthYear('1999-03', 'en')).toBe('March 1999');
    expect(formatMonthYear('9999-12', 'en')).toBe('December 9999');
    expect(formatMonthYear('0000-05', 'en')).toBeNull();
  });

  it('anything that is not `YYYY-MM` is `null` — a full date included', () => {
    for (const bad of ['2026-03-14', '2026-13', '2026-00', '2026', '', 'March 2026']) {
      expect(formatMonthYear(bad, 'en'), bad).toBeNull();
    }
  });
});

describe('the ONE detail line — the Panel’s order, absent parts LEFT OUT (`-627` item 13)', () => {
  it('all four, joined by the separator, in order', () => {
    expect(
      memorialDetailLine({ district: 'Jaipur', monthYear: 'मार्च 2026', workplaceName: 'Govt. School', designation: 'अध्यापक' }),
    ).toBe(['Jaipur', 'मार्च 2026', 'Govt. School', 'अध्यापक'].join(DETAIL_SEPARATOR));
    expect(DETAIL_SEPARATOR).toBe(' · ');
  });

  it('⛔ no placeholder and ⛔ no empty separator for a missing part; `null` when nothing is left', () => {
    expect(memorialDetailLine({ district: 'Ajmer', monthYear: 'जनवरी 2026' })).toBe('Ajmer · जनवरी 2026');
    expect(memorialDetailLine({ workplaceName: 'Govt. School' })).toBe('Govt. School');
    expect(memorialDetailLine({ district: '  ', designation: '' })).toBeNull();
    expect(memorialDetailLine({})).toBeNull();
  });
});

describe('the view — entries, past-the-end, the outage, the page links', () => {
  const data = (items: PublicInMemoriamResponse['items'], hasMore = false): PublicInMemoriamResponse => ({ items, hasMore });

  it('maps the wire to entries, writing the month out; ⛔ no count, ⛔ no total, ⛔ no sort key in the view', () => {
    const v = buildInMemoriamView(paging(1), params(), data([{ name: 'राम कुमार शर्मा', district: 'जयपुर', deathMonthYear: '2026-03' }]), 'hi');
    expect(v.entries).toEqual([{ name: 'राम कुमार शर्मा', district: 'जयपुर', monthYear: 'मार्च 2026' }]);
    expect(Object.keys(v).sort()).toEqual(['apiUnavailable', 'continues', 'entries', 'nextHref', 'pastEnd', 'previousHref']);
  });

  it('`hasMore` ⇒ a next link; page 2 ⇒ a previous link (the district filter rides both)', () => {
    const v = buildInMemoriamView(paging(2), params('district=Jaipur&page=2'), data([{ name: 'A' }], true), 'en');
    expect(v.previousHref).toBe(`${IN_MEMORIAM_ROUTE}?district=Jaipur`);
    expect(v.nextHref).toBe(`${IN_MEMORIAM_ROUTE}?district=Jaipur&page=3`);
    const last = buildInMemoriamView(paging(1), params(), data([{ name: 'A' }], false), 'en');
    expect(last.previousHref).toBeNull();
    expect(last.nextHref).toBeNull();
  });

  it('⛔ no next link past the deep-pagination horizon, even with `hasMore`', () => {
    expect(buildInMemoriamView(paging(200), params('page=200'), data([{ name: 'A' }], true), 'en').nextHref).toBeNull();
    expect(buildInMemoriamView(paging(199), params('page=199'), data([{ name: 'A' }], true), 'en').nextHref).not.toBeNull();
  });

  it('page 1 empty is the EMPTY roll; a later page empty is PAST THE END', () => {
    expect(buildInMemoriamView(paging(1), params(), data([]), 'en')).toMatchObject({ pastEnd: false, entries: [] });
    expect(buildInMemoriamView(paging(3), params('page=3'), data([]), 'en')).toMatchObject({ pastEnd: true, entries: [] });
  });

  // ⭐ Code review round 2, CR2-P5 — the API leaves out an entry it cannot name, so a page can be EMPTY with `hasMore: true`.
  it('⭐ an empty page with a roll BEHIND it is neither "empty" nor "past the end" — it continues; with nothing behind it, the same page IS', () => {
    // PRESENCE: nothing behind it ⇒ the two existing states.
    expect(buildInMemoriamView(paging(1), params(), data([], false), 'en')).toMatchObject({ pastEnd: false, continues: false });
    expect(buildInMemoriamView(paging(3), params('page=3'), data([], false), 'en')).toMatchObject({ pastEnd: true, continues: false });
    // A roll behind it ⇒ ⛔ not "past the end" on a later page, and the page-1 empty line is held back by `continues`.
    const later = buildInMemoriamView(paging(3), params('page=3'), data([], true), 'en');
    expect(later).toMatchObject({ pastEnd: false, continues: true, entries: [] });
    expect(later.nextHref).toBe(`${IN_MEMORIAM_ROUTE}?page=4`);
    const first = buildInMemoriamView(paging(1), params(), data([], true), 'en');
    expect(first).toMatchObject({ pastEnd: false, continues: true, entries: [] });
    expect(first.nextHref).toBe(`${IN_MEMORIAM_ROUTE}?page=2`);
  });

  // ⭐ Code review round 3, CR3-P1 — the horizon: there is no Next link at page 200, so "a roll behind it" cannot carry on.
  it('⭐ the HORIZON: page 199 empty + `hasMore` continues (Next); page 200 empty + `hasMore` is the past-end notice — ⛔ never a page with neither', () => {
    const at199 = buildInMemoriamView(paging(199), params('page=199'), data([], true), 'en');
    expect(at199).toMatchObject({ continues: true, pastEnd: false });
    expect(at199.nextHref).not.toBeNull();
    const at200 = buildInMemoriamView(paging(200), params('page=200'), data([], true), 'en');
    expect(at200).toMatchObject({ continues: false, pastEnd: true, nextHref: null });
  });

  // ⭐ CR3-P2 — a hidden NAME is the EMPTY roll: the API's items and `hasMore` are not read.
  it('⭐ a name hidden by the matrix is the EMPTY roll — ⛔ no entries, ⛔ no `continues`, ⛔ no Next link, whatever the API said', () => {
    const items = [{ name: 'A' }];
    // PRESENCE: the same answer with the name visible has entries and a Next link.
    const shown = buildInMemoriamView(paging(1), params(), data(items, true), 'en');
    expect(shown.entries).toHaveLength(1);
    expect(shown.nextHref).not.toBeNull();
    for (const [page, qs] of [[1, ''], [2, 'page=2']] as const) {
      const hidden = buildInMemoriamView(paging(page), params(qs), data(items, true), 'en', false);
      expect(hidden).toMatchObject({ entries: [], continues: false, nextHref: null });
      // …and it is byte-for-byte the view of an empty roll.
      expect(hidden).toEqual(buildInMemoriamView(paging(page), params(qs), data([], false), 'en'));
    }
  });

  it('⛔ an outage is NOT an empty roll', () => {
    const v = buildInMemoriamView(paging(1), params(), null, 'en');
    expect(v.apiUnavailable).toBe(true);
    expect(v.pastEnd).toBe(false);
  });
});

// The In Memoriam roll DTO's SHAPE TEETH — Story 11b.6 (Task 3; AC2, AC3). Every block has a NEGATIVE half: the parse
// must REJECT what the ruling forbids, ⛔ not merely accept what it permits ([[feedback_gate_scope_semantic_coverage]]).

import { describe, expect, it } from 'vitest';

import { PUBLIC_SURFACE_PAGE_SIZE_CAP } from '../src/_common/pagination.js';
import {
  IN_MEMORIAM_MONTH_YEAR_PATTERN,
  PUBLIC_IN_MEMORIAM_PAGE_HORIZON,
  PublicInMemoriamEntry,
  PublicInMemoriamQuery,
  PublicInMemoriamResponse,
} from '../src/public-pages/in-memoriam.js';
import { PUBLIC_SAHYOG_DRIVE_PAGE_HORIZON } from '../src/public-pages/sahyog-drive.js';

const FULL = {
  name: 'Ram Kumar Sharma',
  district: 'Jaipur',
  deathMonthYear: '2026-03',
  workplaceName: 'Govt. Sr. Sec. School, Sanganer',
  designation: 'Teacher',
};

describe('PublicInMemoriamEntry — exactly the ruled fields (`-625` Q2 / Q3, `-626`)', () => {
  it('accepts every ruled field, and the name alone (each detail is optional)', () => {
    expect(PublicInMemoriamEntry.parse(FULL)).toEqual(FULL);
    expect(PublicInMemoriamEntry.parse({ name: 'Sita Devi' })).toEqual({ name: 'Sita Devi' });
  });

  it('⛔ an absent detail is an ABSENT key — `null` and `""` are refused, and so is an empty name', () => {
    for (const k of ['district', 'deathMonthYear', 'workplaceName', 'designation'] as const) {
      expect(PublicInMemoriamEntry.safeParse({ ...FULL, [k]: null }).success).toBe(false);
      expect(PublicInMemoriamEntry.safeParse({ ...FULL, [k]: '' }).success).toBe(false);
    }
    expect(PublicInMemoriamEntry.safeParse({ ...FULL, name: '' }).success).toBe(false);
    expect(PublicInMemoriamEntry.safeParse({ district: 'Jaipur' }).success).toBe(false);
  });

  it('⛔ the DAY never crosses: a full date, a bare year or a bad month is refused', () => {
    expect(IN_MEMORIAM_MONTH_YEAR_PATTERN.test('2026-03')).toBe(true);
    for (const bad of ['2026-03-14', '2026', '2026-13', '2026-00', '03-2026', '2026-3']) {
      expect(PublicInMemoriamEntry.safeParse({ ...FULL, deathMonthYear: bad }).success).toBe(false);
    }
  });

  it('⛔ `.strict()` — an id, a token, a link, a photo or a count on an entry fails the parse', () => {
    for (const extra of ['memberId', 'deceasedMemberId', 'claimId', 'poolId', 'publicToken', 'href', 'photo', 'total']) {
      expect(PublicInMemoriamEntry.safeParse({ ...FULL, [extra]: 'x' }).success).toBe(false);
    }
  });
});

describe('PublicInMemoriamQuery — page, limit, district; nothing else', () => {
  it('shares the drive page horizon and the page-size cap (⛔ a fourth constant)', () => {
    expect(PUBLIC_IN_MEMORIAM_PAGE_HORIZON).toBe(PUBLIC_SAHYOG_DRIVE_PAGE_HORIZON);
    expect(PublicInMemoriamQuery.parse({ page: '2', limit: String(PUBLIC_SURFACE_PAGE_SIZE_CAP), district: ' Jaipur ' })).toEqual({
      page: 2,
      limit: PUBLIC_SURFACE_PAGE_SIZE_CAP,
      district: 'Jaipur',
    });
  });

  it('⛔ refuses (⛔ clamps) a limit over the cap and a page past the horizon', () => {
    expect(PublicInMemoriamQuery.safeParse({ limit: String(PUBLIC_SURFACE_PAGE_SIZE_CAP + 1) }).success).toBe(false);
    expect(PublicInMemoriamQuery.safeParse({ page: String(PUBLIC_IN_MEMORIAM_PAGE_HORIZON + 1) }).success).toBe(false);
    expect(PublicInMemoriamQuery.safeParse({ page: '0' }).success).toBe(false);
  });

  it('⛔ `.strict()` — `format`, `all`, `name`, `sort` are refusals, ⛔ ignored parameters', () => {
    for (const p of ['format', 'all', 'name', 'sort', 'poolCode']) {
      expect(PublicInMemoriamQuery.safeParse({ [p]: 'x' }).success).toBe(false);
    }
  });
});

describe('PublicInMemoriamResponse — `{ items, hasMore }`, ⛔ no total', () => {
  it('the one empty body every empty cause returns', () => {
    expect(PublicInMemoriamResponse.parse({ items: [], hasMore: false })).toEqual({ items: [], hasMore: false });
  });

  it('⛔ a total, a page echo or a count is refused', () => {
    for (const extra of ['total', 'count', 'page', 'limit']) {
      expect(PublicInMemoriamResponse.safeParse({ items: [], hasMore: false, [extra]: 1 }).success).toBe(false);
    }
    expect(PublicInMemoriamResponse.safeParse({ items: [] }).success).toBe(false);
  });
});

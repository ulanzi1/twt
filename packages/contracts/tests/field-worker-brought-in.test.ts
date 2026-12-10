// Story 13.4 (Task 5; AC4, AC11; I4) — the "Members brought in" wire: every object `.strict()` (the nested ones too — Zod's `.strict()`
// is shallow), each EXACT key set pinned against the story's "The wire" table, the query rules (AC1), and ⛔ a never-list key anywhere.

import { describe, expect, it } from 'vitest';

import {
  FIELD_WORKER_BROUGHT_IN_STANDINGS,
  FieldWorkerAllocationFlag,
  FieldWorkerAllocationFlagsPage,
  FieldWorkerBroughtInCounts,
  FieldWorkerBroughtInDistrictRow,
  FieldWorkerBroughtInMemberLine,
  FieldWorkerBroughtInMembersPage,
  FieldWorkerBroughtInMembersQuery,
  FieldWorkerBroughtInSummary,
  FieldWorkerBroughtInSummaryQuery,
  FieldWorkerBroughtInWorkerRow,
} from '../src/index.js';

const COUNTS = ['used_code', 'joined', 'joined_identity_checked', 'fee_within_30_days', 'joined_first_contribution', 'meets_all', 'can_still_meet', 'can_no_longer_meet'];
const sorted = (a: readonly string[]): string[] => [...a].sort();

describe('Story 13.4 — the exact key sets ("The wire")', () => {
  it.each([
    ['Counts', FieldWorkerBroughtInCounts, COUNTS],
    ['District row', FieldWorkerBroughtInDistrictRow, ['district', ...COUNTS]],
    ['Worker row', FieldWorkerBroughtInWorkerRow, ['field_worker_id', 'name', 'district', 'state', ...COUNTS]],
    ['Summary query', FieldWorkerBroughtInSummaryQuery, ['district', 'cursor', 'limit']],
    ['Summary', FieldWorkerBroughtInSummary, ['pariwar', 'districts', 'code_not_matched', 'items', 'next_cursor', 'opens_member_lines']],
    ['Members query', FieldWorkerBroughtInMembersQuery, ['status', 'cursor', 'limit']],
    [
      'Member line',
      FieldWorkerBroughtInMemberLine,
      ['attribution_id', 'name', 'district', 'joined_on', 'fee_paid', 'fee_paid_on', 'fee_within_30_days', 'identity_checked', 'first_contribution', 'standing'],
    ],
    ['Members page', FieldWorkerBroughtInMembersPage, ['field_worker_name', 'field_worker_code', 'pariwar_name', 'items', 'next_cursor']],
    ['Flag', FieldWorkerAllocationFlag, ['flag_id', 'attempts', 'actor_display', 'flagged_at']],
    ['Flags page', FieldWorkerAllocationFlagsPage, ['flags', 'at_limit']],
  ] as const)('%s', (_name, schema, keys) => {
    expect(sorted(Object.keys(schema.shape))).toEqual(sorted(keys));
  });

  it('⛔ the worker\'s code on the counts page; ⛔ a never-list key in a member line (I4)', () => {
    expect(Object.keys(FieldWorkerBroughtInWorkerRow.shape)).not.toContain('code');
    for (const k of ['phone', 'mobile', 'member_id', 'aadhaar', 'pan', 'utr', 'nominee', 'health', 'document', 'amount', 'amount_inr', 'receipt_id', 'state', 'confirmed_at']) {
      expect(Object.keys(FieldWorkerBroughtInMemberLine.shape), k).not.toContain(k);
    }
    expect([...FIELD_WORKER_BROUGHT_IN_STANDINGS]).toEqual(['meets_all', 'can_still_meet', 'can_no_longer_meet']);
  });
});

describe('Story 13.4 — every object is .strict(), the nested ones too', () => {
  const counts = Object.fromEntries(COUNTS.map((k) => [k, 0]));
  const worker = { field_worker_id: '9b6e7a1c-1111-4222-8333-444455556666', name: 'Kamla Devi', district: 'Patna', state: 'active', ...counts };
  const line = {
    attribution_id: '0b6e7a1c-1111-4222-8333-444455556666',
    name: null,
    district: null,
    joined_on: '2026-12-01',
    fee_paid: true,
    fee_paid_on: '2026-12-02',
    fee_within_30_days: true,
    identity_checked: true,
    first_contribution: false,
    standing: 'meets_all',
  };
  it('the summary: an extra key at the top, in `pariwar`, in a district row or in a worker row is refused', () => {
    const ok = { pariwar: counts, districts: [{ district: 'Patna', ...counts }], code_not_matched: 0, items: [worker], next_cursor: null, opens_member_lines: true };
    expect(FieldWorkerBroughtInSummary.safeParse(ok).success).toBe(true);
    for (const bad of [
      { ...ok, extra: 1 },
      { ...ok, pariwar: { ...counts, x: 1 } },
      { ...ok, districts: [{ district: 'Patna', ...counts, x: 1 }] },
      { ...ok, items: [{ ...worker, code: '482913' }] },
    ]) {
      expect(FieldWorkerBroughtInSummary.safeParse(bad).success).toBe(false);
    }
  });
  it('the members page: an extra key at the top or in a line is refused; the code is six digits or null', () => {
    const ok = { field_worker_name: 'Kamla Devi', field_worker_code: '482913', pariwar_name: 'P', items: [line], next_cursor: null };
    expect(FieldWorkerBroughtInMembersPage.safeParse(ok).success).toBe(true);
    expect(FieldWorkerBroughtInMembersPage.safeParse({ ...ok, field_worker_code: null }).success).toBe(true);
    expect(FieldWorkerBroughtInMembersPage.safeParse({ ...ok, extra: 1 }).success).toBe(false);
    expect(FieldWorkerBroughtInMembersPage.safeParse({ ...ok, items: [{ ...line, phone: '9876543210' }] }).success).toBe(false);
    expect(FieldWorkerBroughtInMembersPage.safeParse({ ...ok, field_worker_code: '48291' }).success).toBe(false);
  });
  it('the flags page: an extra key in a flag (e.g. actor_id) is refused', () => {
    const flag = { flag_id: '0b6e7a1c-1111-4222-8333-444455556666', attempts: 8, actor_display: 'Asha', flagged_at: '2026-12-01T10:00:00.000Z' };
    expect(FieldWorkerAllocationFlagsPage.safeParse({ flags: [flag], at_limit: false }).success).toBe(true);
    expect(FieldWorkerAllocationFlagsPage.safeParse({ flags: [{ ...flag, actor_id: 'x' }], at_limit: false }).success).toBe(false);
  });
});

describe('Story 13.4 — the queries (AC1, AC2)', () => {
  it('summary: district 1–200 characters ⛔ NUL, verbatim (⛔ trimmed); limit 1–25, default 25 (⛔ the worker list\'s 20)', () => {
    expect(FieldWorkerBroughtInSummaryQuery.parse({})).toEqual({ limit: 25 });
    expect(FieldWorkerBroughtInSummaryQuery.parse({ district: ' Patna ', limit: '3' })).toEqual({ district: ' Patna ', limit: 3 });
    for (const bad of [{ district: '' }, { district: `Pat${String.fromCharCode(0)}na` }, { district: 'x'.repeat(201) }, { limit: '26' }, { limit: '0' }, { state: 'active' }]) {
      expect(FieldWorkerBroughtInSummaryQuery.safeParse(bad).success, JSON.stringify(bad)).toBe(false);
    }
  });
  it('members: status default all; the three standings; limit default 25', () => {
    expect(FieldWorkerBroughtInMembersQuery.parse({})).toEqual({ status: 'all', limit: 25 });
    for (const s of FIELD_WORKER_BROUGHT_IN_STANDINGS) expect(FieldWorkerBroughtInMembersQuery.parse({ status: s }).status).toBe(s);
    expect(FieldWorkerBroughtInMembersQuery.safeParse({ status: 'paid' }).success).toBe(false);
  });
});

// Story 13.6 (Task 4.2; AC2, AC6 (b); I3, I5) — the patterns' wire contracts:
//   (1) the sync guard — the four value tuples equal the @twt/domain tuples (the bundle boundary re-declares them);
//   (2) the FROZEN key sets (AC2's wire table, exactly) and the I3 forbidden-key guard — a pattern PINNED against the names it must reject
//       (so it cannot silently match nothing — the 10.11 `ViolatorFlag` precedent) and `.strict()` REJECTING an added recommendation;
//   (3) the review body is SHAPE-ONLY (the content rules are the handler's 422s); a scrubbed review (`note: null`) parses.

import { schema } from '@twt/domain';
import { describe, expect, it } from 'vitest';

import {
  FIELD_WORKER_SIGNAL_CONTEXTS,
  FIELD_WORKER_SIGNAL_FORBIDDEN_KEY_PATTERN,
  FIELD_WORKER_SIGNAL_KINDS,
  FIELD_WORKER_SIGNAL_OUTCOMES,
  FIELD_WORKER_SIGNAL_STATUSES,
  FieldWorkerSignal,
  FieldWorkerSignalReview,
  FieldWorkerSignalReviewBody,
  FieldWorkerSignalReviewResult,
  FieldWorkerSignalsCount,
  FieldWorkerSignalsCountQuery,
  FieldWorkerSignalsPage,
  FieldWorkerSignalsQuery,
  FieldWorkerSignalThreshold,
} from '../src/field-workers/index.js';

const ID = '6ba7b810-9dad-41d1-80b4-00c04fd430c8';
const signal = {
  signal_id: ID,
  field_worker_id: ID,
  field_worker_name: 'Ramesh Kumar',
  field_worker_state: 'active',
  district: 'Patna',
  kind: 'many_signups',
  window_from: '2026-12-23T10:00:00.000Z',
  window_to: '2026-12-24T10:00:00.000Z',
  observed: 25,
  checked: null,
  threshold: { count: 20, percent: null },
  opened_at: '2026-12-24T10:00:00.000Z',
  status: 'open',
  review: null,
};
const review = { outcome: 'has_reason', context: 'school_or_campus', note: 'A school fair that day.', reviewed_at: '2026-12-24T11:00:00.000Z', reviewed_by_display: 'Meera' };

describe('the value tuples equal the domain tuples (sync guard)', () => {
  it('kinds, statuses, outcomes, contexts', () => {
    expect([...FIELD_WORKER_SIGNAL_KINDS]).toEqual([...schema.FIELD_WORKER_SIGNAL_KINDS]);
    expect([...FIELD_WORKER_SIGNAL_STATUSES]).toEqual([...schema.FIELD_WORKER_SIGNAL_STATUSES]);
    expect([...FIELD_WORKER_SIGNAL_OUTCOMES]).toEqual([...schema.FIELD_WORKER_SIGNAL_OUTCOMES]);
    expect([...FIELD_WORKER_SIGNAL_CONTEXTS]).toEqual([...schema.FIELD_WORKER_SIGNAL_CONTEXTS]);
  });
});

describe('I3 — detection only: the frozen key sets and the forbidden-key guard (AC2, AC6 (b))', () => {
  it('FieldWorkerSignal declares EXACTLY the wire table’s keys', () => {
    expect(Object.keys(FieldWorkerSignal.shape).sort()).toEqual(
      [
        'signal_id',
        'field_worker_id',
        'field_worker_name',
        'field_worker_state',
        'district',
        'kind',
        'window_from',
        'window_to',
        'observed',
        'checked',
        'threshold',
        'opened_at',
        'status',
        'review',
      ].sort(),
    );
    expect(Object.keys(FieldWorkerSignalReview.shape).sort()).toEqual(['context', 'note', 'outcome', 'reviewed_at', 'reviewed_by_display']);
    expect(Object.keys(FieldWorkerSignalThreshold.shape).sort()).toEqual(['count', 'percent']);
    expect(Object.keys(FieldWorkerSignalsPage.shape).sort()).toEqual(['items', 'next_cursor', 'opens_member_lines']);
    expect(Object.keys(FieldWorkerSignalsCount.shape)).toEqual(['open_count']);
  });

  it('NO key of any pattern contract reads as a recommendation, a ranking or a member', () => {
    for (const s of [FieldWorkerSignal, FieldWorkerSignalReview, FieldWorkerSignalThreshold, FieldWorkerSignalsPage, FieldWorkerSignalsCount, FieldWorkerSignalReviewBody, FieldWorkerSignalReviewResult, FieldWorkerSignalsQuery]) {
      for (const key of Object.keys(s.shape)) expect(key, `\`${key}\` reads as advice or names a member`).not.toMatch(FIELD_WORKER_SIGNAL_FORBIDDEN_KEY_PATTERN);
    }
  });

  it('the forbidden pattern MATCHES every name it exists to reject (not a vacuous regex)', () => {
    for (const name of [
      'recommended_action',
      'recommendation',
      'action',
      'suggested_outcome',
      'suggested_action',
      'advisory_note',
      'severity',
      'urgency',
      'priority',
      'rank',
      'ranking',
      'score',
      'risk',
      'risk_score',
      'confidence',
      'member_id',
      'member_name',
      'phone',
      'member_mobile',
    ]) {
      expect(name, `the guard must reject \`${name}\``).toMatch(FIELD_WORKER_SIGNAL_FORBIDDEN_KEY_PATTERN);
    }
    // CONTROL — the wire's own keys are not caught by accident.
    for (const ok of ['observed', 'checked', 'threshold', 'outcome', 'opens_member_lines', 'field_worker_name', 'reviewed_by_display']) {
      expect(ok).not.toMatch(FIELD_WORKER_SIGNAL_FORBIDDEN_KEY_PATTERN);
    }
  });

  it('.strict() REJECTS an added recommendation, severity or member field at EVERY level (⛔ stripped silently)', () => {
    expect(FieldWorkerSignal.safeParse(signal).success).toBe(true);
    for (const extra of [{ recommended_action: 'suspend' }, { severity: 'high' }, { score: 0.9 }, { member_id: ID }]) {
      expect(FieldWorkerSignal.safeParse({ ...signal, ...extra }).success, JSON.stringify(extra)).toBe(false);
    }
    expect(FieldWorkerSignal.safeParse({ ...signal, threshold: { count: 20, percent: null, rank: 1 } }).success).toBe(false);
    expect(FieldWorkerSignal.safeParse({ ...signal, status: 'reviewed', review: { ...review, suggested_action: 'end' } }).success).toBe(false);
    expect(FieldWorkerSignalsPage.safeParse({ items: [signal], next_cursor: null, opens_member_lines: false, priority: 1 }).success).toBe(false);
  });

  it('a reviewed pattern parses; a SCRUBBED review (note null — row 13-1e, KD2) parses', () => {
    expect(FieldWorkerSignal.safeParse({ ...signal, status: 'reviewed', review }).success).toBe(true);
    expect(FieldWorkerSignal.safeParse({ ...signal, status: 'reviewed', review: { ...review, note: null, context: null } }).success).toBe(true);
    expect(FieldWorkerSignal.safeParse({ ...signal, kind: 'few_identity_checked', checked: 2, threshold: { count: 20, percent: 25 } }).success).toBe(true);
  });
});

describe('the queries and the review body (shape only)', () => {
  it('the queue query: status open by default, 1–25, a NUL district refused, an unknown key refused', () => {
    expect(FieldWorkerSignalsQuery.parse({})).toEqual({ status: 'open', limit: 25 });
    expect(FieldWorkerSignalsQuery.parse({ district: 'Patna', limit: '5', status: 'all' })).toEqual({ district: 'Patna', limit: 5, status: 'all' });
    for (const bad of [{ limit: '26' }, { limit: '0' }, { district: '' }, { district: `Pat${String.fromCharCode(0)}na` }, { status: 'closed' }, { order: 'severity' }]) {
      expect(FieldWorkerSignalsQuery.safeParse(bad).success, JSON.stringify(bad)).toBe(false);
    }
    expect(FieldWorkerSignalsCountQuery.safeParse({ district: 'Gaya' }).success).toBe(true);
    expect(FieldWorkerSignalsCountQuery.safeParse({ status: 'open' }).success).toBe(false);
  });

  it('the review body is SHAPE-ONLY: a blank note and a context without has_reason PARSE (the handler’s 422s); a wrong type, an unknown key, an over-long note and a status other than open are 400s', () => {
    const ok = { outcome: 'partly_explained', note: 'x', expected_status: 'open' };
    expect(FieldWorkerSignalReviewBody.safeParse(ok).success).toBe(true);
    expect(FieldWorkerSignalReviewBody.safeParse({ ...ok, note: '   ' }).success).toBe(true);
    expect(FieldWorkerSignalReviewBody.safeParse({ ...ok, context: 'crowded_area' }).success).toBe(true);
    for (const bad of [
      { ...ok, outcome: 'fraud' },
      { ...ok, context: 'market' },
      { ...ok, note: 'x'.repeat(2001) },
      { ...ok, expected_status: 'reviewed' },
      { outcome: 'has_reason', note: 'x' },
      { ...ok, action: 'suspend' },
      { ...ok, note: 3 },
    ]) {
      expect(FieldWorkerSignalReviewBody.safeParse(bad).success, JSON.stringify(bad).slice(0, 80)).toBe(false);
    }
  });
});

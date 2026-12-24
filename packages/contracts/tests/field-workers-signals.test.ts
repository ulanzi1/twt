// Story 13.6 (Task 4.2; AC2, AC6 (b); I3, I5) — the patterns' wire contracts:
//   (1) the sync guard — the four value tuples AND the page caps equal the @twt/domain ones (the bundle boundary re-declares them; the
//       note's two limits exist ONLY here — the domain stores ciphertext — so they are pinned by value and at the boundary);
//   (2) the FROZEN key sets (AC2's wire table, exactly) and the I3 forbidden-key guard — a pattern PINNED against the names it must reject
//       (so it cannot silently match nothing — the 10.11 `ViolatorFlag` precedent) and `.strict()` REJECTING an added recommendation;
//   (3) the review body is SHAPE-ONLY (the content rules are the handler's 422s); a scrubbed review (`note: null`) parses.

import { fieldWorker, schema } from '@twt/domain';
import { describe, expect, it } from 'vitest';

import {
  FIELD_WORKER_SIGNAL_CONTEXTS,
  FIELD_WORKER_SIGNAL_FORBIDDEN_KEY_PATTERN,
  hasVisibleCharacter,
  FIELD_WORKER_SIGNAL_KINDS,
  FIELD_WORKER_SIGNAL_OUTCOMES,
  FIELD_WORKER_SIGNAL_STATUSES,
  FieldWorkerSignal,
  FieldWorkerSignalReview,
  FieldWorkerSignalReviewBody,
  FieldWorkerSignalReviewResult,
  FieldWorkerSignalsCount,
  FIELD_WORKER_SIGNALS_DEFAULT_LIMIT,
  FIELD_WORKER_SIGNALS_MAX_LIMIT,
  FIELD_WORKER_SIGNAL_NOTE_MAX_CODE_POINTS,
  FIELD_WORKER_SIGNAL_NOTE_SHAPE_MAX,
  FieldWorkerSignalReviewParams,
  FieldWorkerSignalsCountQuery,
  FieldWorkerSignalsForWorkerQuery,
  FieldWorkerSignalsPage,
  FieldWorkerSignalsParams,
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

  it('the page caps equal the domain’s (the 13.1d precedent) and BOUND every page query and the page itself', () => {
    expect(FIELD_WORKER_SIGNALS_MAX_LIMIT).toBe(fieldWorker.FIELD_WORKER_SIGNALS_MAX_LIMIT);
    expect(FIELD_WORKER_SIGNALS_DEFAULT_LIMIT).toBe(fieldWorker.FIELD_WORKER_SIGNALS_DEFAULT_LIMIT);
    const max = FIELD_WORKER_SIGNALS_MAX_LIMIT;
    expect(FieldWorkerSignalsQuery.safeParse({ limit: String(max) }).success).toBe(true);
    expect(FieldWorkerSignalsQuery.safeParse({ limit: String(max + 1) }).success).toBe(false);
    expect(FieldWorkerSignalsForWorkerQuery.safeParse({ limit: String(max) }).success).toBe(true);
    expect(FieldWorkerSignalsForWorkerQuery.safeParse({ limit: String(max + 1) }).success).toBe(false);
    expect(FieldWorkerSignalsQuery.parse({}).limit).toBe(FIELD_WORKER_SIGNALS_DEFAULT_LIMIT);
    expect(FieldWorkerSignalsForWorkerQuery.parse({}).limit).toBe(FIELD_WORKER_SIGNALS_DEFAULT_LIMIT);
    const page = (n: number) => ({ items: Array.from({ length: n }, () => signal), next_cursor: null, opens_member_lines: false });
    expect(FieldWorkerSignalsPage.safeParse(page(max)).success).toBe(true);
    expect(FieldWorkerSignalsPage.safeParse(page(max + 1)).success).toBe(false);
  });

  it('the note limits: 500 code points (the handler’s content rule) and 2,000 (the shape cap) — pinned by value and at the boundary (the domain has no copy: it stores ciphertext)', () => {
    expect(FIELD_WORKER_SIGNAL_NOTE_MAX_CODE_POINTS).toBe(500);
    expect(FIELD_WORKER_SIGNAL_NOTE_SHAPE_MAX).toBe(2000);
    expect(FIELD_WORKER_SIGNAL_NOTE_MAX_CODE_POINTS).toBeLessThan(FIELD_WORKER_SIGNAL_NOTE_SHAPE_MAX);
    const body = (note: string) => ({ outcome: 'has_reason', note, expected_status: 'open' });
    expect(FieldWorkerSignalReviewBody.safeParse(body('x'.repeat(FIELD_WORKER_SIGNAL_NOTE_SHAPE_MAX))).success).toBe(true);
    expect(FieldWorkerSignalReviewBody.safeParse(body('x'.repeat(FIELD_WORKER_SIGNAL_NOTE_SHAPE_MAX + 1))).success).toBe(false);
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
    // EVERY object schema of the pattern wire: the responses, the bodies, the three queries and the two params (review 13.6 — the loop used
    // to skip the Query / Params schemas, so a key added THERE was never read).
    const schemas = {
      FieldWorkerSignal,
      FieldWorkerSignalReview,
      FieldWorkerSignalThreshold,
      FieldWorkerSignalsPage,
      FieldWorkerSignalsCount,
      FieldWorkerSignalReviewBody,
      FieldWorkerSignalReviewResult,
      FieldWorkerSignalsQuery,
      FieldWorkerSignalsForWorkerQuery,
      FieldWorkerSignalsCountQuery,
      FieldWorkerSignalsParams,
      FieldWorkerSignalReviewParams,
    };
    expect(Object.keys(schemas)).toHaveLength(12);
    for (const [name, s] of Object.entries(schemas)) {
      expect(Object.keys(s.shape).length, `${name} has keys to read`).toBeGreaterThan(0);
      for (const key of Object.keys(s.shape)) expect(key, `${name}: \`${key}\` reads as advice or names a member`).not.toMatch(FIELD_WORKER_SIGNAL_FORBIDDEN_KEY_PATTERN);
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
      // Review 13.6 — a judgement or a next step in other words.
      'likelihood',
      'probability',
      'flag',
      'flagged',
      'is_flagged',
      'suspicion',
      'suspicious',
      'suspicion_level',
      'verdict',
      'level',
      'risk_level',
      'tier',
      'review_tier',
      'next_step',
      'next_step_hint',
      'should_review',
      'should_suspend',
      // A phone number in any of its spellings.
      'mobile',
      'phone_number',
      'mobile_number',
      'mobile_no',
      'worker_mobile',
      'mobile_blind_index',
      // Round 2 — a DERIVED form is still a member's phone (any phone / mobile segment, plural included, whatever follows).
      'mobile_hash',
      'mobile_last4',
      'mobile_masked',
      'mobile_e164',
      'phone_hash',
      'phone_masked',
      'phone_e164',
      'phones',
      'mobiles',
      'worker_phone_last4',
      'mobile_app_version',
      // Round 3 — a digit tail on the phone / mobile segment, and a PLURAL judgement word, are the same thing.
      'phone1',
      'mobile2',
      'phone_2',
      'worker_mobile3',
      'scores',
      'levels',
      'actions',
      'tiers',
      'verdicts',
      'likelihoods',
      'confidences',
      'severities',
      'priorities',
      'urgencies',
      'probabilities',
      'next_steps',
      'risk_levels',
      'review_tiers',
    ]) {
      expect(name, `the guard must reject \`${name}\``).toMatch(FIELD_WORKER_SIGNAL_FORBIDDEN_KEY_PATTERN);
    }
    // CONTROL — the wire's own keys are not caught by accident.
    for (const ok of ['observed', 'checked', 'threshold', 'outcome', 'opens_member_lines', 'field_worker_name', 'reviewed_by_display']) {
      expect(ok).not.toMatch(FIELD_WORKER_SIGNAL_FORBIDDEN_KEY_PATTERN);
    }
    // CONTROL (anchoring) — a key that merely CONTAINS a forbidden word inside another word is not a phone number / a judgement (a whole-segment match, ⛔ a substring). A `mobile` / `phone` SEGMENT is always rejected (above).
    for (const ok of ['mobility_zone', 'smartphone', 'frontier', 'shoulder', 'controlled', 'scoreboard_url', 'tiered', 'phone1x', 'mobile2fa', 'actionable', 'levelled', 'scoredata', 'smartphone2']) {
      expect(ok, `the guard must NOT reject \`${ok}\``).not.toMatch(FIELD_WORKER_SIGNAL_FORBIDDEN_KEY_PATTERN);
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

// Round 2 — ONE "no visible character" rule for the form and the handler. The characters are built with String.fromCharCode (a raw
// invisible character in source is invisible to review).
describe('hasVisibleCharacter (13.6 review round 2)', () => {
  const ch = (...codes: number[]): string => String.fromCharCode(...codes);
  it('is false for a note made only of characters that show nothing', () => {
    for (const code of [0x20, 0x09, 0x0a, 0x00, 0x7f, 0x200b, 0x200c, 0x200d, 0x200e, 0x2060, 0xfeff, 0x00ad, 0x034f, 0x115f, 0x1160, 0x17b4, 0x17b5, 0x2800, 0x3164, 0xffa0, 0xfe0f, 0xfe00, 0x2028, 0x00a0]) {
      expect(hasVisibleCharacter(ch(code)), `U+${code.toString(16)} alone`).toBe(false);
      expect(hasVisibleCharacter(ch(code, code, code)), `U+${code.toString(16)} repeated`).toBe(false);
    }
    expect(hasVisibleCharacter(ch(0x200b, 0x20, 0x3164, 0x2800, 0xfe0f, 0x0a))).toBe(false);
    expect(hasVisibleCharacter('')).toBe(false);
  });
  it('is true when ANY visible character is present, however many invisible ones surround it', () => {
    expect(hasVisibleCharacter('a')).toBe(true);
    expect(hasVisibleCharacter(`${ch(0x200b)}a${ch(0x200b)}`)).toBe(true);
    expect(hasVisibleCharacter('.')).toBe(true);
    // Devanagari: a consonant + a combining vowel sign (Mc / Mn) and a ZWJ inside a word are VISIBLE — the word has letters.
    expect(hasVisibleCharacter(ch(0x0915, 0x093f))).toBe(true);
    expect(hasVisibleCharacter(ch(0x0915, 0x094d, 0x200d, 0x0937))).toBe(true);
    // A combining mark ALONE (Mn) is not stripped by this rule — it is not a "shows nothing" class (kept visible on purpose).
    expect(hasVisibleCharacter(ch(0x093f))).toBe(true);
    expect(hasVisibleCharacter('😀')).toBe(true);
  });
  // Round 3 — default-ignorable, private-use and unassigned code points show nothing either. Built with fromCodePoint (⛔ a raw character or a
  // `\u` escape in source: the escape lands raw and the character is invisible to review).
  const cp = (...codes: number[]): string => String.fromCodePoint(...codes);
  it('is false for a note made only of default-ignorable, unassigned or private-use code points', () => {
    for (const code of [0x180b, 0x180c, 0x180d, 0x180f, 0xfff0, 0xfff8, 0xe0000, 0xe0002, 0xe000, 0xf8ff, 0xf0000, 0x0378, 0xffff, 0x10ffff]) {
      expect(hasVisibleCharacter(cp(code)), `U+${code.toString(16)} alone`).toBe(false);
      expect(hasVisibleCharacter(cp(code, code, code)), `U+${code.toString(16)} repeated`).toBe(false);
    }
    expect(hasVisibleCharacter(cp(0x180b, 0x20, 0xfff0, 0xe0002, 0xe000, 0x0378, 0x200b))).toBe(false);
  });
  it('keeps a visible character beside them, and a lone combining mark (Mn) stays visible', () => {
    for (const code of [0x180b, 0xfff0, 0xe0002, 0xe000, 0x0378]) {
      expect(hasVisibleCharacter(`${cp(code)}a${cp(code)}`), `U+${code.toString(16)} beside a letter`).toBe(true);
    }
    expect(hasVisibleCharacter(cp(0x0301))).toBe(true);
    expect(hasVisibleCharacter(cp(0x093f))).toBe(true);
    expect(hasVisibleCharacter(`${cp(0x180b)}${cp(0x0301)}`)).toBe(true);
    expect(hasVisibleCharacter(`${cp(0xe000)}${cp(0x0915, 0x093f)}`)).toBe(true);
  });
});

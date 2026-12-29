// Story 13.6a (Task 3.1; AC6, AC8, AC11, AC12; I5) — the officers' wire and the download's list:
//   (1) the sync guard — the tuples and the page caps equal the @twt/domain ones (the bundle boundary re-declares them);
//   (2) the FROZEN key set of a line — ⛔ a phone, a member id, a code, health, a nominee, a document; (3) the answer is one closed value;
//   (4) `profile.json`'s `reachChecks` — five answers, ⛔ who.

import { fieldWorker, schema } from '@twt/domain';
import { describe, expect, it } from 'vitest';

import {
  FIELD_WORKER_REACH_CHECK_LIST_STATUSES,
  FIELD_WORKER_REACH_CHECK_OUTCOMES,
  FIELD_WORKER_REACH_CHECKS_DEFAULT_LIMIT,
  FIELD_WORKER_REACH_CHECKS_MAX_LIMIT,
  FieldWorkerReachCheck,
  FieldWorkerReachCheckCloseBody,
  FieldWorkerReachCheckMobile,
  FieldWorkerReachChecksPage,
  FieldWorkerReachChecksQuery,
  ProfileSection,
} from '../src/index.js';

const ID = '6ba7b810-9dad-41d1-80b4-00c04fd430c8';
const line = {
  check_id: ID,
  person_name: 'Sita Devi',
  person_district: 'Nalanda',
  joined_on: '2026-12-01',
  field_worker_id: ID,
  field_worker_name: 'Ramesh Kumar',
  field_worker_state: 'active',
  asked_on: '2026-12-20',
  status: 'open',
  answer: null,
};

describe('Story 13.6a — the officers’ wire', () => {
  it('the tuples and the caps equal the domain’s; the list never shows a check the worker took back', () => {
    expect([...FIELD_WORKER_REACH_CHECK_OUTCOMES]).toEqual([...schema.FIELD_WORKER_REACH_CHECK_OUTCOMES]);
    expect([...FIELD_WORKER_REACH_CHECK_LIST_STATUSES]).toEqual(schema.FIELD_WORKER_REACH_CHECK_STATUSES.filter((s) => s !== 'withdrawn'));
    expect(FIELD_WORKER_REACH_CHECKS_MAX_LIMIT).toBe(fieldWorker.FIELD_WORKER_REACH_CHECKS_MAX_LIMIT);
    expect(FIELD_WORKER_REACH_CHECKS_DEFAULT_LIMIT).toBe(fieldWorker.FIELD_WORKER_REACH_CHECKS_DEFAULT_LIMIT);
  });

  it('a line is EXACTLY these keys; anything about the person beyond them is refused', () => {
    expect(FieldWorkerReachCheck.parse(line)).toEqual(line);
    const answered = { ...line, status: 'checked', answer: { outcome: 'not_reached', checked_at: '2026-12-21T10:00:00.000Z', checked_by_display: 'Meera' } };
    expect(FieldWorkerReachCheck.parse(answered)).toEqual(answered);
    expect(FieldWorkerReachCheck.parse({ ...line, person_name: null, person_district: null })).toMatchObject({ person_name: null });
    for (const extra of [{ mobile: '9876543210' }, { person_mobile: 'x' }, { member_id: ID }, { attribution_id: ID }, { code: '123456' }, { health: true }, { note: 'x' }]) {
      expect(() => FieldWorkerReachCheck.parse({ ...line, ...extra }), JSON.stringify(extra)).toThrow();
    }
    expect(() => FieldWorkerReachCheck.parse({ ...line, status: 'withdrawn' })).toThrow();
  });

  it('the query: open by default, 25 at most, a district verbatim (⛔ empty, ⛔ a NUL); the page holds 25', () => {
    expect(FieldWorkerReachChecksQuery.parse({})).toEqual({ status: 'open', limit: 25 });
    expect(FieldWorkerReachChecksQuery.parse({ district: ' Patna' }).district).toBe(' Patna');
    for (const bad of [{ limit: '26' }, { limit: '0' }, { district: '' }, { district: `P${String.fromCharCode(0)}` }, { status: 'withdrawn' }, { status: 'all' }, { sort: 'name' }]) {
      expect(FieldWorkerReachChecksQuery.safeParse(bad).success, JSON.stringify(bad)).toBe(false);
    }
    const page = (n: number) => ({ items: Array.from({ length: n }, () => line), next_cursor: null });
    expect(FieldWorkerReachChecksPage.safeParse(page(25)).success).toBe(true);
    expect(FieldWorkerReachChecksPage.safeParse(page(26)).success).toBe(false);
  });

  it('the answer is one of three and nothing typed; the number stands alone', () => {
    for (const outcome of FIELD_WORKER_REACH_CHECK_OUTCOMES) expect(FieldWorkerReachCheckCloseBody.parse({ outcome })).toEqual({ outcome });
    for (const bad of [{}, { outcome: 'died' }, { outcome: 'reached', note: 'spoke to a neighbour' }]) expect(FieldWorkerReachCheckCloseBody.safeParse(bad).success).toBe(false);
    expect(FieldWorkerReachCheckMobile.safeParse({ mobile: '+919876543210', name: 'x' }).success).toBe(false);
  });
});

describe('Story 13.6a — the member’s download (AC12; `-722` Q4 A)', () => {
  const list = ProfileSection.shape.reachChecks;
  it('a required list; five answers; ⛔ the worker, the officer, or that the number was shown', () => {
    expect(list.parse([])).toEqual([]);
    expect(list.safeParse(undefined).success).toBe(false);
    const row = { askedOn: '2026-12-20', answer: 'reached', answeredOn: '2026-12-21' };
    for (const answer of ['reached', 'not_reached', 'closed_other']) expect(list.safeParse([{ ...row, answer }]).success, answer).toBe(true);
    for (const answer of ['not_yet', 'taken_back']) expect(list.safeParse([{ ...row, answer, answeredOn: null }]).success, answer).toBe(true);
    for (const extra of [{ fieldWorkerName: 'R' }, { checkedBy: 'M' }, { numberShown: true }, { code: '1' }]) expect(list.safeParse([{ ...row, ...extra }]).success, JSON.stringify(extra)).toBe(false);
    expect(list.safeParse([{ ...row, answer: 'open' }]).success).toBe(false);
  });
});

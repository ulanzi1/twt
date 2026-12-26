// Story 6.22c (AC9; code review 2026-12-26) — the final-vote surfaces' one line says who is paid ⛔ only when that is settled.

import type { claim } from '@twt/domain';
import { describe, expect, it } from 'vitest';

import { toNomineeFindingLine } from '../../src/modules/claims/nominee-finding-line.js';

type Arg = Parameters<typeof toNomineeFindingLine>[0];
const of = (status: claim.EffectiveNomineeDeclarationStatus, entries = 0, findings = 1) =>
  toNomineeFindingLine({ status, liveFindingIds: Array.from({ length: findings }, (_, i) => `f${i}`), entries: Array.from({ length: entries }) as unknown as Arg['entries'] });

describe('toNomineeFindingLine', () => {
  it('⛔ finding ⇒ ⛔ line', () => expect(of('effective', 2, 0)).toBe('none'));

  it('"the other receives the whole amount" ⛔ only when ONE stands', () => {
    expect(of('effective', 1)).toBe('other_nominee_paid');
    expect(of('effective', 2)).toBe('found_two_paid');
  });

  it('"no nominee is left" ⛔ only for an EMPTY set; a question still open says so', () => {
    expect(of('empty')).toBe('nobody_left');
    for (const status of ['person_unconfirmed', 'undetermined', 'unversioned', 'incoherent'] as const) expect(of(status), status).toBe('not_settled');
  });

  it('an authorised person', () => expect(of('succession')).toBe('successor_paid'));
});

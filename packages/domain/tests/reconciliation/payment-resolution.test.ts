// Story 7.12 (AC5) — "is this payment resolved?", the one answer the settle read, the review queue and the case detail share. DB-free.

import { describe, expect, it } from 'vitest';

import {
  foldPaymentStates,
  isPaymentResolved,
  paymentKey,
  poolsWithLateStatementRead,
  poolsWithUnreadStatement,
  type PaymentEvent,
} from '../../src/reconciliation/settlement-read.js';

const CONFIRMED = 'contribution.confirmed';
const REJECTED = 'reconciliation.contribution-rejected';
const REVERSED = 'reconciliation.confirmation-reversed';

/** Build a stream from a compact script; ids are `c1`, `c2`… for confirmations, in order. */
function stream(...steps: ('confirm' | 'reject' | `reverse:${string}` | 'mismatch')[]): PaymentEvent[] {
  let confirms = 0;
  return steps.map((step, i) => ({
    eventType: step === 'confirm' ? CONFIRMED : step === 'reject' ? REJECTED : step === 'mismatch' ? 'contribution.reconciliation-mismatch' : REVERSED,
    eventId: step === 'confirm' ? `c${String((confirms += 1))}` : `e${String(i)}`,
    eventVersion: i + 1,
    occurredAt: new Date(Date.UTC(2026, 6, 1 + i)),
    poolId: 'P',
    memberId: 'M',
    reversedConfirmedEventId: step.startsWith('reverse:') ? step.slice(8) : null,
  }));
}
const stateOf = (events: PaymentEvent[]) => foldPaymentStates(events).get(paymentKey('P', 'M'));

describe('foldPaymentStates', () => {
  const cases: [string, ReturnType<typeof stream>, string, boolean][] = [
    ['confirmed', stream('confirm'), 'confirmed', true],
    ['rejected', stream('reject'), 'rejected', true],
    ['a rejection after a mismatch', stream('mismatch', 'reject'), 'rejected', true],
    ['confirmed after a rejection', stream('reject', 'confirm'), 'confirmed', true],
    ['reversed', stream('confirm', 'reverse:c1'), 'reversed', false],
    ['⭐ rejected, then confirmed, then reversed — open again, the old rejection does not stand', stream('reject', 'confirm', 'reverse:c1'), 'reversed', false],
    ['reversed, then rejected', stream('confirm', 'reverse:c1', 'reject'), 'rejected', true],
    ['reversed, then confirmed again', stream('confirm', 'reverse:c1', 'confirm'), 'confirmed', true],
    ['two confirmations, one reversed', stream('confirm', 'confirm', 'reverse:c1'), 'confirmed', true],
    ['reversed, rejected, confirmed, reversed again', stream('confirm', 'reverse:c1', 'reject', 'confirm', 'reverse:c2'), 'reversed', false],
  ];
  for (const [name, events, resolution, resolved] of cases) {
    it(`${name} ⇒ ${resolution}`, () => {
      expect(stateOf(events)?.resolution).toBe(resolution);
      expect(isPaymentResolved(stateOf(events))).toBe(resolved);
      // The order the rows arrive in does not matter — the stream version does.
      expect(stateOf([...events].reverse())).toEqual(stateOf(events));
    });
  }

  it('nothing decided, or only a mismatch: absent, which is not resolved', () => {
    expect(stateOf(stream('mismatch'))).toBeUndefined();
    expect(isPaymentResolved(undefined)).toBe(false);
  });

  it('carries the LAST reversal’s instant', () => {
    expect(stateOf(stream('confirm', 'reverse:c1', 'confirm', 'reverse:c2'))?.lastReversedAt).toEqual(new Date(Date.UTC(2026, 6, 4)));
    expect(stateOf(stream('confirm'))?.lastReversedAt).toBeNull();
  });

  it('a reversal reaches only the payment whose confirmation it names', () => {
    const mine = stream('confirm');
    const theirs = stream('confirm', 'reverse:x').map((e) => ({ ...e, memberId: 'N', eventId: e.eventId === 'c1' ? 'x' : 'r', eventVersion: e.eventVersion + 10 }));
    const states = foldPaymentStates([...mine, ...theirs]);
    expect(states.get(paymentKey('P', 'M'))?.resolution).toBe('confirmed');
    expect(states.get(paymentKey('P', 'N'))?.resolution).toBe('reversed');
  });
});

describe('poolsWithLateStatementRead', () => {
  const closedAt = new Date('2026-07-30T18:00:00Z');
  const upload = (statementEventId: string, poolId: string, at: string, readable = true) => ({ statementEventId, poolId, uploadedAt: new Date(at), readable });
  it('counts a statement uploaded AT or after the close, and only if it was read', () => {
    const got = poolsWithLateStatementRead(
      [
        upload('before', 'P1', '2026-07-30T17:59:59.999Z'),
        upload('at', 'P2', '2026-07-30T18:00:00Z'),
        upload('after', 'P3', '2026-08-01T00:00:00Z'),
        upload('after-unread', 'P4', '2026-08-01T00:00:00Z'),
      ],
      new Set(['before', 'at', 'after']),
      closedAt,
    );
    expect([...got].sort()).toEqual(['P2', 'P3']);
  });
});

describe('poolsWithUnreadStatement (code review round 2)', () => {
  const upload = (statementEventId: string, poolId: string, readable = true) => ({ statementEventId, poolId, uploadedAt: new Date(0), readable });
  it('holds a pool for any READABLE statement that is neither read nor read as empty — whenever it was uploaded', () => {
    const got = poolsWithUnreadStatement(
      [upload('read', 'P1'), upload('empty', 'P2'), upload('waiting', 'P3'), upload('transcribe', 'P4', false)],
      { withRows: new Set(['read']), empty: new Set(['empty']) },
    );
    expect([...got]).toEqual(['P3']);
  });
});

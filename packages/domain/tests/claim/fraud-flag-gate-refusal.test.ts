// Story 6.22f, review round 3 (CR3-P5) — the approval gate's refusal path makes a SECOND read (who can end the wait; whether the
// doubt was opened again). The flag is already known to be open, so the approval waits whatever that read does: a failed second
// read is still the typed `FraudFlagOpenError`, in its first words — ⛔ a raw database error that would surface as a 500.
// No database: the two statements are answered by a stub, in order.

import { describe, expect, it } from 'vitest';

import { FraudFlagOpenError, assertNoOpenFraudFlagForApproval } from '../../src/claim/index.js';
import type { Db } from '../../src/db.js';
import { claimId, pariwarId } from '../../src/ids/index.js';

const PID = pariwarId('11111111-1111-4111-8111-111111111111');
const CID = claimId('22222222-2222-4222-8222-222222222222');

/** A handle whose `execute` answers each statement from `answers`, in order (a function is called and may throw). */
function stub(answers: readonly (unknown | (() => unknown))[]): { db: Db; calls: () => number } {
  let n = 0;
  const db = {
    execute: async () => {
      const answer = answers[n];
      n += 1;
      return typeof answer === 'function' ? (answer as () => unknown)() : answer;
    },
  } as unknown as Db;
  return { db, calls: () => n };
}

const refusal = (db: Db) =>
  assertNoOpenFraudFlagForApproval(db, PID, CID).then(
    () => 'approvable' as const,
    (e: unknown) => e,
  );

describe('the approval gate\'s refusal for an open fraud flag', () => {
  it('⛔ flag open ⇒ approvable, and ONE read (the second is for the refusal only)', async () => {
    const { db, calls } = stub([{ rows: [{ open: false }] }]);
    expect(await refusal(db)).toBe('approvable');
    expect(calls()).toBe(1);
  });

  it('⭐ open, and the second read FAILS ⇒ still the typed wait, in its first words', async () => {
    const { db, calls } = stub([
      { rows: [{ open: true }] },
      () => {
        throw new Error('canceling statement due to statement timeout');
      },
    ]);
    const err = await refusal(db);
    expect(err).toBeInstanceOf(FraudFlagOpenError);
    expect(err).toMatchObject({ reason: 'flag_open', reopenedAt: null });
    expect(calls()).toBe(2);
  });

  it('open, and the second read answers ⇒ the refusal carries who can end the wait and when the doubt was opened again', async () => {
    const step = (name: string, at: string, mayClose: boolean | null) => ({
      claim_case_id: String(CID), step: name, acted_at: at, actor_display: 'Asha Devi', claim_state: 'verifier_approved', pariwar_admin_may_close: mayClose,
    });
    const { db } = stub([
      { rows: [{ open: true }] },
      { rows: [step('flagged', '2026-10-01T05:30:00.000Z', true), step('death_confirmed', '2026-10-02T05:30:00.000Z', null), step('reopened', '2026-10-04T05:30:00.000Z', null)] },
    ]);
    const err = await refusal(db);
    expect(err).toMatchObject({ reason: 'flag_open_no_district_admin', reopenedAt: new Date('2026-10-04T05:30:00.000Z') });
  });
});

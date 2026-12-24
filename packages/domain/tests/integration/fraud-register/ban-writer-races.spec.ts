// Story 6.22d — code review round 2 (CR2-P16 / T2; invariant family 2, "true two-connection races proven live"): the ban's four writers
// serialise on the SUBJECT lock, with TWO REAL CONNECTIONS (⛔ the lock-possession probe of `writers.spec.ts` TR4 — a lock cannot wait on
// itself in one transaction). Each leg: the first writer holds the person (uncommitted), the second WAITS on the advisory lock (polled in
// `pg_locks`, ⛔ a sleep-and-hope), the first commits, the second reads the committed state and is REFUSED — exactly one winning step row.
//   · impose × impose (two trustees)      ⇒ already_decided, ONE `imposed` step
//   · impose × decline                    ⇒ already_decided, ONE terminal step
//   · refer × refer (two ban ids, ONE finding) ⇒ already_referred, ONE ban
//   · lift × lift (two Super Admins)      ⇒ already_lifted, ONE `lifted` step
// Mutant (run by hand, 2026-12-24): drop `lockFraudBanSubject` from `lockedBan` ⇒ the second writer does not wait ⇒ the wait assertion is RED.
//
// Committed fixtures in a FRESH random Pariwar per leg (the append-only tables cannot be cleaned; nothing here counts globally).

import { randomUUID } from 'node:crypto';

import pg from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { bindScopedDb } from '../../../src/db.js';
import { FraudBanRefusedError, declineFraudBan, liftFraudBan, recordFraudBanImposed, referFraudBan } from '../../../src/fraud-register/index.js';
import { memberId as toMemberId, type PariwarId } from '../../../src/ids/index.js';
import { DATABASE_URL, hasDatabase } from '../../../src/test-utils/integration-setup.js';
import { enterAppScope } from '../_helpers.js';
import { PA, SUPER, T1, T2, guiltyFinding, newBanId, newStepId, seedBanActors, seedMembership } from './_fixtures.js';

describe.skipIf(!hasDatabase)('6.22d-CR2 T2 — the ban writers serialise on the person (two connections)', { timeout: 60000 }, () => {
  let pool: pg.Pool;
  beforeAll(() => {
    pool = new pg.Pool({ connectionString: DATABASE_URL, max: 6, ssl: false });
  });
  afterAll(async () => {
    await pool.end();
  });

  const step = (actorId: string) => ({ stepId: newStepId(), rationaleCiphertext: 'enc:v1:reasons', actorId, actorDisplay: 'Named Person' });

  /** COMMITTED: a person's membership in a fresh Pariwar with a guilty finding; optionally referred (and imposed). */
  async function seed(upTo: 'finding' | 'referred' | 'imposed') {
    const p = randomUUID() as PariwarId;
    const c = await pool.connect();
    try {
      await c.query('BEGIN');
      const memberId = await seedMembership(bindScopedDb(c), p, `blind-${randomUUID()}`);
      await seedBanActors(bindScopedDb(c), p);
      await enterAppScope(c, p);
      const { findingId } = await guiltyFinding(c, p, memberId);
      let banId = null as ReturnType<typeof newBanId> | null;
      if (upTo !== 'finding') {
        banId = (await referFraudBan(c, { pariwarId: p, findingId, banId: newBanId(), openBansForSubject: async () => [], ...step(PA) })).banId as never;
      }
      if (upTo === 'imposed') {
        await recordFraudBanImposed(c, { pariwarId: p, banId: banId!, memberships: [{ memberId: toMemberId(memberId), pariwarId: p }], ...step(T1) });
      }
      await c.query('COMMIT');
      return { p, memberId, findingId, banId: banId! };
    } catch (err) {
      await c.query('ROLLBACK');
      throw err;
    } finally {
      c.release();
    }
  }

  async function opened(p: string): Promise<pg.PoolClient> {
    const c = await pool.connect();
    await c.query('BEGIN');
    await enterAppScope(c, p);
    return c;
  }
  async function finish(...clients: pg.PoolClient[]): Promise<void> {
    for (const c of clients) {
      await c.query('ROLLBACK').catch(() => undefined);
      c.release();
    }
  }
  const pidOf = async (c: pg.PoolClient): Promise<number> => (await c.query<{ pid: number }>('SELECT pg_backend_pid() AS pid')).rows[0]!.pid;
  async function waitsOnAdvisoryLock(pid: number): Promise<boolean> {
    for (let i = 0; i < 50; i += 1) {
      const { rowCount } = await pool.query("SELECT 1 FROM pg_locks WHERE pid = $1 AND locktype = 'advisory' AND NOT granted", [pid]);
      if ((rowCount ?? 0) > 0) return true;
      await new Promise((r) => setTimeout(r, 100));
    }
    return false;
  }
  const stepsOf = async (banId: string): Promise<string[]> =>
    (await pool.query<{ step: string }>('SELECT step FROM fraud_register_ban_steps WHERE ban_id = $1 ORDER BY created_at, step', [banId])).rows.map((r) => r.step);

  /** Run `first` holding the person, `second` queued behind it; commit `first`; return what `second` settled with. */
  async function race(
    p: PariwarId,
    first: (c: pg.PoolClient) => Promise<unknown>,
    second: (c: pg.PoolClient) => Promise<unknown>,
  ): Promise<unknown> {
    const a = await opened(p);
    const b = await opened(p);
    try {
      await first(a); // the subject lock + the step — uncommitted
      const bPid = await pidOf(b); // read BEFORE the racing call queues on this connection
      const attempt = second(b).then(
        (r) => r,
        (e: unknown) => e,
      );
      expect(await waitsOnAdvisoryLock(bPid)).toBe(true);
      await a.query('COMMIT');
      const outcome = await attempt;
      await b.query('ROLLBACK');
      return outcome;
    } finally {
      await finish(a, b);
    }
  }

  const reasonOf = (e: unknown): string | undefined => (e instanceof FraudBanRefusedError ? e.reason : `not a refusal: ${String(e)}`);

  it('impose × impose — the second trustee waits, then is refused `already_decided`; ONE `imposed` step', async () => {
    const s = await seed('referred');
    const memberships = [{ memberId: toMemberId(s.memberId), pariwarId: s.p }];
    const out = await race(
      s.p,
      (c) => recordFraudBanImposed(c, { pariwarId: s.p, banId: s.banId, memberships, ...step(T1) }),
      (c) => recordFraudBanImposed(c, { pariwarId: s.p, banId: s.banId, memberships, ...step(T2) }),
    );
    expect(reasonOf(out)).toBe('already_decided');
    expect((await stepsOf(s.banId)).filter((x) => x === 'imposed')).toHaveLength(1);
  });

  it('impose × decline — the decliner waits, then is refused `already_decided`; exactly ONE terminal step', async () => {
    const s = await seed('referred');
    const out = await race(
      s.p,
      (c) => recordFraudBanImposed(c, { pariwarId: s.p, banId: s.banId, memberships: [{ memberId: toMemberId(s.memberId), pariwarId: s.p }], ...step(T1) }),
      (c) => declineFraudBan(c, { pariwarId: s.p, banId: s.banId, ...step(T2) }),
    );
    expect(reasonOf(out)).toBe('already_decided');
    const steps = await stepsOf(s.banId);
    expect(steps.filter((x) => x === 'imposed' || x === 'imposition_declined')).toEqual(['imposed']);
  });

  it('refer × refer — two ban ids on ONE finding: the second waits, then is refused `already_referred`; ONE ban', async () => {
    const s = await seed('finding');
    const refer = (c: pg.PoolClient) => referFraudBan(c, { pariwarId: s.p, findingId: s.findingId, banId: newBanId(), openBansForSubject: async () => [], ...step(PA) });
    const out = await race(s.p, refer, refer);
    expect(reasonOf(out)).toBe('already_referred');
    expect((await pool.query('SELECT 1 FROM fraud_register_bans WHERE finding_id = $1', [s.findingId])).rowCount).toBe(1);
  });

  it('lift × lift — the second Super Admin waits, then is refused `already_lifted`; ONE `lifted` step', async () => {
    const s = await seed('imposed');
    const out = await race(
      s.p,
      (c) => liftFraudBan(c, { pariwarId: s.p, banId: s.banId, ...step(SUPER) }),
      (c) => liftFraudBan(c, { pariwarId: s.p, banId: s.banId, ...step(SUPER) }),
    );
    expect(reasonOf(out)).toBe('already_lifted');
    expect((await stepsOf(s.banId)).filter((x) => x === 'lifted')).toHaveLength(1);
  });
});

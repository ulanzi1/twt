// Story 6.22d — review finding 6.22d-CR1-P1 (AC7, N7): a RESTORE and an IMPOSITION on the same person serialise on the ban
// SUBJECT lock, with TWO REAL CONNECTIONS (⛔ one rolled-back transaction — a lock cannot wait on itself).
//
// The membership is ALREADY terminated, so the imposition's plan for it is `key_only` (DL2 A): the imposing act writes only the
// register's rows and a marker, and optimistic stream concurrency alone cannot stop a restore from landing beside a standing ban.
//   · leg 1 — the imposition holds the person; the restore WAITS on the advisory lock, then reads the committed ban and is refused;
//   · leg 2 — the restore holds the person; the imposition WAITS, then its in-scope re-confirmation finds the membership restored
//     (the API answers `memberships_changed`).
// Mutant (run by hand, 2026-12-24): drop the restore's `lockFraudBanSubjectOfMember` in `moderateMember` ⇒ neither side waits ⇒
// both legs RED at their wait assertion.
//
// Committed fixtures in a FRESH random Pariwar per leg (the append-only tables cannot be cleaned; nothing here counts globally).

import { randomUUID } from 'node:crypto';

import pg from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { bindScopedDb } from '../../../src/db.js';
import {
  readFraudBanSubjectMemberships,
  reconfirmFraudBanMembership,
  recordFraudBanImposed,
  referFraudBan,
} from '../../../src/fraud-register/index.js';
import { memberId as toMemberId, type PariwarId } from '../../../src/ids/index.js';
import { ModerationRestoreRefusedBanStandsError } from '../../../src/member/moderation/errors.js';
import { moderateMember } from '../../../src/member/moderation/write.js';
import { DATABASE_URL, hasDatabase } from '../../../src/test-utils/integration-setup.js';
import { enterAppScope } from '../_helpers.js';
import { PA, T1, T2, guiltyFinding, newBanId, newStepId, seedBanActors, seedMembership, suspendAndTerminate } from './_fixtures.js';

describe.skipIf(!hasDatabase)('6.22d-CR1-P1 — a restore and an imposition serialise on the person (two connections)', { timeout: 60000 }, () => {
  let pool: pg.Pool;

  beforeAll(() => {
    pool = new pg.Pool({ connectionString: DATABASE_URL, max: 6, ssl: false });
  });

  afterAll(async () => {
    await pool.end();
  });

  /** COMMITTED: a person's TERMINATED membership in a fresh Pariwar, a guilty finding there and a REFERRED ban on it. */
  async function seed() {
    const p = randomUUID();
    const blind = `blind-${randomUUID()}`;
    const c = await pool.connect();
    try {
      await c.query('BEGIN');
      const memberId = await seedMembership(bindScopedDb(c), p, blind);
      await seedBanActors(bindScopedDb(c), p);
      await enterAppScope(c, p);
      const { findingId } = await guiltyFinding(c, p, memberId);
      await suspendAndTerminate(c, p, memberId);
      const { banId } = await referFraudBan(c, {
        pariwarId: p as PariwarId,
        findingId,
        banId: newBanId(),
        openBansForSubject: async () => [],
        stepId: newStepId(),
        rationaleCiphertext: 'enc:v1:reasons',
        actorId: PA,
        actorDisplay: 'Pariwar Admin',
      });
      await c.query('COMMIT');
      return { p: p as PariwarId, blind, memberId, banId };
    } catch (err) {
      await c.query('ROLLBACK');
      throw err;
    } finally {
      c.release();
    }
  }

  /** A connection in an open transaction, as `twt_app` in `p`. */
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

  /** Polls (up to 5 s) for `pid` WAITING on an advisory lock — ⛔ a sleep-and-hope. */
  async function waitsOnAdvisoryLock(pid: number): Promise<boolean> {
    for (let i = 0; i < 50; i += 1) {
      const { rowCount } = await pool.query("SELECT 1 FROM pg_locks WHERE pid = $1 AND locktype = 'advisory' AND NOT granted", [pid]);
      if ((rowCount ?? 0) > 0) return true;
      await new Promise((r) => setTimeout(r, 100));
    }
    return false;
  }

  const restore = (c: pg.PoolClient, p: PariwarId, memberId: string) =>
    moderateMember(c, {
      memberId: toMemberId(memberId),
      pariwarId: p,
      action: 'restore',
      reasonCode: 'trustee-discretion',
      decisionNoteCiphertext: 'enc:v1:restore',
      actorId: T2,
      actorDisplay: 'Trustee Two',
      now: new Date(Date.now() + 5),
    });

  const imposeOn = (c: pg.PoolClient, s: Awaited<ReturnType<typeof seed>>) =>
    recordFraudBanImposed(c, {
      pariwarId: s.p,
      banId: s.banId,
      memberships: [{ memberId: toMemberId(s.memberId), pariwarId: s.p }],
      stepId: newStepId(),
      rationaleCiphertext: 'enc:v1:impose',
      actorId: T1,
      actorDisplay: 'Trustee One',
    });

  it('leg 1 — the imposition holds the person: the restore WAITS, then is refused by the ban it committed', async () => {
    const s = await seed();
    const imposer = await opened(s.p);
    const restorer = await opened(s.p);
    try {
      await imposeOn(imposer, s); // the subject lock, the `imposed` step and the keys — uncommitted
      const restorerPid = await pidOf(restorer); // read BEFORE the racing call queues on this connection
      const attempt = restore(restorer, s.p, s.memberId).then(
        () => 'restored' as const,
        (e: unknown) => e,
      );
      expect(await waitsOnAdvisoryLock(restorerPid)).toBe(true);
      await imposer.query('COMMIT');
      const outcome = await attempt;
      expect(outcome).toBeInstanceOf(ModerationRestoreRefusedBanStandsError);
      expect((outcome as ModerationRestoreRefusedBanStandsError).banId).toBe(s.banId);
    } finally {
      await finish(imposer, restorer);
    }
    // Committed state: the membership's latest act is still the termination.
    const { rows } = await pool.query<{ action: string }>(
      'SELECT action FROM member_moderation_actions WHERE member_id = $1 ORDER BY acted_at DESC, created_at DESC LIMIT 1',
      [s.memberId],
    );
    expect(rows[0]?.action).toBe('terminate');
  });

  it('leg 2 — the restore holds the person: the imposition WAITS, then its re-confirmation finds the membership restored', async () => {
    const s = await seed();
    // The orchestrator's pre-read, BEFORE its transaction (servicePool in production; the superuser here): terminated ⇒ key_only.
    const reader = await pool.connect();
    const preRead = await readFraudBanSubjectMemberships(bindScopedDb(reader), s.blind).finally(() => reader.release());
    expect(preRead.map((m) => [m.memberId, m.moderationStatus])).toEqual([[s.memberId, 'terminated']]);

    const restorer = await opened(s.p);
    const imposer = await opened(s.p);
    try {
      const restored = await restore(restorer, s.p, s.memberId); // takes the person; uncommitted
      expect(restored.toStatus).toBe('none');
      const imposerPid = await pidOf(imposer); // read BEFORE the racing call queues on this connection
      const attempt = imposeOn(imposer, s).then(
        (r) => r,
        (e: unknown) => e,
      );
      expect(await waitsOnAdvisoryLock(imposerPid)).toBe(true);
      await restorer.query('COMMIT');
      expect(await attempt).toMatchObject({ banId: s.banId, replayed: false });
      // The orchestrator's in-scope re-confirmation (AC4) now sees the restore ⇒ `memberships_changed`, nothing commits.
      expect(await reconfirmFraudBanMembership(bindScopedDb(imposer), preRead[0]!, s.blind)).toBe(false);
    } finally {
      await finish(restorer, imposer);
    }
  });
});

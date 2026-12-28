// Two people act on one contribution-amount change at the same moment — Story 7.21 (AC 13; `2026-12-27-673`).
//
// ⚠ THE RACE IS FORCED: A is held open until B is SEEN waiting for the Pariwar's lock (`_lock-wait.ts`), ⛔ not for a fixed time. Every act runs
// as `twt_app` on its own connection, with real COMMITs. ⭐ Without the lock B never waits, and the leg fails whatever the machine's load.

import { randomUUID } from 'node:crypto';

import pg from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { bindScopedDb, setPariwarScope, type Db } from '../../../src/db.js';
import { type FixedAmountProposalId, type PariwarId, pariwarId as toPariwarId } from '../../../src/ids/index.js';
import * as amount from '../../../src/pool/index.js';
import { backendPid, waitUntilWaitingForAdvisoryLock } from '../_lock-wait.js';

const DATABASE_URL = process.env['DATABASE_URL'];
const TIMEOUT = 20_000;

type Act = (db: Db) => Promise<unknown>;

describe.skipIf(!DATABASE_URL)('contribution amount — two people, one change (own-committing)', () => {
  let pool: pg.Pool;
  const pariwars: string[] = [];
  const users: string[] = [];

  beforeAll(() => {
    pool = new pg.Pool({ connectionString: DATABASE_URL, max: 6 });
  });

  afterAll(async () => {
    for (const table of ['pool_fixed_amount_emergency_attestations', 'pool_fixed_amount_schedule', 'pool_fixed_amount_proposals', 'role_grants']) {
      await pool.query(`DELETE FROM ${table} WHERE pariwar_id = ANY($1::uuid[])`, [pariwars]);
    }
    await pool.query('DELETE FROM users WHERE id = ANY($1::uuid[])', [users]);
    await pool.end();
  });

  /** A fresh Pariwar with `n` trustees. */
  async function world(n = 3): Promise<{ pid: PariwarId; trustees: string[] }> {
    const pid = toPariwarId(randomUUID());
    pariwars.push(pid);
    const trustees = Array.from({ length: n }, () => randomUUID() as string);
    users.push(...trustees);
    for (const id of trustees) {
      await pool.query(`INSERT INTO users (id, display_name) VALUES ($1, 'Trustee')`, [id]);
      await pool.query(`INSERT INTO role_grants (user_id, pariwar_id, role, scope_dimension, scope_value) VALUES ($1, $2, 'trustee_panel', 'pariwar', $3)`, [id, pid, pid]);
    }
    return { pid, trustees };
  }

  async function begin(pid: PariwarId): Promise<pg.PoolClient> {
    const client = await pool.connect();
    await client.query('BEGIN');
    await client.query('SET LOCAL ROLE twt_app');
    await setPariwarScope(client, pid);
    return client;
  }
  async function committed<T>(pid: PariwarId, act: (db: Db) => Promise<T>): Promise<T> {
    const client = await begin(pid);
    try {
      const out = await act(bindScopedDb(client));
      await client.query('COMMIT');
      return out;
    } finally {
      await client.query('ROLLBACK').catch(() => undefined);
      client.release();
    }
  }

  /** A acts and is held open; B acts and is seen WAITING for the lock; then A commits. Returns what B got (`null` = it succeeded). */
  async function race(pid: PariwarId, actA: Act, actB: Act): Promise<unknown> {
    const a = await begin(pid);
    const b = await begin(pid);
    let bError: unknown = null;
    try {
      const bPid = await backendPid(b);
      await actA(bindScopedDb(a));
      const bDone = actB(bindScopedDb(b)).then(
        () => b.query('COMMIT').then(() => undefined),
        (err: unknown) => {
          bError = err;
        },
      );
      await waitUntilWaitingForAdvisoryLock(pool, bPid);
      await a.query('COMMIT');
      await bDone;
    } finally {
      await a.query('ROLLBACK').catch(() => undefined);
      await b.query('ROLLBACK').catch(() => undefined);
      a.release();
      b.release();
    }
    return bError;
  }

  const enter = (pid: PariwarId, actorId: string, fixedAmount = 310) => (db: Db) =>
    amount.enterFixedAmountProposal(db, { pariwarId: pid, kind: 'first', expectedVersion: null, fixedAmount, requestedFrom: null, reason: 'race', actorId, actorDisplay: 'T' });
  const approve = (pid: PariwarId, proposalId: FixedAmountProposalId, actorId: string) => (db: Db) =>
    amount.approveFixedAmountProposal(db, { pariwarId: pid, proposalId, actorId, actorDisplay: 'T', emergency: false });
  const withdraw = (pid: PariwarId, proposalId: FixedAmountProposalId, actorId: string) => (db: Db) =>
    amount.withdrawFixedAmountProposal(db, { pariwarId: pid, proposalId, actorId, actorDisplay: 'T' });

  const stored = async (pid: PariwarId) => ({
    amounts: (await pool.query<{ a: number }>('SELECT fixed_amount AS a FROM pool_fixed_amount_schedule WHERE pariwar_id = $1', [pid])).rows.map((r) => r.a),
    changes: (
      await pool.query<{ approved: string | null; closed: string | null }>(
        'SELECT approved_by_actor_id AS approved, close_reason AS closed FROM pool_fixed_amount_proposals WHERE pariwar_id = $1',
        [pid],
      )
    ).rows,
  });

  it('⭐⭐ two trustees approve the same change: one amount, the second is told it is settled', async () => {
    const { pid, trustees } = await world();
    const p = await committed(pid, enter(pid, trustees[0]!));
    const err = await race(pid, approve(pid, p.proposalId, trustees[1]!), approve(pid, p.proposalId, trustees[2]!));
    expect(err).toBeInstanceOf(amount.PoolFixedAmountProposalSettledError);
    expect(await stored(pid)).toEqual({ amounts: [310], changes: [{ approved: trustees[1], closed: null }] });
  }, TIMEOUT);

  it('⭐⭐ an approval, then a withdrawal: the amount stands and the withdrawal is refused', async () => {
    const { pid, trustees } = await world();
    const p = await committed(pid, enter(pid, trustees[0]!));
    const err = await race(pid, approve(pid, p.proposalId, trustees[1]!), withdraw(pid, p.proposalId, trustees[0]!));
    expect(err).toBeInstanceOf(amount.PoolFixedAmountProposalSettledError);
    expect(await stored(pid)).toEqual({ amounts: [310], changes: [{ approved: trustees[1], closed: null }] });
  }, TIMEOUT);

  it('⭐⭐ a withdrawal, then an approval: no amount is set', async () => {
    const { pid, trustees } = await world();
    const p = await committed(pid, enter(pid, trustees[0]!));
    const err = await race(pid, withdraw(pid, p.proposalId, trustees[0]!), approve(pid, p.proposalId, trustees[1]!));
    expect(err).toBeInstanceOf(amount.PoolFixedAmountProposalSettledError);
    expect(await stored(pid)).toEqual({ amounts: [], changes: [{ approved: null, closed: 'withdrawn' }] });
  }, TIMEOUT);

  it('⭐⭐ two trustees enter a change: one waits, the second is told that another is waiting', async () => {
    const { pid, trustees } = await world();
    const err = await race(pid, enter(pid, trustees[0]!), enter(pid, trustees[1]!, 999));
    expect(err).toBeInstanceOf(amount.PoolFixedAmountAlreadyWaitingError);
    expect((await stored(pid)).changes).toHaveLength(1);
  }, TIMEOUT);

  it('⭐ the 168 hours are judged by the clock read AFTER the lock: a change that runs out while the approval waits is refused', async () => {
    const { pid, trustees } = await world();
    const p = await committed(pid, enter(pid, trustees[0]!));
    // It runs out 1.5 seconds from now, on the database's clock.
    await pool.query(`UPDATE pool_fixed_amount_proposals SET entered_at = clock_timestamp() - interval '168 hours' + interval '1500 milliseconds' WHERE proposal_id = $1`, [p.proposalId]);
    const holdPastTheEnd: Act = async (db) => {
      await amount.lockAndAssertExpectedVersion(db, pid, null);
    };
    const a = await begin(pid);
    const b = await begin(pid);
    try {
      await holdPastTheEnd(bindScopedDb(a));
      const bPid = await backendPid(b);
      const got = approve(pid, p.proposalId, trustees[1]!)(bindScopedDb(b)).then(
        () => null,
        (err: unknown) => err,
      );
      await waitUntilWaitingForAdvisoryLock(pool, bPid);
      await pool.query('SELECT pg_sleep(1.6)');
      await a.query('COMMIT');
      expect(await got).toBeInstanceOf(amount.PoolFixedAmountProposalExpiredError);
    } finally {
      await a.query('ROLLBACK').catch(() => undefined);
      await b.query('ROLLBACK').catch(() => undefined);
      a.release();
      b.release();
    }
  }, TIMEOUT);
});

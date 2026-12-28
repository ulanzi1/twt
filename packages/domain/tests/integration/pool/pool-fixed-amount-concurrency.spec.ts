// The contribution amount's write race, over two real connections — Story 11b.24 (AC 2, 3, 4; decision `2026-12-26-668`).
//
// All three acts (`scheduleStandardChange`, `applyEmergencyOverride`, and Story 7.20's `setFirstFixedAmount`) take one advisory lock per Pariwar and compare the version the
// person saw with the newest one INSIDE it. The second writer waits, re-reads, and is refused.
//
// ⚠ THE RACE IS FORCED: A is held open until B is SEEN waiting for the lock in `pg_locks` (`_lock-wait.ts`), ⛔ not for a fixed time:
// on a loaded machine B could start after A's COMMIT, and the leg was then green with the lock removed (code review 2026-12-27).
// ⭐ THE DISCRIMINATOR IS `actualVersion`: without the lock B collides on the unique index, and the 23505 backstop throws the SAME
// class with the SAME code, carrying the version B read BEFORE A committed. ⛔ Do not weaken that assertion.
//
// ⚠ Own-committing (a real race needs real COMMITs). A fresh Pariwar per test; the cleanup deletes only this suite's rows.

import { randomUUID } from 'node:crypto';

import pg from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { bindScopedDb, setPariwarScope, type Db } from '../../../src/db.js';
import { pariwarId as toPariwarId } from '../../../src/ids/index.js';
import {
  applyEmergencyOverride,
  PoolFixedAmountVersionConflictError,
  scheduleStandardChange,
  setFirstFixedAmount,
} from '../../../src/pool/index.js';
import { backendPid, waitUntilWaitingForAdvisoryLock, waitUntilWaitingForLock } from '../_lock-wait.js';

const DATABASE_URL = process.env['DATABASE_URL'];
const hasDatabase = Boolean(DATABASE_URL);
const TIMEOUT = 20_000;
const DAY_MS = 24 * 60 * 60 * 1000;

type Write = (db: Db, pariwar: string, expectedVersion: number | null, amount: number) => Promise<unknown>;

const standard: Write = (db, pariwar, expectedVersion, amount) =>
  scheduleStandardChange(db, {
    pariwarId: toPariwarId(pariwar),
    proposalId: null,
    expectedVersion,
    fixedAmount: amount,
    effectiveFrom: new Date(Date.now() + 120 * DAY_MS),
    actorId: 'trustee-a',
  });

const emergency: Write = (db, pariwar, expectedVersion, amount) =>
  applyEmergencyOverride(db, {
    pariwarId: toPariwarId(pariwar),
    proposalId: null,
    expectedVersion,
    fixedAmount: amount,
    effectiveFrom: new Date(Date.now() + 1000),
    documentedReason: 'race fixture',
    panel: [
      { actor_id: 'trustee-a', actor_display: 'Trustee A' },
      { actor_id: 'trustee-b', actor_display: 'Trustee B' },
    ],
    attestedByActor: 'trustee-a',
    attestedDisplay: 'Trustee A',
  });

/** Story 7.20 — the first amount: no date, in force at once. */
const first: Write = (db, pariwar, expectedVersion, amount) =>
  setFirstFixedAmount(db, { pariwarId: toPariwarId(pariwar), proposalId: null, expectedVersion, fixedAmount: amount, actorId: 'trustee-a' });

describe.skipIf(!hasDatabase)('contribution amount — two-connection write race (own-committing)', () => {
  let pool: pg.Pool;
  const createdPariwars: string[] = [];

  beforeAll(() => {
    pool = new pg.Pool({ connectionString: DATABASE_URL, max: 6 });
  });

  afterAll(async () => {
    const client = await pool.connect();
    try {
      for (const table of ['pool_fixed_amount_emergency_attestations', 'pool_fixed_amount_schedule']) {
        await client.query(`DELETE FROM ${table} WHERE pariwar_id = ANY($1::uuid[])`, [createdPariwars]);
      }
    } catch (e) {
      console.error('[pool-fixed-amount-concurrency.spec] cleanup:', (e as Error).message);
    } finally {
      client.release();
    }
    await pool.end();
  });

  function freshPariwar(): string {
    const id = randomUUID();
    createdPariwars.push(id);
    return id;
  }

  async function beginScoped(pariwar: string): Promise<pg.PoolClient> {
    const client = await pool.connect();
    await client.query('BEGIN');
    // ⚠ As the owner, ⛔ twt_app: 0264 refuses the app role an amount with no approval. These legs are about the acts' lock and version check;
    // the same races between two people entering and approving are in `fixed-amount-proposals-concurrency.spec.ts`.
    await setPariwarScope(client, toPariwarId(pariwar));
    return client;
  }

  /** A writes and is held open; B writes meanwhile and is seen WAITING for the lock; only then A commits. Returns what B got. */
  async function race(pariwar: string, expectedVersion: number | null, writeA: Write, writeB: Write): Promise<unknown> {
    let bError: unknown = null;
    const a = await beginScoped(pariwar);
    const b = await beginScoped(pariwar);
    try {
      const bPid = await backendPid(b);
      await writeA(bindScopedDb(a), pariwar, expectedVersion, 600);
      const bWrite = (async () => {
        try {
          await writeB(bindScopedDb(b), pariwar, expectedVersion, 999);
          await b.query('COMMIT');
        } catch (err) {
          bError = err;
          await b.query('ROLLBACK').catch(() => undefined);
        }
      })();
      // ⭐ Without the lock B never waits for it, and this throws: the leg fails whatever the machine's load.
      let notWaiting: unknown = null;
      await waitUntilWaitingForAdvisoryLock(pool, bPid).catch((err: unknown) => {
        notWaiting = err;
      });
      await a.query(notWaiting === null ? 'COMMIT' : 'ROLLBACK');
      await bWrite;
      if (notWaiting !== null) throw new Error(`${(notWaiting as Error).message}; writer B ended with: ${String(bError ?? 'no error')}`);
    } finally {
      await a.query('ROLLBACK').catch(() => undefined);
      await b.query('ROLLBACK').catch(() => undefined);
      a.release();
      b.release();
    }
    return bError;
  }

  async function stored(pariwar: string): Promise<{ rows: { version: number; fixed_amount: number }[]; attestations: number }> {
    const client = await beginScoped(pariwar);
    try {
      const rows = await client.query<{ version: number; fixed_amount: number }>(
        'SELECT version, fixed_amount FROM pool_fixed_amount_schedule WHERE pariwar_id = $1 ORDER BY version',
        [pariwar],
      );
      const att = await client.query('SELECT 1 FROM pool_fixed_amount_emergency_attestations WHERE pariwar_id = $1', [pariwar]);
      return { rows: rows.rows, attestations: att.rows.length };
    } finally {
      await client.query('ROLLBACK').catch(() => undefined);
      client.release();
    }
  }

  const paths: [string, Write, number][] = [
    ['standard', standard, 0],
    ['emergency', emergency, 1],
  ];
  for (const [name, write, attestationsPerWrite] of paths) {
    it(
      `⭐⭐ ${name}: two FIRST saves, both sending null — one lands, the other is refused carrying version 1`,
      async () => {
        const pariwar = freshPariwar();
        const err = await race(pariwar, null, write, write);
        expect(err).toBeInstanceOf(PoolFixedAmountVersionConflictError);
        expect((err as PoolFixedAmountVersionConflictError).code).toBe('pool.fixed_amount_version_conflict');
        expect((err as PoolFixedAmountVersionConflictError).expectedVersion).toBeNull();
        expect((err as PoolFixedAmountVersionConflictError).actualVersion).toBe(1); // ⭐ the discriminator
        expect(await stored(pariwar)).toEqual({
          rows: [{ version: 1, fixed_amount: 600 }],
          attestations: attestationsPerWrite,
        });
      },
      TIMEOUT,
    );

    it(
      `⭐⭐ ${name}: two saves from the same page at version 1 — the second is refused carrying version 2`,
      async () => {
        const pariwar = freshPariwar();
        const seed = await beginScoped(pariwar);
        try {
          await first(bindScopedDb(seed), pariwar, null, 500);
          await seed.query('COMMIT');
        } finally {
          await seed.query('ROLLBACK').catch(() => undefined);
          seed.release();
        }
        const err = await race(pariwar, 1, write, write);
        expect(err).toBeInstanceOf(PoolFixedAmountVersionConflictError);
        expect((err as PoolFixedAmountVersionConflictError).expectedVersion).toBe(1);
        expect((err as PoolFixedAmountVersionConflictError).actualVersion).toBe(2); // ⭐ the discriminator
        expect(await stored(pariwar)).toEqual({
          rows: [
            { version: 1, fixed_amount: 500 },
            { version: 2, fixed_amount: 600 },
          ],
          attestations: attestationsPerWrite,
        });
      },
      TIMEOUT,
    );
  }

  // ── Story 7.20 (AC 8) — two people set the FIRST amount at the same moment ──
  for (const [name, writeA, writeB] of [
    ['two first amounts', first, first],
    ['a first amount, then a standard change from the same empty page', first, standard],
    ['a standard change, then a first amount from the same empty page', standard, first],
  ] as [string, Write, Write][]) {
    it(
      `⭐⭐ first amount — ${name}: exactly one is stored, the other is refused carrying version 1`,
      async () => {
        const pariwar = freshPariwar();
        const err = await race(pariwar, null, writeA, writeB);
        expect(err).toBeInstanceOf(PoolFixedAmountVersionConflictError);
        expect((err as PoolFixedAmountVersionConflictError).actualVersion).toBe(1); // ⭐ the discriminator
        expect((await stored(pariwar)).rows).toEqual([{ version: 1, fixed_amount: 600 }]);
      },
      TIMEOUT,
    );
  }

  it(
    '⭐ the first amount starts at the clock read AFTER the lock: never before the moment it could be stored',
    async () => {
      // B begins (its `now()` is fixed there), then waits for the lock while A holds it. With `now()` B's amount would claim to have been
      // in force from before the wait, and an approval refused during the wait would look wrong afterwards.
      const pariwar = freshPariwar();
      const a = await beginScoped(pariwar);
      const b = await beginScoped(pariwar);
      let released: Date | undefined;
      try {
        await a.query('SELECT pg_advisory_xact_lock(hashtext($1))', [pariwar]);
        const bPid = await backendPid(b);
        const bWrite = first(bindScopedDb(b), pariwar, null, 310).then(() => b.query('COMMIT'));
        await waitUntilWaitingForAdvisoryLock(pool, bPid);
        released = (await pool.query<{ t: Date }>('SELECT clock_timestamp() AS t')).rows[0]!.t;
        await a.query('ROLLBACK');
        await bWrite;
      } finally {
        await a.query('ROLLBACK').catch(() => undefined);
        await b.query('ROLLBACK').catch(() => undefined);
        a.release();
        b.release();
      }
      const row = (await pool.query<{ effective_from: Date }>('SELECT effective_from FROM pool_fixed_amount_schedule WHERE pariwar_id = $1', [pariwar])).rows[0]!;
      expect(row.effective_from.getTime()).toBeGreaterThanOrEqual(released.getTime());
    },
    TIMEOUT,
  );

  it(
    '⭐ the two paths share ONE lock: a standard save and an emergency save from the same page — the second is refused carrying version 2',
    async () => {
      const pariwar = freshPariwar();
      const seed = await beginScoped(pariwar);
      try {
        await first(bindScopedDb(seed), pariwar, null, 500);
        await seed.query('COMMIT');
      } finally {
        await seed.query('ROLLBACK').catch(() => undefined);
        seed.release();
      }
      const err = await race(pariwar, 1, standard, emergency);
      expect(err).toBeInstanceOf(PoolFixedAmountVersionConflictError);
      expect((err as PoolFixedAmountVersionConflictError).actualVersion).toBe(2);
      expect(await stored(pariwar)).toEqual({
        rows: [
          { version: 1, fixed_amount: 500 },
          { version: 2, fixed_amount: 600 },
        ],
        attestations: 0, // the refused emergency left no attestation
      });
    },
    TIMEOUT,
  );

  it(
    '⭐ THE 23505 BACKSTOP: a row written WITHOUT the lock collides with a save — the save gets the conflict class, ⛔ not a bare 23505',
    async () => {
      // The only way past the lock is a writer that does not take it. A inserts version 1 raw and is held open; B takes the lock,
      // reads no schedule, passes its own `null` check and waits on A's index entry; A commits; B's insert is a unique violation.
      // ⚠ `actualVersion` is then the `null` B read under the lock: after a 23505 the transaction is aborted and cannot read again.
      const pariwar = freshPariwar();
      let bError: unknown = null;
      const a = await beginScoped(pariwar);
      const b = await beginScoped(pariwar);
      try {
        await a.query(
          `INSERT INTO pool_fixed_amount_schedule (pariwar_id, version, fixed_amount, effective_from, effective_until, change_type, created_by_actor)
           VALUES ($1, 1, 500, now(), NULL, 'standard', 'raw-writer')`,
          [pariwar],
        );
        const bPid = await backendPid(b);
        const bWrite = (async () => {
          try {
            await standard(bindScopedDb(b), pariwar, null, 999);
            await b.query('COMMIT');
          } catch (err) {
            bError = err;
            await b.query('ROLLBACK').catch(() => undefined);
          }
        })();
        // B is blocked on A's uncommitted index entry (A never took the advisory lock): commit A only once B is seen waiting there.
        let notWaiting: unknown = null;
        await waitUntilWaitingForLock(pool, bPid, 'transactionid').catch((err: unknown) => {
          notWaiting = err;
        });
        await a.query(notWaiting === null ? 'COMMIT' : 'ROLLBACK');
        await bWrite;
        if (notWaiting !== null) throw new Error(`${(notWaiting as Error).message}; writer B ended with: ${String(bError ?? 'no error')}`);
      } finally {
        await a.query('ROLLBACK').catch(() => undefined);
        await b.query('ROLLBACK').catch(() => undefined);
        a.release();
        b.release();
      }
      expect(bError).toBeInstanceOf(PoolFixedAmountVersionConflictError);
      expect((bError as PoolFixedAmountVersionConflictError).code).toBe('pool.fixed_amount_version_conflict');
      expect((bError as PoolFixedAmountVersionConflictError).expectedVersion).toBeNull();
      expect((bError as PoolFixedAmountVersionConflictError).actualVersion).toBeNull();
      expect((await stored(pariwar)).rows).toEqual([{ version: 1, fixed_amount: 500 }]);
    },
    TIMEOUT,
  );

  it(
    '⭐ THE 23505 BACKSTOP, the attestation: an attestation written WITHOUT the lock collides with an emergency save — the conflict class, and no schedule row',
    async () => {
      // The second 23505 arm (`applyEmergencyOverride`, the attestation insert). A inserts the attestation for version 1 raw and is
      // held open; B's emergency save writes schedule version 1 and then waits on A's index entry; A commits; B's insert collides.
      const pariwar = freshPariwar();
      let bError: unknown = null;
      const a = await beginScoped(pariwar);
      const b = await beginScoped(pariwar);
      try {
        const bPid = await backendPid(b);
        await a.query(
          `INSERT INTO pool_fixed_amount_emergency_attestations
             (pariwar_id, schedule_version, fixed_amount, panel, attested_by_actor, attested_display, documented_reason)
           VALUES ($1, 1, 500, $2::jsonb, 'raw-writer', 'Raw Writer', 'A row written without the lock (23505 backstop leg).')`,
          [pariwar, JSON.stringify([{ actor_id: 'x', actor_display: 'X' }, { actor_id: 'y', actor_display: 'Y' }])],
        );
        const bWrite = (async () => {
          try {
            await emergency(bindScopedDb(b), pariwar, null, 999);
            await b.query('COMMIT');
          } catch (err) {
            bError = err;
            await b.query('ROLLBACK').catch(() => undefined);
          }
        })();
        let notWaiting: unknown = null;
        await waitUntilWaitingForLock(pool, bPid, 'transactionid').catch((err: unknown) => {
          notWaiting = err;
        });
        await a.query(notWaiting === null ? 'COMMIT' : 'ROLLBACK');
        await bWrite;
        if (notWaiting !== null) throw new Error(`${(notWaiting as Error).message}; writer B ended with: ${String(bError ?? 'no error')}`);
      } finally {
        await a.query('ROLLBACK').catch(() => undefined);
        await b.query('ROLLBACK').catch(() => undefined);
        a.release();
        b.release();
      }
      expect(bError).toBeInstanceOf(PoolFixedAmountVersionConflictError);
      expect((bError as PoolFixedAmountVersionConflictError).code).toBe('pool.fixed_amount_version_conflict');
      // B's schedule row went with its transaction: the schedule and its attestation are written together or not at all.
      expect(await stored(pariwar)).toEqual({ rows: [], attestations: 1 });
    },
    TIMEOUT,
  );

  it(
    'the lock is PER PARIWAR — a write to another tenant does not wait for a held one',
    async () => {
      const one = freshPariwar();
      const two = freshPariwar();
      const a = await beginScoped(one);
      const b = await beginScoped(two);
      try {
        await standard(bindScopedDb(a), one, null, 600);
        await standard(bindScopedDb(b), two, null, 700); // hangs to the timeout if the key stops depending on the Pariwar
        await b.query('COMMIT');
        await a.query('COMMIT');
      } finally {
        await a.query('ROLLBACK').catch(() => undefined);
        await b.query('ROLLBACK').catch(() => undefined);
        a.release();
        b.release();
      }
      expect((await stored(two)).rows).toEqual([{ version: 1, fixed_amount: 700 }]);
    },
    TIMEOUT,
  );
});

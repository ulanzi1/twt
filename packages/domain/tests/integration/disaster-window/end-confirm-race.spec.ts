// The two-account END under a TRUE two-connection race — live-DB, own-committing (Story 14.1a; AC4, AC11; N4, N5).
//
// ⚠ Own-committing (⛔ `setupLiveDb`): a race needs REAL concurrent transactions on SEPARATE pool clients (the
// `throttle-concurrency.spec.ts` pattern). Every leg uses a FRESH random Pariwar; the `afterAll` sweep deletes by `pariwar_id`
// through the replica role (the new tables and `role_grants` included), then the seeded `users` rows no grant references.
//
// The interleaving is FORCED, ⛔ left to timing: transaction 1 confirms the end and stays OPEN (holding the Pariwar's window lock);
// transaction 2 starts its own confirm of the SAME proposal and the spec WAITS until `pg_locks` shows it blocked on THAT
// `disaster.window:` advisory lock (it throws if it never does — what happens with the lock removed: the leg is RED). Then 1 commits
// and 2 is awaited: exactly one confirm wins, the other is refused (`DisasterWindowEndProposalNotOpenError`) — ⛔ two ends, ⛔ a
// second `disaster.ended`.

import { randomUUID } from 'node:crypto';
import { setTimeout as sleep } from 'node:timers/promises';

import pg from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { bindScopedDb, setPariwarScope } from '../../../src/db.js';
import {
  DisasterWindowEndProposalNotOpenError,
  confirmDisasterWindowEnd,
  disasterWindowLockKey,
  proposeDisasterWindowEnd,
} from '../../../src/disaster-window/index.js';
import { pariwarId as toPariwarId } from '../../../src/ids/index.js';
import type { PariwarId } from '../../../src/ids/index.js';
import { declareWindow, privateActors } from './_fixtures.js';

const DATABASE_URL = process.env['DATABASE_URL'];
const hasDatabase = Boolean(DATABASE_URL);

describe.skipIf(!hasDatabase)('the two-account end — two confirms of one proposal race (own-committing)', { timeout: 60000 }, () => {
  let pool: pg.Pool;
  const pariwars: string[] = [];
  // PRIVATE accounts (fresh ids): this file COMMITS its `users` rows and sweeps them below — on the shared fixed ids that sweep races the
  // other files' rolled-back `users` + `role_grants` inserts (`_fixtures.ts` `privateActors`).
  const actors = privateActors();
  const [ALICE, BOB, CAROL] = actors.carriers;

  beforeAll(() => {
    pool = new pg.Pool({ connectionString: DATABASE_URL, max: 4 });
  });

  afterAll(async () => {
    if (!pool) return;
    const admin = await pool.connect();
    try {
      // LOUD on failure (one failing DELETE aborts the tx and COMMIT would silently roll back) — the sibling spec's posture.
      await admin.query('BEGIN');
      await admin.query("SET LOCAL session_replication_role = 'replica'");
      const { rows } = await admin.query<{ table_name: string }>(
        `SELECT c.table_name FROM information_schema.columns c
           JOIN information_schema.tables t ON t.table_schema = c.table_schema AND t.table_name = c.table_name
          WHERE c.table_schema = 'public' AND c.column_name = 'pariwar_id' AND t.table_type = 'BASE TABLE'`,
      );
      for (const { table_name } of rows) {
        await admin.query(`DELETE FROM "${table_name}" WHERE pariwar_id::text = ANY($1)`, [pariwars]);
      }
      await admin.query(
        `DELETE FROM users u WHERE u.id::text = ANY($1) AND NOT EXISTS (SELECT 1 FROM role_grants g WHERE g.user_id = u.id)`,
        [[...actors.carriers, ...actors.trustees]],
      );
      await admin.query('COMMIT');
    } catch (e) {
      await admin.query('ROLLBACK').catch(() => undefined);
      throw e;
    } finally {
      admin.release();
      await pool.end();
    }
  }, 120000);

  async function openTx(pid: string) {
    const client = await pool.connect();
    await client.query('BEGIN');
    await client.query('SET LOCAL ROLE twt_app');
    await setPariwarScope(client, pid);
    let done = false;
    const finish = async (sql: string) => {
      if (done) return;
      done = true;
      await client.query(sql).catch(() => undefined);
      client.release();
    };
    return { client, db: bindScopedDb(client), commit: () => finish('COMMIT'), rollback: () => finish('ROLLBACK') };
  }

  async function onOwnTx<T>(pid: string, fn: (db: ReturnType<typeof bindScopedDb>) => Promise<T>): Promise<T> {
    const t = await openTx(pid);
    try {
      const out = await fn(t.db);
      await t.client.query('COMMIT');
      t.client.release();
      return out;
    } catch (err) {
      await t.rollback();
      throw err;
    }
  }

  /** Wait until a backend is ACTUALLY blocked on this Pariwar's `disaster.window:` advisory lock — ⛔ a fixed sleep. */
  async function waitUntilBlockedOnWindowLock(pid: string): Promise<void> {
    const watcher = await pool.connect();
    try {
      const deadline = Date.now() + 8000;
      for (;;) {
        const { rows } = await watcher.query(
          `SELECT 1 FROM pg_locks WHERE locktype = 'advisory' AND NOT granted AND ((classid::bigint << 32) | objid::bigint) = hashtext($1)::bigint`,
          [disasterWindowLockKey(pid)],
        );
        if (rows.length > 0) return;
        if (Date.now() > deadline) throw new Error(`no backend ever blocked on the disaster.window lock of ${pid} — the interleaving was not forced`);
        await sleep(20);
      }
    } finally {
      watcher.release();
    }
  }

  it('two concurrent confirms of ONE end proposal (by two different carriers) ⇒ exactly one ends the window; the other is refused', async () => {
    const pid: PariwarId = toPariwarId(randomUUID());
    pariwars.push(pid);
    const { window } = await onOwnTx(pid, (db) => declareWindow(db, pid, { actors }));
    const proposal = await onOwnTx(pid, (db) =>
      proposeDisasterWindowEnd(db, { pariwarId: pid, windowId: window.windowId, actorId: ALICE, actorDisplay: 'Alice', reason: 'The flood waters have gone down.' }),
    );

    const t1 = await openTx(pid);
    const t2 = await openTx(pid);
    try {
      await confirmDisasterWindowEnd(t1.db, { pariwarId: pid, proposalId: proposal.proposalId, actorId: BOB, actorDisplay: 'Bob' });
      const second = confirmDisasterWindowEnd(t2.db, { pariwarId: pid, proposalId: proposal.proposalId, actorId: CAROL, actorDisplay: 'Carol' });
      const settled = second.then(
        () => null,
        (e: unknown) => e,
      );
      await waitUntilBlockedOnWindowLock(pid);
      await t1.commit();
      const err = await settled;
      expect(err).toBeInstanceOf(DisasterWindowEndProposalNotOpenError);
    } finally {
      await t1.rollback();
      await t2.rollback();
    }

    const check = await pool.connect();
    try {
      await check.query('BEGIN');
      await check.query("SET LOCAL session_replication_role = 'origin'");
      const w = (await check.query('SELECT end_reason, ended_by_actor_id FROM pariwar_disaster_windows WHERE window_id = $1', [window.windowId])).rows[0];
      expect(w).toEqual({ end_reason: 'ended_early', ended_by_actor_id: BOB });
      const ends = (await check.query(`SELECT count(*)::int AS n FROM events_log WHERE stream_id = $1 AND event_type = 'disaster.ended'`, [window.windowId])).rows[0];
      expect(ends.n).toBe(1);
      await check.query('ROLLBACK');
    } finally {
      check.release();
    }
  });
});

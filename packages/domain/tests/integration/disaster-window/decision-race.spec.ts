// The recorded Panel decision's writes under a TRUE two-connection race — live-DB, own-committing (Story 14.1a review; checklist
// family 2 — "advisory-lock serialization covers ALL entry paths").
//
// ⚠ Own-committing (⛔ `setupLiveDb`), the `end-confirm-race.spec.ts` pattern: every leg uses a FRESH random Pariwar and PRIVATE accounts
// (`privateActors`); the `afterAll` sweep deletes by `pariwar_id` through the replica role, then the seeded `users` rows.
//
// The interleaving is FORCED, ⛔ left to timing: transaction 1 acts and stays OPEN (holding the Pariwar's `disaster.window:` advisory
// lock); transaction 2 starts and the spec WAITS until `pg_locks` shows it blocked on THAT lock (it throws if it never does — what happens
// with the lock removed: the leg is RED). Then 1 commits and 2 is awaited.
//   · two trustees confirm ONE pending decision ⇒ one wins, the other is refused as no longer pending;
//   · a REVOKE of a decision commits while a window confirm on it waits ⇒ the confirm is refused (the decision is no longer live) and the
//     window stays pending — the two acts never interleave.

import { randomUUID } from 'node:crypto';
import { setTimeout as sleep } from 'node:timers/promises';

import pg from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { bindScopedDb, setPariwarScope } from '../../../src/db.js';
import {
  DisasterDecisionNotPendingError,
  DisasterWindowDecisionNotLiveError,
  confirmDisasterDecision,
  confirmDisasterWindow,
  disasterWindowLockKey,
  revokeDisasterDecision,
} from '../../../src/disaster-window/index.js';
import { pariwarId as toPariwarId } from '../../../src/ids/index.js';
import type { PariwarId } from '../../../src/ids/index.js';
import { privateActors, proposeOnDecision, recordLiveDecision } from './_fixtures.js';

const DATABASE_URL = process.env['DATABASE_URL'];
const hasDatabase = Boolean(DATABASE_URL);

describe.skipIf(!hasDatabase)('recorded Panel decisions — the writes race under the window lock (own-committing)', { timeout: 60000 }, () => {
  let pool: pg.Pool;
  const pariwars: string[] = [];
  // PRIVATE accounts (fresh ids): this file COMMITS its `users` rows and sweeps them below — on the shared fixed ids that sweep races the
  // other files' rolled-back `users` + `role_grants` inserts (`_fixtures.ts` `privateActors`).
  const actors = privateActors();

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

  it('two trustees confirm ONE pending decision at once ⇒ exactly one confirms it; the other is refused (no longer pending)', async () => {
    const pid: PariwarId = toPariwarId(randomUUID());
    pariwars.push(pid);
    const [, T2, T3] = actors.trustees;
    const decision = await onOwnTx(pid, (db) => recordLiveDecision(db, pid, { actors, confirmer: null }));

    const t1 = await openTx(pid);
    const t2 = await openTx(pid);
    try {
      await confirmDisasterDecision(t1.db, { pariwarId: pid, decisionId: decision.decisionId, actorId: T2, actorDisplay: 'Trustee Two' });
      const second = confirmDisasterDecision(t2.db, { pariwarId: pid, decisionId: decision.decisionId, actorId: T3, actorDisplay: 'Trustee Three' });
      const settled = second.then(
        () => null,
        (e: unknown) => e,
      );
      await waitUntilBlockedOnWindowLock(pid);
      await t1.commit();
      expect(await settled).toBeInstanceOf(DisasterDecisionNotPendingError);
    } finally {
      await t1.rollback();
      await t2.rollback();
    }
    const check = await pool.connect();
    try {
      await check.query('BEGIN');
      await check.query("SET LOCAL session_replication_role = 'origin'");
      const d = (await check.query('SELECT confirmed_by_actor_id FROM pariwar_disaster_decisions WHERE decision_id = $1', [decision.decisionId])).rows[0];
      expect(d).toEqual({ confirmed_by_actor_id: T2 });
      await check.query('ROLLBACK');
    } finally {
      check.release();
    }
  });

  it('a REVOKE commits while a window confirm on that decision waits ⇒ the confirm is refused and the window stays pending', async () => {
    const pid: PariwarId = toPariwarId(randomUUID());
    pariwars.push(pid);
    const decision = await onOwnTx(pid, (db) => recordLiveDecision(db, pid, { actors }));
    const window = await onOwnTx(pid, (db) => proposeOnDecision(db, pid, { decisionId: decision.decisionId, actors }));

    const t1 = await openTx(pid);
    const t2 = await openTx(pid);
    try {
      await revokeDisasterDecision(t1.db, { pariwarId: pid, decisionId: decision.decisionId, actorId: actors.trustees[2], actorDisplay: 'Trustee Three', reason: 'The Panel lifted its decision.' });
      const second = confirmDisasterWindow(t2.db, { pariwarId: pid, windowId: window.windowId, actorId: actors.carriers[1], actorDisplay: 'Bob' });
      const settled = second.then(
        () => null,
        (e: unknown) => e,
      );
      await waitUntilBlockedOnWindowLock(pid);
      await t1.commit();
      expect(await settled).toBeInstanceOf(DisasterWindowDecisionNotLiveError);
    } finally {
      await t1.rollback();
      await t2.rollback();
    }
    const check = await pool.connect();
    try {
      await check.query('BEGIN');
      await check.query("SET LOCAL session_replication_role = 'origin'");
      const w = (await check.query('SELECT activated_at FROM pariwar_disaster_windows WHERE window_id = $1', [window.windowId])).rows[0];
      expect(w).toEqual({ activated_at: null });
      await check.query('ROLLBACK');
    } finally {
      check.release();
    }
  });
});

// Story 7.14 (AC3, AC4, AC5) — a statement that keeps failing, and the person who sets it aside. Real commits on real connections (READ
// COMMITTED, as in production); a waiting backend is SEEN waiting, never timed. Own-committing, under a fresh Pariwar.

import { randomUUID } from 'node:crypto';

import pg from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { closeCycleAlert, openCycleAlert } from '../../../src/alert/index.js';
import { bindScopedDb, setPariwarScope } from '../../../src/db.js';
import { pariwarId as toPariwarId, type PoolId } from '../../../src/ids/index.js';
import { bankStatementEntries } from '../../../src/schema/bank_statement_entries.js';
import { getCycleAlert } from '../../../src/reconciliation/matcher-reads.js';
import {
  appendStatementRead,
  appendStatementReadFailed,
  persistStatementEntriesUnlessSetAside,
  setStatementAside,
} from '../../../src/reconciliation/statement-read-write.js';
import { ALL_DAYS } from '../_helpers.js';
import { CLOSE_AT, seedCycleCommit, spawnToFrozen, type SpawnedCycle } from '../pool/_cycle-fixture.js';

const DATABASE_URL = process.env['DATABASE_URL'];
const DAY1 = '2026-12-24T06:00:00.000Z';
const DAY2 = '2026-12-25T06:00:00.000Z';

describe.skipIf(!DATABASE_URL)('Story 7.14 — setting a statement aside (own-committing)', () => {
  const pariwar = randomUUID();
  const pariwarId = toPariwarId(pariwar);
  const actorId = randomUUID();
  let pool: pg.Pool;
  let cycle: SpawnedCycle;
  let poolId: PoolId;

  beforeAll(async () => {
    pool = new pg.Pool({ connectionString: DATABASE_URL, max: 6, ssl: false });
    pool.on('error', (err) => console.error('[statement-set-aside pool]', err.message));
    cycle = await inTx(async (c) => {
      const spawned = await spawnToFrozen(c, pariwar, await seedCycleCommit(c, pariwar, 2));
      await openCycleAlert(c, { cycleId: spawned.cycleId as never });
      return spawned;
    });
    poolId = cycle.poolIds[0]!;
  });

  afterAll(async () => {
    if (!pool) return;
    const admin = await pool.connect();
    try {
      await admin.query('BEGIN');
      await admin.query("SET LOCAL session_replication_role = 'replica'");
      for (const table of ['bank_statement_entries', 'events_log', 'alerts', 'pool_snapshots', 'pools', 'cycle_freeze_commits', 'pool_fixed_amount_schedule']) {
        await admin.query(`DELETE FROM ${table} WHERE pariwar_id = $1`, [pariwar]);
      }
      await admin.query('COMMIT');
    } catch (e) {
      await admin.query('ROLLBACK').catch(() => undefined);
      console.error('[statement-set-aside] cleanup:', (e as Error).message);
    } finally {
      admin.release();
      await pool.end();
    }
  });

  async function open(scope: string = pariwar): Promise<{ client: pg.PoolClient; pid: number }> {
    const client = await pool.connect();
    await client.query('BEGIN');
    await setPariwarScope(client, scope);
    const { rows } = await client.query<{ pid: number }>('SELECT pg_backend_pid() AS pid');
    return { client, pid: rows[0]!.pid };
  }
  async function inTx<T>(fn: (client: pg.PoolClient) => Promise<T>, scope?: string): Promise<T> {
    const { client } = await open(scope);
    try {
      const result = await fn(client);
      await client.query('COMMIT');
      return result;
    } finally {
      await client.query('ROLLBACK').catch(() => undefined);
      client.release();
    }
  }

  async function upload(opts: { poolId?: PoolId; parsed?: boolean } = {}): Promise<string> {
    const target = opts.poolId ?? poolId;
    const id = randomUUID();
    const parsed = opts.parsed ?? true;
    await pool.query(
      `INSERT INTO events_log (event_id, stream_id, event_type, payload, event_version, actor_id, pariwar_id)
       SELECT $1, $2, 'reconciliation.statement-uploaded', $3::jsonb, max(event_version) + 1, NULL, $4 FROM events_log WHERE stream_id = $2`,
      [
        id, target,
        JSON.stringify({ poolId: target, claimCaseId: cycle.claimIds[0], bankCode: 'sbi', objectKey: `k/${id}`, parsed, parserVersion: parsed ? 'sbi@1' : null, rowsParsed: parsed ? 1 : 0, rowsRejected: 0, uploadedByRole: 'staff', ...(parsed ? ALL_DAYS : {}) }),
        pariwar,
      ],
    );
    return id;
  }
  const fail = (c: pg.PoolClient, id: string, failedAt: string) =>
    appendStatementReadFailed(c, { pariwarId, poolId, payload: { poolId, statementEventId: id, stage: 'fetch', failedAt } });
  const read = (c: pg.PoolClient, id: string, empty = false) =>
    appendStatementRead(c, { pariwarId, poolId, payload: { poolId, statementEventId: id, readAt: DAY2, ...(empty ? { empty: true as const } : {}) } });
  const setAside = (c: pg.PoolClient, id: string, scope = pariwarId) =>
    setStatementAside(c, { pariwarId: scope, statementEventId: id, reasonCode: 'stored_file_missing', actorId, now: new Date(DAY2) });
  async function failed(): Promise<string> {
    const id = await upload();
    await inTx((c) => fail(c, id, DAY1));
    await inTx((c) => fail(c, id, DAY2));
    return id;
  }
  async function eventsAbout(id: string): Promise<string[]> {
    const { rows } = await pool.query<{ t: string }>(
      `SELECT event_type AS t FROM events_log WHERE pariwar_id = $1 AND payload ->> 'statementEventId' = $2 ORDER BY event_version`,
      [pariwar, id],
    );
    return rows.map((r) => r.t.replace('reconciliation.statement-', ''));
  }

  it('AC3 — one failure per INDIAN day, whatever the UTC date', async () => {
    const id = await upload();
    expect(await inTx((c) => fail(c, id, '2026-12-24T18:29:59.000Z'))).toBe(true); // 24 Dec, 23:59 in India
    expect(await inTx((c) => fail(c, id, '2026-12-24T06:00:00.000Z'))).toBe(false); // the same Indian day
    expect(await inTx((c) => fail(c, id, '2026-12-24T18:30:00.000Z'))).toBe(true); // 25 Dec, 00:00 in India
    expect(await eventsAbout(id)).toEqual(['read-failed', 'read-failed']);
  });

  it('AC3 — nothing is recorded about a file already read, read as empty, or set aside', async () => {
    const done = await upload();
    await inTx((c) => read(c, done));
    const empty = await upload();
    await inTx((c) => read(c, empty, true));
    const aside = await failed();
    await inTx((c) => setAside(c, aside));
    for (const id of [done, empty, aside]) expect(await inTx((c) => fail(c, id, '2026-12-30T06:00:00.000Z'))).toBe(false);
  });

  it('AC4 — a file that failed on two days is set aside once, by the person; then the matcher cannot mark it read', async () => {
    const id = await failed();
    expect(await inTx((c) => setAside(c, id))).toEqual({ outcome: 'set_aside', poolId });
    expect(await inTx((c) => setAside(c, id))).toEqual({ outcome: 'refused', poolId, reason: 'already_set_aside' });
    expect(await inTx((c) => read(c, id))).toBe(false);
    const { rows } = await pool.query(
      `SELECT actor_id, stream_id, payload FROM events_log WHERE event_type = 'reconciliation.statement-set-aside' AND payload ->> 'statementEventId' = $1`,
      [id],
    );
    expect(rows).toEqual([
      { actor_id: actorId, stream_id: poolId, payload: { poolId, statementEventId: id, reasonCode: 'stored_file_missing', setAsideAt: DAY2 } },
    ]);
  });

  it('AC4 — each refusal, and nothing written', async () => {
    const waiting = await upload();
    const once = await upload();
    await inTx((c) => fail(c, once, DAY1));
    const unparsed = await upload({ parsed: false });
    for (const id of [waiting, once, unparsed]) expect(await inTx((c) => setAside(c, id))).toMatchObject({ outcome: 'refused', reason: 'not_failed' });

    for (const empty of [false, true]) {
      const id = await failed();
      await inTx((c) => read(c, id, empty));
      expect(await inTx((c) => setAside(c, id))).toMatchObject({ reason: 'already_read' });
    }

    const saved = await failed(); // F7: its rows are in the database; only a verdict is missing
    await inTx((c) =>
      bindScopedDb(c).insert(bankStatementEntries).values({
        entryId: randomUUID() as never, pariwarId, poolId, statementEventId: saved, claimCaseId: cycle.claimIds[0] as never, bankCode: 'sbi',
        transactionIdUtr: '1', senderVpa: null, amount: 1, transactionDate: '2026-07-20', entryType: 'credit', sourceAccount: null, parserVersion: 'sbi@1',
      }),
    );
    expect(await inTx((c) => setAside(c, saved))).toMatchObject({ reason: 'rows_saved' });
    for (const id of [waiting, unparsed, saved]) expect(await eventsAbout(id)).not.toContain('set-aside');
  });

  it('AC4 — unknown, another Pariwar’s, or not an upload: one answer', async () => {
    const id = await failed();
    const other = randomUUID();
    const { rows } = await pool.query<{ id: string }>(`SELECT event_id AS id FROM events_log WHERE stream_id = $1 AND event_type = 'pool.spawned'`, [poolId]);
    expect(await inTx((c) => setAside(c, randomUUID()))).toEqual({ outcome: 'not_found' });
    expect(await inTx((c) => setAside(c, rows[0]!.id))).toEqual({ outcome: 'not_found' });
    expect(await inTx((c) => setAside(c, id, toPariwarId(other)), other)).toEqual({ outcome: 'not_found' });
    expect(await eventsAbout(id)).toEqual(['read-failed', 'read-failed']);
  });

  it('⭐ AC5 — a read and a set-aside at the same moment leave exactly ONE of the two, whoever is first', async () => {
    for (const first of ['read', 'set-aside'] as const) {
      const id = await failed();
      const a = await open();
      const b = await open();
      try {
        await (first === 'read' ? read(a.client, id) : setAside(a.client, id));
        const second = first === 'read' ? setAside(b.client, id) : read(b.client, id);
        await seenWaiting(b.pid, a.pid);
        await a.client.query('COMMIT');
        expect(await second).toEqual(first === 'read' ? { outcome: 'refused', poolId, reason: 'already_read' } : false);
        await b.client.query('COMMIT');
      } finally {
        for (const { client } of [a, b]) {
          await client.query('ROLLBACK').catch(() => undefined);
          client.release();
        }
      }
      expect((await eventsAbout(id)).filter((t) => t !== 'read-failed')).toEqual([first]);
    }
  });
  /** The matcher's save of one line of the file. */
  const save = async (c: pg.PoolClient, id: string) => {
    const alert = await getCycleAlert(bindScopedDb(c), { pariwarId, cycleId: cycle.cycleId as never });
    return persistStatementEntriesUnlessSetAside(c, {
      pariwarId, alertId: alert!.alertId, poolId, statementEventId: id,
      rows: [{
        entryId: randomUUID() as never, pariwarId, poolId, statementEventId: id, claimCaseId: cycle.claimIds[0] as never, bankCode: 'sbi',
        transactionIdUtr: '1', senderVpa: null, amount: 1, transactionDate: '2026-07-20', entryType: 'credit', sourceAccount: null, parserVersion: 'sbi@1',
      }],
    });
  };
  const linesOf = async (id: string): Promise<number> =>
    (await pool.query<{ n: number }>('SELECT count(*)::int AS n FROM bank_statement_entries WHERE statement_event_id = $1', [id])).rows[0]!.n;

  it('⭐ review P1 — a save and a set-aside at the same moment: whoever is first, never a set-aside file WITH lines', async () => {
    for (const first of ['save', 'set-aside'] as const) {
      const id = await failed();
      const a = await open();
      const b = await open();
      try {
        await (first === 'save' ? save(a.client, id) : setAside(a.client, id));
        const second = first === 'save' ? setAside(b.client, id) : save(b.client, id);
        await seenWaiting(b.pid, a.pid);
        await a.client.query('COMMIT');
        expect(await second).toEqual(first === 'save' ? { outcome: 'refused', poolId, reason: 'rows_saved' } : null);
        await b.client.query('COMMIT');
      } finally {
        for (const { client } of [a, b]) {
          await client.query('ROLLBACK').catch(() => undefined);
          client.release();
        }
      }
      expect([await linesOf(id), (await eventsAbout(id)).includes('set-aside')]).toEqual(first === 'save' ? [1, false] : [0, true]);
    }
  });

  it('AC5 — the head is read BEFORE the statement’s events: a set-aside committed between the two is still seen', async () => {
    const id = await failed();
    const matcher = await open();
    let committed = false;
    // The person commits right after the matcher's FIRST read of the event log, whichever of the two reads that is.
    const client = new Proxy(matcher.client, {
      get(target, prop) {
        if (prop !== 'query') {
          const value: unknown = Reflect.get(target, prop);
          return typeof value === 'function' ? value.bind(target) : value;
        }
        return async (...args: unknown[]) => {
          const result: unknown = await (target.query as (...a: unknown[]) => Promise<unknown>).apply(target, args);
          const sent = args[0] as string | { text: string };
          if (!committed && (typeof sent === 'string' ? sent : sent.text).includes('from "events_log"')) {
            committed = true;
            await inTx((c) => setAside(c, id));
          }
          return result;
        };
      },
    });
    try {
      expect(await read(client, id)).toBe(false);
      await matcher.client.query('COMMIT');
    } finally {
      await matcher.client.query('ROLLBACK').catch(() => undefined);
      matcher.client.release();
    }
    expect(committed).toBe(true);
    expect((await eventsAbout(id)).filter((t) => t !== 'read-failed')).toEqual(['set-aside']);
  });

  it('review P9 — an id typed in capitals finds the file’s own failures', async () => {
    const id = await failed();
    expect(await inTx((c) => setAside(c, id.toUpperCase()))).toEqual({ outcome: 'set_aside', poolId });
    expect(await eventsAbout(id)).toEqual(['read-failed', 'read-failed', 'set-aside']);
  });

  async function seenWaiting(waiter: number, holder: number): Promise<void> {
    const deadline = Date.now() + 5000;
    for (;;) {
      const { rows } = await pool.query<{ blocked: boolean }>('SELECT $2 = ANY(pg_blocking_pids($1)) AS blocked', [waiter, holder]);
      if (rows[0]?.blocked) return;
      if (Date.now() > deadline) throw new Error('the second writer never waited on the first');
      await new Promise((resolve) => setTimeout(resolve, 10));
    }
  }

  it('AC4 — a settled drive refuses (and one already set aside still says so)', async () => {
    const [aside, bad] = [await failed(), await failed()];
    await inTx((c) => setAside(c, aside));
    await inTx((c) => closeCycleAlert(c, { cycleId: cycle.cycleId as never, closeAt: CLOSE_AT }));
    const admin = await pool.connect();
    try {
      await admin.query('BEGIN');
      await admin.query("SET LOCAL session_replication_role = 'replica'"); // the STATE is the input here; the sweep has its own journey test
      await admin.query(`UPDATE pools SET current_state = 'settled' WHERE pool_id = $1`, [poolId]);
      await admin.query('COMMIT');
    } finally {
      await admin.query('ROLLBACK').catch(() => undefined);
      admin.release();
    }
    expect(await inTx((c) => setAside(c, bad))).toMatchObject({ reason: 'drive_settled' });
    expect(await inTx((c) => setAside(c, aside))).toMatchObject({ reason: 'already_set_aside' });
  });
});

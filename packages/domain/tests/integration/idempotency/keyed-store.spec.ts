// Idempotency keyed-store live-DB integration tests — Story 1.12 (Task 7, AC-2/AC-4/AC-5).
//
// These prove the advisory-lock + ON CONFLICT claim race, the replay path, expiry
// reclaim, and the TTL vacuum AGAINST A REAL POSTGRES — the mechanics cannot be
// exercised by mocks.
//
// ⚠ Own-committing, NOT setupLiveDb (Story 1.12 Testing note + [[project_live_db_test_gotchas]]):
// the claim race needs REAL concurrent transactions on SEPARATE pool clients, so
// these run their OWN pool and the keyed store commits its own transactions. They
// therefore CANNOT use setupLiveDb's single per-test rollback tx. Cleanup is by the
// specific known keys this suite created (idempotency_keys is MUTABLE — DELETE works,
// no append-only trigger). Assertions key on membership / our own keys, never on
// absolute row counts (the shared live DB accumulates rows across suites).

import { randomUUID } from 'node:crypto';

import pg from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { createKeyedStore, holdClaimInTx, IdempotencyKeyNotClaimedError, purgeExpiredKeys, recordResultInTx } from '../../../src/idempotency/index.js';

const DATABASE_URL = process.env['DATABASE_URL'];
const hasDatabase = Boolean(DATABASE_URL);

describe.skipIf(!hasDatabase)('idempotency keyed store (live DB, own-committing)', () => {
  let pool: pg.Pool;
  const createdKeys: string[] = [];

  function track(key: string): string {
    createdKeys.push(key);
    return key;
  }

  beforeAll(() => {
    pool = new pg.Pool({
      connectionString: DATABASE_URL,
      max: 12,
      ssl: false,
      connectionTimeoutMillis: 5000,
    });
    pool.on('error', (err) => {
      console.error('[keyed-store.spec] idle client error:', err.message);
    });
  });

  afterAll(async () => {
    if (createdKeys.length > 0) {
      await pool
        .query('DELETE FROM idempotency_keys WHERE key = ANY($1)', [createdKeys])
        .catch(() => undefined);
    }
    await pool.end();
  });

  it('N concurrent claim(key) → exactly one acquired, the rest already_claimed', async () => {
    const store = createKeyedStore(pool);
    const key = track(`test:concurrent:${randomUUID()}`);
    const N = 8;

    const outcomes = await Promise.all(Array.from({ length: N }, () => store.claim(key, 60)));

    expect(outcomes.filter((o) => o === 'acquired')).toHaveLength(1);
    expect(outcomes.filter((o) => o === 'already_claimed')).toHaveLength(N - 1);
  });

  it('recordResult then getResult returns the stored result (null while pending)', async () => {
    const store = createKeyedStore(pool);
    const key = track(`test:record:${randomUUID()}`);

    expect(await store.claim(key, 60)).toBe('acquired');
    expect(await store.getResult(key)).toBeNull(); // pending → no result yet

    const result = { ok: true, value: 42, nested: { a: 'x' }, list: [1, 2, 3] };
    await store.recordResult(key, result);
    expect(await store.getResult(key)).toEqual(result);
  });

  it('AC-4: run twice with the same key → ONE execution, both observe the same result', async () => {
    const store = createKeyedStore(pool);
    const key = track(`test:ac4:${randomUUID()}`);
    let executions = 0;

    async function runOnce(): Promise<unknown> {
      const outcome = await store.claim(key, 60);
      if (outcome === 'acquired') {
        executions += 1;
        const result = { runId: randomUUID(), executions };
        await store.recordResult(key, result);
        return result;
      }
      return store.getResult(key);
    }

    const first = await runOnce();
    const second = await runOnce();

    expect(executions).toBe(1);
    expect(second).toEqual(first);
  });

  it('AC-4 concurrent: two simultaneous runs of the same key → one execution', async () => {
    const store = createKeyedStore(pool);
    const key = track(`test:ac4-concurrent:${randomUUID()}`);
    let executions = 0;

    async function runOnce(): Promise<unknown> {
      const outcome = await store.claim(key, 60);
      if (outcome === 'acquired') {
        executions += 1;
        const result = { value: `run-${executions}` };
        await store.recordResult(key, result);
        return result;
      }
      // Loser must wait for the winner to record (it may observe pending briefly).
      for (let i = 0; i < 50; i += 1) {
        const r = await store.getResult(key);
        if (r !== null) return r;
        await new Promise((resolve) => setTimeout(resolve, 20));
      }
      return null;
    }

    const [a, b] = await Promise.all([runOnce(), runOnce()]);
    expect(executions).toBe(1);
    // Both callers must observe the same non-null result (AC-4).
    expect(a).not.toBeNull();
    expect(b).not.toBeNull();
    expect(a).toEqual(b);
  });

  it('expired key is reclaimable (path b); a live key is not (path c)', async () => {
    const key = track(`test:expired:${randomUUID()}`);
    let nowMs = Date.UTC(2026, 0, 1, 0, 0, 0);
    const store = createKeyedStore(pool, { clock: () => new Date(nowMs) });

    expect(await store.claim(key, 10)).toBe('acquired'); // t0, expires t0+10s
    expect(await store.claim(key, 10)).toBe('already_claimed'); // still live
    nowMs += 11_000; // advance past expiry
    expect(await store.claim(key, 10)).toBe('acquired'); // reclaimed
  });

  it('getResult returns null for an expired completed key (AC-2 "null if expired")', async () => {
    const key = track(`test:expired-result:${randomUUID()}`);
    let nowMs = Date.UTC(2026, 0, 2, 0, 0, 0);
    const store = createKeyedStore(pool, { clock: () => new Date(nowMs) });

    expect(await store.claim(key, 10)).toBe('acquired');
    await store.recordResult(key, { v: 1 });
    expect(await store.getResult(key)).toEqual({ v: 1 });

    nowMs += 11_000; // past expiry
    expect(await store.getResult(key)).toBeNull();
  });

  it('recordResult on an unclaimed/absent key throws', async () => {
    const store = createKeyedStore(pool);
    const key = `test:unclaimed:${randomUUID()}`; // never claimed → no row to complete
    await expect(store.recordResult(key, { x: 1 })).rejects.toThrow(/unclaimed|expired/i);
  });

  it('purgeExpiredKeys deletes expired keys but not live ones (vacuum, AC-5)', async () => {
    const expiredKey = track(`test:purge:expired:${randomUUID()}`);
    const liveKey = track(`test:purge:live:${randomUUID()}`);

    // Expired: claim with a clock far in the PAST so expires_at < DB now() (purge
    // uses the DB clock, not the injected one).
    const pastStore = createKeyedStore(pool, { clock: () => new Date(Date.UTC(2000, 0, 1)) });
    expect(await pastStore.claim(expiredKey, 10)).toBe('acquired');

    // Live: real clock + long ttl → expires_at well in the future.
    const liveStore = createKeyedStore(pool);
    expect(await liveStore.claim(liveKey, 3600)).toBe('acquired');

    const deleted = await purgeExpiredKeys(pool);
    expect(deleted).toBeGreaterThanOrEqual(1); // membership — shared DB may have other expired rows

    const expiredRows = await pool.query('SELECT 1 FROM idempotency_keys WHERE key = $1', [
      expiredKey,
    ]);
    expect(expiredRows.rowCount).toBe(0);
    const liveRows = await pool.query('SELECT 1 FROM idempotency_keys WHERE key = $1', [liveKey]);
    expect(liveRows.rowCount).toBe(1);
  });

  it('inspect — reads pending, completed and completed-but-EXPIRED rows as they stand; null when absent (Story 5.11 E1 (a))', async () => {
    const at = new Date(Date.UTC(2026, 9, 24, 10, 0, 0));
    let now = at;
    const store = createKeyedStore(pool, { clock: () => now });
    const key = track(`test:inspect:${randomUUID()}`);
    expect(await store.inspect(key)).toBeNull();

    expect(await store.claim(key, 60)).toBe('acquired');
    expect(await store.inspect(key)).toEqual({ status: 'pending', createdAt: at, expiresAt: new Date(at.getTime() + 60_000), result: null });

    await store.recordResult(key, { delivered: true });
    now = new Date(at.getTime() + 120_000); // past the TTL: getResult reads it as absent, inspect does not
    expect(await store.getResult(key)).toBeNull();
    expect(await store.inspect(key)).toMatchObject({ status: 'completed', createdAt: at, result: { delivered: true } });
  });

  it('recordResult `extendTtlSeconds` — keeps the completed row until at least now + N (⛔ shortened); absent ⇒ the expiry is untouched (Story 5.8b, code review 2026-10-28, third pass)', async () => {
    const at = new Date(Date.UTC(2026, 9, 28, 6, 0, 0));
    const store = createKeyedStore(pool, { clock: () => at });
    const extended = track(`test:extend:${randomUUID()}`);
    expect(await store.claim(extended, 300)).toBe('acquired');
    await store.recordResult(extended, { owed: true }, { extendTtlSeconds: 2700 });
    expect(await store.inspect(extended)).toMatchObject({ status: 'completed', expiresAt: new Date(at.getTime() + 2_700_000), result: { owed: true } });
    const longer = track(`test:extend-never-shortens:${randomUUID()}`);
    expect(await store.claim(longer, 3600)).toBe('acquired');
    await store.recordResult(longer, { v: 1 }, { extendTtlSeconds: 60 });
    expect((await store.inspect(longer))?.expiresAt).toEqual(new Date(at.getTime() + 3_600_000));
    const plain = track(`test:extend-absent:${randomUUID()}`);
    expect(await store.claim(plain, 300)).toBe('acquired');
    await store.recordResult(plain, { v: 2 });
    expect((await store.inspect(plain))?.expiresAt).toEqual(new Date(at.getTime() + 300_000));
    await expect(store.recordResult(track(`test:extend-bad:${randomUUID()}`), {}, { extendTtlSeconds: 0 })).rejects.toThrow(RangeError);
  });

  it('takeOver — ONE winner of N concurrent take-overs of a stale pending row; ⛔ a fresh or completed row; a gone row re-claimed (F1)', async () => {
    const at = new Date(Date.UTC(2026, 9, 24, 10, 0, 0));
    const old = createKeyedStore(pool, { clock: () => new Date(at.getTime() - 20 * 60_000) });
    const store = createKeyedStore(pool, { clock: () => at });
    const staleBefore = new Date(at.getTime() - 10 * 60_000);

    const stale = track(`test:takeover:stale:${randomUUID()}`);
    expect(await old.claim(stale, 3600)).toBe('acquired'); // claimed 20 min ago, never recorded
    const outcomes = await Promise.all(Array.from({ length: 6 }, () => store.takeOver(stale, 3600, staleBefore)));
    expect(outcomes.filter((o) => o === 'acquired')).toHaveLength(1);
    expect(await store.inspect(stale)).toMatchObject({ status: 'pending', createdAt: at });

    const fresh = track(`test:takeover:fresh:${randomUUID()}`);
    expect(await store.claim(fresh, 3600)).toBe('acquired');
    expect(await store.takeOver(fresh, 3600, staleBefore)).toBe('already_claimed');

    const done = track(`test:takeover:done:${randomUUID()}`);
    expect(await old.claim(done, 3600)).toBe('acquired');
    await old.recordResult(done, { delivered: true });
    expect(await store.takeOver(done, 3600, staleBefore)).toBe('already_claimed');
    expect(await store.inspect(done)).toMatchObject({ status: 'completed', result: { delivered: true } });

    const gone = track(`test:takeover:gone:${randomUUID()}`);
    expect(await store.takeOver(gone, 3600, staleBefore)).toBe('acquired');
  });

  // ── The work and its result in ONE transaction (Story 11b.18 review) ─────────────────────────────

  it('⭐⭐ holdClaimInTx + recordResultInTx: the result is there only once the work COMMITS, and for as long as asked', async () => {
    const store = createKeyedStore(pool);
    const key = track(`test:in-tx:${randomUUID()}`);
    expect(await store.claim(key, 60)).toBe('acquired');
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      expect(await holdClaimInTx(client, key)).toEqual({ state: 'held' });
      await recordResultInTx(client, key, { n: 1 }, { extendTtlSeconds: 3600 });
      expect(await store.getResult(key)).toBeNull(); // another connection does not see it yet
      await client.query('ROLLBACK');
      expect((await store.inspect(key))?.status).toBe('pending'); // undone together with the work

      await client.query('BEGIN');
      await holdClaimInTx(client, key);
      await recordResultInTx(client, key, { n: 2 }, { extendTtlSeconds: 3600 });
      await client.query('COMMIT');
    } finally {
      client.release();
    }
    expect(await store.getResult(key)).toEqual({ n: 2 });
    expect((await store.inspect(key))!.expiresAt.getTime()).toBeGreaterThan(Date.now() + 3_000_000);
  });

  it('⭐⭐ a take-over of an EXPIRED claim waits for the first transaction, and then finds its result', async () => {
    const key = track(`test:in-tx-takeover:${randomUUID()}`);
    expect(await createKeyedStore(pool).claim(key, 60)).toBe('acquired');
    const later = createKeyedStore(pool, { clock: () => new Date(Date.now() + 120_000) }); // the claim has expired for this one
    const [first, second] = [await pool.connect(), await pool.connect()];
    try {
      await first.query('BEGIN');
      await holdClaimInTx(first, key);
      let settled = false;
      const takeover = (async () => {
        await later.claim(key, 60);
        await second.query('BEGIN');
        const held = await holdClaimInTx(second, key);
        settled = true;
        return held;
      })();
      await new Promise((r) => setTimeout(r, 300));
      expect(settled).toBe(false); // it is kept out while the first is working
      await recordResultInTx(first, key, { by: 'first' }, { extendTtlSeconds: 3600 });
      await first.query('COMMIT');
      expect(await takeover).toEqual({ state: 'completed', result: { by: 'first' } });
      await second.query('ROLLBACK');
    } finally {
      first.release();
      second.release();
    }
  });

  it('a released key is `gone`, and nothing can be recorded for it', async () => {
    const key = `test:in-tx-gone:${randomUUID()}`;
    const client = await pool.connect();
    try {
      expect(await holdClaimInTx(client, key)).toEqual({ state: 'gone' });
      await expect(recordResultInTx(client, key, {}, { extendTtlSeconds: 60 })).rejects.toBeInstanceOf(IdempotencyKeyNotClaimedError);
      await expect(recordResultInTx(client, key, {}, { extendTtlSeconds: 0 })).rejects.toBeInstanceOf(RangeError);
    } finally {
      client.release();
    }
  });
});

// A connection that REALLY breaks during COMMIT (Story 11b.18 review, 2026-12-28). A small TCP relay stands between the pool and Postgres:
//   · `after`  — Postgres gets the COMMIT and answers; the answer never reaches us. The change stands.
//   · `before` — the COMMIT never reaches Postgres. The change is undone when Postgres notices that the session is gone.
//
// ⚠ These legs prove what a wrapped `closeScopeTx` cannot (`failed-commit.spec.ts`): a client whose connection broke emits an 'error', and
// without the listener in `createDb` that ended the whole process before anybody could ask what became of the change.

import { randomUUID } from 'node:crypto';
import net from 'node:net';

import { createDb } from '@twt/domain';
import type pg from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import type { AppDeps } from '../../../src/context.js';
import { commitScopeTx } from '../../../src/lib/settled-commit.js';
import { openScopeTx } from '../../../src/modules/multi-tenant/scope-tx.js';
import { hasDatabase } from '../_setup.js';

describe.skipIf(!hasDatabase)('commitScopeTx on a connection that really breaks (:live)', () => {
  const relay = { cut: null as 'before' | 'after' | null };
  const sockets = new Set<net.Socket>();
  let server: net.Server;
  let pool: pg.Pool;
  const keys: string[] = [];

  beforeAll(async () => {
    const real = new URL(process.env['DATABASE_URL']!);
    server = net.createServer((client) => {
      const upstream = net.connect(Number(real.port || 5432), real.hostname);
      let cutOnAnswer = false;
      for (const s of [client, upstream]) {
        sockets.add(s);
        s.on('error', () => undefined).on('close', () => sockets.delete(s));
      }
      const drop = () => {
        client.destroy();
        upstream.destroy();
      };
      client.on('data', (chunk) => {
        if (relay.cut !== null && chunk.includes('COMMIT')) {
          const when = relay.cut;
          relay.cut = null;
          if (when === 'before') return drop();
          cutOnAnswer = true;
        }
        upstream.write(chunk);
      });
      upstream.on('data', (chunk) => (cutOnAnswer ? drop() : client.write(chunk)));
      client.on('close', () => upstream.destroy());
      upstream.on('close', () => client.destroy());
    });
    await new Promise<void>((done) => server.listen(0, '127.0.0.1', done));
    const url = new URL(real);
    url.hostname = '127.0.0.1';
    url.port = String((server.address() as net.AddressInfo).port);
    pool = createDb(url.toString(), { ssl: false, max: 3 }).pool;
  });

  afterAll(async () => {
    await pool.query('DELETE FROM idempotency_keys WHERE key = ANY($1)', [keys]);
    await pool.end();
    for (const s of sockets) s.destroy();
    await new Promise<void>((done) => server.close(() => done()));
  });

  /** One written row in a scope transaction, and its COMMIT with the connection cut. */
  async function commitCut(when: 'before' | 'after') {
    const key = `test:lost-commit:${randomUUID()}`;
    keys.push(key);
    const scopeTx = await openScopeTx({ pool } as unknown as AppDeps, randomUUID());
    await scopeTx.client.query(
      `INSERT INTO idempotency_keys (key, status, created_at, expires_at) VALUES ($1, 'pending', now(), now() + interval '1 hour')`,
      [key],
    );
    relay.cut = when;
    const result = await commitScopeTx(pool, scopeTx).catch((err: unknown) => err);
    expect(relay.cut).toBeNull(); // the COMMIT was reached
    const { rows } = await pool.query('SELECT 1 FROM idempotency_keys WHERE key = $1', [key]);
    return { result, landed: rows.length === 1 };
  }

  it('⭐⭐ the answer is lost AFTER the COMMIT landed: `committed`, and the process lives', async () => {
    expect(await commitCut('after')).toEqual({ result: 'committed', landed: true });
  });

  it('⭐⭐ the connection breaks BEFORE the COMMIT arrives: the original error, and the change is undone', async () => {
    const { result, landed } = await commitCut('before');
    expect(result).toBeInstanceOf(Error);
    expect(landed).toBe(false);
  });
});

// A connection that REALLY breaks during COMMIT (Story 11b.18 review, 2026-12-28). A small TCP relay stands between the pool and Postgres:
//   · `after`  — Postgres gets the COMMIT and answers; the answer never reaches us. The change stands.
//   · `before` — the COMMIT never reaches Postgres. The change is undone when Postgres notices that the session is gone.
//
// ⚠ These legs prove what a wrapped `closeScopeTx` cannot (`failed-commit.spec.ts`): a client whose connection broke emits an 'error', and
// without the listener in `createDb` that ended the whole process before anybody could ask what became of the change.

import { randomUUID } from 'node:crypto';
import net from 'node:net';

import { audit, createDb, idempotency } from '@twt/domain';
import type pg from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import type { AppDeps } from '../../../src/context.js';
import { withIdempotencyInTx } from '../../../src/lib/optional-idempotency.js';
import { commitScopeTx } from '../../../src/lib/settled-commit.js';
import * as service from '../../../src/modules/auth/admin/admin-auth.service.js';
import { closeScopeTx, openScopeTx } from '../../../src/modules/multi-tenant/scope-tx.js';
import { buildServer } from '../../../src/server.js';
import { FakeWebAuthnProvider } from '../_webauthn-fake.js';

const REAL_URL = process.env['DATABASE_URL'];

/** The next COMMIT on a connection that has sent `marker` is cut. `all`: every other connection breaks with it. */
const relay = { cut: null as 'before' | 'after' | null, marker: '', all: false };
const sockets = new Set<net.Socket>();
const server = net.createServer((client) => {
  const real = new URL(REAL_URL!);
  const upstream = net.connect(Number(real.port || 5432), real.hostname);
  let marked = false;
  let cutOnAnswer = false;
  for (const s of [client, upstream]) {
    sockets.add(s);
    s.on('error', () => undefined).on('close', () => sockets.delete(s));
  }
  const drop = () => {
    for (const s of relay.all ? [...sockets] : [client, upstream]) s.destroy();
  };
  client.on('data', (chunk) => {
    if (relay.cut !== null && chunk.includes(relay.marker)) marked = true;
    if (relay.cut !== null && marked && chunk.includes('COMMIT')) {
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

// ⚠ The harness reads `DATABASE_URL` when it is loaded, so the relay listens first and the harness is imported after it.
if (REAL_URL) {
  await new Promise<void>((done) => server.listen(0, '127.0.0.1', done));
  const url = new URL(REAL_URL);
  url.hostname = '127.0.0.1';
  url.port = String((server.address() as net.AddressInfo).port);
  process.env['DATABASE_URL'] = url.toString();
}
const { buildTestDeps, hasDatabase, makeClient } = await import('../_setup.js');

afterAll(async () => {
  for (const s of sockets) s.destroy();
  if (server.listening) await new Promise<void>((done) => server.close(() => done()));
});

describe.skipIf(!hasDatabase)('commitScopeTx on a connection that really breaks (:live)', () => {
  let pool: pg.Pool;
  const keys: string[] = [];

  beforeAll(() => {
    pool = createDb(process.env['DATABASE_URL']!, { ssl: false, max: 4 }).pool;
  });
  afterAll(async () => {
    await pool.query('DELETE FROM idempotency_keys WHERE key = ANY($1)', [keys]);
    await pool.end();
  });

  /** One written row in a scope transaction, and its COMMIT with the connection cut. */
  async function commitCut(when: 'before' | 'after') {
    const key = `test:lost-commit:${randomUUID()}`;
    keys.push(key);
    Object.assign(relay, { cut: when, marker: key, all: false });
    const scopeTx = await openScopeTx({ pool } as unknown as AppDeps, randomUUID());
    await scopeTx.client.query(
      `INSERT INTO idempotency_keys (key, status, created_at, expires_at) VALUES ($1, 'pending', now(), now() + interval '1 hour')`,
      [key],
    );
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

  /** An audited change whose audit line loses the answer to its OWN commit. `ran`: the audit id the change was given, if it was tried. */
  async function auditCut(when: 'before' | 'after') {
    const action = 'test.lost_audit_commit';
    const pariwarId = randomUUID();
    let ran: string | null = null;
    Object.assign(relay, { cut: when, marker: 'insert into "audit_log_entries"', all: false });
    const result = await audit
      .withCompensatingAudit(pool, {
        auditIntent: { pariwarId, actorId: null, actorRole: null, action, resourceLocator: 'test', requestPayloadHash: '0'.repeat(64), traceId: null },
        mutate: ({ auditId }) => {
          ran = auditId;
          return Promise.resolve('changed');
        },
      })
      .catch((err: unknown) => err);
    expect(relay.cut).toBeNull();
    const { rows } = await pool.query<{ action: string; audit_id: string }>(
      'SELECT action, audit_id FROM audit_log_entries WHERE pariwar_id = $1 ORDER BY seq',
      [pariwarId],
    );
    return { result, ran, rows, action };
  }

  it('⭐⭐ an audit line that LANDED without an answer: its change is made — ⛔ never a line for a change that was not tried', async () => {
    const { result, ran, rows, action } = await auditCut('after');
    expect(result).toBe('changed');
    expect(rows).toEqual([{ action, audit_id: ran }]);
  });

  it('⭐⭐ an audit line that was undone: the original error, no line, and the change is not tried', async () => {
    const { result, ran, rows } = await auditCut('before');
    expect(result).toBeInstanceOf(Error);
    expect(ran).toBeNull();
    expect(rows).toEqual([]);
  });

  it('⭐ Postgres still holds the key`s row for a session that is gone: the person gets the error in seconds, ⛔ not never', async () => {
    const key = `gone:${randomUUID()}`;
    keys.push(`t:${key}`);
    const holder = await pool.connect(); // stands for the session Postgres has not noticed yet
    try {
      const boom = new Error('the write failed');
      const started = Date.now();
      const logged: unknown[] = [];
      const call = withIdempotencyInTx(
        { headers: { 'idempotency-key': key }, log: { error: (...a: unknown[]) => logged.push(a) } } as never,
        idempotency.createKeyedStore(pool),
        { namespace: 't', invalidCode: 'x', inProgressCode: 'y' },
        () => openScopeTx({ pool } as unknown as AppDeps, randomUUID()),
        async (_record, scopeTx) => {
          await closeScopeTx(scopeTx, false);
          await holder.query('BEGIN');
          await holder.query('SELECT 1 FROM idempotency_keys WHERE key = $1 FOR UPDATE', [`t:${key}`]);
          throw boom;
        },
      );
      await expect(call).rejects.toBe(boom);
      expect(Date.now() - started).toBeLessThan(5_000);
      expect(logged).toHaveLength(1); // it is said in the log that the key stays busy
    } finally {
      await holder.query('ROLLBACK');
      holder.release();
    }
  }, 15_000);
});

// Every connection breaks together, as when the database restarts. The amount writes hold a second transaction, the request's own; left
// open, `onSend` committed it on a dead connection and a saved change was answered 500.
describe.skipIf(!hasDatabase)('the contribution amount when EVERY connection breaks at its COMMIT (:live)', () => {
  it.each(['first', 'schedule', 'emergency'] as const)('⭐⭐ %s: the change landed, so the answer is a 201, with one version, one event and one notification', async (route) => {
    const webauthn = new FakeWebAuthnProvider();
    const td = buildTestDeps({ webauthn });
    const app = await buildServer(td.deps);
    const pariwarId = randomUUID();
    const email = `lc-${randomUUID()}@example.test`;
    const password = 'CorrectHorseBatteryStaple9';
    const userId = await service.createAdminAccount(td.deps, { email, password, displayName: 'Trustee One' });
    const userIds = [userId];
    try {
      webauthn.nextRegistration = { verified: true, credential: { id: `cred-${userId}`, publicKey: 'pk', counter: 0 } };
      webauthn.nextAuthentication = { verified: true, newCounter: 1 };
      const client = makeClient(app);
      const enrollmentToken = service.mintEnrollmentToken(td.deps, userId);
      const post = (url: string, payload: Record<string, unknown>) => client.inject({ method: 'POST', url: `/api/v1/auth/${url}`, payload });
      await post('passkey/register/options', { enrollmentToken });
      await post('passkey/register/verify', { response: { id: 'b' }, enrollmentToken });
      await post('login', { email, password });
      await post('passkey/authenticate/options', {});
      expect((await post('passkey/authenticate/verify', { response: { id: `cred-${userId}` } })).statusCode).toBe(200);
      await td.pool.query(
        `INSERT INTO role_grants (user_id, pariwar_id, role, scope_dimension, scope_value) VALUES ($1, $2::uuid, 'pariwar_admin', 'pariwar', $2::text)`,
        [userId, pariwarId],
      );
      // The panel of an emergency change: two more people who hold the key.
      const panel: string[] = [];
      for (const name of ['Panel One', 'Panel Two']) {
        const id = await service.createAdminAccount(td.deps, { email: `lc-${randomUUID()}@example.test`, password, displayName: name });
        userIds.push(id);
        panel.push(id);
        await td.pool.query(
          `INSERT INTO role_grants (user_id, pariwar_id, role, scope_dimension, scope_value) VALUES ($1, $2::uuid, 'pariwar_admin', 'pariwar', $2::text)`,
          [id, pariwarId],
        );
      }
      if (route === 'emergency') {
        await post('step-up/request', { actionContext: 'pool_fixed_amount_emergency' });
        expect((await post('step-up/verify', { otp: td.adminStepUpDelivery.last?.code })).statusCode).toBe(200);
      }
      const body = {
        first: { fixed_amount: 310 },
        schedule: { fixed_amount: 600, effective_from: new Date(Date.now() + 120 * 86_400_000).toISOString() },
        emergency: { fixed_amount: 750, effective_from: new Date().toISOString(), documented_reason: 'reserve adequacy', panel_actor_ids: panel },
      }[route];
      const events = () => td.auditSink.events.filter((e) => e.pariwarId === pariwarId && e.type.startsWith('admin_pool_fixed_amount.')).map((e) => e.type);
      const send = (key: string) =>
        client.inject({
          method: 'POST',
          url: `/api/v1/p/${pariwarId}/admin/pool-fixed-amount/${route}`,
          headers: { 'idempotency-key': key },
          payload: { ...body, expected_version: null },
        });
      const key = randomUUID();
      Object.assign(relay, { cut: 'after', marker: 'insert into "pool_fixed_amount_schedule"', all: true });
      const res = await send(key);
      expect(relay.cut).toBeNull();
      expect(res.statusCode).toBe(201);
      expect(events()).toEqual([`admin_pool_fixed_amount.${route}`]);
      expect(td.poolFixedAmountHook.events.filter((e) => e.pariwarId === pariwarId)).toHaveLength(1);

      const again = await send(key);
      expect([again.statusCode, again.json()]).toEqual([201, res.json()]);
      const { rows } = await td.pool.query('SELECT version FROM pool_fixed_amount_schedule WHERE pariwar_id = $1', [pariwarId]);
      expect(rows).toEqual([{ version: 1 }]);
    } finally {
      relay.cut = null;
      await td.pool.query('DELETE FROM pool_fixed_amount_emergency_attestations WHERE pariwar_id = $1', [pariwarId]);
      await td.pool.query('DELETE FROM pool_fixed_amount_schedule WHERE pariwar_id = $1', [pariwarId]);
      await td.pool.query(`DELETE FROM admin_sessions WHERE sess ->> 'userId' = ANY($1)`, [userIds]);
      await td.pool.query('DELETE FROM role_grants WHERE user_id = ANY($1)', [userIds]);
      await td.pool.query('DELETE FROM users WHERE id = ANY($1)', [userIds]);
      await app.close();
      await td.pool.end();
    }
  }, 30_000);
});

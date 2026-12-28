// The first contribution amount and the list of Pariwars without one, over HTTP — Story 7.20 (AC 6 to 10; Decisions `2026-12-26-670`,
// `2026-12-28-696`, `-697`). The normal and emergency changes are in `fixed-amount.spec.ts`; the refused approval in `claims/cycle-freeze.spec.ts`.

import { randomUUID } from 'node:crypto';

import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

import { createAuditLogSink } from '../../../src/audit/audit-log-sink.js';
import type { AppDeps } from '../../../src/context.js';
import * as service from '../../../src/modules/auth/admin/admin-auth.service.js';
import { buildServer } from '../../../src/server.js';
import { buildTestDeps, hasDatabase, makeClient, type TestDeps } from '../_setup.js';
import { FakeWebAuthnProvider } from '../_webauthn-fake.js';

// One armed COMMIT really happens (`lost`) or is really undone (`undone`), and then throws (Story 11b.18 review; the shape of
// `fixed-amount.spec.ts`). Not armed: the real function.
const commit = vi.hoisted(() => ({ armed: null as 'lost' | 'undone' | null }));
vi.mock('../../../src/modules/multi-tenant/scope-tx.js', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../src/modules/multi-tenant/scope-tx.js')>();
  return {
    ...actual,
    closeScopeTx: async (tx: Parameters<typeof actual.closeScopeTx>[0], doCommit: boolean): Promise<void> => {
      if (!doCommit || commit.armed === null || tx.closed) return actual.closeScopeTx(tx, doCommit);
      const lands = commit.armed === 'lost';
      commit.armed = null;
      await actual.closeScopeTx(tx, lands);
      throw new Error('Connection terminated unexpectedly (test)');
    },
  };
});

type Client = ReturnType<typeof makeClient>;
interface Missing {
  items: { pariwar_id: string; display_name: string; can_open: boolean }[];
  limit: number;
  truncated: boolean;
}
const DAY_MS = 24 * 60 * 60 * 1000;
const MISSING = '/api/v1/admin/pool-fixed-amount/missing';

describe.skipIf(!hasDatabase)('Story 7.20 — the first contribution amount, over HTTP (live DB)', { timeout: 60_000 }, () => {
  let td: TestDeps;
  let deps: AppDeps;
  let webauthn: FakeWebAuthnProvider;
  let app: Awaited<ReturnType<typeof buildServer>>;
  const users: string[] = [];
  const pariwars: string[] = [];

  beforeAll(async () => {
    webauthn = new FakeWebAuthnProvider();
    td = buildTestDeps({ webauthn });
    deps = td.deps;
    app = await buildServer(deps);
  });

  afterAll(async () => {
    await app.close();
    await td.pool.query('DELETE FROM pool_fixed_amount_schedule WHERE pariwar_id = ANY($1::uuid[])', [pariwars]);
    await td.pool.query('DELETE FROM pariwar_passport WHERE pariwar_id = ANY($1::uuid[])', [pariwars]);
    await td.pool.query(`DELETE FROM admin_sessions WHERE sess ->> 'userId' = ANY($1)`, [users]);
    await td.pool.query('DELETE FROM role_grants WHERE user_id = ANY($1)', [users]);
    await td.pool.query('DELETE FROM users WHERE id = ANY($1)', [users]);
    await td.pool.end();
  });

  async function signIn(displayName = 'Trustee One', on = app): Promise<{ client: Client; userId: string }> {
    const email = `first-${randomUUID()}@example.test`;
    const password = 'CorrectHorseBatteryStaple9';
    const userId = await service.createAdminAccount(deps, { email, password, displayName });
    users.push(userId);
    const id = `cred-${userId}`;
    webauthn.nextRegistration = { verified: true, credential: { id, publicKey: 'pk', counter: 0 } };
    webauthn.nextAuthentication = { verified: true, newCounter: 1 };
    const client = makeClient(on);
    const enrollmentToken = service.mintEnrollmentToken(deps, userId);
    await client.inject({ method: 'POST', url: '/api/v1/auth/passkey/register/options', payload: { enrollmentToken } });
    await client.inject({ method: 'POST', url: '/api/v1/auth/passkey/register/verify', payload: { response: { id: 'b' }, enrollmentToken } });
    await client.inject({ method: 'POST', url: '/api/v1/auth/login', payload: { email, password } });
    await client.inject({ method: 'POST', url: '/api/v1/auth/passkey/authenticate/options', payload: {} });
    const ok = await client.inject({ method: 'POST', url: '/api/v1/auth/passkey/authenticate/verify', payload: { response: { id } } });
    expect(ok.statusCode).toBe(200);
    return { client, userId };
  }

  async function grant(userId: string, pariwarId: string, role: string, dimension: 'pariwar' | 'global' = 'pariwar'): Promise<void> {
    await td.pool.query('INSERT INTO role_grants (user_id, pariwar_id, role, scope_dimension, scope_value) VALUES ($1, $2, $3, $4, $5)', [
      userId, pariwarId, role, dimension, dimension === 'global' ? null : pariwarId,
    ]);
  }

  /** ⚠ A very LOW id: a global holder's list stops at 500 Pariwars ordered by id, and a shared database may hold more. */
  async function pariwar(name = 'Asha'): Promise<string> {
    const id = `00000000-0000-4000-8000-${randomUUID().slice(24)}`;
    pariwars.push(id);
    await td.pool.query(
      `INSERT INTO pariwar_passport (pariwar_id, display_name_en, display_name_hi, legal_name, branding_bundle, locale_default)
       VALUES ($1, $2, 'आशा', 'Asha Trust', '{"logo_url":"https://x.test/l.png","primary_color":"#000000","secondary_color":"#FFFFFF"}'::jsonb, 'en')`,
      [id, name],
    );
    return id;
  }

  async function holder(p: string, role = 'pariwar_admin') {
    const a = await signIn();
    await grant(a.userId, p, role);
    return a;
  }

  const url = (p: string, tail = '') => `/api/v1/p/${p}/admin/pool-fixed-amount${tail}`;
  const setFirst = (client: Client, p: string, body: Record<string, unknown> = {}, key?: string) =>
    client.inject({
      method: 'POST',
      url: url(p, '/first'),
      ...(key === undefined ? {} : { headers: { 'idempotency-key': key } }),
      payload: { expected_version: null, fixed_amount: 310, ...body },
    });
  const schedule = (client: Client, p: string, expected_version: number | null, days: number, fixed_amount = 700) =>
    client.inject({
      method: 'POST',
      url: url(p, '/schedule'),
      payload: { expected_version, fixed_amount, effective_from: new Date(Date.now() + days * DAY_MS).toISOString() },
    });
  const codeOf = (res: { json: () => unknown }) => (res.json() as { error: { code: string } }).error.code;
  const rows = async (p: string) =>
    (await td.pool.query<{ version: number; fixed_amount: number }>('SELECT version, fixed_amount FROM pool_fixed_amount_schedule WHERE pariwar_id = $1 ORDER BY version', [p])).rows;
  const missing = async (client: Client, query = ''): Promise<Missing> => {
    const res = await client.inject({ method: 'GET', url: MISSING + query });
    expect(res.statusCode, res.body).toBe(200);
    return res.json() as Missing;
  };

  /** What one Pariwar's requests put on the audit sink and the notification hook since the call. */
  function since(p: string) {
    const [a, h] = [td.auditSink.events.length, td.poolFixedAmountHook.events.length];
    return () => ({
      audits: td.auditSink.events
        .slice(a)
        .filter((e) => e.pariwarId === p && e.type.startsWith('admin_pool_fixed_amount.'))
        .map((e) => [e.type, (e.context as { action?: string }).action ?? null, (e.context as { reason?: string }).reason ?? null]),
      hooks: td.poolFixedAmountHook.events.slice(h).filter((e) => e.pariwarId === p).map((e) => [e.fixedAmount, e.cadence]),
    });
  }

  // Story 11b.18 (`2026-12-28-704` item 2), for this act too: a lost answer to the COMMIT must not leave a saved amount with no record.
  it('⭐⭐ the COMMIT landed and only its answer was lost: a 201, its audit event and its notification, and the key replays', async () => {
    const p = await pariwar();
    const a = await holder(p);
    const got = since(p);
    const key = randomUUID();
    commit.armed = 'lost';
    const res = await setFirst(a.client, p, {}, key);
    expect(commit.armed).toBeNull();
    expect(res.statusCode, res.body).toBe(201);
    expect(await rows(p)).toEqual([{ version: 1, fixed_amount: 310 }]);
    expect(got()).toEqual({ audits: [['admin_pool_fixed_amount.first', null, null]], hooks: [[310, 'queued']] });
    expect((await setFirst(a.client, p, {}, key)).json()).toEqual(res.json());
  });

  it('⭐ a COMMIT that was undone is still an error: no amount, no event, no notification, and the key is free', async () => {
    const p = await pariwar();
    const a = await holder(p);
    const got = since(p);
    const key = randomUUID();
    commit.armed = 'undone';
    expect((await setFirst(a.client, p, {}, key)).statusCode).toBe(500);
    expect(await rows(p)).toEqual([]);
    expect(got()).toEqual({ audits: [], hooks: [] });
    expect((await setFirst(a.client, p, {}, key)).statusCode).toBe(201);
  });

  it('⭐⭐ Postgres cannot be asked either: a 503, nothing claimed, the key NOT freed; the retry reads the saved answer', async () => {
    const p = await pariwar();
    const a = await holder(p);
    const got = since(p);
    const key = randomUUID();
    const ask = deps.pool.query.bind(deps.pool) as (...args: unknown[]) => unknown;
    const unreachable = vi.spyOn(deps.pool, 'query').mockImplementation(((...args: unknown[]) =>
      String(args[0]).includes('pg_xact_status') ? Promise.reject(new Error('unreachable (test)')) : ask(...args)) as never);
    commit.armed = 'lost';
    const res = await setFirst(a.client, p, {}, key).finally(() => unreachable.mockRestore());
    expect(res.statusCode).toBe(503);
    expect(codeOf(res)).toBe('pool.fixed_amount_outcome_unknown');
    expect(got()).toEqual({ audits: [], hooks: [] });
    expect((await setFirst(a.client, p, {}, key)).statusCode).toBe(201);
    expect(await rows(p)).toEqual([{ version: 1, fixed_amount: 310 }]);
  });

  it('⭐ in force at once, with only the amount given; its own audit event, one queued notification', async () => {
    const p = await pariwar();
    const a = await holder(p);
    const got = since(p);
    const res = await setFirst(a.client, p);
    expect(res.statusCode, res.body).toBe(201);
    expect(res.json()).toMatchObject({ entry: { version: 1, fixed_amount: 310, change_type: 'standard', effective_until: null, created_by_actor: a.userId } });
    const view = (await a.client.inject({ method: 'GET', url: url(p) })).json() as { effective_amount: number; effective_version: number };
    expect([view.effective_amount, view.effective_version]).toEqual([310, 1]);
    expect(got()).toEqual({ audits: [['admin_pool_fixed_amount.first', null, null]], hooks: [[310, 'queued']] });
  });

  it('⭐ with an amount in force it is a 409 and writes nothing: a rejected audit event with `action: first`', async () => {
    const p = await pariwar();
    const a = await holder(p);
    expect((await setFirst(a.client, p)).statusCode).toBe(201);
    const got = since(p);
    for (const expected_version of [1, null, 2]) {
      const res = await setFirst(a.client, p, { expected_version, fixed_amount: 900 });
      expect([res.statusCode, codeOf(res)]).toEqual([409, 'pool.fixed_amount_version_conflict']);
    }
    expect(await rows(p)).toEqual([{ version: 1, fixed_amount: 310 }]);
    const line = ['admin_pool_fixed_amount.rejected', 'first', 'PoolFixedAmountVersionConflictError'];
    expect(got()).toEqual({ audits: [line, line, line], hooks: [] });
  });

  it('⭐ two changes scheduled ahead do not lock the Pariwar out, and neither comes back afterwards', async () => {
    const p = await pariwar();
    const a = await holder(p);
    expect((await schedule(a.client, p, null, 95)).statusCode).toBe(201);
    expect((await schedule(a.client, p, 1, 125, 900)).statusCode).toBe(201);
    expect((await setFirst(a.client, p)).statusCode).toBe(409); // the page had not seen them
    expect((await setFirst(a.client, p, { expected_version: 2 })).statusCode).toBe(201);
    const view = (await a.client.inject({ method: 'GET', url: url(p) })).json() as { effective_amount: number; upcoming: unknown };
    expect([view.effective_amount, view.upcoming]).toEqual([310, null]);
  });

  it('a normal change at short notice is still a 400 on a Pariwar with no amount', async () => {
    const p = await pariwar();
    const a = await holder(p);
    const res = await schedule(a.client, p, null, 1);
    expect([res.statusCode, codeOf(res)]).toEqual([400, 'pool.fixed_amount_notice_too_short']);
    expect(await rows(p)).toEqual([]);
  });

  it('⭐⭐ the same key twice gives the first answer: one row, one audit event, one notification', async () => {
    const p = await pariwar();
    const a = await holder(p);
    const got = since(p);
    const key = randomUUID();
    const one = await setFirst(a.client, p, {}, key);
    const two = await setFirst(a.client, p, {}, key);
    expect([one.statusCode, two.statusCode]).toEqual([201, 201]);
    expect(two.json()).toEqual(one.json());
    expect(await rows(p)).toHaveLength(1);
    expect(got()).toEqual({ audits: [['admin_pool_fixed_amount.first', null, null]], hooks: [[310, 'queued']] });
    // The control: the same request without the key is a conflict.
    expect((await setFirst(a.client, p)).statusCode).toBe(409);
  });

  it('⭐ two people at the same moment: one 201, one 409, one row', async () => {
    const p = await pariwar();
    const [a, b] = [await holder(p), await holder(p, 'trustee_panel')];
    const res = await Promise.all([setFirst(a.client, p, {}, randomUUID()), setFirst(b.client, p, { fixed_amount: 400 }, randomUUID())]);
    expect(res.map((r) => r.statusCode).sort()).toEqual([201, 409]);
    expect(await rows(p)).toHaveLength(1);
  });

  it('a date, a missing version, or an amount outside the limits is a 400 and writes nothing', async () => {
    const p = await pariwar();
    const a = await holder(p);
    for (const body of [
      { effective_from: new Date().toISOString() }, { expected_version: undefined }, { fixed_amount: 0 }, { fixed_amount: 310.5 }, { fixed_amount: 10_000_001 }, { fixed_amount: '310' },
    ]) {
      expect((await setFirst(a.client, p, body)).statusCode, JSON.stringify(body)).toBe(400);
    }
    expect((await setFirst(a.client, p, {}, ' ')).statusCode).toBe(400);
    expect(await rows(p)).toEqual([]);
  });

  it('⭐ 401 without a session, 404 without a role in that Pariwar, 403 without the permission; nothing is written', async () => {
    const [p, other] = [await pariwar(), await pariwar()];
    expect((await setFirst(makeClient(app), p, {}, randomUUID())).statusCode).toBe(401);
    expect((await setFirst((await holder(other)).client, p, {}, randomUUID())).statusCode).toBe(404);
    expect((await setFirst((await holder(p, 'helpline_operator')).client, p, {}, randomUUID())).statusCode).toBe(403);
    expect(await rows(p)).toEqual([]);
  });

  it('⭐ the STORED audit row says it was the first amount (`action`), which is all that can be read back', async () => {
    const sinkApp = await buildServer({ ...deps, auditSink: createAuditLogSink(deps.servicePool) });
    try {
      const p = await pariwar();
      const a = await signIn('Trustee One', sinkApp);
      await grant(a.userId, p, 'pariwar_admin');
      expect((await setFirst(a.client, p)).statusCode).toBe(201);
      await expect
        .poll(
          async () =>
            (await td.pool.query<{ action: string }>(`SELECT action FROM audit_log_entries WHERE pariwar_id = $1 AND action LIKE 'admin_pool_fixed_amount.%'`, [p])).rows.map((r) => r.action),
          { timeout: 10_000 },
        )
        .toEqual(['admin_pool_fixed_amount.first']);
    } finally {
      await sinkApp.close();
    }
  });

  // ── the line on every console page ──

  it('⭐ who sees what: a holder there, a holder elsewhere, a global holder, nobody; no 403 and no denial line', async () => {
    const [empty, set, elsewhere] = [await pariwar('Asha'), await pariwar('Deep'), await pariwar('Kiran')];
    const admin = await holder(empty);
    await grant(admin.userId, set, 'pariwar_admin');
    expect((await setFirst(admin.client, set)).statusCode).toBe(201);
    const other = await holder(elsewhere);
    const nobody = await signIn('No Role');
    const helpline = await holder(empty, 'helpline_operator');
    const global = await signIn('Super Admin');
    await grant(global.userId, elsewhere, 'super_admin', 'global'); // ONE row, in ONE Pariwar

    const denied = td.auditSink.events.length;
    // One Pariwar with an amount and one without, in the same read: only the second.
    expect(await missing(admin.client)).toEqual({ items: [{ pariwar_id: empty, display_name: 'Asha', can_open: true }], limit: 500, truncated: false });
    expect((await missing(other.client)).items.map((i) => i.pariwar_id)).toEqual([elsewhere]);
    for (const c of [nobody.client, helpline.client]) expect(await missing(c)).toEqual({ items: [], limit: 500, truncated: false });

    const all = (await missing(global.client)).items.filter((i) => [empty, set, elsewhere].includes(i.pariwar_id));
    // ⭐ The global holder sees both, and can open only the one where their grant row is (scope resolution answers 404 on the other).
    expect(Object.fromEntries(all.map((i) => [i.pariwar_id, i.can_open]))).toEqual({ [empty]: false, [elsewhere]: true });
    expect((await global.client.inject({ method: 'GET', url: url(empty) })).statusCode).toBe(404);
    expect((await global.client.inject({ method: 'GET', url: url(elsewhere) })).statusCode).toBe(200);
    expect(td.auditSink.events.slice(denied).filter((e) => e.type === 'authz.denied')).toEqual([]);

    expect((await makeClient(app).inject({ method: 'GET', url: MISSING })).statusCode).toBe(401);
  });

  it('⭐ a Pariwar whose only amount is scheduled ahead is listed; right after a first amount it is not', async () => {
    const p = await pariwar();
    const a = await holder(p, 'trustee_panel');
    expect((await schedule(a.client, p, null, 95)).statusCode).toBe(201);
    expect((await missing(a.client)).items.map((i) => i.pariwar_id)).toEqual([p]);
    expect((await setFirst(a.client, p, { expected_version: 1 })).statusCode).toBe(201);
    expect((await missing(a.client)).items).toEqual([]);
  });

  it('⭐ "in force" is asked of the database, not of this server: with the app clock an hour behind, the Pariwar is off the list right after the save', async () => {
    const p = await pariwar();
    const a = await holder(p);
    expect((await setFirst(a.client, p)).statusCode).toBe(201);
    const real = Date.now;
    const RealDate = globalThis.Date;
    class SlowDate extends RealDate {
      constructor(...args: [] | [number | string | Date]) {
        if (args.length === 0) super(real() - 3_600_000);
        else super(args[0]);
      }
    }
    globalThis.Date = SlowDate as DateConstructor;
    try {
      expect((await missing(a.client)).items).toEqual([]);
    } finally {
      globalThis.Date = RealDate;
    }
  });

  it('a cut-off list says so', async () => {
    const [one, two] = [await pariwar(), await pariwar()];
    const a = await holder(one);
    await grant(a.userId, two, 'pariwar_admin');
    const cut = await missing(a.client, '?limit=1');
    expect([cut.items.length, cut.limit, cut.truncated]).toEqual([1, 1, true]);
    expect((await missing(a.client, '?limit=2')).truncated).toBe(false);
    for (const bad of ['?limit=0', '?limit=501', '?x=1']) expect((await a.client.inject({ method: 'GET', url: MISSING + bad })).statusCode).toBe(400);
  });
});

// Signed-in people, Pariwars and requests for the contribution amount's API specs — Story 7.21. ⚠ Own-committing: call `close()`.

import { randomUUID } from 'node:crypto';

import { expect } from 'vitest';

import type { AppDeps } from '../../../src/context.js';
import * as service from '../../../src/modules/auth/admin/admin-auth.service.js';
import { buildServer } from '../../../src/server.js';
import { buildTestDeps, makeClient, type TestDeps } from '../_setup.js';
import { FakeWebAuthnProvider } from '../_webauthn-fake.js';

export type Client = ReturnType<typeof makeClient>;
export type Response = Awaited<ReturnType<Client['inject']>>;
export type Kind = 'first' | 'standard' | 'emergency';
export interface Person {
  readonly client: Client;
  readonly userId: string;
}

export const DAY_MS = 24 * 60 * 60 * 1000;
export const inDays = (days: number): string => new Date(Date.now() + days * DAY_MS).toISOString();
export const codeOf = (res: { json: () => unknown }): string => (res.json() as { error: { code: string } }).error.code;

export async function amountWorld() {
  const webauthn = new FakeWebAuthnProvider();
  const td: TestDeps = buildTestDeps({ webauthn });
  const deps: AppDeps = td.deps;
  const app = await buildServer(deps);
  const users: string[] = [];
  const pariwars: string[] = [];

  async function close(): Promise<void> {
    await app.close();
    for (const table of ['pool_fixed_amount_emergency_attestations', 'pool_fixed_amount_schedule', 'pool_fixed_amount_proposals', 'pariwar_passport']) {
      await td.pool.query(`DELETE FROM ${table} WHERE pariwar_id = ANY($1::uuid[])`, [pariwars]);
    }
    await td.pool.query(`DELETE FROM admin_sessions WHERE sess ->> 'userId' = ANY($1)`, [users]);
    await td.pool.query('DELETE FROM role_grants WHERE user_id = ANY($1)', [users]);
    await td.pool.query('DELETE FROM users WHERE id = ANY($1)', [users]);
    await td.pool.end();
  }

  async function signIn(displayName: string | null = 'Trustee One', on = app): Promise<Person> {
    const email = `amount-${randomUUID()}@example.test`;
    const password = 'CorrectHorseBatteryStaple9';
    const userId = await service.createAdminAccount(deps, { email, password, ...(displayName === null ? {} : { displayName }) });
    users.push(userId);
    const id = `cred-${userId}`;
    webauthn.nextRegistration = { verified: true, credential: { id, publicKey: 'pk', counter: 0 } };
    webauthn.nextAuthentication = { verified: true, newCounter: 1 };
    const client = makeClient(on);
    const enrollmentToken = service.mintEnrollmentToken(deps, userId);
    const post = (url: string, payload: Record<string, unknown>) => client.inject({ method: 'POST', url: `/api/v1/auth/${url}`, payload });
    await post('passkey/register/options', { enrollmentToken });
    await post('passkey/register/verify', { response: { id: 'b' }, enrollmentToken });
    await post('login', { email, password });
    await post('passkey/authenticate/options', {});
    expect((await post('passkey/authenticate/verify', { response: { id } })).statusCode).toBe(200);
    return { client, userId };
  }

  async function grant(userId: string, pariwarId: string, role: string): Promise<void> {
    const global = role === 'super_admin';
    await td.pool.query('INSERT INTO role_grants (user_id, pariwar_id, role, scope_dimension, scope_value) VALUES ($1, $2, $3, $4, $5)', [
      userId, pariwarId, role, global ? 'global' : 'pariwar', global ? null : pariwarId,
    ]);
  }
  const revoke = (userId: string, pariwarId: string) => td.pool.query('DELETE FROM role_grants WHERE user_id = $1 AND pariwar_id = $2', [userId, pariwarId]);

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

  async function holder(p: string, role = 'trustee_panel', name: string | null = 'Trustee One', on = app): Promise<Person> {
    const a = await signIn(name, on);
    await grant(a.userId, p, role);
    return a;
  }

  async function elevate(client: Client): Promise<void> {
    const post = (url: string, payload: Record<string, unknown>) => client.inject({ method: 'POST', url: `/api/v1/auth/step-up/${url}`, payload });
    expect((await post('request', { actionContext: 'pool_fixed_amount_emergency' })).statusCode).toBe(200);
    expect((await post('verify', { otp: td.adminStepUpDelivery.last?.code })).statusCode).toBe(200);
  }

  /** A Pariwar with two trustees. `elevated`: both have proved a code, for an emergency change. */
  async function two(opts: { elevated?: boolean; name?: string } = {}) {
    const p = await pariwar(opts.name);
    const [one, other] = [await holder(p, 'trustee_panel', 'Trustee One'), await holder(p, 'trustee_panel', 'Trustee Two')];
    if (opts.elevated) for (const t of [one, other]) await elevate(t.client);
    return { p, one, other };
  }

  const url = (p: string, tail = '') => `/api/v1/p/${p}/admin/pool-fixed-amount${tail}`;
  const post = (client: Client, path: string, payload: Record<string, unknown> | undefined, key?: string) =>
    client.inject({ method: 'POST', url: path, ...(key === undefined ? {} : { headers: { 'idempotency-key': key } }), ...(payload === undefined ? {} : { payload }) });

  const AMOUNT: Record<Kind, number> = { first: 310, standard: 600, emergency: 750 };
  const bodyOf = (kind: Kind, version: number | null | undefined, body: Record<string, unknown> = {}) => ({
    fixed_amount: AMOUNT[kind],
    reason: 'reserve adequacy',
    ...(kind === 'first' ? {} : { requested_from: null }),
    ...body,
    ...(version === undefined ? {} : { expected_version: version }),
  });
  const enter = (client: Client, p: string, kind: Kind, version: number | null | undefined, opts: { key?: string; body?: Record<string, unknown> } = {}) =>
    post(client, url(p, `/proposals/${kind}`), bodyOf(kind, version, opts.body), opts.key);
  const approve = (client: Client, p: string, proposalId: string, opts: { key?: string; emergency?: boolean } = {}) =>
    post(client, url(p, `/proposals/${proposalId}/approve${opts.emergency ? '-emergency' : ''}`), undefined, opts.key);
  const withdraw = (client: Client, p: string, proposalId: string, opts: { key?: string } = {}) =>
    post(client, url(p, `/proposals/${proposalId}/withdraw`), undefined, opts.key);
  const idOf = (res: Response): string => {
    expect(res.statusCode, res.body).toBe(201);
    return (res.json() as { proposal_id: string }).proposal_id;
  };
  /** One trustee enters it, the other approves it. */
  async function decide(w: { p: string; one: Person; other: Person }, kind: Kind, version: number | null, body: Record<string, unknown> = {}): Promise<Response> {
    const id = idOf(await enter(w.one.client, w.p, kind, version, { body }));
    const res = await approve(w.other.client, w.p, id, { emergency: kind === 'emergency' });
    expect(res.statusCode, res.body).toBe(201);
    return res;
  }

  const view = (client: Client, p: string) => client.inject({ method: 'GET', url: url(p) });

  async function stored(p: string) {
    const list = async (text: string) => (await td.pool.query<{ v: unknown }>(text, [p])).rows.map((r) => r.v);
    return {
      amounts: await list('SELECT fixed_amount AS v FROM pool_fixed_amount_schedule WHERE pariwar_id = $1 ORDER BY version'),
      records: await list('SELECT schedule_version AS v FROM pool_fixed_amount_emergency_attestations WHERE pariwar_id = $1 ORDER BY schedule_version'),
      changes: await list(
        `SELECT kind || ':' || CASE WHEN approved_at IS NOT NULL THEN 'approved' ELSE coalesce(close_reason, 'open') END AS v
           FROM pool_fixed_amount_proposals WHERE pariwar_id = $1 ORDER BY entered_at`,
      ),
    };
  }

  /** What one Pariwar's requests put on the audit sink and the notification hook since the call. */
  function since(p: string) {
    const [a, h] = [td.auditSink.events.length, td.poolFixedAmountHook.events.length];
    return () => ({
      audits: td.auditSink.events
        .slice(a)
        .filter((e) => e.pariwarId === p && e.type.startsWith('admin_pool_fixed_amount.'))
        .map((e) => [e.type.replace('admin_pool_fixed_amount.', ''), (e.context as { reason?: string }).reason ?? null]),
      hooks: td.poolFixedAmountHook.events.slice(h).filter((e) => e.pariwarId === p).map((e) => [e.fixedAmount, e.cadence]),
    });
  }

  return { td, deps, app, close, signIn, grant, revoke, pariwar, holder, elevate, two, url, post, bodyOf, enter, approve, withdraw, idOf, decide, view, stored, since };
}
export type AmountWorld = Awaited<ReturnType<typeof amountWorld>>;

// The per-key flip authority — Story 3.17 AC 1 (DL1 (a)/(b); Decision `2026-11-28-526` item 1, building
// the Panel's `2026-11-28-525` P4). (:5433)
//
// `joining_fee_required` may be flipped per Pariwar ONLY by the Super Admin. A Pariwar Admin holds
// `feature_flag.flip` in their Pariwar (so the chain's `canFlip` passes) and is refused 403
// `feature_flag.super_admin_only` by `requireFlipAuthority`, with NO version written. Three route legs:
//   1. a Pariwar Admin's flip of this key → 403 `feature_flag.super_admin_only`, no version row;
//   2. a Super Admin's flip of this key → 200, the version row written;
//   3. a Pariwar Admin's flip of ANY OTHER key → unchanged (200).
//
// ⚠ Own-committing seed writes; a fresh random pariwarId per test; rows cleaned in afterAll.

import { randomUUID } from 'node:crypto';

import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import type { AppDeps } from '../../../src/context.js';
import * as service from '../../../src/modules/auth/admin/admin-auth.service.js';
import { createTestApp, hasDatabase, makeClient, teardown, type TestApp } from '../_setup.js';
import { FakeWebAuthnProvider } from '../_webauthn-fake.js';

type Client = ReturnType<typeof makeClient>;

const KEY = 'joining_fee_required';

// The first flip of a flag may only go `off → off | canary`, and `canary` needs a cohort clause.
const flipBody = (over: Record<string, unknown> = {}): Record<string, unknown> => ({
  state: 'canary',
  cohort_definition: { clauses: [{ dimension: 'district', op: 'in', values: ['patna'] }] },
  fallback_default: false,
  owner: 'solo-builder',
  dead_by: '2027-12-31',
  rationale: 'flip-authority integration test',
  ...over,
});

describe.skipIf(!hasDatabase)('Story 3.17 — the Super Admin-only flip of joining_fee_required (:5433)', () => {
  let t: TestApp;
  let deps: AppDeps;
  let fakeWebauthn: FakeWebAuthnProvider;
  const createdUserIds: string[] = [];
  const createdPariwarIds: string[] = [];

  beforeAll(async () => {
    fakeWebauthn = new FakeWebAuthnProvider();
    t = await createTestApp({ webauthn: fakeWebauthn });
    deps = t.deps;
  });

  afterAll(async () => {
    const c = await t.pool.connect();
    try {
      if (createdPariwarIds.length > 0) {
        await c.query(`DELETE FROM feature_flag_versions WHERE pariwar_id = ANY($1)`, [createdPariwarIds]);
      }
      if (createdUserIds.length > 0) {
        await c.query(`DELETE FROM admin_sessions WHERE sess ->> 'userId' = ANY($1)`, [createdUserIds]);
        await c.query(`DELETE FROM role_grants WHERE user_id = ANY($1)`, [createdUserIds]);
        await c.query(`DELETE FROM users WHERE id = ANY($1)`, [createdUserIds]);
      }
    } finally {
      c.release();
    }
    await teardown(t);
  });

  async function authenticate(displayName: string): Promise<{ client: Client; userId: string }> {
    const email = `flip-authority-${randomUUID()}@example.test`;
    const password = 'CorrectHorseBatteryStaple9';
    const userId = await service.createAdminAccount(deps, { email, password, displayName });
    createdUserIds.push(userId);
    const credentialId = `cred-${userId}`;
    fakeWebauthn.nextRegistration = { verified: true, credential: { id: credentialId, publicKey: 'pk', counter: 0 } };
    fakeWebauthn.nextAuthentication = { verified: true, newCounter: 1 };
    const client = makeClient(t.app);
    const enroll = service.mintEnrollmentToken(deps, userId);
    await client.inject({ method: 'POST', url: '/api/v1/auth/passkey/register/options', payload: { enrollmentToken: enroll } });
    await client.inject({ method: 'POST', url: '/api/v1/auth/passkey/register/verify', payload: { response: { id: 'b' }, enrollmentToken: enroll } });
    await client.inject({ method: 'POST', url: '/api/v1/auth/login', payload: { email, password } });
    await client.inject({ method: 'POST', url: '/api/v1/auth/passkey/authenticate/options', payload: {} });
    const verify = await client.inject({ method: 'POST', url: '/api/v1/auth/passkey/authenticate/verify', payload: { response: { id: credentialId } } });
    expect(verify.statusCode).toBe(200);
    return { client, userId };
  }

  async function grant(userId: string, pariwarId: string, role: string, dimension: 'pariwar' | 'global'): Promise<void> {
    const c = await t.pool.connect();
    try {
      await c.query(
        `INSERT INTO role_grants (user_id, pariwar_id, role, scope_dimension, scope_value) VALUES ($1, $2, $3, $4, $5)`,
        [userId, pariwarId, role, dimension, dimension === 'pariwar' ? pariwarId : null],
      );
    } finally {
      c.release();
    }
  }

  async function versionCount(pariwarId: string, flagKey: string): Promise<number> {
    const r = await t.pool.query<{ n: string }>(
      `SELECT count(*)::text AS n FROM feature_flag_versions WHERE pariwar_id = $1 AND flag_key = $2`,
      [pariwarId, flagKey],
    );
    return Number(r.rows[0]?.n);
  }

  it('AC 1: a Pariwar Admin’s flip of joining_fee_required is refused 403 feature_flag.super_admin_only and writes no version', async () => {
    const p = randomUUID();
    createdPariwarIds.push(p);
    const pa = await authenticate('Pariwar Admin');
    await grant(pa.userId, p, 'pariwar_admin', 'pariwar');

    const res = await pa.client.inject({ method: 'POST', url: `/api/v1/p/${p}/feature-flags/${KEY}/versions`, payload: flipBody() });
    expect(res.statusCode).toBe(403);
    expect((res.json() as { error: { code: string } }).error.code).toBe('feature_flag.super_admin_only');
    expect(await versionCount(p, KEY)).toBe(0);

    // `off` is refused too — the rule holds in BOTH directions (`-525` R1, built per `-526` item 4).
    const off = await pa.client.inject({
      method: 'POST',
      url: `/api/v1/p/${p}/feature-flags/${KEY}/versions`,
      payload: flipBody({ state: 'off', cohort_definition: { clauses: [] } }),
    });
    expect(off.statusCode).toBe(403);
    expect(await versionCount(p, KEY)).toBe(0);
  });

  it('AC 1: a Super Admin’s flip of joining_fee_required succeeds and writes the version', async () => {
    const p = randomUUID();
    createdPariwarIds.push(p);
    const su = await authenticate('Super Admin');
    await grant(su.userId, p, 'super_admin', 'global');

    const res = await su.client.inject({ method: 'POST', url: `/api/v1/p/${p}/feature-flags/${KEY}/versions`, payload: flipBody() });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toMatchObject({ flag_key: KEY, pariwar_id: p, state: 'canary' });
    expect(await versionCount(p, KEY)).toBe(1);
  });

  it('AC 1: a Pariwar Admin’s flip of any OTHER key is unchanged', async () => {
    const p = randomUUID();
    createdPariwarIds.push(p);
    const pa = await authenticate('Pariwar Admin');
    await grant(pa.userId, p, 'pariwar_admin', 'pariwar');

    const res = await pa.client.inject({
      method: 'POST',
      url: `/api/v1/p/${p}/feature-flags/kyc_manual_fallback/versions`,
      payload: flipBody({ owner: 'kyc-desk' }),
    });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toMatchObject({ flag_key: 'kyc_manual_fallback', pariwar_id: p, state: 'canary' });
  });
});

// Per-Pariwar SAHYOG TOTALS admin endpoint — Story 11b.7 (Task 5; AC7; DL4, DL7, DL8).
//
// Drives the real Fastify app via fastify.inject for
//   · GET /p/:pariwarId/admin/sahyog-totals — `reconciliation.review` (pariwar dimension)
//
// ⭐⭐ THE LOAD-BEARING ASSERTIONS:
//   · 200 for a COVERED Pariwar with confirmations, through the REAL route — the only proof that the
//     scope tx reaches the read correctly scoped (a mis-scoped read FABRICATES zeros + `unavailable`).
//   · An uncovered Pariwar answers `unavailable`, ⛔ never 0.
//   · `pariwar_admin` and `finance_officer` read; a `district_admin` (a role in the tenant that does
//     ⛔ not hold the key) → 403; no grant → 404; no session → 401; a grant in A ⛔ never reads B.
//   · `asOf` is the DB clock (DL8): it falls between two DB-clock reads taken around the request.
//
// ⚠ Seeding (story Dev Notes "Seeding"): a FRESH random Pariwar per leg; every confirmation carries
// `{ poolId, memberId }` (the ledger trigger SKIPS one without a UUID `memberId`, so a copied
// no-member seed would read 0/0 and pass vacuously); coverage through the REAL writer, AFTER the
// events. Seeds commit through `openScopeTx` (twt_app, the Pariwar's scope) — own-committing, so the
// assertions key on fresh Pariwar ids, ⛔ never shared-table counts ([[project_live_db_test_gotchas]]).

import { randomUUID } from 'node:crypto';

import { contribution, ids, pool as poolDomain, schema } from '@twt/domain';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import type { AppDeps } from '../../../src/context.js';
import * as service from '../../../src/modules/auth/admin/admin-auth.service.js';
import { closeScopeTx, openScopeTx } from '../../../src/modules/multi-tenant/scope-tx.js';
import { buildServer } from '../../../src/server.js';
import { buildTestDeps, hasDatabase, makeClient, type TestDeps } from '../_setup.js';
import { FakeWebAuthnProvider } from '../_webauthn-fake.js';

type Client = ReturnType<typeof makeClient>;

const totalsUrl = (pariwarId: string): string => `/api/v1/p/${pariwarId}/admin/sahyog-totals`;

interface TotalsBody {
  asOf: string;
  drives: number;
  liveDrives: number;
  contributions:
    | { kind: 'counted'; membersWithConfirmed: number; confirmedAmountInr: number }
    | { kind: 'unavailable' };
}

describe.skipIf(!hasDatabase)('Sahyog totals admin read (Story 11b.7)', () => {
  let td: TestDeps;
  let deps: AppDeps;
  let fakeWebauthn: FakeWebAuthnProvider;
  let app: Awaited<ReturnType<typeof buildServer>>;
  const createdUserIds: string[] = [];
  const touchedPariwarIds: string[] = [];

  beforeAll(async () => {
    fakeWebauthn = new FakeWebAuthnProvider();
    td = buildTestDeps({ webauthn: fakeWebauthn });
    deps = td.deps;
    app = await buildServer(deps);
  });

  afterAll(async () => {
    await app.close();
    const c = await td.pool.connect();
    try {
      if (touchedPariwarIds.length > 0) {
        // Orphaned coverage rows accumulate otherwise ([[project_live_db_test_gotchas]] #5).
        await c.query(`DELETE FROM contribution_projection_coverage WHERE pariwar_id = ANY($1)`, [
          touchedPariwarIds,
        ]);
      }
      if (createdUserIds.length > 0) {
        await c.query(`DELETE FROM admin_sessions WHERE sess ->> 'userId' = ANY($1)`, [
          createdUserIds,
        ]);
        await c.query(`DELETE FROM role_grants WHERE user_id = ANY($1)`, [createdUserIds]);
        await c.query(`DELETE FROM users WHERE id = ANY($1)`, [createdUserIds]);
      }
    } finally {
      c.release();
      await td.pool.end();
    }
  });

  function freshPariwar(): string {
    const id = randomUUID();
    touchedPariwarIds.push(id);
    return id;
  }

  // ── Copied from drive-target/admin.spec.ts (local to its `describe` — copied, ⛔ not imported) ──
  async function authenticate(): Promise<{ client: Client; userId: string }> {
    const email = `st-${randomUUID()}@example.test`;
    const password = 'CorrectHorseBatteryStaple9';
    const userId = await service.createAdminAccount(deps, {
      email,
      password,
      displayName: 'Asha Verma',
    });
    createdUserIds.push(userId);

    const client = makeClient(app);
    fakeWebauthn.nextRegistration = {
      verified: true,
      credential: {
        id: `cred-${userId}`,
        publicKey: Buffer.from(userId).toString('base64url'),
        counter: 0,
      },
    };
    const credentialId = fakeWebauthn.nextRegistration.credential!.id;
    const token = service.mintEnrollmentToken(deps, userId);
    await client.inject({
      method: 'POST',
      url: '/api/v1/auth/passkey/register/options',
      payload: { enrollmentToken: token },
    });
    await client.inject({
      method: 'POST',
      url: '/api/v1/auth/passkey/register/verify',
      payload: { response: { id: 'browser' }, enrollmentToken: token },
    });
    fakeWebauthn.nextAuthentication = { verified: true, newCounter: 1 };
    await client.inject({ method: 'POST', url: '/api/v1/auth/login', payload: { email, password } });
    await client.inject({
      method: 'POST',
      url: '/api/v1/auth/passkey/authenticate/options',
      payload: {},
    });
    const verify = await client.inject({
      method: 'POST',
      url: '/api/v1/auth/passkey/authenticate/verify',
      payload: { response: { id: credentialId } },
    });
    expect(verify.statusCode).toBe(200);
    return { client, userId };
  }

  /**
   * Grant a role. Extended from the drive-target copy with `district` (scope_value = a district
   * name, the marketplace-admin precedent) for the *"role lacks key"* leg.
   */
  async function grantRole(
    userId: string,
    pariwarId: string,
    role: string,
    dimension: 'pariwar' | 'district' = 'pariwar',
  ): Promise<void> {
    const c = await td.pool.connect();
    try {
      await c.query(
        `INSERT INTO role_grants (user_id, pariwar_id, role, scope_dimension, scope_value)
           VALUES ($1, $2, $3, $4, $5)`,
        [userId, pariwarId, role, dimension, dimension === 'district' ? 'Patna' : pariwarId],
      );
    } finally {
      c.release();
    }
  }

  async function readerFor(pariwarId: string, role = 'pariwar_admin'): Promise<Client> {
    const { client, userId } = await authenticate();
    await grantRole(userId, pariwarId, role);
    return client;
  }

  async function dbNow(): Promise<Date> {
    const c = await td.pool.connect();
    try {
      const res = await c.query<{ now: Date }>('SELECT clock_timestamp() AS now');
      return res.rows[0]!.now;
    } finally {
      c.release();
    }
  }

  /**
   * Seed pools + confirmations (+ reversals) for `pariwarId` and, when `covered`, record coverage
   * through the REAL writer AFTER the events. Commits.
   */
  async function seedPariwar(
    pariwarId: string,
    opts: {
      pools: { state: 'spawned' | 'live' | 'closed' | 'settled'; fixedAmount: number }[];
      /** [poolIndex, memberKey] pairs; memberKey groups confirmations by person. */
      confirmations: [number, string][];
      /** Indexes into `confirmations` to reverse. */
      reverse?: number[];
      covered: boolean;
    },
  ): Promise<void> {
    const scopeTx = await openScopeTx(deps, pariwarId);
    try {
      const poolIds: string[] = [];
      await scopeTx.client.query("SET LOCAL app.pool_state_writer = 'on'");
      for (const [i, p] of opts.pools.entries()) {
        const poolId = randomUUID();
        poolIds.push(poolId);
        await scopeTx.client.query(
          `INSERT INTO pools (pool_id, pariwar_id, cycle_id, claim_case_id, pool_index,
                              pool_canonical_identifier, support_category, benefit_mechanism,
                              fixed_amount, current_state, state_event_version, public_token)
           VALUES ($1, $2, $3, $4, $5, $6, 'death_support', 'pool', $7, $8, 1, $9)`,
          [
            poolId,
            pariwarId,
            randomUUID(),
            randomUUID(),
            i,
            `P-2026-12-${randomUUID().slice(0, 6)}`,
            p.fixedAmount,
            p.state,
            `tok-${randomUUID()}`,
          ],
        );
      }
      await scopeTx.client.query("SET LOCAL app.pool_state_writer = 'off'");

      const memberIds = new Map<string, string>();
      const confirmedAt = new Date(Date.now() - 60 * 60_000);
      const eventIds: string[] = [];
      for (const [poolIndex, memberKey] of opts.confirmations) {
        if (!memberIds.has(memberKey)) memberIds.set(memberKey, randomUUID());
        const eventId = randomUUID();
        eventIds.push(eventId);
        await scopeTx.tx.insert(schema.eventsLog).values({
          eventId,
          streamId: randomUUID(),
          eventType: 'contribution.confirmed',
          eventVersion: 1,
          payload: { poolId: poolIds[poolIndex]!, memberId: memberIds.get(memberKey)! },
          actorId: null,
          pariwarId,
          occurredAt: confirmedAt,
        });
      }
      for (const idx of opts.reverse ?? []) {
        const [poolIndex] = opts.confirmations[idx]!;
        await scopeTx.tx.insert(schema.eventsLog).values({
          streamId: randomUUID(),
          eventType: 'reconciliation.confirmation-reversed',
          eventVersion: 1,
          payload: { poolId: poolIds[poolIndex]!, reversedConfirmedEventId: eventIds[idx]! },
          actorId: null,
          pariwarId,
          occurredAt: new Date(confirmedAt.getTime() + 60_000),
        });
      }
      if (opts.covered) {
        await contribution.recordContributionProjectionCoverage(
          scopeTx.tx,
          ids.pariwarId(pariwarId),
        );
      }
      await closeScopeTx(scopeTx, true);
    } catch (err) {
      await closeScopeTx(scopeTx, false);
      throw err;
    }
  }

  it('200 — a covered Pariwar with confirmations, through the real route (exact body; asOf from the DB clock)', async () => {
    const p = freshPariwar();
    await seedPariwar(p, {
      pools: [
        { state: 'live', fixedAmount: 500 },
        { state: 'closed', fixedAmount: 300 },
        { state: 'spawned', fixedAmount: 100 },
      ],
      // m1 gave to two drives (counts once); m2's only confirmation is reversed.
      confirmations: [
        [0, 'm1'],
        [1, 'm1'],
        [0, 'm3'],
        [1, 'm2'],
      ],
      reverse: [3],
      covered: true,
    });
    const client = await readerFor(p);

    const before = await dbNow();
    const res = await client.inject({ method: 'GET', url: totalsUrl(p) });
    const after = await dbNow();

    expect(res.statusCode).toBe(200);
    const body = res.json<TotalsBody>();
    expect(Object.keys(body).sort()).toEqual(['asOf', 'contributions', 'drives', 'liveDrives']);
    expect(body.drives).toBe(3);
    expect(body.liveDrives).toBe(1);
    expect(body.contributions).toEqual({
      kind: 'counted',
      membersWithConfirmed: 2,
      confirmedAmountInr: 2 * 500 + 1 * 300,
    });
    const asOf = new Date(body.asOf);
    expect(asOf.getTime()).toBeGreaterThanOrEqual(before.getTime());
    expect(asOf.getTime()).toBeLessThanOrEqual(after.getTime());
  });

  it('200 — an UNCOVERED Pariwar answers `unavailable` (never 0) while the pool counts are counted', async () => {
    const p = freshPariwar();
    await seedPariwar(p, {
      pools: [
        { state: 'live', fixedAmount: 500 },
        { state: 'live', fixedAmount: 500 },
      ],
      confirmations: [[0, 'm1']],
      covered: false,
    });
    const client = await readerFor(p);
    const res = await client.inject({ method: 'GET', url: totalsUrl(p) });
    expect(res.statusCode).toBe(200);
    const body = res.json<TotalsBody>();
    expect(body.drives).toBe(2);
    expect(body.liveDrives).toBe(2);
    expect(body.contributions).toEqual({ kind: 'unavailable' });
  });

  it('a `finance_officer` reads the totals (the second holder of the key)', async () => {
    const p = freshPariwar();
    await seedPariwar(p, {
      pools: [{ state: 'closed', fixedAmount: 250 }],
      confirmations: [[0, 'm1']],
      covered: true,
    });
    const client = await readerFor(p, 'finance_officer');
    const res = await client.inject({ method: 'GET', url: totalsUrl(p) });
    expect(res.statusCode).toBe(200);
    expect(res.json<TotalsBody>().contributions).toEqual({
      kind: 'counted',
      membersWithConfirmed: 1,
      confirmedAmountInr: 250,
    });
  });

  it('403 — role lacks key: a `district_admin` in the tenant does not hold reconciliation.review', async () => {
    const p = freshPariwar();
    const { client, userId } = await authenticate();
    await grantRole(userId, p, 'district_admin', 'district');
    const res = await client.inject({ method: 'GET', url: totalsUrl(p) });
    expect(res.statusCode).toBe(403);
  });

  it('404 — an admin with NO grant for the Pariwar (scope resolution never attaches it)', async () => {
    const p = freshPariwar();
    const { client } = await authenticate();
    const res = await client.inject({ method: 'GET', url: totalsUrl(p) });
    expect(res.statusCode).toBe(404);
  });

  it('401 — no session', async () => {
    const p = freshPariwar();
    const res = await makeClient(app).inject({ method: 'GET', url: totalsUrl(p) });
    expect(res.statusCode).toBe(401);
  });

  it("a grant in Pariwar A never reads Pariwar B — B 404s, and A's totals exclude B's rows", async () => {
    const a = freshPariwar();
    const b = freshPariwar();
    await seedPariwar(a, {
      pools: [{ state: 'live', fixedAmount: 100 }],
      confirmations: [[0, 'm1']],
      covered: true,
    });
    await seedPariwar(b, {
      pools: [
        { state: 'live', fixedAmount: 900 },
        { state: 'closed', fixedAmount: 900 },
      ],
      confirmations: [
        [0, 'x1'],
        [1, 'x2'],
      ],
      covered: true,
    });
    const client = await readerFor(a);

    const own = await client.inject({ method: 'GET', url: totalsUrl(a) });
    expect(own.statusCode).toBe(200);
    expect(own.json<TotalsBody>()).toMatchObject({
      drives: 1,
      liveDrives: 1,
      contributions: { kind: 'counted', membersWithConfirmed: 1, confirmedAmountInr: 100 },
    });

    const other = await client.inject({ method: 'GET', url: totalsUrl(b) });
    expect(other.statusCode).toBe(404);
  });

  it('DL8 — the domain read the handler calls agrees with a direct read at the same DB instant', async () => {
    // Guards the handler against re-deriving a figure: the wire equals the domain read.
    const p = freshPariwar();
    await seedPariwar(p, {
      pools: [{ state: 'live', fixedAmount: 400 }],
      confirmations: [
        [0, 'm1'],
        [0, 'm2'],
      ],
      covered: true,
    });
    const client = await readerFor(p);
    const res = await client.inject({ method: 'GET', url: totalsUrl(p) });
    const body = res.json<TotalsBody>();

    const scopeTx = await openScopeTx(deps, p);
    try {
      const direct = await poolDomain.readPariwarSahyogTotals(
        scopeTx.tx,
        ids.pariwarId(p),
        new Date(body.asOf),
      );
      expect(body.contributions).toEqual(direct.contributions);
      expect(body.drives).toBe(direct.drives);
    } finally {
      await closeScopeTx(scopeTx, false);
    }
  });
});

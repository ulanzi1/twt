// Per-Pariwar DRIVE TARGET admin endpoints: who may SEE the target — Story 11b.13; the setting half removed by Story 11b.18.
//
// Drives the real Fastify app via fastify.inject for the two routes left:
//   · GET/PUT /p/:pariwarId/admin/drive-target/visibility  — `pariwar.manage_drive_target_visibility` (⛔ super_admin ONLY)
// and proves the two that SET a target are gone (404).
//
// ⭐⭐ THE LOAD-BEARING ASSERTIONS:
//   · `super_admin` can read and set the switches; `pariwar_admin` gets **403** on both (`2026-09-04-190` cl.7(c)).
//   · Public-revealed-while-member-hidden → **422** (`2026-09-04-189` cl.3).
//   · A replayed `Idempotency-Key` returns the recorded answer with ⛔ no second audit line (`2026-09-05-201` cl.3); an unusable one
//     is a 400 with no audit line at all.
//   · The row's `audit_id` is the id of a REAL audit line.
// A COMMIT that fails is in `../settings/failed-commit.spec.ts`.
//
// ⛔ NO TEST HERE MAY ASSERT A 500. Every rejection this surface can produce has a designed status:
// 400 (contract, key), 401 (no session), 403 (no grant), 404 (not your Pariwar), 409 (display name /
// idempotency in flight), 422 (the member ≥ public refusal). A 500 means
// an error escaped `errorMappingHandler`'s registry — that is the bug, ⛔ not the expectation.
// ⚠⛔ THIS IS DELIBERATELY ⛔ NOT THE NEIGHBOURING MASKING MODULE'S POSTURE, whose
// `UngovernedNomineeBankMaskingChangeError` is unregistered and surfaces as an opaque 500 on a plain
// governance refusal (Story 11b.3a chunk G2). Every drive-target error class IS registered.
//
// ⚠ Own-committing writes. Assertions key on MEMBERSHIP/state, ⛔ never counts against a shared
// table, and each test uses a FRESH random pariwarId ([[project_live_db_test_gotchas]]).

import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';

import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

import type { AppDeps } from '../../../src/context.js';
import * as service from '../../../src/modules/auth/admin/admin-auth.service.js';
import { buildServer } from '../../../src/server.js';
import { buildTestDeps, hasDatabase, makeClient, type TestDeps } from '../_setup.js';
import { FakeWebAuthnProvider } from '../_webauthn-fake.js';

type Client = ReturnType<typeof makeClient>;

/** The address that used to set the target. Nothing answers there now. */
const removedTargetUrl = (pariwarId: string): string => `/api/v1/p/${pariwarId}/admin/drive-target`;
const visibilityUrl = (pariwarId: string): string =>
  `/api/v1/p/${pariwarId}/admin/drive-target/visibility`;

const VISIBILITY_AUDIT_ACTION = 'pariwar.drive_target_visibility.changed';

interface VisibilityBody {
  visibility: { revealToMembers: boolean; revealToPublic: boolean };
  configured: boolean;
  changedByDisplay: string | null;
  rationale: string | null;
  updatedAt: string | null;
}

describe.skipIf(!hasDatabase)('Drive-target reveal admin surface (Stories 11b.13, 11b.18)', () => {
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
        // The table denies DELETE to the app role by design (a governance record is not discarded);
        // this cleanup runs as the test superuser, which is why it can tidy its own fixtures.
        await c.query(`DELETE FROM pariwar_drive_target_visibility WHERE pariwar_id = ANY($1)`, [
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

  async function authenticate(
    displayName: string | null = 'Asha Verma',
  ): Promise<{ client: Client; userId: string }> {
    const email = `dt-${randomUUID()}@example.test`;
    const password = 'CorrectHorseBatteryStaple9';
    const userId = await service.createAdminAccount(deps, {
      email,
      password,
      ...(displayName === null ? {} : { displayName }),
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
   * Grant a role. `super_admin` is granted at the GLOBAL dimension (the directory-publication /
   * masking precedent) — a global super_admin grant satisfies a pariwar-dimension check.
   *
   * ⚠⛔ **THE COMMENT ABOVE IS TRUE BUT INCOMPLETE, AND THE MISSING HALF IS LOAD-BEARING** (code
   * review Pass 2 / G2). A review layer flagged that this stamps `pariwar_id` with the Pariwar under
   * test even for `dimension: 'global'`, and argued the fixture therefore ⛔ could not distinguish
   * *"a global grant satisfies a pariwar-dimension check"* from *"the row happens to name this
   * Pariwar"*. ⭐ **Investigated, and the row's `pariwar_id` is REQUIRED — ⛔ not incidental.**
   * `loadActorGrants` queries `role_grants WHERE user_id = $1` with ⛔ NO Pariwar predicate, but it
   * runs on the **RLS-scoped** `scopeTx.client`, so `role_grants` is filtered to the active Pariwar
   * by the tenant policy. ⇒ a grant row that does ⛔ not name this Pariwar is **invisible**, whatever
   * its dimension. ⭐ BOTH halves do work: `pariwar_id` decides whether the row is SEEN, and
   * `scope_dimension: 'global'` + `scope_value: null` decides whether it SATISFIES a
   * pariwar-dimension check. ⛔ Do not "fix" this by giving the global grant a different
   * `pariwar_id` — that hides it and every reveal test 403s. The property is pinned by its own test
   * below (*a global grant on ANOTHER Pariwar is not seen here*).
   */
  async function grantRole(
    userId: string,
    pariwarId: string,
    role: string,
    dimension: 'global' | 'pariwar' = 'pariwar',
  ): Promise<void> {
    const c = await td.pool.connect();
    try {
      await c.query(
        `INSERT INTO role_grants (user_id, pariwar_id, role, scope_dimension, scope_value)
           VALUES ($1, $2, $3, $4, $5)`,
        [userId, pariwarId, role, dimension, dimension === 'global' ? null : pariwarId],
      );
    } finally {
      c.release();
    }
  }

  /** The audit line's own id for a Pariwar + action — the anchor a written row must carry. */
  async function auditLineIds(pariwarId: string, action: string): Promise<string[]> {
    const c = await td.pool.connect();
    try {
      const res = await c.query(
        `SELECT audit_id::text AS id FROM audit_log_entries
           WHERE pariwar_id = $1 AND action = $2 ORDER BY seq`,
        [pariwarId, action],
      );
      return (res.rows as { id: string }[]).map((r) => r.id);
    } finally {
      c.release();
    }
  }

  /** The raw visibility row — the state assertion, independent of the echo. */
  async function storedVisibility(pariwarId: string): Promise<Record<string, unknown> | null> {
    const c = await td.pool.connect();
    try {
      const res = await c.query(
        `SELECT reveal_to_members, reveal_to_public, rationale, changed_by_actor,
                changed_by_display, audit_id, created_at, updated_at
           FROM pariwar_drive_target_visibility WHERE pariwar_id = $1`,
        [pariwarId],
      );
      return (res.rows[0] as Record<string, unknown> | undefined) ?? null;
    } finally {
      c.release();
    }
  }

  async function auditLines(pariwarId: string, action: string): Promise<number> {
    const c = await td.pool.connect();
    try {
      const res = await c.query(
        `SELECT count(*)::int AS n FROM audit_log_entries WHERE pariwar_id = $1 AND action = $2`,
        [pariwarId, action],
      );
      return (res.rows[0] as { n: number }).n;
    } finally {
      c.release();
    }
  }

  const goodBody = (revealToMembers = true, revealToPublic = false, rationale = 'Members of this Pariwar may see the target.') => ({
    visibility: { revealToMembers, revealToPublic },
    rationale,
  });

  /** A signed-in `super_admin` of a fresh Pariwar. */
  async function superAdmin(displayName: string | null = 'Asha Verma'): Promise<{ client: Client; userId: string; pariwarId: string }> {
    const pariwarId = freshPariwar();
    const { client, userId } = await authenticate(displayName);
    await grantRole(userId, pariwarId, 'super_admin', 'global');
    return { client, userId, pariwarId };
  }

  const put = (client: Client, pariwarId: string, payload: Record<string, unknown>, headers: Record<string, string> = {}) =>
    client.inject({ method: 'PUT', url: visibilityUrl(pariwarId), payload, headers });

  /** Refused, and NOTHING happened: no row, no audit line. */
  async function expectNothingWritten(pariwarId: string): Promise<void> {
    expect(await storedVisibility(pariwarId)).toBeNull();
    expect(await auditLines(pariwarId, VISIBILITY_AUDIT_ACTION)).toBe(0);
  }

  // ── NOBODY SETS THE TARGET (Story 11b.18, AC 3) ───────────────────────────────────────────────

  it('⭐⭐ the two routes that SET a target answer 404 for a `super_admin` of that Pariwar', async () => {
    const { client, pariwarId } = await superAdmin();

    // The control, first: the same person, the same Pariwar, the route next door. Without it a 404 could mean "not your Pariwar".
    expect((await client.inject({ method: 'GET', url: visibilityUrl(pariwarId) })).statusCode).toBe(200);

    const read = await client.inject({ method: 'GET', url: removedTargetUrl(pariwarId) });
    const write = await client.inject({
      method: 'PUT',
      url: removedTargetUrl(pariwarId),
      payload: { targetInr: 500_000, rationale: 'The body the old route took.', expectedVersion: null },
    });
    expect(read.statusCode).toBe(404);
    expect(write.statusCode).toBe(404);
  });

  // ── WHO MAY REVEAL ────────────────────────────────────────────────────────────────────────────

  it('⭐⭐ `pariwar_admin` → 403 on the visibility GET ', async () => {
    const pariwarId = freshPariwar();
    const { client, userId } = await authenticate();
    await grantRole(userId, pariwarId, 'pariwar_admin');

    const res = await client.inject({ method: 'GET', url: visibilityUrl(pariwarId) });
    expect(res.statusCode).toBe(403);
  });

  it('⭐⭐ `pariwar_admin` → 403 on the visibility PUT, and ⛔ NOTHING is written', async () => {
    const pariwarId = freshPariwar();
    const { client, userId } = await authenticate();
    await grantRole(userId, pariwarId, 'pariwar_admin');

    const res = await client.inject({
      method: 'PUT',
      url: visibilityUrl(pariwarId),
      payload: {
        visibility: { revealToMembers: true, revealToPublic: false },
        rationale: 'Attempting a reveal I do not hold.',
      },
    });
    // `2026-09-04-190` cl.7(c) reserves the disclosure act to the Trust.
    expect(res.statusCode).toBe(403);
    await expectNothingWritten(pariwarId);
  });

  it('a role INSIDE the Pariwar without the key (`auditor`) → 403, and ⛔ NOTHING is written', async () => {
    const pariwarId = freshPariwar();
    const { client, userId } = await authenticate();
    await grantRole(userId, pariwarId, 'auditor');

    expect((await put(client, pariwarId, goodBody())).statusCode).toBe(403);
    await expectNothingWritten(pariwarId);
  });

  it('an admin with NO grant for the Pariwar → 404 (scope resolution), ⛔ never a write', async () => {
    // The two denials are DIFFERENT layers. 404 = "this Pariwar is not yours"; 403 = "it is yours, but you lack this key".
    const pariwarId = freshPariwar();
    const { client } = await authenticate();

    expect((await put(client, pariwarId, goodBody())).statusCode).toBe(404);
    expect((await client.inject({ method: 'GET', url: visibilityUrl(pariwarId) })).statusCode).toBe(404);
    await expectNothingWritten(pariwarId);
  });

  it('⭐⭐ CROSS-PARIWAR — a real `super_admin` of A is REFUSED on B, and writes NOTHING to B', async () => {
    // ⚠ The grant is at the PARIWAR dimension, on A only. (A `global` one stamped with A is not seen under B either: the leg on RLS
    // below.) `pariwar_admin` would prove nothing here: that role gets a 403 on A too.
    const pariwarA = freshPariwar();
    const pariwarB = freshPariwar();
    const { client, userId } = await authenticate();
    await grantRole(userId, pariwarA, 'super_admin', 'pariwar');

    // The control: the grant genuinely works on A, so a refusal on B cannot be a dud fixture.
    expect((await put(client, pariwarA, goodBody())).statusCode).toBe(200);
    const onA = await storedVisibility(pariwarA);

    expect((await put(client, pariwarB, goodBody(true, true))).statusCode).toBe(404);
    expect((await client.inject({ method: 'GET', url: visibilityUrl(pariwarB) })).statusCode).toBe(404);

    await expectNothingWritten(pariwarB);
    expect(await storedVisibility(pariwarA)).toEqual(onA); // and A is unharmed
  });

  it('an unauthenticated caller → 401 on both, ⛔ never a silent write', async () => {
    const pariwarId = freshPariwar();
    expect((await put(makeClient(app), pariwarId, goodBody())).statusCode).toBe(401);
    expect((await makeClient(app).inject({ method: 'GET', url: visibilityUrl(pariwarId) })).statusCode).toBe(401);
    await expectNothingWritten(pariwarId);
  });

  it('an admin with NO display name → 409 `admin.display_name_missing`, before any write', async () => {
    const { client, pariwarId } = await superAdmin(null);

    const res = await put(client, pariwarId, goodBody());
    expect(res.statusCode).toBe(409);
    expect(res.json<{ error: { code: string } }>().error.code).toBe('admin.display_name_missing');
    await expectNothingWritten(pariwarId);
  });

  it('a blank rationale → 400, and ⛔ NOTHING is written', async () => {
    const { client, pariwarId } = await superAdmin();
    expect((await put(client, pariwarId, goodBody(true, false, '   '))).statusCode).toBe(400);
    await expectNothingWritten(pariwarId);
  });

  it('`super_admin` can read and set the reveal switches', async () => {
    const pariwarId = freshPariwar();
    const { client, userId } = await authenticate();
    await grantRole(userId, pariwarId, 'super_admin', 'global');

    const before = await client.inject({ method: 'GET', url: visibilityUrl(pariwarId) });
    expect(before.statusCode).toBe(200);
    // ⭐ FAIL-CLOSED default, reported as UNCONFIGURED so the operator can tell "nobody chose this"
    // from "the Trust decided to hide it".
    expect(before.json<VisibilityBody>()).toEqual({
      visibility: { revealToMembers: false, revealToPublic: false },
      configured: false,
      changedByDisplay: null,
      rationale: null,
      updatedAt: null,
    });

    const res = await client.inject({
      method: 'PUT',
      url: visibilityUrl(pariwarId),
      payload: {
        visibility: { revealToMembers: true, revealToPublic: false },
        rationale: 'Members of this Pariwar may see the target.',
      },
    });
    expect(res.statusCode).toBe(200);
    const body = res.json<VisibilityBody>();
    expect(body.visibility).toEqual({ revealToMembers: true, revealToPublic: false });
    expect(body.configured).toBe(true);
    expect(body.changedByDisplay).toBe('Asha Verma');
  });

  it('⭐⭐ public-revealed-while-member-hidden → 422 `pariwar.drive_target_visibility_invalid`', async () => {
    const pariwarId = freshPariwar();
    const { client, userId } = await authenticate();
    await grantRole(userId, pariwarId, 'super_admin', 'global');

    const res = await client.inject({
      method: 'PUT',
      url: visibilityUrl(pariwarId),
      payload: {
        visibility: { revealToMembers: false, revealToPublic: true },
        rationale: 'Trying to show the public more than a member.',
      },
    });
    // `2026-09-04-189` cl.3 — ENFORCED, ⛔ not documented. ⛔ Not a 409: nothing raced, so telling
    // the operator to retry would be false.
    expect(res.statusCode).toBe(422);
    expect(res.json<{ error: { code: string } }>().error.code).toBe(
      'pariwar.drive_target_visibility_invalid',
    );
    expect(await storedVisibility(pariwarId)).toBeNull();
  });

  it('the reveal PUT cannot carry a target — `.strict()` makes it unrepresentable (400)', async () => {
    const pariwarId = freshPariwar();
    const { client, userId } = await authenticate();
    await grantRole(userId, pariwarId, 'super_admin', 'global');

    const res = await client.inject({
      method: 'PUT',
      url: visibilityUrl(pariwarId),
      payload: {
        visibility: { revealToMembers: true, revealToPublic: false },
        rationale: 'Smuggling a target through the reveal route.',
        targetInr: 1,
      },
    });
    // ⭐ Unrepresentable on the wire, ⛔ not merely unenforced: a reveal can never change what is being revealed.
    expect(res.statusCode).toBe(400);
  });

  // ── THE AUDIT LINE AND THE KEY ────────────────────────────────────────────────────────────────

  it('⭐⭐ the row\'s `audit_id` IS the id of its own, REAL audit line — the anchor JOINS', async () => {
    // ⚠⛔ The column has no foreign key and the domain guard checks only the shape, so a made-up id would point at nothing and
    // nothing would fail: only this assertion can. ⛔ Do not weaken it to a shape check — a random UUID passes that.
    const { client, pariwarId } = await superAdmin();

    expect((await put(client, pariwarId, goodBody())).statusCode).toBe(200);
    const first = await auditLineIds(pariwarId, VISIBILITY_AUDIT_ACTION);
    expect(first).toHaveLength(1);
    expect((await storedVisibility(pariwarId))?.audit_id).toBe(first[0]);

    // A second change moves the anchor to ITS line: a copied-forward id cannot pass.
    expect((await put(client, pariwarId, goodBody(true, true, 'And the public.'))).statusCode).toBe(200);
    const both = await auditLineIds(pariwarId, VISIBILITY_AUDIT_ACTION);
    expect(both).toHaveLength(2);
    expect(both[1]).not.toBe(both[0]);
    expect((await storedVisibility(pariwarId))?.audit_id).toBe(both[1]);
  });

  it('⭐ the same key and body returns the FIRST answer, with ⛔ no second write and ⛔ no second audit line', async () => {
    const pariwarId = freshPariwar();
    const { client, userId } = await authenticate();
    await grantRole(userId, pariwarId, 'super_admin', 'global');
    const key = randomUUID();
    const payload = {
      visibility: { revealToMembers: true, revealToPublic: true },
      rationale: 'Publish it.',
    };

    const first = await client.inject({
      method: 'PUT',
      url: visibilityUrl(pariwarId),
      payload,
      headers: { 'idempotency-key': key },
    });
    const replay = await client.inject({
      method: 'PUT',
      url: visibilityUrl(pariwarId),
      payload,
      headers: { 'idempotency-key': key },
    });
    expect(first.statusCode).toBe(200);
    expect(replay.statusCode).toBe(200);
    expect(replay.json<VisibilityBody>()).toEqual(first.json<VisibilityBody>());
    // ⭐ ONE audit line for two requests — the replay returned the recorded result.
    expect(await auditLines(pariwarId, VISIBILITY_AUDIT_ACTION)).toBe(1);
  });

  it('⭐ the key names the Pariwar — the SAME key on another Pariwar is another save, ⛔ not a replay', async () => {
    const pariwarA = freshPariwar();
    const pariwarB = freshPariwar();
    const { client, userId } = await authenticate();
    await grantRole(userId, pariwarA, 'super_admin', 'global');
    await grantRole(userId, pariwarB, 'super_admin', 'global');
    const headers = { 'idempotency-key': randomUUID() };

    expect((await put(client, pariwarA, goodBody(true, true), headers)).statusCode).toBe(200);
    const onB = await put(client, pariwarB, goodBody(true, false), headers);
    expect(onB.statusCode).toBe(200);
    expect(onB.json<VisibilityBody>().visibility).toEqual({ revealToMembers: true, revealToPublic: false });
    expect(await auditLines(pariwarB, VISIBILITY_AUDIT_ACTION)).toBe(1);
  });

  // Code review 2026-12-28. The reveal has no version check, so nothing but the key can stop a second write.
  it('⭐⭐ the switches and the key`s recorded answer are written by ONE transaction', async () => {
    const { client, pariwarId } = await superAdmin();
    const key = randomUUID();
    expect((await put(client, pariwarId, goodBody(), { 'idempotency-key': key })).statusCode).toBe(200);
    const { rows } = await td.pool.query<{ row_tx: string; key_tx: string; status: string }>(
      `SELECT v.xmin::text AS row_tx, k.xmin::text AS key_tx, k.status
         FROM pariwar_drive_target_visibility v, idempotency_keys k
        WHERE v.pariwar_id = $1 AND k.key = $2`,
      [pariwarId, `drive-target:visibility:${pariwarId}:${key}`],
    );
    expect(rows).toHaveLength(1);
    expect(rows[0]!.status).toBe('completed');
    expect(rows[0]!.key_tx).toBe(rows[0]!.row_tx);
  });

  it('⭐⭐ a retry after the claim EXPIRED, while the first save is still running: one write, one audit line, one answer', async () => {
    const { client, pariwarId } = await superAdmin();
    const headers = { 'idempotency-key': randomUUID() };
    const waiting = async (table: string): Promise<number> =>
      Number(
        (
          await td.pool.query<{ n: string }>(
            `SELECT count(*) AS n FROM pg_stat_activity WHERE wait_event_type = 'Lock' AND query ILIKE $1 AND pid <> pg_backend_pid()`,
            [`%${table}%`],
          )
        ).rows[0]!.n,
      );

    // Hold this Pariwar's row, so the first save stops in the middle of its write. ⚠ The row must exist to be held.
    expect((await put(client, pariwarId, goodBody(false, false, 'Before.'))).statusCode).toBe(200);
    const blocker = await td.pool.connect();
    let first: ReturnType<typeof put>;
    let retry: ReturnType<typeof put>;
    try {
      await blocker.query('BEGIN');
      await blocker.query('SELECT 1 FROM pariwar_drive_target_visibility WHERE pariwar_id = $1 FOR UPDATE', [pariwarId]);
      first = put(client, pariwarId, goodBody(true, true, 'Publish it.'), headers);
      void first.catch(() => undefined);
      await vi.waitFor(async () => expect(await waiting('pariwar_drive_target_visibility')).toBe(1), { timeout: 10_000 });

      // Six minutes later by the server's clock: the claim's five are over. Only `Date` moves; timers and the database do not.
      vi.useFakeTimers({ toFake: ['Date'], now: Date.now() + 6 * 60_000 });
      retry = put(client, pariwarId, goodBody(true, true, 'Publish it.'), headers);
      void retry.catch(() => undefined);
      await vi.waitFor(async () => expect(await waiting('idempotency_keys')).toBe(1), { timeout: 10_000 });
    } finally {
      vi.useRealTimers();
      await blocker.query('ROLLBACK');
      blocker.release();
    }
    const [a, b] = await Promise.all([first, retry]);
    expect([a.statusCode, b.statusCode]).toEqual([200, 200]);
    expect(b.json()).toEqual(a.json());
    expect(await auditLines(pariwarId, VISIBILITY_AUDIT_ACTION)).toBe(2); // "Before.", and ONE for the two requests
    expect(await auditLines(pariwarId, `${VISIBILITY_AUDIT_ACTION}_rolled_back`)).toBe(0);
  });

  it('⭐ a refused save frees its key at once: the corrected request may use it, ⛔ and nothing hangs on the lock', async () => {
    const { client, pariwarId } = await superAdmin();
    const headers = { 'idempotency-key': randomUUID() };
    expect((await put(client, pariwarId, goodBody(false, true), headers)).statusCode).toBe(422);
    expect((await put(client, pariwarId, goodBody(true, true), headers)).statusCode).toBe(200);
  });

  it.each([
    ['blank', '   '],
    // Node joins a repeated header into one string with a comma, and so does `inject`: this IS how a repeated key arrives.
    ['repeated (`a, b`)', 'a, b'],
    ['256 characters long', 'k'.repeat(256)],
  ])('⛔ an Idempotency-Key that is %s is a 400 with ⛔ no row and ⛔ no audit line', async (_label, key) => {
    // ⚠ Never a silent downgrade: the caller believes the write is protected, and would retry into a duplicate.
    const { client, pariwarId } = await superAdmin();

    const res = await put(client, pariwarId, goodBody(), { 'idempotency-key': key });
    expect(res.statusCode).toBe(400);
    expect(res.json<{ error: { code: string } }>().error.code).toBe('pariwar.drive_target_idempotency_key_invalid');
    await expectNothingWritten(pariwarId);
  });

  it('a key of exactly 255 characters is accepted', async () => {
    const { client, pariwarId } = await superAdmin();
    expect((await put(client, pariwarId, goodBody(), { 'idempotency-key': 'k'.repeat(255) })).statusCode).toBe(200);
  });

  it('⭐⭐ RLS, ⛔ not dimension alone — a GLOBAL grant on ANOTHER Pariwar is ⛔ not seen here', async () => {
    // ⭐ Pins the half the `grantRole` doc-block explains: `loadActorGrants` has ⛔ NO Pariwar
    // predicate, so it is the RLS-scoped client that filters `role_grants` to the active Pariwar.
    // ⇒ `scope_dimension: 'global'` satisfies the pariwar-DIMENSION check, but the row must still
    // NAME this Pariwar to be visible at all. ⛔ A reviewer who "corrects" the fixture to give the
    // global grant a different `pariwar_id` breaks every reveal test — this is why.
    const here = freshPariwar();
    const elsewhere = freshPariwar();
    const { client, userId } = await authenticate();
    await grantRole(userId, here, 'pariwar_admin'); // lets scope resolve on `here`
    await grantRole(userId, elsewhere, 'super_admin', 'global'); // global — but on ANOTHER Pariwar

    // The global super_admin grant exists, and is ⛔ invisible under `here`'s scope ⇒ 403, ⛔ not 200.
    const res = await client.inject({ method: 'GET', url: visibilityUrl(here) });
    expect(res.statusCode).toBe(403);
  });

  it('⭐ the GET returns the CONFIGURED shape after a write', async () => {
    const { client, pariwarId } = await superAdmin();

    await client.inject({
      method: 'PUT',
      url: visibilityUrl(pariwarId),
      payload: {
        visibility: { revealToMembers: true, revealToPublic: false },
        rationale: 'Members only.',
      },
    });

    const v = await client.inject({ method: 'GET', url: visibilityUrl(pariwarId) });
    expect(v.statusCode).toBe(200);
    const vb = v.json<VisibilityBody>();
    expect(vb.updatedAt).not.toBeNull();
    expect({ ...vb, updatedAt: null }).toEqual({
      visibility: { revealToMembers: true, revealToPublic: false },
      configured: true,
      changedByDisplay: 'Asha Verma',
      rationale: 'Members only.',
      updatedAt: null,
    });
  });

  // ── THE ADMIN SHAPES STAY ADMIN ───────────────────────────────────────────────────────────────
  // What the public list shows, and that an old typed figure never appears there, is proven on a real public page in
  // `../public-pages/sahyog-drive.spec.ts`.

  it('⛔⛔ ⛔ NO MEMBER-facing barrel carries the typed target or either flag', () => {
    // The barrel and the server may NAME the drive-target module (they must, to register it), but ⛔ never re-export its fields.
    const memberFacingContractSources = [
      'packages/contracts/src/index.ts',
      'apps/api/src/server.ts',
    ];
    for (const rel of memberFacingContractSources) {
      const src = readFileSync(new URL(`../../../../../${rel}`, import.meta.url), 'utf8');
      expect(src).not.toContain('targetInr');
      expect(src).not.toContain('revealToMembers');
      expect(src).not.toContain('revealToPublic');
    }
  });
});

// Ground-inspection admin surface E2E (live DB :5433) — Story 6.7 (Task 5/Task 7; AC1–AC6).
//
// Drives the ground-inspection endpoints through the REAL admin guard chains via a cookie-threading
// client. Asserts the per-endpoint behaviours the HTTP layer owns (the domain writers are covered by
// packages/domain/.../ground-inspection.spec.ts):
//   · permission gating — no conduct grant → 403; district_admin@X → allowed on an X assignment,
//     denied on a Y-district body (the D6 district gate);
//   · the D3 claim-state guard → 409 ground_inspection.not_allowed;
//   · the happy schedule → photo (multipart, images-only) → complete flow, + the PII encryption
//     round-trip (the read returns DECRYPTED values + a signed URL; the row stores ciphertext);
//   · the mandatory-photo completion guard → 409; a non-image MIME → 415 with NO bytes stored;
//   · the inspector-identity guard — a district admin who is NOT the assigned inspector (no override)
//     → 403 on complete.
//
// ⚠ Own-committing writes (scope tx commits on 2xx). Fresh random pariwarId per test; events_log is
// append-only ([[project_live_db_test_gotchas]]).

import { randomUUID } from 'node:crypto';

import { claim, encryption, geoTree, ids } from '@twt/domain';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

// ⭐ Story 6.27b code review round 2 (X6) — the hide read behind the withheld visit notes / captions, failing ON DEMAND with
// a real SQL error (`SELECT 1/0`) on the request's own handle, so the fail-closed branch runs.
const fault = vi.hoisted(() => ({ ownVisit: false }));
vi.mock('@twt/domain', async (importActual) => {
  const actual = await importActual<typeof import('@twt/domain')>();
  const { sql } = await import('drizzle-orm');
  const readOwnVisitPendingClaimIds: typeof actual.claim.readOwnVisitPendingClaimIds = async (db, ...rest) => {
    if (fault.ownVisit) await (db as unknown as { execute: (q: unknown) => Promise<unknown> }).execute(sql`SELECT 1/0`);
    return actual.claim.readOwnVisitPendingClaimIds(db, ...rest);
  };
  return { ...actual, claim: { ...actual.claim, readOwnVisitPendingClaimIds } };
});

import type { AppDeps } from '../../../src/context.js';
import { FILE_REFUSED_MESSAGE } from '../../../src/lib/scan-upload.js';
import * as service from '../../../src/modules/auth/admin/admin-auth.service.js';
import { closeScopeTx, openScopeTx } from '../../../src/modules/multi-tenant/scope-tx.js';
import { buildServer } from '../../../src/server.js';
import { expectScannedBeforeStored, saidBy } from '../_safety-scan.js';
import { buildTestDeps, hasDatabase, makeClient, type TestDeps } from '../_setup.js';
import { FakeWebAuthnProvider } from '../_webauthn-fake.js';
import { insertDeathCertificate } from '../_nominee-name-check-fixture.js';

type Client = ReturnType<typeof makeClient>;

const DISTRICT = 'Patna';
const OTHER_DISTRICT = 'Vaishali';
const BLOCK = 'Block-1';
const OTHER_BLOCK = 'Block-2';

/** A minimal multipart body: an optional `caption` field (before the file), an optional `photoKind` field (Story 6.26a
 *  GI4 — AFTER the file when `kindAfterFile`, proving it is read once the stream is drained) + one `file` part. */
function multipart(
  bytes: Buffer,
  filename: string,
  contentType: string,
  caption?: string,
  photoKind?: string,
  kindAfterFile = false,
  comparedCertificateToken?: string,
): { body: Buffer; ct: string } {
  const boundary = `----twt${randomUUID().replace(/-/g, '')}`;
  const parts: Buffer[] = [];
  // `2026-10-07-287` J1 — an original's photo carries the token of the certificate the inspector compared.
  if (comparedCertificateToken !== undefined) {
    parts.push(
      Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="comparedCertificateToken"\r\n\r\n${comparedCertificateToken}\r\n`),
    );
  }
  const kindPart =
    photoKind !== undefined
      ? Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="photoKind"\r\n\r\n${photoKind}\r\n`)
      : null;
  if (caption !== undefined) {
    parts.push(Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="caption"\r\n\r\n${caption}\r\n`));
  }
  if (kindPart && !kindAfterFile) parts.push(kindPart);
  if (kindPart && kindAfterFile) {
    parts.push(
      Buffer.from(
        `--${boundary}\r\nContent-Disposition: form-data; name="file"; filename="${filename}"\r\n` +
          `Content-Type: ${contentType}\r\n\r\n`,
      ),
      bytes,
      Buffer.from('\r\n'),
      kindPart,
      Buffer.from(`--${boundary}--\r\n`),
    );
    return { body: Buffer.concat(parts), ct: `multipart/form-data; boundary=${boundary}` };
  }
  parts.push(
    Buffer.from(
      `--${boundary}\r\nContent-Disposition: form-data; name="file"; filename="${filename}"\r\n` +
        `Content-Type: ${contentType}\r\n\r\n`,
    ),
    bytes,
    Buffer.from(`\r\n--${boundary}--\r\n`),
  );
  return { body: Buffer.concat(parts), ct: `multipart/form-data; boundary=${boundary}` };
}

describe.skipIf(!hasDatabase)('Ground-inspection admin surface — E2E (:5433)', () => {
  let td: TestDeps;
  let deps: AppDeps;
  let fakeWebauthn: FakeWebAuthnProvider;
  let app: Awaited<ReturnType<typeof buildServer>>;
  const createdUserIds: string[] = [];

  beforeAll(async () => {
    fakeWebauthn = new FakeWebAuthnProvider();
    td = buildTestDeps({ webauthn: fakeWebauthn });
    deps = td.deps;
    app = await buildServer(deps);
  });

  afterAll(async () => {
    fault.ownVisit = false;
    await app.close();
    const c = await td.pool.connect();
    try {
      if (createdUserIds.length > 0) {
        await c.query(`DELETE FROM admin_sessions WHERE sess ->> 'userId' = ANY($1)`, [createdUserIds]);
        await c.query(`DELETE FROM role_grants WHERE user_id = ANY($1)`, [createdUserIds]);
        await c.query(`DELETE FROM users WHERE id = ANY($1)`, [createdUserIds]);
      }
    } finally {
      c.release();
    }
    await td.pool.end();
  });

  async function authenticate(): Promise<{ client: Client; userId: string }> {
    const email = `gi-${randomUUID()}@example.test`;
    const password = 'CorrectHorseBatteryStaple9';
    const userId = await service.createAdminAccount(deps, { email, password });
    createdUserIds.push(userId);
    const credentialId = `cred-${userId}`;
    fakeWebauthn.nextRegistration = { verified: true, credential: { id: credentialId, publicKey: 'pk', counter: 0 } };
    fakeWebauthn.nextAuthentication = { verified: true, newCounter: 1 };
    const client = makeClient(app);
    const token = service.mintEnrollmentToken(deps, userId);
    await client.inject({ method: 'POST', url: '/api/v1/auth/passkey/register/options', payload: { enrollmentToken: token } });
    await client.inject({ method: 'POST', url: '/api/v1/auth/passkey/register/verify', payload: { response: { id: 'b' }, enrollmentToken: token } });
    await client.inject({ method: 'POST', url: '/api/v1/auth/login', payload: { email, password } });
    await client.inject({ method: 'POST', url: '/api/v1/auth/passkey/authenticate/options', payload: {} });
    const verify = await client.inject({ method: 'POST', url: '/api/v1/auth/passkey/authenticate/verify', payload: { response: { id: credentialId } } });
    expect(verify.statusCode).toBe(200);
    return { client, userId };
  }

  async function grant(userId: string, pariwarId: string, role: string, dim: string, value: string): Promise<void> {
    const c = await td.pool.connect();
    try {
      await c.query(
        `INSERT INTO role_grants (user_id, pariwar_id, role, scope_dimension, scope_value) VALUES ($1, $2, $3, $4, $5)`,
        [userId, pariwarId, role, dim, value],
      );
    } finally {
      c.release();
    }
  }

  /** Seed a committed claim driven to `verification_in_progress` (or left at `intake_pending`). */
  async function seedClaim(pariwarId: string, opts: { toVerification: boolean }): Promise<string> {
    const claimCaseId = ids.claimId(randomUUID());
    const deceasedMemberId = ids.memberId(randomUUID());
    const scopeTx = await openScopeTx(deps, pariwarId);
    const emit = (from: string | null, to: string, eventType: string, extra: Record<string, unknown> = {}) =>
      claim.projectClaimState(scopeTx.client, {
        claimCaseId, pariwarId: ids.pariwarId(pariwarId), deceasedMemberId, intakeChannels: ['helpline'], claimantActorId: null,
        eventType: eventType as never,
        payload: { from_state: from, to_state: to, trigger: 'seed', actor: 'system', ...extra },
        actorId: null,
      });
    try {
      await emit(null, 'intake_pending', 'claim.intake_initiated', { deceased_member_id: String(deceasedMemberId), intake_channel: 'helpline', claimant_actor_id: null });
      if (opts.toVerification) {
        await emit('intake_pending', 'intake_converged', 'claim.intake_converged');
        await emit('intake_converged', 'documents_pending', 'claim.documents_received');
        await emit('documents_pending', 'verification_in_progress', 'claim.peer_mesh_pinged', { selected_member_ids: [randomUUID()], metric_id: 'district_cohort_v1', metric_version: 1 });
      }
      await closeScopeTx(scopeTx, true);
    } catch (err) {
      await closeScopeTx(scopeTx, false);
      throw err;
    }
    return String(claimCaseId);
  }

  /** ⭐ Story 6.26a — give a claim a CURRENT death certificate (the fixture's raw insert). Returns its upload id. */
  async function seedCertificate(pariwarId: string, claimCaseId: string): Promise<string> {
    const scopeTx = await openScopeTx(deps, pariwarId);
    try {
      const { uploadId } = await insertDeathCertificate(scopeTx, pariwarId, claimCaseId);
      await closeScopeTx(scopeTx, true);
      return uploadId;
    } catch (err) {
      await closeScopeTx(scopeTx, false);
      throw err;
    }
  }

  /** ⭐ Story 6.26a (GI4 / GI5) — a full completion body against `token` (a fixed past date; the time optional). */
  const completeBody = (token: string, over: Record<string, unknown> = {}) => ({
    originalCertificateVerdict: 'matches',
    comparedCertificateToken: token,
    deathDate: '2026-06-01',
    deathTime: '14:30',
    ...over,
  });

  /**
   * Publish a geo tree for `pariwarId` placing each block under `parentDistrict`. Story 1.18 shipped
   * `createGeoTreeVersion` as a DOMAIN function with deliberately NO route (Decision `2026-08-12-102`
   * §7), so this is the only way to put a tree in force — which is also exactly why AC3's ancestry
   * path is recorded DECLARED, NOT PRODUCTION-ACTIVE.
   */
  async function publishTree(pariwarId: string, parentDistrict: string, blocks: string[]): Promise<void> {
    const scopeTx = await openScopeTx(deps, pariwarId);
    try {
      await geoTree.createGeoTreeVersion(scopeTx.tx, {
        pariwarId: ids.pariwarId(pariwarId),
        nodes: [
          { dimension: 'state', value: 'Bihar', parent_dimension: null, parent_value: null },
          { dimension: 'district', value: parentDistrict, parent_dimension: 'state', parent_value: 'Bihar' },
          ...blocks.map((b) => ({
            dimension: 'block' as const,
            value: b,
            parent_dimension: 'district' as const,
            parent_value: parentDistrict,
          })),
        ],
        // ⚠ PINNED, never clock-defaulted ([[project_known_livedb_test_failures]] #12, the DATE-BOMB
        // class): the tree must be IN FORCE at read time, and a wall-clock default read against a
        // pinned instant fails on a DATE rather than on a diff.
        effectiveAt: new Date('2026-01-01T00:00:00.000Z'),
      });
      await closeScopeTx(scopeTx, true);
    } catch (err) {
      await closeScopeTx(scopeTx, false);
      throw err;
    }
  }

  /**
   * Seed a committed ground-inspection assignment directly through the domain writer — for the cases
   * where the HTTP path could not have created it (a block-tagged row in a Pariwar whose actors are
   * denied by the very gate under test).
   */
  async function seedAssignment(
    pariwarId: string,
    claimCaseId: string,
    over: { block?: string | null; district?: string; inspectorActorId?: string } = {},
  ): Promise<string> {
    const scopeTx = await openScopeTx(deps, pariwarId);
    try {
      const res = await claim.scheduleGroundInspection(scopeTx.client, {
        claimCaseId: ids.claimId(claimCaseId),
        pariwarId: ids.pariwarId(pariwarId),
        district: over.district ?? DISTRICT,
        block: over.block ?? null,
        inspectionStage: 'initial',
        inspectionSiteType: 'family_residence',
        inspectorActorId: over.inspectorActorId ?? randomUUID(),
        // ⚠ PINNED, never clock-defaulted ([[project_known_livedb_test_failures]] #12).
        scheduledAt: new Date('2026-07-10T12:00:00.000Z'),
        scheduledByActor: randomUUID(),
        idempotencyKey: randomUUID(),
      });
      await closeScopeTx(scopeTx, true);
      return String(res.groundInspection.groundInspectionId);
    } catch (err) {
      await closeScopeTx(scopeTx, false);
      throw err;
    }
  }

  const base = (p: string, c: string): string => `/api/v1/p/${p}/admin/claims/${c}/ground-inspection`;

  function scheduleBody(over: Record<string, unknown> = {}): Record<string, unknown> {
    return {
      district: DISTRICT,
      inspectionStage: 'initial',
      inspectionSiteType: 'family_residence',
      inspectorActorId: randomUUID(),
      scheduledAt: '2026-07-10T12:00:00.000Z',
      familyContact: '+919999999999',
      ...over,
    };
  }

  async function schedule(client: Client, pariwarId: string, claimCaseId: string, over: Record<string, unknown> = {}) {
    return client.inject({
      method: 'POST',
      url: base(pariwarId, claimCaseId),
      payload: scheduleBody(over),
      headers: { 'idempotency-key': randomUUID() },
    });
  }

  // ══════════════════════════════════════════════════════════════════════════════════════════════
  // ⛔ THE D6 POLARITY PAIR — Story 6.17, MANDATORY, BOTH HALVES. Written FIRST, before the happy
  //    paths, because they are the EXECUTABLE FORM of the ruling, not illustrations of it:
  //
  //        Missing geo-tree data is a DENIAL condition, not a FALLBACK condition.
  //
  //    ⭐ Non-negotiable AS A PAIR. (a) alone passes on a system that denies everything; (b) alone
  //    passes on a system that has silently re-widened. ⛔ Never `.skip`, never `.todo`.
  //    The fallback probe that proves the pair ISOLATES the forbidden fallback (insert "if no tree,
  //    gate this block row at district" → (a) RED, (b) GREEN) is recorded in the Dev Agent Record.
  // ══════════════════════════════════════════════════════════════════════════════════════════════

  it('D6 polarity (a): block assignment + NO resolvable tree → access DENIED', async () => {
    const pariwarId = randomUUID();
    const { client, userId } = await authenticate();
    // ⭐ The actor is a district_admin at the row's OWN district — i.e. someone who WOULD be
    // authorized under the legacy path. That isolates the tree's absence as the SOLE cause of the
    // denial; a "no grant at all" actor would prove nothing.
    await grant(userId, pariwarId, 'district_admin', 'district', DISTRICT);
    const claimCaseId = await seedClaim(pariwarId, { toVerification: true });
    // ⛔ NO tree at all is published for this Pariwar — not "a tree missing this one edge". No tree
    // is the RESTING STATE of every Pariwar: there is no writer surface and no code default
    // geography (ADR-0038), so this is production, not a contrived fixture.

    // 1. schedule-with-a-block-body → the gate resolves {block, 'Block-1'} and denies.
    const denied = await schedule(client, pariwarId, claimCaseId, { block: BLOCK, inspectorActorId: userId });
    expect(denied.statusCode).toBe(403);
    // ⛔ A CLEAN AUTHORIZATION DENIAL — not a 404, not a 500, not a validation error. A crash that
    // happens to block access is not a deny, and would sail through a naive `not.toBe(200)`. The
    // structured 403 carries `authz.forbidden` (the wire code) and fires an `authz.denied` audit
    // line (the sink's event type) — both are asserted, because either alone can be faked.
    expect(denied.json<{ error: { code: string } }>().error.code).toBe('authz.forbidden');
    const denials = td.auditSink.ofType('authz.denied');
    expect(denials.length).toBeGreaterThan(0);
    expect(denials.at(-1)!.context).toMatchObject({
      permissionKey: 'claim.conduct_ground_inspection',
      targetLocator: { dimension: 'block', value: BLOCK },
    });

    // 2. The SAME denial on the id-addressed verbs. Seed the block-tagged row directly (the operator
    //    could not have created it above), then try to reach it.
    const gid = await seedAssignment(pariwarId, claimCaseId, { block: BLOCK, inspectorActorId: userId });
    const findings = await client.inject({
      method: 'PATCH',
      url: `${base(pariwarId, claimCaseId)}/${gid}`,
      payload: { structuredFindings: { residence_confirmed: 'yes' } },
    });
    expect(findings.statusCode).toBe(403);
    expect(findings.json<{ error: { code: string } }>().error.code).toBe('authz.forbidden');
    const read = await client.inject({ method: 'GET', url: `${base(pariwarId, claimCaseId)}?block=${BLOCK}` });
    expect(read.statusCode).toBe(403);

    // 3. ⭐ THE COMPANION that proves the deny is about the TREE and not about the block COLUMN:
    //    same actor, same row — publish `Patna → Block-1` and it turns into a 200.
    await publishTree(pariwarId, DISTRICT, [BLOCK]);
    const nowOk = await client.inject({ method: 'GET', url: `${base(pariwarId, claimCaseId)}?block=${BLOCK}` });
    expect(nowOk.statusCode).toBe(200);
    expect(nowOk.json<{ assignments: unknown[] }>().assignments).toHaveLength(1);
  });

  it('D6 polarity (b): district assignment + existing district path → behaviour UNCHANGED', async () => {
    const pariwarId = randomUUID();
    const { client, userId } = await authenticate();
    await grant(userId, pariwarId, 'district_admin', 'district', DISTRICT);
    const claimCaseId = await seedClaim(pariwarId, { toVerification: true });
    // ⛔ NO tree published — the same resting state as (a). The ONLY difference between the two
    // halves is whether the assignment carries a block. That is what makes the pair a pair.

    // ⭐ Asserted against the EXISTING Story 6.7 expectations, deliberately: the claim is
    // "unchanged", and a freshly re-derived expectation can drift into agreeing with a regression.
    // These are the same two assertions as
    // `district_admin@Patna schedules a Patna assignment → 201; a Vaishali-district body → 403`.
    const ok = await schedule(client, pariwarId, claimCaseId, { inspectorActorId: userId });
    expect(ok.statusCode).toBe(201);
    const wrongDistrict = await schedule(client, pariwarId, claimCaseId, { district: OTHER_DISTRICT });
    expect(wrongDistrict.statusCode).toBe(403);

    // The block column is NULL on the row that just got created — the legacy shape, untouched.
    const gid = ok.json<{ groundInspectionId: string }>().groundInspectionId;
    const read = await client.inject({ method: 'GET', url: `${base(pariwarId, claimCaseId)}?district=${DISTRICT}` });
    expect(read.statusCode).toBe(200);
    const rows = read.json<{ assignments: Array<{ groundInspectionId: string; block: string | null }> }>().assignments;
    expect(rows.find((r) => r.groundInspectionId === gid)!.block).toBeNull();

    // And the id-addressed verbs still reach it with no tree in sight.
    const findings = await client.inject({
      method: 'PATCH',
      url: `${base(pariwarId, claimCaseId)}/${gid}`,
      payload: { structuredFindings: { residence_confirmed: 'yes' } },
    });
    expect(findings.statusCode).toBe(200);
  });

  it('no conduct grant → 403 on schedule', async () => {
    const pariwarId = randomUUID();
    const { client, userId } = await authenticate();
    // Grant a role WITHOUT the conduct key (helpline_operator) so scope-resolution passes but the gate denies.
    await grant(userId, pariwarId, 'helpline_operator', 'pariwar', pariwarId);
    const claimCaseId = await seedClaim(pariwarId, { toVerification: true });
    const res = await schedule(client, pariwarId, claimCaseId);
    expect(res.statusCode).toBe(403);
  });

  it('district_admin@Patna schedules a Patna assignment → 201; a Vaishali-district body → 403 (D6 gate)', async () => {
    const pariwarId = randomUUID();
    const { client, userId } = await authenticate();
    await grant(userId, pariwarId, 'district_admin', 'district', DISTRICT);
    const claimCaseId = await seedClaim(pariwarId, { toVerification: true });

    const ok = await schedule(client, pariwarId, claimCaseId, { inspectorActorId: userId });
    expect(ok.statusCode).toBe(201);
    // A body naming a district the admin does NOT hold → the district gate denies (403).
    const denied = await schedule(client, pariwarId, claimCaseId, { district: 'Vaishali' });
    expect(denied.statusCode).toBe(403);
  });

  it('schedule on a non-verification claim → 409 ground_inspection.not_allowed', async () => {
    const pariwarId = randomUUID();
    const { client, userId } = await authenticate();
    await grant(userId, pariwarId, 'district_admin', 'district', DISTRICT);
    const claimCaseId = await seedClaim(pariwarId, { toVerification: false }); // intake_pending
    const res = await schedule(client, pariwarId, claimCaseId);
    expect(res.statusCode).toBe(409);
    expect(res.json<{ error: { code: string } }>().error.code).toBe('ground_inspection.not_allowed');
  });

  it('happy path: schedule → upload image → complete; PII round-trips (read returns decrypted + signed URL)', async () => {
    const pariwarId = randomUUID();
    const { client, userId } = await authenticate();
    await grant(userId, pariwarId, 'district_admin', 'district', DISTRICT);
    const claimCaseId = await seedClaim(pariwarId, { toVerification: true });
    // ⚠ AMENDED by Story 6.26a (GI4 / GI5): a completion now needs the original-certificate record against the
    // claim's CURRENT certificate and the family's date — so the claim gets a certificate, the photo is the
    // original's, the inspector reads the copy they compare, and the completion carries the full record.
    await seedCertificate(pariwarId, claimCaseId);

    // Schedule with the acting admin as the inspector (so complete passes the inspector guard).
    const sched = await schedule(client, pariwarId, claimCaseId, {
      inspectorActorId: userId,
      locationDetail: '12 MG Road, near the temple',
      familyContact: '+918888888888',
    });
    expect(sched.statusCode).toBe(201);
    const gid = sched.json<{ groundInspectionId: string }>().groundInspectionId;

    // The inspector opens the copy FIRST — an original's photo is recorded against it (`2026-10-07-287` J1).
    const cert = await client.inject({ method: 'GET', url: `${base(pariwarId, claimCaseId)}/${gid}/certificate` });
    expect(cert.statusCode, cert.body).toBe(200);
    const token = cert.json<{ certificateToken: string }>().certificateToken;

    const storeBefore = td.claimDocumentStorage.store.size;
    const { body, ct } = multipart(Buffer.from([0xff, 0xd8, 0xff, 0x00]), 'p.jpg', 'image/jpeg', 'front gate', 'original_certificate', false, token);
    const photo = await client.inject({ method: 'POST', url: `${base(pariwarId, claimCaseId)}/${gid}/photos`, payload: body as unknown as object, headers: { 'content-type': ct } });
    expect(photo.statusCode).toBe(201);
    expect(td.claimDocumentStorage.store.size).toBe(storeBefore + 1);
    const done = await client.inject({ method: 'POST', url: `${base(pariwarId, claimCaseId)}/${gid}/complete`, payload: completeBody(token) });
    expect(done.statusCode, done.body).toBe(200);
    expect(done.json<{ status: string; photoCount: number }>().status).toBe('completed');

    // Read (district-scoped) → decrypted PII + a signed URL for the photo.
    const read = await client.inject({ method: 'GET', url: `${base(pariwarId, claimCaseId)}?district=${DISTRICT}` });
    expect(read.statusCode).toBe(200);
    const assignments = read.json<{ assignments: Array<{ locationDetail: string | null; familyContact: string | null; status: string; photos: Array<{ signedUrl: string; caption: string | null }> }> }>().assignments;
    expect(assignments).toHaveLength(1);
    expect(assignments[0]!.locationDetail).toBe('12 MG Road, near the temple'); // decrypted round-trip
    expect(assignments[0]!.familyContact).toBe('+918888888888');
    expect(assignments[0]!.status).toBe('completed');
    expect(assignments[0]!.photos[0]!.signedUrl).toBeTruthy();
    expect(assignments[0]!.photos[0]!.caption).toBe('front gate');
    // Story 6.26a — the inspector's record round-trips: the verdict, the compared upload, the decrypted date and time.
    expect(assignments[0]).toMatchObject({
      originalCertificateVerdict: 'matches',
      comparedCertificateToken: token,
      deathDateSource: 'family_statement',
      deathDate: '2026-06-01',
      deathTime: '14:30',
      // `-286` H1 / `-287` J1 — the list says which certificate the original's photo was recorded against (the page's
      // Complete gate reads it; renaming it would break the page while every mocked admin test stayed green).
      photos: [expect.objectContaining({ photoKind: 'original_certificate', certificateToken: token })],
    });
  });

  // ⭐ Story 6.27b code review round 2 (V2) — ONE meaning of "is the assigned inspector": the route-written id is stored
  // NORMALISED (trimmed, lower-cased), and a LEGACY variant-stored id (written before V2) is hidden from its inspector AND
  // lets them complete their own visit — ⛔ a person hidden and refused yet unable to finish without an override.
  it('V2 — a route-written inspector id is stored normalised; a variant-stored row is hidden from its inspector, who completes it themselves', async () => {
    const pariwarId = randomUUID();
    const { client, userId } = await authenticate();
    await grant(userId, pariwarId, 'district_admin', 'district', DISTRICT);
    const claimCaseId = await seedClaim(pariwarId, { toVerification: true });
    await seedCertificate(pariwarId, claimCaseId);

    const sched = await schedule(client, pariwarId, claimCaseId, { inspectorActorId: `  ${userId.toUpperCase()}\t` });
    expect(sched.statusCode, sched.body).toBe(201);
    const gid = sched.json<{ groundInspectionId: string }>().groundInspectionId;
    const stored = async () =>
      (await td.pool.query<{ i: string }>('SELECT inspector_actor_id AS i FROM claim_ground_inspections WHERE ground_inspection_id = $1', [gid])).rows[0]!.i;
    expect(await stored()).toBe(userId.toLowerCase());

    // A legacy row: the variant written as supplied (before V2's normalise-on-write).
    await td.pool.query('UPDATE claim_ground_inspections SET inspector_actor_id = $2 WHERE ground_inspection_id = $1', [gid, ` ${userId.toUpperCase()}  `]);
    const hidden = async () => {
      const s = await openScopeTx(deps, pariwarId);
      try {
        return await claim.isActorOwnVisitPending(s.tx, ids.pariwarId(pariwarId), ids.claimId(claimCaseId), userId);
      } finally {
        await closeScopeTx(s, false);
      }
    };
    expect(await hidden()).toBe(true);

    // The inspector completes it THEMSELVES — ⛔ an override (a district_admin holds ⛔ `claim.override_ground_inspection`).
    const cert = await client.inject({ method: 'GET', url: `${base(pariwarId, claimCaseId)}/${gid}/certificate` });
    expect(cert.statusCode, cert.body).toBe(200);
    const token = cert.json<{ certificateToken: string }>().certificateToken;
    const { body, ct } = multipart(Buffer.from([0xff, 0xd8, 0xff, 0x00]), 'p.jpg', 'image/jpeg', 'front gate', 'original_certificate', false, token);
    const photo = await client.inject({ method: 'POST', url: `${base(pariwarId, claimCaseId)}/${gid}/photos`, payload: body as unknown as object, headers: { 'content-type': ct } });
    expect(photo.statusCode, photo.body).toBe(201);
    const done = await client.inject({ method: 'POST', url: `${base(pariwarId, claimCaseId)}/${gid}/complete`, payload: completeBody(token) });
    expect(done.statusCode, done.body).toBe(200);
    // (Had the identity check failed, a district_admin — ⛔ the override key, see the inspector-identity guard test — gets 403.)
    const row = (await td.pool.query<{ status: string }>('SELECT status FROM claim_ground_inspections WHERE ground_inspection_id = $1', [gid])).rows[0]!;
    expect(row.status).toBe('completed');
    expect(await hidden()).toBe(false);
  });

  // ⭐ Story 6.27b code review round 2 (X6 / Y8 / Y3 — AC7's X1 A and Y1 → A) — a visit NOTE and a photo CAPTION carry
  // their recorded author (migration 0159): a reader whose own visit on the claim is pending sees the ones THEY wrote
  // (their findings note, their caption); a legacy row with ⛔ author stays withheld; a row with ⛔ note reads the SAME as a
  // withheld one for them (Y3 — presence ⛔ signals); another reader sees every note; a FAILED hide read withholds
  // (`check_failed`). Location and family contact (operational) stay.
  // ⭐ Story 6.27e (AC7) — the leg's history: under 6.27b Y2 A the SCHEDULER's briefing on the inspector's visit read
  // `[null, 'own_visit']`; Trustee-ratified `2026-11-27-521` C (built as `2026-11-29-530` VB1 (C) with the status conjunct)
  // releases it to the row's inspector — written through the schedule ROUTE, so its marker is `true`. (v): on a FAILED
  // hide read the inspector still reads their own briefing (both hide branches allow it), while another inspector's
  // briefing and the note-less row read `check_failed`.
  it('6.27b Y8 / X6 + 6.27e — the hidden inspector sees their OWN findings note and caption AND the briefing of their own visit; another inspector\'s briefing, a legacy row and a note-less row read withheld; another reader sees all; a failed hide read withholds all but those', async () => {
    const pariwarId = randomUUID();
    const inspector = await authenticate();
    await grant(inspector.userId, pariwarId, 'district_admin', 'district', DISTRICT);
    const scheduler = await authenticate();
    await grant(scheduler.userId, pariwarId, 'district_admin', 'district', DISTRICT);
    const claimCaseId = await seedClaim(pariwarId, { toVerification: true });
    await seedCertificate(pariwarId, claimCaseId);
    const scheduleOne = async (notes?: string) => {
      const res = await schedule(scheduler.client, pariwarId, claimCaseId, { inspectorActorId: inspector.userId, locationDetail: '12 MG Road', ...(notes ? { notes } : {}) });
      expect(res.statusCode, res.body).toBe(201);
      return res.json<{ groundInspectionId: string }>().groundInspectionId;
    };
    const briefed = await scheduleOne('Ask the neighbour on the left first.'); // the scheduler's BRIEFING
    const own = await scheduleOne(); // the inspector writes their own findings note here
    const bare = await scheduleOne(); // ⛔ note at all
    // ⭐ 6.27e (v) — a briefing on ANOTHER inspector's row of the same claim.
    const elsewhere = await schedule(scheduler.client, pariwarId, claimCaseId, { inspectorActorId: randomUUID(), notes: 'Brief for someone else.' });
    expect(elsewhere.statusCode, elsewhere.body).toBe(201);
    const other = elsewhere.json<{ groundInspectionId: string }>().groundInspectionId;
    const findings = await inspector.client.inject({ method: 'PATCH', url: `${base(pariwarId, claimCaseId)}/${own}`, payload: { notes: 'My findings so far.' } });
    expect(findings.statusCode, findings.body).toBe(200);
    const { body, ct } = multipart(Buffer.from([0xff, 0xd8, 0xff, 0x00]), 'p.jpg', 'image/jpeg', 'front gate', 'site');
    const photo = await inspector.client.inject({ method: 'POST', url: `${base(pariwarId, claimCaseId)}/${own}/photos`, payload: body as unknown as object, headers: { 'content-type': ct } });
    expect(photo.statusCode, photo.body).toBe(201);
    // The authors are recorded through the ONE normaliser (migration 0159).
    const authors = await td.pool.query<{ id: string; a: string | null }>(
      'SELECT ground_inspection_id AS id, notes_author_actor_id AS a FROM claim_ground_inspections WHERE claim_case_id = $1',
      [claimCaseId],
    );
    expect(Object.fromEntries(authors.rows.map((r) => [r.id, r.a]))).toEqual({ [briefed]: scheduler.userId.toLowerCase(), [own]: inspector.userId.toLowerCase(), [bare]: null, [other]: scheduler.userId.toLowerCase() });
    const uploader = await td.pool.query<{ u: string }>('SELECT uploaded_by_actor_id AS u FROM claim_ground_inspection_photos WHERE ground_inspection_id = $1', [own]);
    expect(uploader.rows.map((r) => r.u)).toEqual([inspector.userId.toLowerCase()]);

    type Row = { groundInspectionId: string; locationDetail: string | null; notes: string | null; notesWithheld: string | null; photos: { caption: string | null; captionWithheld: string | null }[] };
    const read = async (who: { client: Client }) => {
      const res = await who.client.inject({ method: 'GET', url: `${base(pariwarId, claimCaseId)}?district=${DISTRICT}` });
      expect(res.statusCode, res.body).toBe(200);
      const byId = new Map(res.json<{ assignments: Row[] }>().assignments.map((a) => [a.groundInspectionId, a]));
      const of = (id: string) => [byId.get(id)!.notes, byId.get(id)!.notesWithheld];
      const ownRow = byId.get(own)!;
      return { location: ownRow.locationDetail, briefed: of(briefed), own: of(own), bare: of(bare), other: of(other), caption: [ownRow.photos[0]!.caption, ownRow.photos[0]!.captionWithheld] };
    };
    expect(await read(inspector)).toEqual({
      location: '12 MG Road',
      // ⭐ 6.27e — the briefing of their own scheduled visit (`-521` C; under 6.27b Y2 A it read `[null, 'own_visit']`)
      briefed: ['Ask the neighbour on the left first.', null],
      own: ['My findings so far.', null], // their OWN findings note
      bare: [null, 'own_visit'], // ⛔ note — the SAME as a withheld one (Y3)
      other: [null, 'own_visit'], // ⭐ 6.27e — another inspector's briefing stays withheld
      caption: ['front gate', null], // their OWN caption
    });
    expect(await read(scheduler)).toEqual({
      location: '12 MG Road',
      briefed: ['Ask the neighbour on the left first.', null],
      own: ['My findings so far.', null],
      bare: [null, null],
      other: ['Brief for someone else.', null],
      caption: ['front gate', null],
    });
    fault.ownVisit = true;
    try {
      expect(await read(scheduler)).toEqual({
        location: '12 MG Road',
        briefed: ['Ask the neighbour on the left first.', null], // their OWN briefing — the author is ⛔ withheld from
        // themselves, even when the hide check fails
        own: [null, 'check_failed'],
        bare: [null, 'check_failed'],
        other: ['Brief for someone else.', null], // the scheduler wrote it
        caption: [null, 'check_failed'],
      });
      // ⭐ 6.27e (v) — a FAILED hide read still releases the inspector's own briefing (and their own words), ⛔ the rest.
      expect(await read(inspector)).toEqual({
        location: '12 MG Road',
        briefed: ['Ask the neighbour on the left first.', null],
        own: ['My findings so far.', null],
        bare: [null, 'check_failed'],
        other: [null, 'check_failed'],
        caption: ['front gate', null],
      });
    } finally {
      fault.ownVisit = false;
    }
    // A legacy row (⛔ author recorded — pre-0159) stays withheld from the hidden inspector, even their own words.
    await td.pool.query('UPDATE claim_ground_inspections SET notes_author_actor_id = NULL WHERE ground_inspection_id = $1', [own]);
    await td.pool.query('UPDATE claim_ground_inspection_photos SET uploaded_by_actor_id = NULL WHERE ground_inspection_id = $1', [own]);
    expect(await read(inspector)).toMatchObject({ own: [null, 'own_visit'], caption: [null, 'own_visit'] });
  });

  // ══════════════════════════════════════════════════════════════════════════════════════════════
  // ⭐ Story 6.27e (AC2, AC7, AC11) — the briefing reaches its visitor (Trustee-ratified `2026-11-27-521` C, built as
  //    author-commit `2026-11-29-530` VB1 (C) with the status conjunct), and the scheduler may update it (VB6 (A)).
  // ══════════════════════════════════════════════════════════════════════════════════════════════

  type NoteRow = { groundInspectionId: string; notes: string | null; notesWithheld: string | null; briefingEditable: boolean; photos: { caption: string | null; captionWithheld: string | null }[] };
  const readRows = async (who: { client: Client }, pariwarId: string, claimCaseId: string): Promise<Map<string, NoteRow>> => {
    const res = await who.client.inject({ method: 'GET', url: `${base(pariwarId, claimCaseId)}?district=${DISTRICT}` });
    expect(res.statusCode, res.body).toBe(200);
    return new Map(res.json<{ assignments: NoteRow[] }>().assignments.map((a) => [a.groundInspectionId, a]));
  };
  const noteOf = (rows: Map<string, NoteRow>, id: string) => [rows.get(id)!.notes, rows.get(id)!.notesWithheld];
  const markerOf = async (id: string) =>
    (await td.pool.query<{ b: boolean; a: string | null }>('SELECT notes_is_briefing AS b, notes_author_actor_id AS a FROM claim_ground_inspections WHERE ground_inspection_id = $1', [id])).rows[0]!;

  it('6.27e (i) / (ii) / (ii-b) / (iii) / (ix) — only the BRIEFING of the reader\'s own visit is released: ⛔ to a second hidden reader, ⛔ a note an override holder (the scheduler included) wrote over it, ⛔ a legacy unmarked note, ⛔ the scheduler\'s caption', async () => {
    const pariwarId = randomUUID();
    const inspector = await authenticate();
    await grant(inspector.userId, pariwarId, 'district_admin', 'district', DISTRICT);
    // The scheduler ALSO holds the override key (district_admin + pariwar_admin — the supervisor's grant shape) — VB1's case.
    const scheduler = await authenticate();
    await grant(scheduler.userId, pariwarId, 'district_admin', 'district', DISTRICT);
    await grant(scheduler.userId, pariwarId, 'pariwar_admin', 'pariwar', pariwarId);
    const overrider = await authenticate();
    await grant(overrider.userId, pariwarId, 'district_admin', 'district', DISTRICT);
    await grant(overrider.userId, pariwarId, 'pariwar_admin', 'pariwar', pariwarId);
    const secondHidden = await authenticate();
    await grant(secondHidden.userId, pariwarId, 'district_admin', 'district', DISTRICT);
    const claimCaseId = await seedClaim(pariwarId, { toVerification: true });
    const scheduleFor = async (inspectorActorId: string, notes?: string) => {
      const res = await schedule(scheduler.client, pariwarId, claimCaseId, { inspectorActorId, ...(notes ? { notes } : {}) });
      expect(res.statusCode, res.body).toBe(201);
      return res.json<{ groundInspectionId: string }>().groundInspectionId;
    };
    const live = await scheduleFor(inspector.userId, 'Brief one.');
    const overridden = await scheduleFor(inspector.userId, 'Brief two.');
    const schedulerLater = await scheduleFor(inspector.userId, 'Brief three.');
    const legacy = await scheduleFor(inspector.userId, 'Brief four.');
    await scheduleFor(secondHidden.userId); // (i) the second reader's own pending visit ⇒ hidden too
    // (ii) a THIRD user, an override holder who is ⛔ the scheduler, writes findings over a briefing.
    const p2 = await overrider.client.inject({ method: 'PATCH', url: `${base(pariwarId, claimCaseId)}/${overridden}`, payload: { notes: 'Override note.' } });
    expect(p2.statusCode, p2.body).toBe(200);
    // (ii-b) ⭐ the case that decided VB1 — the SCHEDULER, as an override holder, writes findings on the still-scheduled row.
    const p3 = await scheduler.client.inject({ method: 'PATCH', url: `${base(pariwarId, claimCaseId)}/${schedulerLater}`, payload: { notes: 'A neighbour said otherwise.' } });
    expect(p3.statusCode, p3.body).toBe(200);
    // (iii) a legacy row: the scheduler's note with the marker `false` (as every pre-0221 row).
    await td.pool.query('UPDATE claim_ground_inspections SET notes_is_briefing = false WHERE ground_inspection_id = $1', [legacy]);
    // (ix) the scheduler (override holder) captions a photo on the inspector's LIVE-briefing row.
    const { body, ct } = multipart(Buffer.from([0xff, 0xd8, 0xff, 0x00]), 'p.jpg', 'image/jpeg', 'scheduler caption', 'site');
    const photo = await scheduler.client.inject({ method: 'POST', url: `${base(pariwarId, claimCaseId)}/${live}/photos`, payload: body as unknown as object, headers: { 'content-type': ct } });
    expect(photo.statusCode, photo.body).toBe(201);

    expect(await markerOf(live)).toEqual({ b: true, a: scheduler.userId.toLowerCase() });
    expect(await markerOf(overridden)).toEqual({ b: false, a: overrider.userId.toLowerCase() });
    expect(await markerOf(schedulerLater)).toEqual({ b: false, a: scheduler.userId.toLowerCase() });

    const asInspector = await readRows(inspector, pariwarId, claimCaseId);
    expect({
      live: noteOf(asInspector, live),
      overridden: noteOf(asInspector, overridden),
      schedulerLater: noteOf(asInspector, schedulerLater),
      legacy: noteOf(asInspector, legacy),
      caption: [asInspector.get(live)!.photos[0]!.caption, asInspector.get(live)!.photos[0]!.captionWithheld],
    }).toEqual({
      live: ['Brief one.', null],
      overridden: [null, 'own_visit'], // (ii)
      schedulerLater: [null, 'own_visit'], // (ii-b)
      legacy: [null, 'own_visit'], // (iii) — the marker, ⛔ the author, decides
      caption: [null, 'own_visit'], // (ix) — captions keep the author rule
    });
    // (i) a SECOND hidden staff member ⛔ reads the first inspector's briefing.
    expect(noteOf(await readRows(secondHidden, pariwarId, claimCaseId), live)).toEqual([null, 'own_visit']);
  });

  it('6.27e (iv) / (v-b) — a rescheduler\'s note is the new row\'s briefing; a SUPERSEDED row\'s briefing is ⛔ released (a different new inspector, or the same inspector kept)', async () => {
    const pariwarId = randomUUID();
    const scheduler = await authenticate();
    await grant(scheduler.userId, pariwarId, 'district_admin', 'district', DISTRICT);
    const rescheduler = await authenticate();
    await grant(rescheduler.userId, pariwarId, 'district_admin', 'district', DISTRICT);
    const first = await authenticate(); // the first inspector (never logs in to read)
    const next = await authenticate(); // (iv) the new inspector
    const kept = await authenticate(); // (v-b) the same inspector across a reschedule
    for (const u of [next, kept]) await grant(u.userId, pariwarId, 'district_admin', 'district', DISTRICT);
    const claimCaseId = await seedClaim(pariwarId, { toVerification: true });
    const sched = async (inspectorActorId: string, notes: string) => {
      const res = await schedule(scheduler.client, pariwarId, claimCaseId, { inspectorActorId, notes });
      expect(res.statusCode, res.body).toBe(201);
      return res.json<{ groundInspectionId: string }>().groundInspectionId;
    };
    const resched = async (gid: string, inspectorActorId: string, notes: string) => {
      const res = await rescheduler.client.inject({
        method: 'POST', url: `${base(pariwarId, claimCaseId)}/${gid}/reschedule`,
        payload: scheduleBody({ inspectorActorId, notes }), headers: { 'idempotency-key': randomUUID() },
      });
      expect(res.statusCode, res.body).toBe(201);
      return res.json<{ groundInspectionId: string }>().groundInspectionId;
    };
    const oldA = await sched(first.userId, 'Original brief.');
    const newA = await resched(oldA, next.userId, 'New brief from the rescheduler.');
    const oldK = await sched(kept.userId, 'Kept brief, first.');
    const newK = await resched(oldK, kept.userId, 'Kept brief, second.');
    expect(await markerOf(newA)).toEqual({ b: true, a: rescheduler.userId.toLowerCase() });

    const asNext = await readRows(next, pariwarId, claimCaseId);
    expect([noteOf(asNext, newA), noteOf(asNext, oldA)]).toEqual([['New brief from the rescheduler.', null], [null, 'own_visit']]);
    const asKept = await readRows(kept, pariwarId, claimCaseId);
    expect([noteOf(asKept, newK), noteOf(asKept, oldK)]).toEqual([['Kept brief, second.', null], [null, 'own_visit']]);
  });

  it('6.27e AC11 — PUT …/briefing: the scheduler updates (the visitor reads the NEW text, over a briefing and on a note-less row); 403 / 409 refusals; `briefingEditable`; the audit line; the accepted staff-side signal', async () => {
    const pariwarId = randomUUID();
    const inspector = await authenticate();
    await grant(inspector.userId, pariwarId, 'district_admin', 'district', DISTRICT);
    const scheduler = await authenticate();
    await grant(scheduler.userId, pariwarId, 'district_admin', 'district', DISTRICT);
    const colleague = await authenticate();
    await grant(colleague.userId, pariwarId, 'district_admin', 'district', DISTRICT);
    const claimCaseId = await seedClaim(pariwarId, { toVerification: true });
    const sched = async (notes?: string) => {
      const res = await schedule(scheduler.client, pariwarId, claimCaseId, { inspectorActorId: inspector.userId, ...(notes ? { notes } : {}) });
      expect(res.statusCode, res.body).toBe(201);
      return res.json<{ groundInspectionId: string }>().groundInspectionId;
    };
    const put = (who: { client: Client }, gid: string, notes: string, claim = claimCaseId) =>
      who.client.inject({ method: 'PUT', url: `${base(pariwarId, claim)}/${gid}/briefing`, payload: { notes } });

    const briefed = await sched('Brief.');
    const bare = await sched();
    const findings = await sched('Brief to be written over.');
    const nullScheduler = await sched('Brief with no scheduler.');
    const toSupersede = await sched('Brief to be superseded.');

    // The scheduler sees the box on a briefing and on a note-less row; ⛔ the inspector, ⛔ a colleague.
    const flags = async (who: { client: Client }) => {
      const rows = await readRows(who, pariwarId, claimCaseId);
      return [briefed, bare, findings].map((id) => rows.get(id)!.briefingEditable);
    };
    expect(await flags(scheduler)).toEqual([true, true, true]);
    expect(await flags(inspector)).toEqual([false, false, false]);
    expect(await flags(colleague)).toEqual([false, false, false]);

    const before = td.auditSink.ofType('admin_ground_inspection.briefing_updated').length;
    const ok = await put(scheduler, briefed, 'Updated brief.');
    expect([ok.statusCode, ok.json()]).toEqual([200, { groundInspectionId: briefed, status: 'scheduled' }]);
    const okBare = await put(scheduler, bare, 'A first brief.');
    expect(okBare.statusCode, okBare.body).toBe(200);
    const asInspector = await readRows(inspector, pariwarId, claimCaseId);
    expect([noteOf(asInspector, briefed), noteOf(asInspector, bare)]).toEqual([['Updated brief.', null], ['A first brief.', null]]);
    // The audit line — ids only, ⛔ the note text.
    const audits = td.auditSink.ofType('admin_ground_inspection.briefing_updated');
    expect(audits.length - before).toBe(2);
    expect(audits.find((e) => e.context?.['ground_inspection_id'] === briefed)?.context).toEqual({ ground_inspection_id: briefed, district: DISTRICT, block: null });
    expect(JSON.stringify(audits)).not.toContain('Updated brief.');

    // A colleague holding the conduct key ⇒ 403 `briefing_not_scheduler`.
    const byColleague = await put(colleague, briefed, 'Not mine to write.');
    expect([byColleague.statusCode, errCode(byColleague).code]).toEqual([403, 'ground_inspection.briefing_not_scheduler']);
    // The inspector writes findings over a briefing ⇒ 409 `briefing_not_editable`, the findings note unchanged.
    const p = await inspector.client.inject({ method: 'PATCH', url: `${base(pariwarId, claimCaseId)}/${findings}`, payload: { notes: 'My findings.' } });
    expect(p.statusCode, p.body).toBe(200);
    expect((await flags(scheduler))[2]).toBe(false);
    const overFindings = await put(scheduler, findings, 'Over the findings.');
    expect([overFindings.statusCode, errCode(overFindings).code]).toEqual([409, 'ground_inspection.briefing_not_editable']);
    expect(noteOf(await readRows(inspector, pariwarId, claimCaseId), findings)).toEqual(['My findings.', null]);
    // `scheduled_by_actor` NULL ⇒ 403 for everyone (fail CLOSED).
    await td.pool.query('UPDATE claim_ground_inspections SET scheduled_by_actor = NULL WHERE ground_inspection_id = $1', [nullScheduler]);
    expect((await readRows(scheduler, pariwarId, claimCaseId)).get(nullScheduler)!.briefingEditable).toBe(false);
    const onNull = await put(scheduler, nullScheduler, 'Anyone?');
    expect([onNull.statusCode, errCode(onNull).code]).toEqual([403, 'ground_inspection.briefing_not_scheduler']);
    // A superseded row ⇒ 409 `not_active` (and ⛔ the box).
    const re = await scheduler.client.inject({
      method: 'POST', url: `${base(pariwarId, claimCaseId)}/${toSupersede}/reschedule`,
      payload: scheduleBody({ inspectorActorId: inspector.userId }), headers: { 'idempotency-key': randomUUID() },
    });
    expect(re.statusCode, re.body).toBe(201);
    expect((await readRows(scheduler, pariwarId, claimCaseId)).get(toSupersede)!.briefingEditable).toBe(false);
    const onSuperseded = await put(scheduler, toSupersede, 'Too late.');
    expect([onSuperseded.statusCode, errCode(onSuperseded).code]).toEqual([409, 'ground_inspection.not_active']);

    // A scheduler rotated to ANOTHER district (their grant for this one removed) ⇒ 403 (the existing gate — `conductFromRow`).
    // (With ⛔ grant left in the Pariwar at all, the scope gate answers first, 404.)
    const rotated = await authenticate();
    await grant(rotated.userId, pariwarId, 'district_admin', 'district', DISTRICT);
    const rotatedRow = await schedule(rotated.client, pariwarId, claimCaseId, { inspectorActorId: inspector.userId, notes: 'Brief before rotation.' });
    expect(rotatedRow.statusCode, rotatedRow.body).toBe(201);
    await td.pool.query('DELETE FROM role_grants WHERE user_id = $1 AND pariwar_id = $2', [rotated.userId, pariwarId]);
    await grant(rotated.userId, pariwarId, 'district_admin', 'district', OTHER_DISTRICT);
    const byRotated = await put(rotated, rotatedRow.json<{ groundInspectionId: string }>().groundInspectionId, 'Still mine?');
    expect([byRotated.statusCode, errCode(byRotated).code]).toEqual([403, expect.any(String)]);
    expect(errCode(byRotated).code).not.toBe('ground_inspection.briefing_not_scheduler');

    // A claim outside the write window ⇒ 409 `not_allowed`.
    const deniedClaim = await seedClaim(pariwarId, { toVerification: true });
    const onDenied = await schedule(scheduler.client, pariwarId, deniedClaim, { inspectorActorId: inspector.userId, notes: 'Brief.' });
    expect(onDenied.statusCode, onDenied.body).toBe(201);
    await drive(pariwarId, deniedClaim, TO_DENIED);
    const outside = await put(scheduler, onDenied.json<{ groundInspectionId: string }>().groundInspectionId, 'Outside.', deniedClaim);
    expect([outside.statusCode, errCode(outside).code]).toEqual([409, 'ground_inspection.not_allowed']);
  });

  it('6.27e AC11 — the ACCEPTED staff-side signal (`-530` item 6), pinned: a hidden scheduler sees `briefingEditable` turn false once the inspector writes a findings note over the empty row', async () => {
    const pariwarId = randomUUID();
    const inspector = await authenticate();
    await grant(inspector.userId, pariwarId, 'district_admin', 'district', DISTRICT);
    const scheduler = await authenticate();
    await grant(scheduler.userId, pariwarId, 'district_admin', 'district', DISTRICT);
    const claimCaseId = await seedClaim(pariwarId, { toVerification: true });
    // The scheduler's OWN pending visit on the claim ⇒ the scheduler is hidden here.
    const ownVisit = await schedule(inspector.client, pariwarId, claimCaseId, { inspectorActorId: scheduler.userId });
    expect(ownVisit.statusCode, ownVisit.body).toBe(201);
    const res = await schedule(scheduler.client, pariwarId, claimCaseId, { inspectorActorId: inspector.userId });
    expect(res.statusCode, res.body).toBe(201);
    const gid = res.json<{ groundInspectionId: string }>().groundInspectionId;
    expect((await readRows(scheduler, pariwarId, claimCaseId)).get(gid)!.briefingEditable).toBe(true);
    const p = await inspector.client.inject({ method: 'PATCH', url: `${base(pariwarId, claimCaseId)}/${gid}`, payload: { notes: 'My findings.' } });
    expect(p.statusCode, p.body).toBe(200);
    const after = (await readRows(scheduler, pariwarId, claimCaseId)).get(gid)!;
    expect([after.briefingEditable, after.notes, after.notesWithheld]).toEqual([false, null, 'own_visit']);
  });

  // ⭐ Story 6.27e code review (2026-11-29) R1 — PUT …/briefing BINDS the visit to the claim in its URL (invariant family
  // 12); R4 — the route's tenant and actor denials (family 3): a visit id under ANOTHER Pariwar's URL, and a tampered
  // session naming a nonexistent non-human actor. Each refusal leaves the note, its author and the marker unchanged; the
  // scheduler's own URL is the positive control.
  it('6.27e review R1 / R4 — PUT …/briefing: another claim\'s URL, a nonexistent claim, another Pariwar and a tampered session are each 404; ⛔ the note, author or marker moves', async () => {
    const pariwarId = randomUUID();
    const inspector = await authenticate();
    await grant(inspector.userId, pariwarId, 'district_admin', 'district', DISTRICT);
    const scheduler = await authenticate();
    await grant(scheduler.userId, pariwarId, 'district_admin', 'district', DISTRICT);
    const claimA = await seedClaim(pariwarId, { toVerification: true });
    const claimB = await seedClaim(pariwarId, { toVerification: true });
    const res = await schedule(scheduler.client, pariwarId, claimA, { inspectorActorId: inspector.userId, notes: 'Brief on A.' });
    expect(res.statusCode, res.body).toBe(201);
    const gid = res.json<{ groundInspectionId: string }>().groundInspectionId;
    // claim B also has a visit, so its URL is a live claim with ground inspections (⛔ an empty one).
    expect((await schedule(scheduler.client, pariwarId, claimB, { inspectorActorId: inspector.userId, notes: 'Brief on B.' })).statusCode).toBe(201);
    const put = (who: { client: Client }, p: string, c: string, notes: string) =>
      who.client.inject({ method: 'PUT', url: `${base(p, c)}/${gid}/briefing`, payload: { notes } });
    const unchanged = { b: true, a: scheduler.userId.toLowerCase() };
    const stateOf = async () => ({ marker: await markerOf(gid), note: noteOf(await readRows(inspector, pariwarId, claimA), gid) });
    const audited = () => td.auditSink.ofType('admin_ground_inspection.briefing_updated').filter((e) => e.context?.['ground_inspection_id'] === gid).length;

    // R1 — claim B's URL, then a claim id that exists nowhere: the SAME 404 as a missing visit.
    for (const c of [claimB, randomUUID()]) {
      const r = await put(scheduler, pariwarId, c, 'Through the wrong claim.');
      expect(r.statusCode, r.body).toBe(404);
      expect(errCode(r).code).toBe('ground_inspection.not_found');
    }
    // R4 — the same scheduler, granted in ANOTHER Pariwar, names this visit id under it ⇒ 404 (⛔ the row is reachable).
    const pariwarB = randomUUID();
    await grant(scheduler.userId, pariwarB, 'district_admin', 'district', DISTRICT);
    const cross = await put(scheduler, pariwarB, claimA, 'Through another Pariwar.');
    expect(cross.statusCode, cross.body).toBe(404);
    expect(await stateOf()).toEqual({ marker: unchanged, note: ['Brief on A.', null] });
    expect(audited()).toBe(0);

    // The positive control: the scheduler's own URL updates.
    const ok = await put(scheduler, pariwarId, claimA, 'Brief on A, updated.');
    expect(ok.statusCode, ok.body).toBe(200);
    expect(await stateOf()).toEqual({ marker: unchanged, note: ['Brief on A, updated.', null] });
    expect(audited()).toBe(1);

    // R4 — the house runtime adversary (6.27d CR5; the questionnaire spec's R6): the cookie stays valid, its persisted
    // principal is a nonexistent actor with ⛔ human account or grants ⇒ 404, ⛔ a write, ⛔ an audit line.
    await td.pool.query(`UPDATE admin_sessions SET sess = jsonb_set(sess, '{userId}', to_jsonb($1::text)) WHERE user_id = $2`, [randomUUID(), scheduler.userId]);
    try {
      const tampered = await put(scheduler, pariwarId, claimA, 'From a forged principal.');
      expect(tampered.statusCode, tampered.body).toBe(404);
    } finally {
      await td.pool.query(`UPDATE admin_sessions SET sess = jsonb_set(sess, '{userId}', to_jsonb($1::text)) WHERE user_id = $2`, [scheduler.userId, scheduler.userId]);
    }
    expect(await stateOf()).toEqual({ marker: unchanged, note: ['Brief on A, updated.', null] });
    expect(audited()).toBe(1);
  });

  it('mandatory-photo completion: complete with zero photos → 409 ground_inspection.photo_required', async () => {
    const pariwarId = randomUUID();
    const { client, userId } = await authenticate();
    await grant(userId, pariwarId, 'district_admin', 'district', DISTRICT);
    const claimCaseId = await seedClaim(pariwarId, { toVerification: true });
    const gid = (await schedule(client, pariwarId, claimCaseId, { inspectorActorId: userId })).json<{ groundInspectionId: string }>().groundInspectionId;
    const res = await client.inject({ method: 'POST', url: `${base(pariwarId, claimCaseId)}/${gid}/complete`, payload: {} });
    expect(res.statusCode).toBe(409);
    expect(res.json<{ error: { code: string } }>().error.code).toBe('ground_inspection.photo_required');
  });

  it('AC4 (review 2026-10-07): original_certificate_not_produced records as an evidence_unavailable refusal with its mandatory note — through HTTP', async () => {
    const pariwarId = randomUUID();
    const { client, userId } = await authenticate();
    await grant(userId, pariwarId, 'district_admin', 'district', DISTRICT);
    const claimCaseId = await seedClaim(pariwarId, { toVerification: true });
    const gid = (await schedule(client, pariwarId, claimCaseId, { inspectorActorId: userId })).json<{ groundInspectionId: string }>().groundInspectionId;

    const res = await client.inject({
      method: 'POST',
      url: `${base(pariwarId, claimCaseId)}/${gid}/refusal`,
      payload: { disposition: 'evidence_unavailable', refusalReason: 'original_certificate_not_produced', reasonNote: 'The family could not produce the original certificate at the visit' },
    });
    expect(res.statusCode, res.body).toBe(200);
    expect(res.json<{ status: string }>().status).toBe('evidence_unavailable');

    const read = await client.inject({ method: 'GET', url: `${base(pariwarId, claimCaseId)}?district=${DISTRICT}` });
    const assignments = read.json<{ assignments: Array<{ status: string; refusalReason: string | null }> }>().assignments;
    expect(assignments[0]).toMatchObject({ status: 'evidence_unavailable', refusalReason: 'original_certificate_not_produced' });
  });

  it('non-image MIME → 415 and NO bytes stored (checked before the put)', async () => {
    const pariwarId = randomUUID();
    const { client, userId } = await authenticate();
    await grant(userId, pariwarId, 'district_admin', 'district', DISTRICT);
    const claimCaseId = await seedClaim(pariwarId, { toVerification: true });
    const gid = (await schedule(client, pariwarId, claimCaseId, { inspectorActorId: userId })).json<{ groundInspectionId: string }>().groundInspectionId;

    const storeBefore = td.claimDocumentStorage.store.size;
    const { body, ct } = multipart(Buffer.from('%PDF-1.4 fake'), 'c.pdf', 'application/pdf');
    const res = await client.inject({ method: 'POST', url: `${base(pariwarId, claimCaseId)}/${gid}/photos`, payload: body as unknown as object, headers: { 'content-type': ct } });
    expect(res.statusCode).toBe(415);
    expect(td.claimDocumentStorage.store.size).toBe(storeBefore);
  });

  // ── Story 6.17 — the block path WITH a published tree (the AC3 happy path) ────────────────────

  it('block path with a published tree: block_admin schedules + completes; district_admin reaches it by ancestry; a wrong-block admin gets 403', async () => {
    const pariwarId = randomUUID();
    await publishTree(pariwarId, DISTRICT, [BLOCK, OTHER_BLOCK]);
    const claimCaseId = await (async () => {
      const c = await seedClaim(pariwarId, { toVerification: true });
      return c;
    })();
    // ⚠ AMENDED by Story 6.26a (GI4): the completion below needs a current certificate to compare with.
    await seedCertificate(pariwarId, claimCaseId);

    // (1) block_admin@Block-1 — the FR-40 actor this whole story exists for. EXACT-NODE match: no
    //     resolver participates at all, which is why the fix was never a resolver.
    const blockAdmin = await authenticate();
    await grant(blockAdmin.userId, pariwarId, 'block_admin', 'block', BLOCK);
    const sched = await schedule(blockAdmin.client, pariwarId, claimCaseId, {
      block: BLOCK,
      inspectorActorId: blockAdmin.userId,
    });
    expect(sched.statusCode).toBe(201);
    const gid = sched.json<{ groundInspectionId: string }>().groundInspectionId;

    // ⭐ Story 6.26a (GI4) — the block_admin inspector SEES the claim's uploaded certificate (an assignment they hold).
    const cert = await blockAdmin.client.inject({ method: 'GET', url: `${base(pariwarId, claimCaseId)}/${gid}/certificate` });
    expect(cert.statusCode, cert.body).toBe(200);
    const token = cert.json<{ certificateToken: string }>().certificateToken;
    const { body, ct } = multipart(Buffer.from([0xff, 0xd8, 0xff, 0x00]), 'p.jpg', 'image/jpeg', undefined, 'original_certificate', false, token);
    const photo = await blockAdmin.client.inject({
      method: 'POST',
      url: `${base(pariwarId, claimCaseId)}/${gid}/photos`,
      payload: body as unknown as object,
      headers: { 'content-type': ct },
    });
    expect(photo.statusCode).toBe(201);
    const done = await blockAdmin.client.inject({
      method: 'POST',
      url: `${base(pariwarId, claimCaseId)}/${gid}/complete`,
      payload: completeBody(token),
    });
    expect(done.statusCode, done.body).toBe(200);

    // (2) district_admin@Patna reaches the SAME row by district→block ancestry (AC3). ⚠ This is the
    //     capability recorded DECLARED, NOT PRODUCTION-ACTIVE: it is reachable here only because the
    //     test published a tree through a DOMAIN function that has no route.
    const districtAdmin = await authenticate();
    await grant(districtAdmin.userId, pariwarId, 'district_admin', 'district', DISTRICT);
    const byAncestry = await districtAdmin.client.inject({ method: 'GET', url: `${base(pariwarId, claimCaseId)}?block=${BLOCK}` });
    expect(byAncestry.statusCode).toBe(200);
    const rows = byAncestry.json<{ assignments: Array<{ groundInspectionId: string; block: string | null }> }>().assignments;
    expect(rows.map((r) => r.groundInspectionId)).toContain(gid);
    expect(rows.find((r) => r.groundInspectionId === gid)!.block).toBe(BLOCK);

    // (3) A block admin in the WRONG block is denied — exact-node mismatch, which no tree can widen.
    const wrongBlock = await authenticate();
    await grant(wrongBlock.userId, pariwarId, 'block_admin', 'block', OTHER_BLOCK);
    const denied = await wrongBlock.client.inject({ method: 'GET', url: `${base(pariwarId, claimCaseId)}?block=${BLOCK}` });
    expect(denied.statusCode).toBe(403);
  });

  // ⭐ Story 6.27e code review round 2 (R12; invariant family 3) — the BLOCK dimension of the new surfaces. `-530` VB5 shows
  // the briefing on the visit card because a Block Admin holds the conduct key but ⛔ `claim.verify`, so without the card
  // a Block Admin inspector could never read theirs; every other 6.27e leg reads `?district=` and audits `block: null`.
  it('6.27e review round 2 R12 — a block-tagged visit: the block_admin inspector reads the district_admin\'s briefing through ?block=, the scheduler updates it, the audit line names the block, a wrong-block admin is denied', async () => {
    const pariwarId = randomUUID();
    await publishTree(pariwarId, DISTRICT, [BLOCK, OTHER_BLOCK]);
    const claimCaseId = await seedClaim(pariwarId, { toVerification: true });
    const blockAdmin = await authenticate();
    await grant(blockAdmin.userId, pariwarId, 'block_admin', 'block', BLOCK);
    const districtAdmin = await authenticate();
    await grant(districtAdmin.userId, pariwarId, 'district_admin', 'district', DISTRICT);
    const wrongBlock = await authenticate();
    await grant(wrongBlock.userId, pariwarId, 'block_admin', 'block', OTHER_BLOCK);

    const sched = await schedule(districtAdmin.client, pariwarId, claimCaseId, {
      block: BLOCK,
      inspectorActorId: blockAdmin.userId,
      notes: 'Ask the neighbour on the left first.',
    });
    expect(sched.statusCode, sched.body).toBe(201);
    const gid = sched.json<{ groundInspectionId: string }>().groundInspectionId;
    const rowOf = async (who: { client: Client }) => {
      const res = await who.client.inject({ method: 'GET', url: `${base(pariwarId, claimCaseId)}?block=${BLOCK}` });
      expect(res.statusCode, res.body).toBe(200);
      const row = res
        .json<{ assignments: Array<{ groundInspectionId: string; block: string | null; notes: string | null; notesWithheld: string | null; briefingEditable: boolean }> }>()
        .assignments.find((a) => a.groundInspectionId === gid);
      expect(row, 'the block-tagged visit is in the ?block= read').toBeDefined();
      return row!;
    };

    // The Block Admin inspector (their own visit is pending ⇒ a hidden reader) reads the briefing; ⛔ the box; the scheduler has it.
    expect(await rowOf(blockAdmin)).toMatchObject({ block: BLOCK, notes: 'Ask the neighbour on the left first.', notesWithheld: null, briefingEditable: false });
    expect(await rowOf(districtAdmin)).toMatchObject({ briefingEditable: true });

    const put = (who: { client: Client }, notes: string) =>
      who.client.inject({ method: 'PUT', url: `${base(pariwarId, claimCaseId)}/${gid}/briefing`, payload: { notes } });
    // A block admin of ANOTHER block is denied by the conduct GATE at the row's own block — ⛔ by the writer's own scheduler
    // check (`briefing_not_scheduler`, which this person would ALSO fail, so the status alone cannot tell them apart); it
    // cannot READ the block either; and the note stands.
    const byWrongBlock = await put(wrongBlock, 'Not my block.');
    expect([byWrongBlock.statusCode, errCode(byWrongBlock).code]).toEqual([403, 'authz.forbidden']);
    const readByWrongBlock = await wrongBlock.client.inject({ method: 'GET', url: `${base(pariwarId, claimCaseId)}?block=${BLOCK}` });
    expect(readByWrongBlock.statusCode, readByWrongBlock.body).toBe(403);
    expect(await rowOf(blockAdmin)).toMatchObject({ notes: 'Ask the neighbour on the left first.' });

    const ok = await put(districtAdmin, 'Updated brief.');
    expect(ok.statusCode, ok.body).toBe(200);
    expect(await rowOf(blockAdmin)).toMatchObject({ notes: 'Updated brief.', notesWithheld: null });
    // The audit line carries the ROW's block (ids only, ⛔ the note text).
    const audit = td.auditSink.ofType('admin_ground_inspection.briefing_updated').find((e) => e.context?.['ground_inspection_id'] === gid);
    expect(audit?.context).toEqual({ ground_inspection_id: gid, district: DISTRICT, block: BLOCK });
    expect(JSON.stringify(audit)).not.toContain('Updated brief.');
  });

  it('reschedule changing `block` → 409 ground_inspection.block_immutable (and clearing it is equally refused)', async () => {
    const pariwarId = randomUUID();
    await publishTree(pariwarId, DISTRICT, [BLOCK, OTHER_BLOCK]);
    const { client, userId } = await authenticate();
    await grant(userId, pariwarId, 'block_admin', 'block', BLOCK);
    const claimCaseId = await seedClaim(pariwarId, { toVerification: true });
    const gid = (await schedule(client, pariwarId, claimCaseId, { block: BLOCK, inspectorActorId: userId }))
      .json<{ groundInspectionId: string }>().groundInspectionId;

    // A different block — the cross-node authz-escalation case D3 forbids.
    const moved = await client.inject({
      method: 'POST',
      url: `${base(pariwarId, claimCaseId)}/${gid}/reschedule`,
      payload: scheduleBody({ block: OTHER_BLOCK, inspectorActorId: userId }),
      headers: { 'idempotency-key': randomUUID() },
    });
    expect(moved.statusCode).toBe(409);
    expect(moved.json<{ error: { code: string } }>().error.code).toBe('ground_inspection.block_immutable');
    // ⛔ NOT the district literal — that contract is byte-identical and this is a SIBLING error.
    expect(moved.json<{ error: { code: string } }>().error.code).not.toBe('ground_inspection.district_immutable');

    // ⭐ And CLEARING the block is refused too: it would silently move the row from the block gate
    // back to the district gate — a re-gating, not a reschedule.
    const cleared = await client.inject({
      method: 'POST',
      url: `${base(pariwarId, claimCaseId)}/${gid}/reschedule`,
      payload: scheduleBody({ inspectorActorId: userId }),
      headers: { 'idempotency-key': randomUUID() },
    });
    expect(cleared.statusCode).toBe(409);
    expect(cleared.json<{ error: { code: string } }>().error.code).toBe('ground_inspection.block_immutable');
  });

  it('reschedule ADDING a block to a legacy district-only assignment (null → non-null) → 409 ground_inspection.block_immutable (review fix, code review 2026-08-13 — the third transition direction; the other two are the test above)', async () => {
    // The above test pins non-null→non-null (moving) and non-null→null (clearing). It never pinned
    // the third direction: null→non-null (ADDING a block to a row scheduled before it carried one).
    // `assertReschedule`'s guard (`ground-inspection-persist.ts`) is a single symmetric
    // `(input.block ?? null) !== target.block` check — correct BY CONSTRUCTION for all three
    // directions — but "correct by construction" is a claim about the code, not evidence; this pins
    // it the same way the other two are pinned.
    const pariwarId = randomUUID();
    const { client, userId } = await authenticate();
    // A plain district_admin, no block grant and no published tree — exactly the actor who could
    // reach a legacy row's reschedule route (dimension resolves to 'district' from the row's own
    // NULL block, D2) but must never be able to newly authorize it at the block dimension by simply
    // naming one in the reschedule body.
    await grant(userId, pariwarId, 'district_admin', 'district', DISTRICT);
    const claimCaseId = await seedClaim(pariwarId, { toVerification: true });
    const gid = (await schedule(client, pariwarId, claimCaseId, { inspectorActorId: userId }))
      .json<{ groundInspectionId: string }>().groundInspectionId;

    const added = await client.inject({
      method: 'POST',
      url: `${base(pariwarId, claimCaseId)}/${gid}/reschedule`,
      payload: scheduleBody({ block: BLOCK, inspectorActorId: userId }),
      headers: { 'idempotency-key': randomUUID() },
    });
    expect(added.statusCode).toBe(409);
    expect(added.json<{ error: { code: string } }>().error.code).toBe('ground_inspection.block_immutable');

    // Control: the row is untouched — still district-only, still `scheduled`, no replacement minted.
    const rows = await client.inject({ method: 'GET', url: `${base(pariwarId, claimCaseId)}?district=${DISTRICT}` });
    const assignments = rows.json<{ assignments: { groundInspectionId: string; block: string | null; status: string }[] }>().assignments;
    expect(assignments).toHaveLength(1);
    expect(assignments[0]).toMatchObject({ groundInspectionId: gid, block: null, status: 'scheduled' });
  });

  it('idempotent retry with a DIFFERENT block → mismatch, never a silent first-row return', async () => {
    const pariwarId = randomUUID();
    await publishTree(pariwarId, DISTRICT, [BLOCK, OTHER_BLOCK]);
    const { client, userId } = await authenticate();
    // A district_admin holds both blocks by ancestry, so the SECOND request is not merely 403'd —
    // it genuinely reaches the idempotency discriminator, which is what this test is about.
    await grant(userId, pariwarId, 'district_admin', 'district', DISTRICT);
    const claimCaseId = await seedClaim(pariwarId, { toVerification: true });
    const key = randomUUID();

    const first = await client.inject({
      method: 'POST',
      url: base(pariwarId, claimCaseId),
      payload: scheduleBody({ block: BLOCK, inspectorActorId: userId }),
      headers: { 'idempotency-key': key },
    });
    expect(first.statusCode).toBe(201);

    const replayed = await client.inject({
      method: 'POST',
      url: base(pariwarId, claimCaseId),
      payload: scheduleBody({ block: OTHER_BLOCK, inspectorActorId: userId }),
      headers: { 'idempotency-key': key },
    });
    expect(replayed.statusCode).toBe(409);
    expect(replayed.json<{ error: { code: string; details?: { field?: string } } }>().error.code).toBe(
      'ground_inspection.idempotency_mismatch',
    );

    // ⭐ The negative half: an IDENTICAL replay still returns the original (200, created:false).
    const identical = await client.inject({
      method: 'POST',
      url: base(pariwarId, claimCaseId),
      payload: scheduleBody({ block: BLOCK, inspectorActorId: userId }),
      headers: { 'idempotency-key': key },
    });
    expect(identical.statusCode).toBe(200);
    expect(identical.json<{ created: boolean }>().created).toBe(false);
  });

  it('read locator (D4): ?block= serves a block admin; BOTH params → 400; NEITHER → 400', async () => {
    const pariwarId = randomUUID();
    await publishTree(pariwarId, DISTRICT, [BLOCK]);
    const { client, userId } = await authenticate();
    await grant(userId, pariwarId, 'block_admin', 'block', BLOCK);
    const claimCaseId = await seedClaim(pariwarId, { toVerification: true });
    await schedule(client, pariwarId, claimCaseId, { block: BLOCK, inspectorActorId: userId });

    const byBlock = await client.inject({ method: 'GET', url: `${base(pariwarId, claimCaseId)}?block=${BLOCK}` });
    expect(byBlock.statusCode).toBe(200);
    expect(byBlock.json<{ assignments: unknown[] }>().assignments).toHaveLength(1);

    // ⛔ BOTH — a 400, never a silent precedence rule. A request naming two jurisdictions has not
    // said which one it is asking authorization for.
    const both = await client.inject({
      method: 'GET',
      url: `${base(pariwarId, claimCaseId)}?district=${DISTRICT}&block=${BLOCK}`,
    });
    expect(both.statusCode).toBe(400);

    // ⛔ NEITHER — also a 400. It must never degrade into "return everything on the claim".
    const neither = await client.inject({ method: 'GET', url: base(pariwarId, claimCaseId) });
    expect(neither.statusCode).toBe(400);
  });

  it('read (review fix, code review 2026-08-13): `?district=` does NOT return a block-tagged row the actor cannot pass at `dimension: \'block\'`', async () => {
    // ⛔ THE GAP THIS PINS: the list handler used to filter candidate rows with a raw
    // `r.inspection.district === district` string match — which a block-tagged row ALSO satisfies,
    // because `district` stays populated on every row (D1). A plain district-dimension grant then
    // reached a row whose real authorization boundary is `dimension: 'block'` (D2), with zero
    // resolver/tree check — the exact "absence widens" shape D6 forbids, on the read path instead of
    // the fallback hook. NO tree is published here, so if the fix regresses, the block-tagged row
    // reappears via the unauthorized district-string match, not via legitimate ancestry.
    const pariwarId = randomUUID();
    const claimCaseId = await seedClaim(pariwarId, { toVerification: true });
    // The vulnerable row: block-tagged, but the SAME district string as the legacy row below. Seeded
    // directly (not via HTTP) — a plain district_admin with no tree cannot schedule a block-tagged row
    // through the gate under test, which is exactly why this row is the dangerous one to leak.
    const blockTaggedId = await seedAssignment(pariwarId, claimCaseId, { block: BLOCK });
    // The control: a legacy, district-only row under the identical district — must still be visible.
    const legacyId = await seedAssignment(pariwarId, claimCaseId, { block: null });

    const { client, userId } = await authenticate();
    await grant(userId, pariwarId, 'district_admin', 'district', DISTRICT);

    const res = await client.inject({ method: 'GET', url: `${base(pariwarId, claimCaseId)}?district=${DISTRICT}` });
    expect(res.statusCode).toBe(200);
    const ids_ = res.json<{ assignments: { groundInspectionId: string }[] }>().assignments.map((a) => a.groundInspectionId);
    expect(ids_).toContain(legacyId);
    expect(ids_).not.toContain(blockTaggedId);
    expect(ids_).toHaveLength(1);
  });

  it('cross-tenant: a tree published in Pariwar A does NOT resolve the same edge in Pariwar B', async () => {
    const pariwarA = randomUUID();
    const pariwarB = randomUUID();
    // Only A publishes `Patna → Block-1`. B is a genuinely different tenant with the SAME node names,
    // so a leak would be invisible to any test that used distinct names.
    await publishTree(pariwarA, DISTRICT, [BLOCK]);

    const claimB = await seedClaim(pariwarB, { toVerification: true });
    const gidB = await seedAssignment(pariwarB, claimB, { block: BLOCK });

    const { client, userId } = await authenticate();
    await grant(userId, pariwarB, 'district_admin', 'district', DISTRICT);
    const res = await client.inject({ method: 'GET', url: `${base(pariwarB, claimB)}?block=${BLOCK}` });
    expect(res.statusCode).toBe(403);

    // ⭐ The control: the same actor, granted in A where the tree IS published, reaches an equivalent
    // row. Without this, the 403 above could be explained by anything.
    await grant(userId, pariwarA, 'district_admin', 'district', DISTRICT);
    const claimA = await seedClaim(pariwarA, { toVerification: true });
    await seedAssignment(pariwarA, claimA, { block: BLOCK });
    const okA = await client.inject({ method: 'GET', url: `${base(pariwarA, claimA)}?block=${BLOCK}` });
    expect(okA.statusCode).toBe(200);
    expect(gidB).toBeTruthy();
  });

  it('inspector-identity guard: a district admin who is NOT the assigned inspector (no override) → 403 on complete', async () => {
    const pariwarId = randomUUID();
    const { client, userId } = await authenticate();
    await grant(userId, pariwarId, 'district_admin', 'district', DISTRICT);
    const claimCaseId = await seedClaim(pariwarId, { toVerification: true });
    // Assign a DIFFERENT inspector (a random id) — the acting admin is not it and holds no override.
    const gid = (await schedule(client, pariwarId, claimCaseId, { inspectorActorId: randomUUID() })).json<{ groundInspectionId: string }>().groundInspectionId;
    const res = await client.inject({ method: 'POST', url: `${base(pariwarId, claimCaseId)}/${gid}/complete`, payload: {} });
    expect(res.statusCode).toBe(403);
  });

  // ══════════════════════════════════════════════════════════════════════════════════════════════
  // ⭐ Story 6.26a — the window through HTTP (GI3, `-283` A4), the original certificate (GI4), the dates (GI5), the
  //    certificate read and its audit (GI14).
  // ══════════════════════════════════════════════════════════════════════════════════════════════

  /** Move a committed claim on from `verification_in_progress` through REAL events. */
  async function drive(pariwarId: string, claimCaseId: string, steps: [string, string, string, Record<string, unknown>?][]): Promise<void> {
    const scopeTx = await openScopeTx(deps, pariwarId);
    try {
      const row = await claim.getClaimCase(scopeTx.tx, ids.pariwarId(pariwarId), ids.claimId(claimCaseId));
      for (const [from, to, eventType, extra] of steps) {
        await claim.projectClaimState(scopeTx.client, {
          claimCaseId: ids.claimId(claimCaseId), pariwarId: ids.pariwarId(pariwarId), deceasedMemberId: row!.deceasedMemberId,
          intakeChannels: ['helpline'], claimantActorId: null, eventType: eventType as never,
          payload: { from_state: from, to_state: to, trigger: 'seed', actor: 'system', ...(extra ?? {}) } as never, actorId: null,
        });
      }
      await closeScopeTx(scopeTx, true);
    } catch (err) {
      await closeScopeTx(scopeTx, false);
      throw err;
    }
  }
  const TO_DENIED: [string, string, string][] = [
    ['verification_in_progress', 'verifier_review', 'claim.verifier_reviewing'],
    ['verifier_review', 'denied', 'claim.verifier_denied'],
  ];
  const TO_REVERSED: [string, string, string, Record<string, unknown>?][] = [
    ...TO_DENIED,
    ['denied', 'appeal_stage_1', 'claim.appeal_stage1_initiated'],
    ['appeal_stage_1', 'reversed', 'claim.appeal_stage1_reviewed', { decision: 'reversed' }],
  ];

  async function uploadPhoto(client: Client, pariwarId: string, claimCaseId: string, gid: string, kind?: string, kindAfterFile = false, token?: string) {
    const { body, ct } = multipart(Buffer.from([0xff, 0xd8, 0xff, 0x00]), 'p.jpg', 'image/jpeg', undefined, kind, kindAfterFile, token);
    return client.inject({ method: 'POST', url: `${base(pariwarId, claimCaseId)}/${gid}/photos`, payload: body as unknown as object, headers: { 'content-type': ct } });
  }
  const errCode = (res: { json: <T>() => T }) => res.json<{ error: { code: string; details?: Record<string, unknown> } }>().error;

  /** A district admin who is ALSO the inspector of a fresh assignment on a claim with a current certificate. */
  async function inspectorWorld(opts: { certificate?: boolean; stage?: 'initial' | 'certificate_check' } = {}) {
    const pariwarId = randomUUID();
    const { client, userId } = await authenticate();
    await grant(userId, pariwarId, 'district_admin', 'district', DISTRICT);
    const claimCaseId = await seedClaim(pariwarId, { toVerification: true });
    const uploadId = opts.certificate === false ? null : await seedCertificate(pariwarId, claimCaseId);
    const sched = await schedule(client, pariwarId, claimCaseId, { inspectorActorId: userId, inspectionStage: opts.stage ?? 'initial' });
    expect(sched.statusCode, sched.body).toBe(201);
    const gid = sched.json<{ groundInspectionId: string }>().groundInspectionId;
    return { pariwarId, client, userId, claimCaseId, uploadId, gid };
  }

  it('⭐ AC3 (`-283` A4) — THROUGH HTTP: schedule in `reversed` (a denial overturned on appeal) → 201, ⛔ not `not_allowed`; in `denied` → 409 `ground_inspection.not_allowed` with the state', async () => {
    const pariwarId = randomUUID();
    const { client, userId } = await authenticate();
    await grant(userId, pariwarId, 'district_admin', 'district', DISTRICT);
    const reversed = await seedClaim(pariwarId, { toVerification: true });
    await drive(pariwarId, reversed, TO_REVERSED);
    const ok = await schedule(client, pariwarId, reversed, { inspectorActorId: userId });
    expect(ok.statusCode, ok.body).toBe(201);
    const denied = await seedClaim(pariwarId, { toVerification: true });
    await drive(pariwarId, denied, TO_DENIED);
    const refused = await schedule(client, pariwarId, denied, { inspectorActorId: userId });
    expect(refused.statusCode).toBe(409);
    expect(errCode(refused)).toMatchObject({ code: 'ground_inspection.not_allowed', details: { state: 'denied' } });
  });

  it('⭐ Story 7.23 — the safety scan stands between a ground-visit photo and the store', async () => {
    const w = await inspectorWorld({ certificate: false });
    await expectScannedBeforeStored({
      deps,
      auditSink: td.auditSink,
      store: td.claimDocumentStorage,
      send: () => saidBy(uploadPhoto(w.client, w.pariwarId, w.claimCaseId, w.gid)),
      traces: async () => (await td.pool.query('SELECT 1 FROM claim_ground_inspection_photos WHERE ground_inspection_id = $1', [w.gid])).rowCount,
      refused: { status: 400, code: 'ground_inspection.file_refused', message: FILE_REFUSED_MESSAGE },
      at: `claim:${w.claimCaseId}:upload:inspection_photo`,
      clean: 201,
    });
  });

  it('GI4 — the photo kind rides the multipart (before OR after the file part); an unknown kind → 400', async () => {
    const w = await inspectorWorld();
    expect((await uploadPhoto(w.client, w.pariwarId, w.claimCaseId, w.gid, 'original_certificate', true, w.uploadId!)).statusCode).toBe(201);
    expect((await uploadPhoto(w.client, w.pariwarId, w.claimCaseId, w.gid)).json<{ photoKind: string }>().photoKind).toBe('site');
    const bad = await uploadPhoto(w.client, w.pariwarId, w.claimCaseId, w.gid, 'selfie');
    expect(bad.statusCode).toBe(400);
    expect(errCode(bad).code).toBe('ground_inspection.invalid_photo_kind');
    const read = await w.client.inject({ method: 'GET', url: `${base(w.pariwarId, w.claimCaseId)}?district=${DISTRICT}` });
    const kinds = read.json<{ assignments: { photos: { photoKind: string }[] }[] }>().assignments[0]!.photos.map((p) => p.photoKind).sort();
    expect(kinds).toEqual(['original_certificate', 'site']);
  });

  it('adversarial review 2026-10-07: a DUPLICATE `photoKind` multipart field (fastify delivers it as an array) → 400, ⛔ never a silent default to `site`', async () => {
    const w = await inspectorWorld();
    // Two `photoKind` parts under the same name — @fastify/multipart turns `data.fields.photoKind` into an
    // array in this case, which must be rejected the same as an explicitly-unknown kind.
    const boundary = `----twt${randomUUID().replace(/-/g, '')}`;
    const body = Buffer.concat([
      Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="photoKind"\r\n\r\noriginal_certificate\r\n`),
      Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="photoKind"\r\n\r\nsite\r\n`),
      Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="file"; filename="p.jpg"\r\nContent-Type: image/jpeg\r\n\r\n`),
      Buffer.from([0xff, 0xd8, 0xff, 0x00]),
      Buffer.from(`\r\n--${boundary}--\r\n`),
    ]);
    const res = await w.client.inject({
      method: 'POST',
      url: `${base(w.pariwarId, w.claimCaseId)}/${w.gid}/photos`,
      payload: body as unknown as object,
      headers: { 'content-type': `multipart/form-data; boundary=${boundary}` },
    });
    expect(res.statusCode, res.body).toBe(400);
    expect(errCode(res).code).toBe('ground_inspection.invalid_photo_kind');
  });

  it('⭐ `-287` J1 — an original\'s photo needs the COMPARED token: ⛔ none ⇒ 409 `original_certificate_required` (`compared_certificate`); a stale one ⇒ 409 `certificate_changed`; a duplicate part ⇒ 400; the list carries the stamp (⛔ none on a site photo)', async () => {
    const w = await inspectorWorld();
    const none = await uploadPhoto(w.client, w.pariwarId, w.claimCaseId, w.gid, 'original_certificate');
    expect([none.statusCode, errCode(none)]).toEqual([409, expect.objectContaining({ code: 'ground_inspection.original_certificate_required', details: { missing: 'compared_certificate' } })]);
    const stale = await uploadPhoto(w.client, w.pariwarId, w.claimCaseId, w.gid, 'original_certificate', false, randomUUID());
    expect([stale.statusCode, errCode(stale).code]).toEqual([409, 'ground_inspection.certificate_changed']);
    const boundary = `----twt${randomUUID().replace(/-/g, '')}`;
    const tokenPart = Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="comparedCertificateToken"\r\n\r\n${w.uploadId}\r\n`);
    const dup = await w.client.inject({
      method: 'POST', url: `${base(w.pariwarId, w.claimCaseId)}/${w.gid}/photos`,
      payload: Buffer.concat([
        tokenPart, tokenPart,
        Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="photoKind"\r\n\r\noriginal_certificate\r\n`),
        Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="file"; filename="p.jpg"\r\nContent-Type: image/jpeg\r\n\r\n`),
        Buffer.from([0xff, 0xd8, 0xff, 0x00]),
        Buffer.from(`\r\n--${boundary}--\r\n`),
      ]) as unknown as object,
      headers: { 'content-type': `multipart/form-data; boundary=${boundary}` },
    });
    expect([dup.statusCode, errCode(dup).code]).toEqual([400, 'ground_inspection.invalid_compared_certificate']);
    // The current token ⇒ 201, stamped; a site photo ⇒ ⛔ no stamp. The list says which is which.
    expect((await uploadPhoto(w.client, w.pariwarId, w.claimCaseId, w.gid, 'original_certificate', false, w.uploadId!.toUpperCase())).statusCode).toBe(201);
    expect((await uploadPhoto(w.client, w.pariwarId, w.claimCaseId, w.gid, 'site')).statusCode).toBe(201);
    const read = await w.client.inject({ method: 'GET', url: `${base(w.pariwarId, w.claimCaseId)}?district=${DISTRICT}` });
    const photos = read.json<{ assignments: { photos: { photoKind: string; certificateToken: string | null }[] }[] }>().assignments[0]!.photos;
    expect(photos.map((p) => [p.photoKind, p.certificateToken]).sort()).toEqual([
      ['original_certificate', w.uploadId],
      ['site', null],
    ]);
  });

  it('⭐ GI4 — the certificate read: 200 (token = the CURRENT upload, a signed URL) to the assigned inspector; 403 to another conduct-key holder; 409 with ⛔ no current certificate', async () => {
    const pariwarId = randomUUID();
    const inspector = await authenticate();
    const other = await authenticate();
    for (const u of [inspector, other]) await grant(u.userId, pariwarId, 'block_admin', 'block', BLOCK);
    const claimCaseId = await seedClaim(pariwarId, { toVerification: true });
    const uploadId = await seedCertificate(pariwarId, claimCaseId);
    const gid = await seedAssignment(pariwarId, claimCaseId, { block: BLOCK, inspectorActorId: inspector.userId });
    const ok = await inspector.client.inject({ method: 'GET', url: `${base(pariwarId, claimCaseId)}/${gid}/certificate` });
    expect(ok.statusCode, ok.body).toBe(200);
    expect(ok.json()).toMatchObject({ certificateToken: uploadId, contentType: 'application/pdf', expiresInSeconds: 300 });
    expect(ok.json<{ signedUrl: string }>().signedUrl).toBeTruthy();
    // ⭐ A block admin holding the conduct key on the SAME block, but ⛔ the inspector and ⛔ an override holder.
    const denied = await other.client.inject({ method: 'GET', url: `${base(pariwarId, claimCaseId)}/${gid}/certificate` });
    expect(denied.statusCode).toBe(403);

    const none = await inspectorWorld({ certificate: false });
    const res = await none.client.inject({ method: 'GET', url: `${base(none.pariwarId, none.claimCaseId)}/${none.gid}/certificate` });
    expect(res.statusCode).toBe(409);
    expect(errCode(res).code).toBe('ground_inspection.no_current_certificate');
  });

  it('⭐ GI4 (second code review 2026-10-07) — the certificate read is confined to an assignment the inspector HOLDS: 200 to an override holder; 409 `not_active` once completed; 409 `not_allowed` outside the window; 404 from another Pariwar', async () => {
    // AC4's "(or an override holder)": a supervisor who reaches the route (the conduct key — district admin) and is
    // ⛔ not the inspector, but holds `claim.override_ground_inspection` (pariwar admin).
    const w = await inspectorWorld();
    const supervisor = await authenticate();
    await grant(supervisor.userId, w.pariwarId, 'district_admin', 'district', DISTRICT);
    await grant(supervisor.userId, w.pariwarId, 'pariwar_admin', 'pariwar', w.pariwarId);
    const certUrl = `${base(w.pariwarId, w.claimCaseId)}/${w.gid}/certificate`;
    const viaOverride = await supervisor.client.inject({ method: 'GET', url: certUrl });
    expect(viaOverride.statusCode, viaOverride.body).toBe(200);
    expect(viaOverride.json()).toMatchObject({ certificateToken: w.uploadId });

    // ⭐ Checklist family 3 — the same actor, granted in ANOTHER Pariwar, ⛔ never reaches this assignment through it.
    const pariwarB = randomUUID();
    await grant(w.userId, pariwarB, 'district_admin', 'district', DISTRICT);
    const cross = await w.client.inject({ method: 'GET', url: `${base(pariwarB, w.claimCaseId)}/${w.gid}/certificate` });
    expect(cross.statusCode).toBe(404);

    // Once the assignment is completed it is ⛔ no longer held — the copy is ⛔ never re-opened through it.
    await uploadPhoto(w.client, w.pariwarId, w.claimCaseId, w.gid, 'original_certificate', false, w.uploadId ?? randomUUID());
    const done = await w.client.inject({ method: 'POST', url: `${base(w.pariwarId, w.claimCaseId)}/${w.gid}/complete`, payload: completeBody(w.uploadId!) });
    expect(done.statusCode, done.body).toBe(200);
    const afterDone = await w.client.inject({ method: 'GET', url: certUrl });
    expect(afterDone.statusCode).toBe(409);
    expect(errCode(afterDone)).toMatchObject({ code: 'ground_inspection.not_active', details: { status: 'completed' } });

    // A scheduled assignment on a claim that has LEFT the window (refused) ⇒ ⛔ no copy.
    const d = await inspectorWorld();
    await drive(d.pariwarId, d.claimCaseId, TO_DENIED);
    const outside = await d.client.inject({ method: 'GET', url: `${base(d.pariwarId, d.claimCaseId)}/${d.gid}/certificate` });
    expect(outside.statusCode).toBe(409);
    expect(errCode(outside)).toMatchObject({ code: 'ground_inspection.not_allowed', details: { state: 'denied' } });
  });

  it('⭐ GI4 / GI5 — every new completion refusal has its stable code (409s name what is missing; malformed values are 400s)', async () => {
    const w = await inspectorWorld();
    const url = `${base(w.pariwarId, w.claimCaseId)}/${w.gid}/complete`;
    const complete = (payload: Record<string, unknown>) => w.client.inject({ method: 'POST', url, payload });
    // A SITE photo only ⇒ the original's photo is missing.
    await uploadPhoto(w.client, w.pariwarId, w.claimCaseId, w.gid, 'site');
    let r = await complete(completeBody(w.uploadId!));
    expect(r.statusCode).toBe(409);
    expect(errCode(r)).toMatchObject({ code: 'ground_inspection.original_certificate_required', details: { missing: 'photo' } });
    await uploadPhoto(w.client, w.pariwarId, w.claimCaseId, w.gid, 'original_certificate', false, w.uploadId ?? randomUUID());
    r = await complete(completeBody(w.uploadId!, { originalCertificateVerdict: undefined }));
    expect(errCode(r)).toMatchObject({ code: 'ground_inspection.original_certificate_required', details: { missing: 'verdict' } });
    r = await complete(completeBody(w.uploadId!, { comparedCertificateToken: undefined }));
    expect(errCode(r)).toMatchObject({ code: 'ground_inspection.original_certificate_required', details: { missing: 'compared_certificate' } });
    r = await complete(completeBody(w.uploadId!, { deathDate: undefined }));
    expect([r.statusCode, errCode(r).code]).toEqual([409, 'ground_inspection.death_date_required']);
    r = await complete(completeBody(w.uploadId!, { deathDate: '2099-01-01' }));
    expect([r.statusCode, errCode(r).code]).toEqual([409, 'ground_inspection.death_date_in_future']);
    r = await complete(completeBody(w.uploadId!, { deathDate: '2026-02-30' }));
    expect(r.statusCode).toBe(400);
    r = await complete(completeBody(w.uploadId!, { deathTime: '24:00' }));
    expect(r.statusCode).toBe(400);
    // The family replaces the certificate — the copy the inspector compared is ⛔ no longer current.
    await seedCertificate(w.pariwarId, w.claimCaseId);
    r = await complete(completeBody(w.uploadId!));
    expect([r.statusCode, errCode(r).code]).toEqual([409, 'ground_inspection.certificate_changed']);

    const check = await inspectorWorld({ stage: 'certificate_check' });
    await uploadPhoto(check.client, check.pariwarId, check.claimCaseId, check.gid, 'original_certificate', false, check.uploadId ?? randomUUID());
    const checkUrl = `${base(check.pariwarId, check.claimCaseId)}/${check.gid}/complete`;
    const withTime = await check.client.inject({ method: 'POST', url: checkUrl, payload: completeBody(check.uploadId!) });
    expect(withTime.statusCode).toBe(400);
    expect(errCode(withTime)).toMatchObject({ code: 'ground_inspection.invalid_death_facts', details: { problem: 'time_not_allowed' } });
    const done = await check.client.inject({ method: 'POST', url: checkUrl, payload: completeBody(check.uploadId!, { deathTime: undefined }) });
    expect(done.statusCode, done.body).toBe(200);

    // ⛔ No current certificate ⇒ an original's photo has nothing to have been compared against (`-287` J1).
    const none = await inspectorWorld({ certificate: false });
    const noCert = await uploadPhoto(none.client, none.pariwarId, none.claimCaseId, none.gid, 'original_certificate', false, randomUUID());
    expect([noCert.statusCode, errCode(noCert).code]).toEqual([409, 'ground_inspection.no_current_certificate']);
  });

  it('⭐ AC5 — the stored row holds the date ONLY as ciphertext + an index under `DEATH_DATE_INDEX_FIELD_CLASS` (from `@twt/domain`)', async () => {
    const w = await inspectorWorld();
    await uploadPhoto(w.client, w.pariwarId, w.claimCaseId, w.gid, 'original_certificate', false, w.uploadId ?? randomUUID());
    const r = await w.client.inject({ method: 'POST', url: `${base(w.pariwarId, w.claimCaseId)}/${w.gid}/complete`, payload: completeBody(w.uploadId!) });
    expect(r.statusCode, r.body).toBe(200);
    const c = await td.pool.connect();
    try {
      const { rows } = await c.query<Record<string, unknown>>('SELECT * FROM claim_ground_inspections WHERE ground_inspection_id = $1', [w.gid]);
      const row = rows[0]!;
      for (const [col, v] of Object.entries(row)) {
        expect(String(v), col).not.toBe('2026-06-01');
        expect(String(v), col).not.toBe('14:30');
      }
      expect(String(row['death_date_ciphertext'])).toMatch(/^enc:v1:/);
      expect(String(row['death_time_ciphertext'])).toMatch(/^enc:v1:/);
      const expectedIndex = await encryption.blindIndex(
        encryption.DEATH_DATE_INDEX_FIELD_CLASS, '2026-06-01', { pariwarId: w.pariwarId }, deps.encryption.kms, deps.encryption.hmacKeyRef,
      );
      expect(row['death_date_index']).toBe(expectedIndex);
      expect(encryption.DEATH_DATE_INDEX_FIELD_CLASS).toBe('death_date');
    } finally {
      c.release();
    }
  });

  it('⭐ AC14 — the certificate read and the completion are audited with codes, ids and counts ONLY (⛔ a date, a time, a note or a name)', async () => {
    const w = await inspectorWorld();
    await w.client.inject({ method: 'GET', url: `${base(w.pariwarId, w.claimCaseId)}/${w.gid}/certificate` });
    await uploadPhoto(w.client, w.pariwarId, w.claimCaseId, w.gid, 'original_certificate', false, w.uploadId ?? randomUUID());
    await uploadPhoto(w.client, w.pariwarId, w.claimCaseId, w.gid, 'site');
    const r = await w.client.inject({
      method: 'POST', url: `${base(w.pariwarId, w.claimCaseId)}/${w.gid}/complete`,
      payload: completeBody(w.uploadId!, { notes: 'ZZ-INSPECTION-NOTE Ramesh' }),
    });
    expect(r.statusCode, r.body).toBe(200);
    const viewed = td.auditSink.ofType('admin_ground_inspection.certificate_viewed').filter((e) => e.context?.['ground_inspection_id'] === w.gid);
    expect(viewed).toHaveLength(1);
    expect(viewed[0]!.context).toEqual({ claim_case_id: w.claimCaseId, ground_inspection_id: w.gid, certificate_token: w.uploadId });
    const completed = td.auditSink.ofType('admin_ground_inspection.completed').filter((e) => e.context?.['ground_inspection_id'] === w.gid);
    expect(completed).toHaveLength(1);
    expect(completed[0]!.context).toMatchObject({
      photo_count: 2,
      photo_kind_counts: { site: 1, original_certificate: 1, original_certificate_for_compared: 1 },
      original_certificate_verdict: 'matches',
      death_date_source: 'family_statement',
    });
    for (const line of [...viewed, ...completed]) {
      const dump = JSON.stringify(line);
      for (const leaked of ['2026-06-01', '14:30', 'ZZ-INSPECTION-NOTE', 'Ramesh']) expect(dump, leaked).not.toContain(leaked);
    }
  });

  // ── Story 6.27f — the visit loader binds the claim in the URL (6.27e-D3, `-533` item 2) and every path id is read in its
  // canonical lower-case form (6.27e-D1, `-533` item 3) ───────────────────────────────────────────────────────────────────

  type Res = Awaited<ReturnType<Client['inject']>>;
  type InspectorWorld = Awaited<ReturnType<typeof inspectorWorld>>;
  const up = (s: string): string => s.toUpperCase();
  const linesFor = (type: string, gid: string) => td.auditSink.ofType(type).filter((e) => e.context?.['ground_inspection_id'] === gid);
  /** Every visit row of a Pariwar, whole — "⛔ superseded row, ⛔ new row, the note / findings / status unchanged". */
  const visitRows = async (pariwarId: string) =>
    (
      await td.pool.query<{ g: unknown }>(
        'SELECT to_jsonb(g) AS g FROM claim_ground_inspections g WHERE pariwar_id = $1 ORDER BY ground_inspection_id',
        [pariwarId],
      )
    ).rows.map((r) => r.g);
  const photoKeysOf = async (gid: string) =>
    (
      await td.pool.query<{ k: string }>(
        'SELECT storage_object_key AS k FROM claim_ground_inspection_photos WHERE ground_inspection_id = $1 ORDER BY storage_object_key',
        [gid],
      )
    ).rows.map((r) => r.k);
  const refusalBody = {
    disposition: 'evidence_unavailable',
    refusalReason: 'original_certificate_not_produced',
    reasonNote: 'The family could not produce the original certificate at the visit',
  };
  const visitUrl = (w: InspectorWorld, claimCaseId: string, gid: string, tail = '') => `${base(w.pariwarId, claimCaseId)}/${gid}${tail}`;
  const reschedule = (w: InspectorWorld, claimCaseId: string, gid: string) =>
    w.client.inject({
      method: 'POST',
      url: visitUrl(w, claimCaseId, gid, '/reschedule'),
      payload: scheduleBody({ inspectorActorId: w.userId }),
      headers: { 'idempotency-key': randomUUID() },
    });

  it('6.27f AC1 — claim B\'s URL naming claim A\'s visit ⇒ the SAME 404 on reschedule, findings, photo, certificate and refusal, ⛔ a trace; a claim that exists nowhere ⇒ the same 404; claim A\'s own URL succeeds', async () => {
    const w = await inspectorWorld(); // claim A: the inspector's own scheduled visit + a current certificate
    const claimB = await seedClaim(w.pariwarId, { toVerification: true });
    // claim B also has a visit, so its URL is a live claim with ground inspections (⛔ an empty one).
    expect((await schedule(w.client, w.pariwarId, claimB, { inspectorActorId: w.userId })).statusCode).toBe(201);
    const routes = (c: string): Record<string, () => Promise<Res>> => ({
      reschedule: () => reschedule(w, c, w.gid),
      findings: () => w.client.inject({ method: 'PATCH', url: visitUrl(w, c, w.gid), payload: { notes: 'Through the wrong claim.' } }),
      photo: () => uploadPhoto(w.client, w.pariwarId, c, w.gid),
      certificate: () => w.client.inject({ method: 'GET', url: visitUrl(w, c, w.gid, '/certificate') }),
      refusal: () => w.client.inject({ method: 'POST', url: visitUrl(w, c, w.gid, '/refusal'), payload: refusalBody }),
    });
    const traces = () => ({
      rescheduled: td.auditSink
        .ofType('admin_ground_inspection.rescheduled')
        .filter((e) => e.context?.['supersedes_ground_inspection_id'] === w.gid).length,
      findings: linesFor('admin_ground_inspection.findings_recorded', w.gid).length,
      photo: linesFor('admin_ground_inspection.photo_uploaded', w.gid).length,
      certificate: linesFor('admin_ground_inspection.certificate_viewed', w.gid).length,
      refused: linesFor('admin_ground_inspection.refused', w.gid).length,
    });

    const before = await visitRows(w.pariwarId);
    const storeBefore = td.claimDocumentStorage.store.size;
    const signed = vi.spyOn(td.claimDocumentStorage, 'signedReadUrl');
    try {
      for (const c of [claimB, randomUUID()]) {
        for (const [name, go] of Object.entries(routes(c))) {
          const r = await go();
          expect([r.statusCode, errCode(r).code], `${name} under ${c === claimB ? 'claim B' : 'a claim that exists nowhere'}`).toEqual([
            404,
            'ground_inspection.not_found',
          ]);
        }
      }
      // (a) ⛔ superseded row, ⛔ new row · (b) the note and findings unchanged · (e) still `scheduled`
      expect(await visitRows(w.pariwarId)).toEqual(before);
      // (c) ⛔ bytes, ⛔ photo row
      expect(td.claimDocumentStorage.store.size).toBe(storeBefore);
      expect(await photoKeysOf(w.gid)).toEqual([]);
      // (d) ⛔ signed URL minted
      expect(signed).not.toHaveBeenCalled();
      expect(traces()).toEqual({ rescheduled: 0, findings: 0, photo: 0, certificate: 0, refused: 0 });
    } finally {
      signed.mockRestore();
    }

    // (g) the positive control: claim A's own URL (the refusal last — it ends the visit).
    const own = routes(w.claimCaseId);
    expect((await own.certificate!()).statusCode).toBe(200);
    expect((await own.photo!()).statusCode).toBe(201);
    expect((await own.findings!()).statusCode).toBe(200);
    const refused = await own.refusal!();
    expect(refused.statusCode, refused.body).toBe(200);
    expect(traces()).toEqual({ rescheduled: 0, findings: 1, photo: 1, certificate: 1, refused: 1 });
    // The reschedule's control on a fresh visit (a refused visit cannot be rescheduled).
    const w2 = await inspectorWorld();
    const ok = await reschedule(w2, w2.claimCaseId, w2.gid);
    expect(ok.statusCode, ok.body).toBe(201);
  });

  it('6.27f AC2 — the mismatch answers BEFORE the conduct gate: a conduct-key holder of ANOTHER district gets 404 and ⛔ `authz.denied` line under claim B\'s URL, 403 and ONE line under claim A\'s (#5 complete, #4 photos)', async () => {
    const w = await inspectorWorld();
    const claimB = await seedClaim(w.pariwarId, { toVerification: true });
    const outsider = await authenticate();
    await grant(outsider.userId, w.pariwarId, 'district_admin', 'district', OTHER_DISTRICT);
    const denials = () => td.auditSink.ofType('authz.denied').length;
    const calls: Array<[string, (c: string) => Promise<Res>]> = [
      ['complete (bound before)', (c) => outsider.client.inject({ method: 'POST', url: visitUrl(w, c, w.gid, '/complete'), payload: completeBody(w.uploadId!) })],
      ['photos (newly bound)', (c) => uploadPhoto(outsider.client, w.pariwarId, c, w.gid)],
    ];
    for (const [name, go] of calls) {
      const d0 = denials();
      const wrong = await go(claimB);
      expect([wrong.statusCode, errCode(wrong).code], `${name} under claim B`).toEqual([404, 'ground_inspection.not_found']);
      expect(denials(), `${name}: ⛔ authz.denied line`).toBe(d0);
      const own = await go(w.claimCaseId);
      expect(own.statusCode, `${name} under claim A`).toBe(403);
      expect(denials(), `${name}: ONE authz.denied line`).toBe(d0 + 1);
    }
  });

  /**
   * AC4 (a) — the request with BOTH path ids in `form` answers exactly what the lower-case request answers on a TWIN (a
   * second world, ⛔ a second visit on one claim — Trap 6), and it RAN (a 2xx — 6.27e R9: ⛔ only "not 500").
   */
  async function twins(
    go: (w: InspectorWorld, claimCaseId: string, gid: string) => Promise<Res>,
    opts: { prep?: (w: InspectorWorld) => Promise<void>; form?: (s: string) => string } = {},
  ): Promise<{ w: InspectorWorld; res: Res }> {
    const form = opts.form ?? up;
    const lower = await inspectorWorld();
    const cased = await inspectorWorld();
    if (opts.prep) {
      await opts.prep(lower);
      await opts.prep(cased);
    }
    const lo = await go(lower, lower.claimCaseId, lower.gid);
    const hi = await go(cased, form(cased.claimCaseId), form(cased.gid));
    const codeOf = (r: Res) => (r.statusCode >= 400 ? errCode(r).code : null);
    expect([hi.statusCode, codeOf(hi)], hi.body).toEqual([lo.statusCode, codeOf(lo)]);
    expect(hi.statusCode, hi.body).toBeLessThan(300);
    return { w: cased, res: hi };
  }
  const bodyId = (r: Res) => r.json<{ groundInspectionId: string }>().groundInspectionId;

  it('6.27f AC4 #1 — reschedule with upper-case ids: the twin\'s answer; the audit supersedes the lower-case id', async () => {
    const { w, res } = await twins((x, c, g) => reschedule(x, c, g));
    const replacement = bodyId(res);
    expect(replacement).toBe(replacement.toLowerCase());
    const lines = linesFor('admin_ground_inspection.rescheduled', replacement);
    expect(lines).toHaveLength(1);
    expect(lines[0]!.context).toMatchObject({ supersedes_ground_inspection_id: w.gid, ground_inspection_id: replacement });
  });

  it('6.27f AC4 #2 / (d) — findings with upper-case ids, and with a MIXED-case visit id: the twin\'s answer; the body and audit carry the lower-case id', async () => {
    const findings = (x: InspectorWorld, c: string, g: string) =>
      x.client.inject({ method: 'PATCH', url: visitUrl(x, c, g), payload: { notes: 'My findings.' } });
    const { w, res } = await twins(findings);
    expect(bodyId(res)).toBe(w.gid);
    expect(linesFor('admin_ground_inspection.findings_recorded', w.gid)).toHaveLength(1);
    // (d) only SOME letters upper case (the claim id left as it is). Every OTHER LETTER is upper-cased — counted over the
    // letters, not the string positions, so the form differs from the lower-case id (one letter or more) and from the
    // all-upper-case id (two letters or more) for any id that has them; a position rule fails by chance on an id whose
    // even positions are all digits (6.27f review R2).
    const mixed = (s: string): string => {
      let letters = 0;
      return [...s].map((ch) => (/[a-f]/.test(ch) && letters++ % 2 === 0 ? ch.toUpperCase() : ch)).join('');
    };
    const m = await twins((x, _c, g) => findings(x, x.claimCaseId, g), { form: mixed });
    expect(mixed(m.w.gid)).not.toBe(m.w.gid);
    expect(mixed(m.w.gid)).not.toBe(up(m.w.gid));
    expect(bodyId(m.res)).toBe(m.w.gid);
  });

  it('6.27f AC4 #3 — the briefing update with upper-case ids: the twin\'s answer; the body and audit carry the lower-case id', async () => {
    const { w, res } = await twins((x, c, g) =>
      x.client.inject({ method: 'PUT', url: visitUrl(x, c, g, '/briefing'), payload: { notes: 'Updated brief.' } }),
    );
    expect(bodyId(res)).toBe(w.gid);
    expect(linesFor('admin_ground_inspection.briefing_updated', w.gid)).toHaveLength(1);
  });

  it('6.27f AC4 #4 — a photo with upper-case ids: the twin\'s answer; the audit and BOTH segments of the stored key are lower case', async () => {
    const { w } = await twins((x, c, g) => uploadPhoto(x.client, x.pariwarId, c, g));
    expect(linesFor('admin_ground_inspection.photo_uploaded', w.gid)).toHaveLength(1);
    const keys = await photoKeysOf(w.gid);
    expect(keys).toHaveLength(1);
    expect(keys[0]!.startsWith(`pariwar/${w.pariwarId}/claim/${w.claimCaseId}/inspection/${w.gid}/photo/`), keys[0]).toBe(true);
  });

  it('6.27f AC4 #5 — the completion with upper-case ids: the twin\'s answer; the body and audit carry the lower-case id', async () => {
    const { w, res } = await twins(
      (x, c, g) => x.client.inject({ method: 'POST', url: visitUrl(x, c, g, '/complete'), payload: completeBody(x.uploadId!) }),
      {
        prep: async (x) => {
          expect((await x.client.inject({ method: 'GET', url: visitUrl(x, x.claimCaseId, x.gid, '/certificate') })).statusCode).toBe(200);
          expect((await uploadPhoto(x.client, x.pariwarId, x.claimCaseId, x.gid, 'original_certificate', false, x.uploadId!)).statusCode).toBe(201);
        },
      },
    );
    expect(bodyId(res)).toBe(w.gid);
    expect(linesFor('admin_ground_inspection.completed', w.gid)).toHaveLength(1);
  });

  it('6.27f AC4 #6 — the certificate read with upper-case ids: the twin\'s answer; the audit carries the lower-case ids', async () => {
    const { w } = await twins((x, c, g) => x.client.inject({ method: 'GET', url: visitUrl(x, c, g, '/certificate') }));
    expect(linesFor('admin_ground_inspection.certificate_viewed', w.gid).map((l) => l.context)).toEqual([
      { claim_case_id: w.claimCaseId, ground_inspection_id: w.gid, certificate_token: w.uploadId },
    ]);
  });

  it('6.27f AC4 #11 — the refusal with upper-case ids: the twin\'s answer; the body and audit carry the lower-case id', async () => {
    const { w, res } = await twins((x, c, g) => x.client.inject({ method: 'POST', url: visitUrl(x, c, g, '/refusal'), payload: refusalBody }));
    expect(bodyId(res)).toBe(w.gid);
    expect(linesFor('admin_ground_inspection.refused', w.gid)).toHaveLength(1);
  });

  it('6.27f AC4 (c) — schedule with an upper-case claim id ⇒ 201, and its audit line carries the lower-case claim id', async () => {
    const pariwarId = randomUUID();
    const { client, userId } = await authenticate();
    await grant(userId, pariwarId, 'district_admin', 'district', DISTRICT);
    const claimCaseId = await seedClaim(pariwarId, { toVerification: true });
    const r = await schedule(client, pariwarId, up(claimCaseId), { inspectorActorId: userId });
    expect(r.statusCode, r.body).toBe(201);
    const lines = linesFor('admin_ground_inspection.scheduled', bodyId(r));
    expect(lines).toHaveLength(1);
    expect(lines[0]!.context?.['claim_case_id']).toBe(claimCaseId);
  });

  it('6.27f AC4 (e) — the claim-wide read with an upper-case claim id answers the same rows and the same withheld reasons as lower case', async () => {
    const w = await inspectorWorld(); // the reader's own visit is pending ⇒ the reader is hidden on this claim
    expect(
      (await schedule(w.client, w.pariwarId, w.claimCaseId, { inspectorActorId: randomUUID(), notes: 'Another visitor\'s briefing.' })).statusCode,
    ).toBe(201);
    const read = (c: string) => w.client.inject({ method: 'GET', url: `${base(w.pariwarId, c)}?district=${DISTRICT}` });
    const lo = await read(w.claimCaseId);
    const hi = await read(up(w.claimCaseId));
    expect([lo.statusCode, hi.statusCode]).toEqual([200, 200]);
    expect(hi.json()).toEqual(lo.json());
    // ⛔ vacuous: the other visitor's briefing IS withheld from this hidden reader.
    const withheld = lo.json<{ assignments: Array<{ notesWithheld: string | null }> }>().assignments.map((a) => a.notesWithheld);
    expect(withheld).toContain('own_visit');
  });
});
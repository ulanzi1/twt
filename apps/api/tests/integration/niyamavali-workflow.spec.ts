// Niyamavali amendment-workflow endpoints — Story 2.4 (AC1-AC6).
//
// Drives the real Fastify app via fastify.inject through the full trustee workflow:
//   create draft → submit-for-review → non-author sign-off → audit-logged publish.
// Asserts: one audit line per publish carrying clause_id + clause_version_id (AC2);
// the published clause_versions (+ amendment) rows have a NON-NULL audit_id (AC5);
// publish without sign-off → 409 tone_review.required (AC4); a self-review is rejected
// (AC1d); edit-after-signoff invalidates the sign-off → publish 409 (content-bound);
// ClauseIdConflictError → 409 + ClauseNotFoundError → 404 (AC6); the member-
// notification hook fired with the right payload (AC3).
//
// Story 11a.4 (AC3a) APPENDS the publish-time naked-PII backstop's negative controls
// at the bottom — planted phone/email → 422 with the VALUE never echoed; the real R8
// numeric-threshold shape → 200; and a rejected publish leaving no audit line. ⛔ It
// modifies NO test above it: the 2.4 suite running unmodified is what proves the draft
// machine, the sign-off gate, the content-hash binding and audit-or-throw untouched.
//
// ⚠ Own-committing writes (the scope tx commits on 2xx; the audit writer commits its
// own tx). clause_versions + niyamavali_amendments are append-only / FK-referenced and
// CANNOT be deleted, so each test uses a FRESH random pariwarId and assertions key on
// MEMBERSHIP, never counts ([[project_live_db_test_gotchas]]).

import { randomUUID } from 'node:crypto';

import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import type { AppDeps } from '../../src/context.js';
import * as service from '../../src/modules/auth/admin/admin-auth.service.js';
import { buildServer } from '../../src/server.js';
import {
  buildTestDeps,
  hasDatabase,
  makeClient,
  type CapturingNiyamavaliHook,
  type TestDeps,
} from './_setup.js';
import { FakeWebAuthnProvider } from './_webauthn-fake.js';

type Client = ReturnType<typeof makeClient>;

interface DraftShape {
  draftId: string;
  clauseId: string;
  status: string;
  operation: string;
  toneReviewedBy: string | null;
  toneReviewContentHash: string | null;
}
interface PublishShape {
  clauseVersionId: string;
  clauseId: string;
  version: number;
  auditId: string;
}

const PAYLOAD = { rule_code: 'R7(A)', title_en: 'Restoration after lapse', restoration_window_days: 30 };

function createBody(clauseId: string): object {
  return {
    operation: 'create',
    clauseId,
    payload: PAYLOAD,
    effectiveDate: '2026-08-01T00:00:00.000Z',
    benefitMechanism: 'pool',
  };
}

describe.skipIf(!hasDatabase)('Niyamavali amendment workflow (Story 2.4)', () => {
  let td: TestDeps;
  let deps: AppDeps;
  let fakeWebauthn: FakeWebAuthnProvider;
  let app: Awaited<ReturnType<typeof buildServer>>;
  let hook: CapturingNiyamavaliHook;
  const createdUserIds: string[] = [];
  const usedPariwarIds: string[] = [];

  beforeAll(async () => {
    fakeWebauthn = new FakeWebAuthnProvider();
    td = buildTestDeps({ webauthn: fakeWebauthn });
    deps = td.deps;
    hook = td.niyamavaliHook;
    app = await buildServer(deps);
  });

  afterAll(async () => {
    await app.close();
    const c = await td.pool.connect();
    try {
      if (usedPariwarIds.length > 0) {
        // clause_drafts is deletable (no append-only trigger); clause_versions +
        // niyamavali_amendments are append-only / FK-referenced and intentionally kept.
        await c.query(`DELETE FROM clause_drafts WHERE pariwar_id = ANY($1)`, [usedPariwarIds]);
      }
      if (createdUserIds.length > 0) {
        await c.query(`DELETE FROM admin_sessions WHERE sess ->> 'userId' = ANY($1)`, [createdUserIds]);
        await c.query(`DELETE FROM role_grants WHERE user_id = ANY($1)`, [createdUserIds]);
        await c.query(`DELETE FROM users WHERE id = ANY($1)`, [createdUserIds]);
      }
    } finally {
      c.release();
      await td.pool.end();
    }
  });

  /** Authenticate a fresh admin (passkey enroll + login). Returns an auth'd client + id. */
  async function authenticate(): Promise<{ client: Client; userId: string }> {
    const email = `niy-${randomUUID()}@example.test`;
    const password = 'CorrectHorseBatteryStaple9';
    const userId = await service.createAdminAccount(deps, { email, password });
    createdUserIds.push(userId);

    const client = makeClient(app);
    fakeWebauthn.nextRegistration = {
      verified: true,
      credential: { id: `cred-${userId}`, publicKey: Buffer.from(userId).toString('base64url'), counter: 0 },
    };
    const credentialId = fakeWebauthn.nextRegistration.credential!.id;
    const token = service.mintEnrollmentToken(deps, userId);
    await client.inject({ method: 'POST', url: '/api/v1/auth/passkey/register/options', payload: { enrollmentToken: token } });
    await client.inject({ method: 'POST', url: '/api/v1/auth/passkey/register/verify', payload: { response: { id: 'browser' }, enrollmentToken: token } });
    fakeWebauthn.nextAuthentication = { verified: true, newCounter: 1 };
    await client.inject({ method: 'POST', url: '/api/v1/auth/login', payload: { email, password } });
    await client.inject({ method: 'POST', url: '/api/v1/auth/passkey/authenticate/options', payload: {} });
    const verify = await client.inject({ method: 'POST', url: '/api/v1/auth/passkey/authenticate/verify', payload: { response: { id: credentialId } } });
    expect(verify.statusCode).toBe(200);
    return { client, userId };
  }

  /** Grant pariwar_admin (carries niyamavali.amend + niyamavali.review) in a Pariwar. */
  async function grantPariwarAdmin(userId: string, pariwarId: string): Promise<void> {
    const c = await td.pool.connect();
    try {
      await c.query(
        `INSERT INTO role_grants (user_id, pariwar_id, role, scope_dimension, scope_value)
           VALUES ($1, $2, 'pariwar_admin', 'pariwar', $3)`,
        [userId, pariwarId, pariwarId],
      );
    } finally {
      c.release();
    }
  }

  /** A fresh author in a fresh Pariwar. */
  async function newAuthorInPariwar(): Promise<{ client: Client; userId: string; pariwarId: string }> {
    const { client, userId } = await authenticate();
    const pariwarId = randomUUID();
    usedPariwarIds.push(pariwarId);
    await grantPariwarAdmin(userId, pariwarId);
    return { client, userId, pariwarId };
  }

  const niy = (pariwarId: string, suffix = ''): string => `/api/v1/p/${pariwarId}/niyamavali${suffix}`;

  // ── AC1 + AC2 + AC3 + AC5: the full create → publish flow ────────────────────
  it('runs the full create-draft → submit → non-author sign-off → publish flow', async () => {
    const { client: author, pariwarId } = await newAuthorInPariwar();
    const reviewerAuth = await authenticate();
    await grantPariwarAdmin(reviewerAuth.userId, pariwarId);
    const clauseId = 'niy.flow.r1';

    // create
    const created = await author.inject({ method: 'POST', url: niy(pariwarId, '/clauses/drafts'), payload: createBody(clauseId) });
    expect(created.statusCode).toBe(200);
    const draft = created.json<DraftShape>();
    expect(draft.status).toBe('draft');

    // submit
    const submitted = await author.inject({ method: 'POST', url: niy(pariwarId, `/clauses/drafts/${draft.draftId}/submit-for-review`) });
    expect(submitted.statusCode).toBe(200);
    expect(submitted.json<DraftShape>().status).toBe('in_review');

    // non-author sign-off
    const signoff = await reviewerAuth.client.inject({ method: 'POST', url: niy(pariwarId, `/clauses/drafts/${draft.draftId}/tone-review`), payload: { confirm: true } });
    expect(signoff.statusCode).toBe(200);
    const signed = signoff.json<DraftShape>();
    expect(signed.status).toBe('signed_off');
    expect(signed.toneReviewedBy).toBe(reviewerAuth.userId);

    // publish
    const published = await author.inject({ method: 'POST', url: niy(pariwarId, `/clauses/drafts/${draft.draftId}/publish`) });
    expect(published.statusCode).toBe(200);
    const pub = published.json<PublishShape>();
    expect(pub.clauseId).toBe(clauseId);
    expect(pub.version).toBe(1);
    expect(pub.auditId).toMatch(/^[0-9a-f-]{36}$/);

    // AC5: the published clause_versions row has a NON-NULL audit_id referencing the line.
    const c = await td.pool.connect();
    try {
      const { rows } = await c.query<{ audit_id: string | null }>(
        `SELECT audit_id FROM clause_versions WHERE clause_version_id = $1`,
        [pub.clauseVersionId],
      );
      expect(rows[0]?.audit_id).toBe(pub.auditId);
      // AC2: a single audit line carrying the clause_id + clause_version_id.
      const audit = await c.query<{ action: string; resource_locator: string }>(
        `SELECT action, resource_locator FROM audit_log_entries WHERE audit_id = $1`,
        [pub.auditId],
      );
      expect(audit.rows[0]?.action).toBe('niyamavali.amended');
      expect(audit.rows[0]?.resource_locator).toContain(clauseId);
      expect(audit.rows[0]?.resource_locator).toContain(pub.clauseVersionId);
    } finally {
      c.release();
    }

    // AC3: the member-notification hook fired with the published coordinates.
    const fired = hook.events.find((e) => e.clauseVersionId === pub.clauseVersionId);
    expect(fired).toBeDefined();
    expect(fired?.clauseId).toBe(clauseId);
    expect(fired?.pariwarId).toBe(pariwarId);
  });

  // ── AC4: publish without a sign-off → 409 tone_review.required ────────────────
  it('publish without a recorded sign-off is rejected 409 tone_review.required', async () => {
    const { client: author, pariwarId } = await newAuthorInPariwar();
    const created = await author.inject({ method: 'POST', url: niy(pariwarId, '/clauses/drafts'), payload: createBody('niy.nosign.r1') });
    const draft = created.json<DraftShape>();
    await author.inject({ method: 'POST', url: niy(pariwarId, `/clauses/drafts/${draft.draftId}/submit-for-review`) });

    const published = await author.inject({ method: 'POST', url: niy(pariwarId, `/clauses/drafts/${draft.draftId}/publish`) });
    expect(published.statusCode).toBe(409);
    expect(published.json<{ error: { code: string } }>().error.code).toBe('tone_review.required');
  });

  // ── AC1d: an author cannot tone-review their own draft (409 self-review) ──────
  it('a self-review sign-off (author === reviewer) is rejected 409', async () => {
    const { client: author, pariwarId } = await newAuthorInPariwar();
    const created = await author.inject({ method: 'POST', url: niy(pariwarId, '/clauses/drafts'), payload: createBody('niy.self.r1') });
    const draft = created.json<DraftShape>();
    await author.inject({ method: 'POST', url: niy(pariwarId, `/clauses/drafts/${draft.draftId}/submit-for-review`) });

    const selfSign = await author.inject({ method: 'POST', url: niy(pariwarId, `/clauses/drafts/${draft.draftId}/tone-review`), payload: { confirm: true } });
    expect(selfSign.statusCode).toBe(409);
    expect(selfSign.json<{ error: { code: string } }>().error.code).toBe('niyamavali.draft_self_review');
  });

  // ── content-binding: edit-after-signoff invalidates → publish 409 ────────────
  it('editing after sign-off invalidates it → publish 409 (content-bound)', async () => {
    const { client: author, pariwarId } = await newAuthorInPariwar();
    const reviewerAuth = await authenticate();
    await grantPariwarAdmin(reviewerAuth.userId, pariwarId);

    const created = await author.inject({ method: 'POST', url: niy(pariwarId, '/clauses/drafts'), payload: createBody('niy.edit.r1') });
    const draft = created.json<DraftShape>();
    await author.inject({ method: 'POST', url: niy(pariwarId, `/clauses/drafts/${draft.draftId}/submit-for-review`) });
    await reviewerAuth.client.inject({ method: 'POST', url: niy(pariwarId, `/clauses/drafts/${draft.draftId}/tone-review`), payload: { confirm: true } });

    // Edit after sign-off → resets to draft + clears sign-off.
    const edited = await author.inject({
      method: 'PUT',
      url: niy(pariwarId, `/clauses/drafts/${draft.draftId}`),
      payload: { payload: { ...PAYLOAD, restoration_window_days: 45 } },
    });
    expect(edited.statusCode).toBe(200);
    expect(edited.json<DraftShape>().status).toBe('draft');
    expect(edited.json<DraftShape>().toneReviewContentHash).toBeNull();

    // Publish now 409s (no current sign-off).
    const published = await author.inject({ method: 'POST', url: niy(pariwarId, `/clauses/drafts/${draft.draftId}/publish`) });
    expect(published.statusCode).toBe(409);
    expect(published.json<{ error: { code: string } }>().error.code).toBe('tone_review.required');
  });

  // ── AC6: typed-error → HTTP mapping (409 conflict, 404 not-found) ────────────
  it('amending a non-existent clause → 404 niyamavali.clause_not_found', async () => {
    const { client: author, pariwarId } = await newAuthorInPariwar();
    const res = await author.inject({
      method: 'POST',
      url: niy(pariwarId, '/clauses/drafts'),
      payload: {
        operation: 'amend',
        clauseId: 'niy.ghost.r1',
        payload: PAYLOAD,
        effectiveDate: '2026-08-01T00:00:00.000Z',
        affectedMemberScope: { kind: 'all_members' },
      },
    });
    expect(res.statusCode).toBe(404);
    expect(res.json<{ error: { code: string } }>().error.code).toBe('niyamavali.clause_not_found');
  });

  it('creating a draft for an already-published clause → 409 niyamavali.clause_id_conflict', async () => {
    const { client: author, pariwarId } = await newAuthorInPariwar();
    const reviewerAuth = await authenticate();
    await grantPariwarAdmin(reviewerAuth.userId, pariwarId);
    const clauseId = 'niy.conflict.r1';

    // Publish it once (so the clause now exists in the registry).
    const created = await author.inject({ method: 'POST', url: niy(pariwarId, '/clauses/drafts'), payload: createBody(clauseId) });
    const draft = created.json<DraftShape>();
    await author.inject({ method: 'POST', url: niy(pariwarId, `/clauses/drafts/${draft.draftId}/submit-for-review`) });
    await reviewerAuth.client.inject({ method: 'POST', url: niy(pariwarId, `/clauses/drafts/${draft.draftId}/tone-review`), payload: { confirm: true } });
    const pub = await author.inject({ method: 'POST', url: niy(pariwarId, `/clauses/drafts/${draft.draftId}/publish`) });
    expect(pub.statusCode).toBe(200);

    // A new CREATE draft for the same clause id → conflict.
    const conflict = await author.inject({ method: 'POST', url: niy(pariwarId, '/clauses/drafts'), payload: createBody(clauseId) });
    expect(conflict.statusCode).toBe(409);
    expect(conflict.json<{ error: { code: string } }>().error.code).toBe('niyamavali.clause_id_conflict');
  });

  // ── AC1c: diff preview returns structured + rendered ─────────────────────────
  it('diff preview returns the structured + rendered diff for a create draft', async () => {
    const { client: author, pariwarId } = await newAuthorInPariwar();
    const created = await author.inject({ method: 'POST', url: niy(pariwarId, '/clauses/drafts'), payload: createBody('niy.diff.r1') });
    const draft = created.json<DraftShape>();

    const diff = await author.inject({ method: 'GET', url: niy(pariwarId, `/clauses/drafts/${draft.draftId}/diff`) });
    expect(diff.statusCode).toBe(200);
    const body = diff.json<{ structuredDiff: { added: Record<string, unknown> }; renderedDiff: { field: string; after: string | null }[] }>();
    // create → everything is "added".
    expect(Object.keys(body.structuredDiff.added)).toContain('rule_code');
    expect(body.renderedDiff.find((r) => r.field === 'title_en')?.after).toBe('Restoration after lapse');
  });

  // ── RBAC: unauthenticated + cross-tenant non-member ──────────────────────────
  it('unauthenticated requests are 401', async () => {
    const anon = makeClient(app);
    const res = await anon.inject({ method: 'GET', url: niy(randomUUID(), '/clauses') });
    expect(res.statusCode).toBe(401);
  });

  it('an admin with no membership in the Pariwar gets 404 (no enumeration oracle)', async () => {
    const { client } = await authenticate(); // authenticated but not granted anywhere
    const res = await client.inject({ method: 'GET', url: niy(randomUUID(), '/clauses') });
    expect(res.statusCode).toBe(404);
  });

  // ── Story 11a.4 / AC3a: the publish-time naked-PII BACKSTOP ──────────────────
  //
  // ⚠ BOTH DIRECTIONS ARE REQUIRED, and the SECOND is the one that would actually
  // hurt: a check that only ever rejects is a blocker on a governance write path,
  // not a backstop. The first proves teeth; the second proves a legitimate rule
  // amendment still publishes.
  //
  // ⛔ Every test above runs UNMODIFIED — that is what proves the four-state draft
  // machine, the non-author sign-off gate, the content-hash binding and the
  // audit-or-throw sequencing were not touched.

  /** Drive a draft to `signed_off` with the given payload, then attempt publish. */
  async function publishWithPayload(payload: object, clauseId: string) {
    const { client: author, pariwarId } = await newAuthorInPariwar();
    const reviewerAuth = await authenticate();
    await grantPariwarAdmin(reviewerAuth.userId, pariwarId);

    const created = await author.inject({
      method: 'POST',
      url: niy(pariwarId, '/clauses/drafts'),
      payload: { operation: 'create', clauseId, payload, effectiveDate: '2026-08-01T00:00:00.000Z', benefitMechanism: 'pool' },
    });
    expect(created.statusCode).toBe(200);
    const draft = created.json<DraftShape>();

    await author.inject({ method: 'POST', url: niy(pariwarId, `/clauses/drafts/${draft.draftId}/submit-for-review`) });
    const signoff = await reviewerAuth.client.inject({
      method: 'POST',
      url: niy(pariwarId, `/clauses/drafts/${draft.draftId}/tone-review`),
      payload: { confirm: true },
    });
    // The sign-off itself must succeed — the backstop rejects at PUBLISH, ⛔ never
    // by breaking the human review step it sits behind.
    expect(signoff.statusCode).toBe(200);

    const published = await author.inject({ method: 'POST', url: niy(pariwarId, `/clauses/drafts/${draft.draftId}/publish`) });
    return { published, pariwarId, draft };
  }

  it('REJECTS a publish whose payload carries a naked phone number → 422, pattern TYPE only', async () => {
    const { published } = await publishWithPayload(
      { rule_code: 'R7(A)', title_en: 'Restoration after lapse', helpline: 'call 9876543210 to appeal' },
      'niy.pii.phone.r1',
    );

    // A DESIGNED rejection, ⛔ not a 500. An unregistered domain error would surface
    // as a 500, which is ⛔ not a designed rejection (the Story 10.30 finding).
    expect(published.statusCode).toBe(422);
    const body = published.json<{ error: { code: string; message: string; details: { pattern_types: string[] } } }>();
    expect(body.error.code).toBe('niyamavali.clause_payload_pii');
    expect(body.error.details.pattern_types).toContain('phone');

    // ⭐ THE LOAD-BEARING ASSERTION: the matched VALUE is ⛔ NOWHERE in the response.
    // Echoing it back would write the leaked PII into the body, the request log and
    // the client — the check would leak further than the publish it just blocked.
    expect(published.body).not.toContain('9876543210');
  });

  it('REJECTS a publish whose payload carries a naked email → 422, value never echoed', async () => {
    const { published } = await publishWithPayload(
      { rule_code: 'R7(B)', title_en: 'Appeals', contact: 'ram.kumar@example.org' },
      'niy.pii.email.r1',
    );

    expect(published.statusCode).toBe(422);
    const body = published.json<{ error: { code: string; details: { pattern_types: string[] } } }>();
    expect(body.error.code).toBe('niyamavali.clause_payload_pii');
    expect(body.error.details.pattern_types).toContain('email');
    expect(published.body).not.toContain('ram.kumar@example.org');
  });

  it('PUBLISHES CLEANLY a payload with legitimate numeric thresholds (the real R8 shape)', async () => {
    // ⭐ THE DIRECTION THAT MATTERS MOST. This is the committed R8 clause shape from
    // packages/domain/seed/niyamavali-v1-clauses.sql. If the backstop false-positives
    // on a numeric threshold it ⛔ BLOCKS A LEGITIMATE RULE AMENDMENT — which is why
    // AC3a is sequenced strictly behind the AC1+AC2 precision fix.
    //
    // ⚠ `effective_timestamp_ms` is a REALISTIC LONG DIGIT RUN (13 digits, epoch
    // millis) — long enough to overlap both the 10-digit `phone` and 12-digit
    // `aadhaar` shapes if the detector's digit-boundary check were broken. Without
    // a field this long, this test cannot distinguish "the precision fix correctly
    // excludes markup-context digit runs" from "there was nothing long enough to
    // match in the first place" (code review, 2026-08-22).
    const { published } = await publishWithPayload(
      {
        rule_code: 'R8',
        title_en: 'Ninety-percent contribution rule (illness-death eligibility gate)',
        rule_kind: 'conditional',
        threshold_percent: 90,
        min_contributions: 10,
        effective_timestamp_ms: 1755878400000,
        policy_review_required: true,
        provisional: true,
      },
      'niy.pii.clean.r8',
    );

    expect(published.statusCode).toBe(200);
    const pub = published.json<PublishShape>();
    expect(pub.clauseId).toBe('niy.pii.clean.r8');
    expect(pub.version).toBe(1);
    // The audit line still lands — the backstop did not disturb audit-or-throw.
    expect(pub.auditId).toMatch(/^[0-9a-f-]{36}$/);
  });

  it('a rejected publish leaves NO audit line and NO published clause (ordering is load-bearing)', async () => {
    const { published, pariwarId } = await publishWithPayload(
      { rule_code: 'R7(C)', title_en: 'Lapse', note: 'reach us on 9876543210' },
      'niy.pii.noaudit.r1',
    );
    expect(published.statusCode).toBe(422);

    // ⚠ The scan runs BEFORE the audit write, so a rejected publish must leave no
    // trace at all. Fresh random pariwarId ⇒ assert on MEMBERSHIP for this tenant.
    const c = await td.pool.connect();
    try {
      const audits = await c.query(
        `SELECT 1 FROM audit_log_entries WHERE pariwar_id = $1 AND action = 'niyamavali.amended'`,
        [pariwarId],
      );
      expect(audits.rowCount).toBe(0);
      const versions = await c.query(`SELECT 1 FROM clause_versions WHERE pariwar_id = $1`, [pariwarId]);
      expect(versions.rowCount).toBe(0);
    } finally {
      c.release();
    }
  });

  // ── Story 14.5 (D2 = A / D3 = A; AC-3) — v1 drafts only `pool` rules ─────────────────────────
  // Ratified ADR-0015: "v1 ships only `pool`-tagged rules". Each refusal asserts the CODE and that ⛔ row
  // was written (the row count, ⛔ only the status), beside its `pool` control. The publish leg cannot be
  // staged here (migration 0238's CHECK keeps a `reserve` draft out of the table) — it is proven by the
  // domain spec (in-memory draft) and the ordering pin (tests/unit/benefit-mechanism-error-mapping.test.ts).
  async function draftCount(pariwarId: string, clauseId: string): Promise<number> {
    const c = await td.pool.connect();
    try {
      const r = await c.query(`SELECT 1 FROM clause_drafts WHERE pariwar_id = $1 AND clause_id = $2`, [
        pariwarId,
        clauseId,
      ]);
      return r.rowCount ?? 0;
    } finally {
      c.release();
    }
  }

  it('create-draft (create) with reserve → 422 niyamavali.benefit_mechanism_not_permitted, ⛔ row; pool (control) → 200', async () => {
    const { client: author, pariwarId } = await newAuthorInPariwar();
    const clauseId = 'niy.bm.api-create';
    const refused = await author.inject({
      method: 'POST',
      url: niy(pariwarId, '/clauses/drafts'),
      payload: { ...createBody(clauseId), benefitMechanism: 'reserve' },
    });
    expect(refused.statusCode).toBe(422);
    expect(refused.json<{ error: { code: string } }>().error.code).toBe('niyamavali.benefit_mechanism_not_permitted');
    expect(await draftCount(pariwarId, clauseId)).toBe(0);

    const ok = await author.inject({ method: 'POST', url: niy(pariwarId, '/clauses/drafts'), payload: createBody(clauseId) });
    expect(ok.statusCode).toBe(200);
    expect(await draftCount(pariwarId, clauseId)).toBe(1);
  });

  it('PUT a create draft to reserve → 422 not_permitted, the draft stays pool; PUT pool (control) → 200', async () => {
    const { client: author, pariwarId } = await newAuthorInPariwar();
    const created = await author.inject({ method: 'POST', url: niy(pariwarId, '/clauses/drafts'), payload: createBody('niy.bm.api-put') });
    const draft = created.json<DraftShape & { benefitMechanism: string }>();
    const url = niy(pariwarId, `/clauses/drafts/${draft.draftId}`);

    const refused = await author.inject({ method: 'PUT', url, payload: { benefitMechanism: 'reserve' } });
    expect(refused.statusCode).toBe(422);
    expect(refused.json<{ error: { code: string } }>().error.code).toBe('niyamavali.benefit_mechanism_not_permitted');
    const reread = await author.inject({ method: 'GET', url });
    expect(reread.json<{ benefitMechanism: string }>().benefitMechanism).toBe('pool');

    const ok = await author.inject({ method: 'PUT', url, payload: { benefitMechanism: 'pool' } });
    expect(ok.statusCode).toBe(200);
  });

  it('an AMEND draft that supplies reserve for a pool clause → 422 niyamavali.benefit_mechanism_immutable (POST and PUT); omitted (control) → 200', async () => {
    const { client: author, pariwarId } = await newAuthorInPariwar();
    const reviewerAuth = await authenticate();
    await grantPariwarAdmin(reviewerAuth.userId, pariwarId);
    const clauseId = 'niy.bm.api-amend';

    // Publish a pool clause first.
    const created = await author.inject({ method: 'POST', url: niy(pariwarId, '/clauses/drafts'), payload: createBody(clauseId) });
    const first = created.json<DraftShape>();
    await author.inject({ method: 'POST', url: niy(pariwarId, `/clauses/drafts/${first.draftId}/submit-for-review`) });
    await reviewerAuth.client.inject({ method: 'POST', url: niy(pariwarId, `/clauses/drafts/${first.draftId}/tone-review`), payload: { confirm: true } });
    expect((await author.inject({ method: 'POST', url: niy(pariwarId, `/clauses/drafts/${first.draftId}/publish`) })).statusCode).toBe(200);

    const amendBody = {
      operation: 'amend',
      clauseId,
      payload: { ...PAYLOAD, restoration_window_days: 45 },
      effectiveDate: '2026-09-01T00:00:00.000Z',
      affectedMemberScope: { kind: 'all_members' },
    };
    const before = await draftCount(pariwarId, clauseId);
    const refused = await author.inject({
      method: 'POST',
      url: niy(pariwarId, '/clauses/drafts'),
      payload: { ...amendBody, benefitMechanism: 'reserve' },
    });
    expect(refused.statusCode).toBe(422);
    expect(refused.json<{ error: { code: string } }>().error.code).toBe('niyamavali.benefit_mechanism_immutable');
    expect(await draftCount(pariwarId, clauseId)).toBe(before);

    // Control: the mechanism omitted → inherits pool → 200.
    const ok = await author.inject({ method: 'POST', url: niy(pariwarId, '/clauses/drafts'), payload: amendBody });
    expect(ok.statusCode).toBe(200);
    const amendDraft = ok.json<DraftShape & { benefitMechanism: string }>();
    expect(amendDraft.benefitMechanism).toBe('pool');

    // PUT on the amend draft → immutable; the draft stays pool.
    const url = niy(pariwarId, `/clauses/drafts/${amendDraft.draftId}`);
    const put = await author.inject({ method: 'PUT', url, payload: { benefitMechanism: 'reserve' } });
    expect(put.statusCode).toBe(422);
    expect(put.json<{ error: { code: string } }>().error.code).toBe('niyamavali.benefit_mechanism_immutable');
    expect((await author.inject({ method: 'GET', url })).json<{ benefitMechanism: string }>().benefitMechanism).toBe('pool');
  });
  // Live-DB suite timeout: the full-flow test alone runs ~9 sequential live-DB round-trips
  // (setup + 4 HTTP legs + audit assertions) against a shared :5433 container; under concurrent
  // `turbo`/`ci:local` load it can exceed the 5s vitest default. 20s removes the contention flake
  // without masking a real hang (see apps/jobs/tests/audit/integrity-check.test.ts precedent).
}, { timeout: 20000 });

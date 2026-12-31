// Story 6.22c — the shared world of the nominee-investigation and succession route specs: an approvable claim whose nominees hold REAL envelopes
// (a leak can therefore be seen), staff of every office, and the acts over HTTP. ⛔ `forceClaimState`.

import { randomUUID } from 'node:crypto';
import type { Writable } from 'node:stream';

import {
  NOMINEE_FINDING_STEP_UP_CONTEXT,
  NOMINEE_REVIEW_STEP_UP_CONTEXT,
  SUCCESSION_DECISION_STEP_UP_CONTEXT,
  type NomineeInvestigationResponse,
  type NomineeNameCheckResponse,
} from '@twt/contracts';
import { claim, ids, nominee } from '@twt/domain';
import { expect } from 'vitest';

import type { AppDeps } from '../../../src/context.js';
import * as service from '../../../src/modules/auth/admin/admin-auth.service.js';
import { encryptNomineeField } from '../../../src/modules/nominee/nominee-crypto.js';
import { buildServer } from '../../../src/server.js';
import { fileClaim, inScope, seedLifecycleMember } from '../_death-report-fixture.js';
import { seedNomineeNameCheck } from '../_nominee-name-check-fixture.js';
import { buildTestDeps, makeClient, type CapturingStepUpDelivery, type TestDeps } from '../_setup.js';
import { FakeWebAuthnProvider } from '../_webauthn-fake.js';

export type Json = Record<string, unknown>;
type Client = ReturnType<typeof makeClient>;
export type Role = 'helpline_operator' | 'district_admin' | 'verifier' | 'pariwar_admin' | 'super_admin' | 'trustee_panel' | 'finance_officer';
export type Staff = { client: Client; userId: string };
export type World = { pariwarId: string; district: string; memberId: string; claimCaseId: string; versions: string[] };

export const NAMES = ['Zzrankone Kumar', 'Zzranktwo Devi'] as const;
export const MOBILES = ['+919876501111', '+919876502222'] as const;
export const errCode = (res: { json(): unknown }) => String(((res.json() as Json).error as Json | undefined)?.code);
export const errOf = (res: { json(): unknown }) => (res.json() as Json).error as { code: string; message: string; details: Json };

export async function createNomineeFindingHarness(opts: { readonly logStream?: Writable } = {}) {
  const fakeWebauthn = new FakeWebAuthnProvider();
  const td: TestDeps = buildTestDeps({ webauthn: fakeWebauthn });
  const deps: AppDeps = td.deps;
  const adminStepUp: CapturingStepUpDelivery = td.adminStepUpDelivery;
  const app = await buildServer(deps, opts);
  await app.ready();
  const createdUserIds: string[] = [];

  async function close(): Promise<void> {
    await app.close();
    if (createdUserIds.length > 0) {
      await td.pool.query(`DELETE FROM admin_sessions WHERE sess ->> 'userId' = ANY($1)`, [createdUserIds]);
      await td.pool.query(`DELETE FROM role_grants WHERE user_id = ANY($1)`, [createdUserIds]);
      await td.pool.query(`DELETE FROM users WHERE id = ANY($1)`, [createdUserIds]);
    }
    await td.pool.end();
  }

  async function authenticate(displayName: string): Promise<Staff> {
    const email = `nf-${randomUUID()}@example.test`;
    const password = 'CorrectHorseBatteryStaple9';
    const userId = await service.createAdminAccount(deps, { email, password });
    createdUserIds.push(userId);
    await service.setAdminDisplayName(deps, userId, displayName);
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

  /** ONE person holding `roles` in the world's Pariwar (a District Admin / verifier in `district`). */
  async function staff(w: Pick<World, 'pariwarId' | 'district'>, roles: readonly Role[], district = w.district): Promise<Staff> {
    const a = await authenticate(`${roles.join('+')} ${randomUUID().slice(0, 4)}`);
    for (const role of roles) {
      const [dim, value] = role === 'district_admin' || role === 'verifier' ? ['district', district] : role === 'super_admin' ? ['global', null] : ['pariwar', w.pariwarId];
      await td.pool.query(`INSERT INTO role_grants (user_id, pariwar_id, role, scope_dimension, scope_value) VALUES ($1, $2, $3, $4, $5)`, [a.userId, w.pariwarId, role, dim, value]);
    }
    await a.client.inject({ method: 'POST', url: '/api/v1/auth/scope', payload: { pariwarId: w.pariwarId } });
    return a;
  }

  async function stepUp(a: Staff, actionContext: string): Promise<void> {
    expect((await a.client.inject({ method: 'POST', url: '/api/v1/auth/step-up/request', payload: { actionContext } })).statusCode).toBe(200);
    expect((await a.client.inject({ method: 'POST', url: '/api/v1/auth/step-up/verify', payload: { otp: adminStepUp.last?.code as string } })).statusCode).toBe(200);
  }

  /** A filed claim walked to `verification_in_progress`, its accounts, certificate, determination, name check, visit and contact in place. */
  async function toVerification(pariwarId: string, memberId: string, claimCaseId: string, opts: { readonly deathDate?: string; readonly accountsOnly?: boolean }): Promise<void> {
    await inScope(td, pariwarId, async (s) => {
      const steps: [string, string, string, Json?][] = [
        ['intake_pending', 'intake_converged', 'claim.intake_converged'],
        ['intake_converged', 'documents_pending', 'claim.documents_received'],
        ['documents_pending', 'verification_in_progress', 'claim.peer_mesh_pinged', { selected_member_ids: [randomUUID()], metric_id: 'district_cohort_v1', metric_version: 1 }],
      ];
      for (const [from, to, eventType, extra] of steps) {
        await claim.projectClaimState(s.client, {
          claimCaseId: ids.claimId(claimCaseId), pariwarId: ids.pariwarId(pariwarId), deceasedMemberId: ids.memberId(memberId), intakeChannels: ['helpline'], claimantActorId: null,
          eventType: eventType as never, payload: { from_state: from, to_state: to, trigger: 'seed', actor: 'system', ...(extra ?? {}) } as never, actorId: null,
        });
      }
    });
    await seedNomineeNameCheck(deps, pariwarId, claimCaseId, opts);
  }

  /** Story 6.39d — a SECOND claim for the same death, filed after the first was refused, at the same point as `world`'s (`accountsOnly`: ⛔ name check). */
  async function anotherClaim(w: World, opts: { readonly deathDate?: string; readonly accountsOnly?: boolean } = {}): Promise<string> {
    const claimCaseId = await fileClaim(td, w.pariwarId, w.memberId);
    await toVerification(w.pariwarId, w.memberId, claimCaseId, opts);
    return claimCaseId;
  }

  /** An approvable claim at `verification_in_progress`: `count` nominees declared a year ago, determined, both accounts checked. */
  async function world(count: 1 | 2 = 2, opts: { readonly deathDate?: string; readonly pariwarId?: string } = {}): Promise<World> {
    const district = `D-${randomUUID().slice(0, 8)}`;
    const { memberId, pariwarId } = await seedLifecycleMember(td, opts.pariwarId === undefined ? {} : { pariwarId: opts.pariwarId });
    await td.pool.query(`INSERT INTO member_postings (member_id, pariwar_id, district, is_retirement, created_at) VALUES ($1, $2, $3, false, now())`, [memberId, pariwarId, district]);
    const claimCaseId = await fileClaim(td, pariwarId, memberId);
    const pid = ids.pariwarId(pariwarId);
    const mid = ids.memberId(memberId);
    const rows = await Promise.all(
      Array.from({ length: count }, async (_, i) => ({
        rank: (i + 1) as 1 | 2,
        splitPct: (count === 1 ? 100 : i === 0 ? 75 : 25) as 100 | 75 | 25,
        relationship: i === 0 ? 'spouse' : 'son',
        nameCiphertext: await encryptNomineeField(NAMES[i]!, pariwarId, deps.encryption),
        mobileCiphertext: await encryptNomineeField(MOBILES[i]!, pariwarId, deps.encryption),
        addressCiphertext: null,
      })),
    );
    await inScope(td, pariwarId, async (s) => {
      await nominee.replaceMemberNominees(s.tx, { memberId: mid, pariwarId: pid, nominees: rows });
      await nominee.appendMemberDeclarationVersions(s.tx, {
        memberId: mid, pariwarId: pid, plan: nominee.planDeclarationVersions(await nominee.getNomineeVersionHeads(s.tx, pid, mid), rows.map((r) => r.rank)),
        nominees: rows, recordedAt: new Date(Date.now() - 400 * 86_400_000), eventVersion: null,
      });
    });
    await toVerification(pariwarId, memberId, claimCaseId, opts.deathDate === undefined ? {} : { deathDate: opts.deathDate });
    const versions = await inScope(td, pariwarId, (s) => nominee.listNomineeDeclarationVersions(s.tx, pid, mid));
    return { pariwarId, district, memberId, claimCaseId, versions: [1, 2].slice(0, count).map((r) => versions.find((v) => v.rank === r)!.versionId as string) };
  }

  /** Story 6.45 — the member's nominees declared AGAIN, a month ago: new entries, new roots. Returns the new first entry's version id. */
  async function declareAgain(w: World): Promise<string> {
    const [pid, mid] = [ids.pariwarId(w.pariwarId), ids.memberId(w.memberId)];
    const rows = await Promise.all(
      w.versions.map(async (_, i) => ({
        rank: (i + 1) as 1 | 2,
        splitPct: (w.versions.length === 1 ? 100 : i === 0 ? 75 : 25) as 100 | 75 | 25,
        relationship: i === 0 ? 'spouse' : 'son',
        nameCiphertext: await encryptNomineeField(NAMES[i]!, w.pariwarId, deps.encryption),
        mobileCiphertext: await encryptNomineeField(MOBILES[i]!, w.pariwarId, deps.encryption),
        addressCiphertext: null,
      })),
    );
    return inScope(td, w.pariwarId, async (s) => {
      await nominee.replaceMemberNominees(s.tx, { memberId: mid, pariwarId: pid, nominees: rows });
      await nominee.appendMemberDeclarationVersions(s.tx, {
        memberId: mid, pariwarId: pid, plan: nominee.planDeclarationVersions(await nominee.getNomineeVersionHeads(s.tx, pid, mid), rows.map((r) => r.rank)),
        nominees: rows, recordedAt: new Date(Date.now() - 30 * 86_400_000), eventVersion: null,
      });
      return (await nominee.listNomineeDeclarationVersions(s.tx, pid, mid)).find((v) => v.rank === 1 && v.versionNo === 2)!.versionId as string;
    });
  }

  const claimUrl = (w: World) => `/api/v1/p/${w.pariwarId}/admin/claims/${w.claimCaseId}`;
  const post = (a: Staff, url: string, payload: Json) => a.client.inject({ method: 'POST', url, payload });
  const get = (a: Staff, url: string) => a.client.inject({ method: 'GET', url });
  const inv = (a: Staff, w: World, act: string, payload: Json) => post(a, `${claimUrl(w)}/nominee-investigation/${act}`, { step_id: randomUUID(), ...payload });

  const raise = (a: Staff, w: World, rank = 1, over: Json = {}) => inv(a, w, 'raise', { nominee_version_id: w.versions[rank - 1], note: 'ZZ-RAISE-NOTE', ...over });
  const find = (a: Staff, w: World, investigationId: string, over: Json = {}) =>
    inv(a, w, 'finding', { investigation_id: investigationId, outcome: 'took_part', finding_id: randomUUID(), note: 'ZZ-FINDING-NOTE', told_reason: 'ZZ-TOLD-REASON', ...over });

  /** Raised by the helpline, found by a District Admin, told, a review asked and decided: nothing left to wait for. */
  async function foundAndUpheld(w: World, people: { op: Staff; da: Staff; trustee: Staff }, rank = 1): Promise<string> {
    const raised = await raise(people.op, w, rank);
    expect(raised.statusCode, raised.body).toBe(201);
    const investigationId = (raised.json() as Json).investigation_id as string;
    await stepUp(people.da, NOMINEE_FINDING_STEP_UP_CONTEXT);
    const found = await find(people.da, w, investigationId);
    expect(found.statusCode, found.body).toBe(201);
    const person = { investigation_id: investigationId, person_id: w.versions[rank - 1] };
    expect((await inv(people.op, w, 'told', person)).statusCode).toBe(201);
    expect((await inv(people.op, w, 'review-asked', person)).statusCode).toBe(201);
    await stepUp(people.trustee, NOMINEE_REVIEW_STEP_UP_CONTEXT);
    const upheld = await inv(people.trustee, w, 'review', { ...person, decision: 'upheld', note: 'ZZ-REVIEW-NOTE' });
    expect(upheld.statusCode, upheld.body).toBe(201);
    return investigationId;
  }

  const approve = (da: Staff, w: World) => post(da, `${claimUrl(w)}/verifier-decision`, { outcome: 'approved', reason_code: 'r5_d_natural_death', rationale: 'Confirmed in person.' });
  const vote = (pa: Staff, w: World) => post(pa, `/api/v1/p/${w.pariwarId}/admin/cycle-freeze/decision`, { claim_case_id: w.claimCaseId, action: 'approve' });
  const readNameCheck = async (a: Staff, w: World) => {
    const res = await get(a, `${claimUrl(w)}/nominee-name-check`);
    expect(res.statusCode, res.body).toBe(200);
    return res.json() as NomineeNameCheckResponse;
  };
  const nameCheck = async (da: Staff, w: World, over: Json = {}, verdicts: readonly string[] = ['matches', 'matches']) => {
    const read = await readNameCheck(da, w);
    return post(da, `${claimUrl(w)}/nominee-name-check`, {
      nominee_declaration_token: read.nominee_declaration_token,
      accounts: read.accounts.map((a, i) => ({ account_rank: a.account_rank, account_updated_at: a.account_updated_at, verdict: verdicts[i] })),
      ...over,
    });
  };
  const view = async (a: Staff, w: World, who: '' | '/helpline' | '/trustee' = '') => {
    const res = await get(a, `${claimUrl(w)}/nominee-investigation${who}`);
    expect(res.statusCode, res.body).toBe(200);
    return res.json() as NomineeInvestigationResponse;
  };
  const stateOf = async (w: World) => (await td.pool.query<{ s: string }>('SELECT current_state::text AS s FROM claims WHERE claim_case_id = $1', [w.claimCaseId])).rows[0]?.s;
  const audits = (type: string, w: World) => td.auditSink.ofType(type).filter((e) => (e.context as Json | undefined)?.claim_case_id === w.claimCaseId.toLowerCase());

  return {
    td, deps, app, close, staff, stepUp, world, anotherClaim, declareAgain, claimUrl, post, get, inv, raise, find, foundAndUpheld, approve, vote, readNameCheck, nameCheck, view, stateOf, audits,
    CONTEXTS: { finding: NOMINEE_FINDING_STEP_UP_CONTEXT, review: NOMINEE_REVIEW_STEP_UP_CONTEXT, succession: SUCCESSION_DECISION_STEP_UP_CONTEXT },
  };
}
export type Harness = Awaited<ReturnType<typeof createNomineeFindingHarness>>;

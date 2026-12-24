// Story 6.22d — a shared live-API harness for the admin moderation / fraud-register specs: a signed-in admin with a display name,
// grants, a per-action step-up, a committed active member, and a CAPTURING moderation-notice queue. Lifted from
// `member-moderation/member-moderation.spec.ts`'s fixtures (that spec keeps its own copy, unchanged — DL6's regression proof).
// Not a `.spec.ts`.

import { randomUUID } from 'node:crypto';

import { ids, member as memberDomain } from '@twt/domain';
import { expect } from 'vitest';

import type { AppDeps, ModerationNotifyEnqueuer } from '../../src/context.js';
import * as service from '../../src/modules/auth/admin/admin-auth.service.js';
import { closeScopeTx, openScopeTx } from '../../src/modules/multi-tenant/scope-tx.js';
import type { buildServer } from '../../src/server.js';
import { makeClient, type CapturingStepUpDelivery } from './_setup.js';
import type { FakeWebAuthnProvider } from './_webauthn-fake.js';

type Json = Record<string, unknown>;
export type HarnessClient = ReturnType<typeof makeClient>;
export type EnqueuedNotice = Parameters<ModerationNotifyEnqueuer['enqueueModerationNotice']>[0];

/** A `moderationNotifyQueue` that records every enqueue (DL6's pin). */
export class CapturingModerationNotifyQueue implements ModerationNotifyEnqueuer {
  public readonly calls: EnqueuedNotice[] = [];
  public async enqueueModerationNotice(input: EnqueuedNotice): Promise<void> {
    this.calls.push(input);
  }
}

export interface AdminHarness {
  readonly deps: AppDeps;
  readonly app: Awaited<ReturnType<typeof buildServer>>;
  readonly fakeWebauthn: FakeWebAuthnProvider;
  readonly adminStepUp: CapturingStepUpDelivery;
  readonly createdUserIds: string[];
}

/** Sign a NEW admin in (passkey), with `displayName` (⛔ none ⇒ an account the write paths refuse). */
export async function authenticate(h: AdminHarness, opts: { displayName?: string | null } = {}): Promise<{ client: HarnessClient; userId: string }> {
  const email = `ban-${randomUUID()}@example.test`;
  const password = 'CorrectHorseBatteryStaple9';
  const userId = await service.createAdminAccount(h.deps, {
    email,
    password,
    ...(opts.displayName != null ? { displayName: opts.displayName } : {}),
  });
  h.createdUserIds.push(userId);
  const credentialId = `cred-${userId}`;
  h.fakeWebauthn.nextRegistration = { verified: true, credential: { id: credentialId, publicKey: 'pk', counter: 0 } };
  h.fakeWebauthn.nextAuthentication = { verified: true, newCounter: 1 };
  const client = makeClient(h.app);
  const token = service.mintEnrollmentToken(h.deps, userId);
  await client.inject({ method: 'POST', url: '/api/v1/auth/passkey/register/options', payload: { enrollmentToken: token } });
  await client.inject({ method: 'POST', url: '/api/v1/auth/passkey/register/verify', payload: { response: { id: 'b' }, enrollmentToken: token } });
  await client.inject({ method: 'POST', url: '/api/v1/auth/login', payload: { email, password } });
  await client.inject({ method: 'POST', url: '/api/v1/auth/passkey/authenticate/options', payload: {} });
  const verify = await client.inject({ method: 'POST', url: '/api/v1/auth/passkey/authenticate/verify', payload: { response: { id: credentialId } } });
  expect(verify.statusCode).toBe(200);
  return { client, userId };
}

/** A role grant (committed). `super_admin` is granted at the GLOBAL dimension. */
export async function grant(h: AdminHarness, userId: string, pariwarId: string, role: string): Promise<void> {
  const global = role === 'super_admin';
  await h.deps.pool.query(
    `INSERT INTO role_grants (user_id, pariwar_id, role, scope_dimension, scope_value) VALUES ($1, $2, $3, $4, $5)`,
    [userId, pariwarId, role, global ? 'global' : 'pariwar', global ? null : pariwarId],
  );
}

/** Mint a FRESH elevation for one action context. */
export async function elevate(h: AdminHarness, client: HarnessClient, actionContext: string): Promise<void> {
  const req = await client.inject({ method: 'POST', url: '/api/v1/auth/step-up/request', payload: { actionContext } });
  expect(req.statusCode).toBe(200);
  const ver = await client.inject({ method: 'POST', url: '/api/v1/auth/step-up/verify', payload: { otp: h.adminStepUp.last?.code as string } });
  expect(ver.statusCode).toBe(200);
}

/** Seed an ACTIVE member in `pariwarId` (signup → kyc → shulk paid → lock-in expired), committed; optionally its identity row. */
export async function seedActiveMember(deps: AppDeps, pariwarId: string, opts: { mobileBlindIndex?: string } = {}): Promise<string> {
  const memberId = randomUUID();
  const scopeTx = await openScopeTx(deps, pariwarId);
  try {
    const mid = ids.memberId(memberId);
    const pid = ids.pariwarId(pariwarId);
    const project = (eventType: string, payload: Json) =>
      memberDomain.projectMemberState(scopeTx.client, {
        memberId: mid,
        pariwarId: pid,
        eventType: eventType as Parameters<typeof memberDomain.projectMemberState>[1]['eventType'],
        actorId: memberId,
        payload,
      });
    await project('member.signup_initiated', { from_state: null, to_state: 'pending-kyc', trigger: 'signup', actor: 'member' });
    await project('member.kyc_completed', { from_state: 'pending-kyc', to_state: 'pending-fee', trigger: 'kyc', actor: 'member' });
    await project('member.vyawastha_shulk_paid', {
      from_state: 'pending-fee', to_state: 'lock-in', trigger: 'fee_paid', actor: 'member', utr: 'UTR123', amount_inr: 110,
    });
    await project('member.lock_in_expired', {
      from_state: 'lock-in', to_state: 'active', trigger: 'lock_in_expired', actor: 'system', kyc_verified: true,
    });
    if (opts.mobileBlindIndex !== undefined) {
      await scopeTx.client.query(
        `INSERT INTO member_identities (member_id, pariwar_id, mobile_ciphertext, mobile_blind_index) VALUES ($1, $2, 'enc:v1:mobile', $3)`,
        [memberId, pariwarId, opts.mobileBlindIndex],
      );
    }
    await closeScopeTx(scopeTx, true);
  } catch (err) {
    await closeScopeTx(scopeTx, false);
    throw err;
  }
  return memberId;
}

export const ESCALATION_INADEQUACY =
  'Suspension would not protect the Trust: the member retains the access that was misused and the restoration path it preserves is futile here.';
export const ESCALATION_PROPORTIONALITY =
  'Termination fits the conduct because the forgery was deliberate, repeated, and aimed at the claim-verification process itself.';
export const IMMEDIATE_REASON =
  'The forged documents are still circulating and each day of delay exposes further claims to the same fraud.';

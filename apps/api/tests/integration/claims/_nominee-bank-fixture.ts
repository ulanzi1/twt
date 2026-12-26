// The real path to a claim whose bank details can be recorded — moved out of `nominee-bank.spec.ts` by Story 11b.23 so a second
// spec can use it (⛔ never import from a spec: that registers its tests again). Behaviour unchanged, with one added option:
// `seedMember` can put the member INTO an existing Pariwar (default: a fresh one, as before).

import { randomUUID } from 'node:crypto';

import { ids, member as memberDomain } from '@twt/domain';
import { expect } from 'vitest';

import { signAccessToken } from '../../../src/modules/auth/member/tokens.js';
import { closeScopeTx, openScopeTx } from '../../../src/modules/multi-tenant/scope-tx.js';
import type { TestApp } from '../_setup.js';

const ACCESS_TTL_MS = 15 * 60 * 1000;
export type Json = Record<string, unknown>;

export const account = (over: Partial<{ accountHolderName: string; accountNumber: string; ifsc: string; vpa: string }> = {}) => ({
  accountHolderName: 'Ravi Kumar',
  accountNumber: '123456789012',
  ifsc: 'SBIN0000001',
  ...over,
});

export async function seedMember(
  t: TestApp,
  // Story 11b.23 — a second member of an EXISTING Pariwar; omitted = a fresh Pariwar, as before.
  opts: { pariwarId?: string } = {},
): Promise<{ memberId: string; pariwarId: string }> {
  const memberId = randomUUID();
  const pariwarId = opts.pariwarId ?? randomUUID();
  const scopeTx = await openScopeTx(t.deps, pariwarId);
  try {
    const mid = ids.memberId(memberId);
    const pid = ids.pariwarId(pariwarId);
    await memberDomain.projectMemberState(scopeTx.client, {
      memberId: mid, pariwarId: pid, eventType: 'member.signup_initiated', actorId: memberId,
      payload: { from_state: null, to_state: 'pending-kyc', trigger: 'signup', actor: 'member' },
    });
    await memberDomain.projectMemberState(scopeTx.client, {
      memberId: mid, pariwarId: pid, eventType: 'member.kyc_manual_fallback', actorId: memberId,
      payload: { from_state: 'pending-kyc', to_state: 'pending-fee', trigger: 'kyc_manual', actor: 'member', reason: 'manual_fallback' },
    });
    // Story 6.38 (TR2): on to `lock-in` — `pending-fee` is refused at the claim door (`not_paid`, `2026-10-31-424` Q1 (b)).
    await memberDomain.projectMemberState(scopeTx.client, {
      memberId: mid, pariwarId: pid, eventType: 'member.vyawastha_shulk_paid', actorId: memberId,
      payload: { from_state: 'pending-fee', to_state: 'lock-in', trigger: 'fee_paid', actor: 'member', utr: 'UTR-638', amount_inr: 110 } as never,
    });
    await closeScopeTx(scopeTx, true);
  } catch (err) {
    await closeScopeTx(scopeTx, false);
    throw err;
  }
  return { memberId, pariwarId };
}

export function token(t: TestApp, memberId: string, pariwarId: string): string {
  return signAccessToken(t.app, { memberId, pariwarId, deviceId: 'test-device' }, ACCESS_TTL_MS);
}

export async function inject(
  t: TestApp,
  method: 'GET' | 'POST',
  url: string,
  opts: { payload?: Json; token?: string } = {},
): Promise<{ status: number; body: Json }> {
  const res = await t.app.inject({
    method, url, payload: opts.payload,
    headers: { origin: 'http://localhost:3001', ...(opts.token ? { authorization: `Bearer ${opts.token}` } : {}) },
  });
  let body: Json = {};
  try {
    body = res.json();
  } catch {
    body = {};
  }
  return { status: res.statusCode, body };
}

export async function declareNominee(t: TestApp, memberId: string, pariwarId: string): Promise<void> {
  const res = await inject(t, 'POST', '/api/v1/member/nominees', {
    payload: { nominees: [{ name: 'Asha Devi', relationship: 'spouse', mobile: '+91 98765 43210' }] },
    token: token(t, memberId, pariwarId),
  });
  expect(res.status).toBe(200);
}

/** Establish handover-trust (the claim_handover step-up the intake + nominee-bank routes require). */
export async function establishHandoverTrust(t: TestApp, memberId: string, pariwarId: string): Promise<void> {
  const tok = token(t, memberId, pariwarId);
  const send = await inject(t, 'POST', '/api/v1/member/claims/handover-otp', { payload: {}, token: tok });
  expect(send.status).toBe(200);
  const code = t.stepUpDelivery.last?.code as string;
  const verify = await inject(t, 'POST', '/api/v1/member/claims/handover-otp/verify', { payload: { code }, token: tok });
  expect(verify.body).toMatchObject({ verified: true });
}

/** Full member setup → an intake_converged claim; returns the member + claim ids. */
export async function setupClaim(t: TestApp): Promise<{ memberId: string; pariwarId: string; claimCaseId: string }> {
  const { memberId, pariwarId } = await seedMember(t);
  await declareNominee(t, memberId, pariwarId);
  await establishHandoverTrust(t, memberId, pariwarId);
  const intake = await inject(t, 'POST', '/api/v1/member/claims/intake', {
    payload: { relationship: 'spouse' }, token: token(t, memberId, pariwarId),
  });
  expect(intake.status).toBe(200);
  expect(intake.body.state).toBe('intake_converged');
  return { memberId, pariwarId, claimCaseId: intake.body.claimCaseId as string };
}

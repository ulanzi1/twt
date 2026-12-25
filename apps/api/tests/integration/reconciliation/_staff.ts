// Story 7.12 — a signed-in, stepped-up staff member over real HTTP, for the reconciliation route specs.

import { randomUUID } from 'node:crypto';

import { expect } from 'vitest';

import * as adminService from '../../../src/modules/auth/admin/admin-auth.service.js';
import { makeClient, type TestApp } from '../_setup.js';
import type { FakeWebAuthnProvider } from '../_webauthn-fake.js';

/** Create the account, sign in with password + passkey, grant `role` over the Pariwar, and step up for `actionContext`. */
export async function staffClient(
  app: TestApp,
  webauthn: FakeWebAuthnProvider,
  opts: { readonly pariwarId: string; readonly role: string; readonly actionContext: string; readonly displayName?: string },
): Promise<ReturnType<typeof makeClient>> {
  const email = `st-${randomUUID()}@example.test`;
  const password = 'CorrectHorseBatteryStaple9';
  const userId = await adminService.createAdminAccount(app.deps, {
    email, password, ...(opts.displayName !== undefined ? { displayName: opts.displayName } : {}),
  });
  const credentialId = `cred-${userId}`;
  webauthn.nextRegistration = { verified: true, credential: { id: credentialId, publicKey: 'pk', counter: 0 } };
  webauthn.nextAuthentication = { verified: true, newCounter: 1 };
  const client = makeClient(app.app);
  const post = (url: string, payload: Record<string, unknown>) => client.inject({ method: 'POST', url, payload });
  const enrollmentToken = adminService.mintEnrollmentToken(app.deps, userId);
  await post('/api/v1/auth/passkey/register/options', { enrollmentToken });
  await post('/api/v1/auth/passkey/register/verify', { response: { id: 'b' }, enrollmentToken });
  await post('/api/v1/auth/login', { email, password });
  await post('/api/v1/auth/passkey/authenticate/options', {});
  expect((await post('/api/v1/auth/passkey/authenticate/verify', { response: { id: credentialId } })).statusCode).toBe(200);
  await app.pool.query(
    `INSERT INTO role_grants (user_id, pariwar_id, role, scope_dimension, scope_value) VALUES ($1, $2, $3, 'pariwar', $4)`,
    [userId, opts.pariwarId, opts.role, opts.pariwarId],
  );
  expect((await post('/api/v1/auth/step-up/request', { actionContext: opts.actionContext })).statusCode).toBe(200);
  expect((await post('/api/v1/auth/step-up/verify', { otp: app.adminStepUpDelivery.last?.code as string })).statusCode).toBe(200);
  return client;
}

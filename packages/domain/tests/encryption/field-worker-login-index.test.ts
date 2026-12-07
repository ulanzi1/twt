// Story 13.3a (Task 1.2) — the field worker's LOGIN hash: a fixed namespace INSIDE both helpers, disjoint from the per-Pariwar worker
// hash and from the member login hash; the batch form equals the single form whatever Pariwar its audit line names (footgun #78).
// No DB.

import { randomBytes } from 'node:crypto';

import { beforeAll, describe, expect, it } from 'vitest';

import {
  blindIndex,
  createFakeKmsProvider,
  FIELD_WORKER_LOGIN_FIELD_CLASS,
  FIELD_WORKER_LOGIN_NAMESPACE,
  FIELD_WORKER_MOBILE_FIELD_CLASS,
  fieldWorkerLoginIndex,
  fieldWorkerLoginIndexMany,
  MEMBER_IDENTITY_NAMESPACE,
  ADMIN_GLOBAL_NAMESPACE,
  mobileBlindIndex,
  type FieldCryptoDeps,
  type KmsAuditContext,
  type KmsKeyRef,
} from '../../src/encryption/index.js';

const HMAC_REF: KmsKeyRef = { resourceName: 'projects/twt-dev/locations/asia-south1/keyRings/r/cryptoKeys/pii-tier-2-hmac' };
const KEK_REF: KmsKeyRef = { resourceName: 'projects/twt-dev/locations/asia-south1/keyRings/r/cryptoKeys/pii-tier-1-kek' };
const PARIWAR_A = '11111111-1111-4111-8111-111111111111';
const PARIWAR_B = '22222222-2222-4222-8222-222222222222';
const E164 = '+919876543210';

let enc: FieldCryptoDeps;
const audits: { op: string; ctx: KmsAuditContext }[] = [];
beforeAll(() => {
  const base = createFakeKmsProvider({ kekBytes: randomBytes(32), hmacKeyBytes: randomBytes(32) });
  base.auditHook = (op, _ref, ctx) => {
    audits.push({ op, ctx });
  };
  enc = { kms: base, kekRef: KEK_REF, hmacKeyRef: HMAC_REF };
});

describe('field worker login index (Story 13.3a)', () => {
  it('uses its own class and a fixed namespace distinct from the admin and member namespaces', () => {
    expect(FIELD_WORKER_LOGIN_FIELD_CLASS).toBe('field_worker_login');
    expect(FIELD_WORKER_LOGIN_NAMESPACE).not.toBe(ADMIN_GLOBAL_NAMESPACE);
    expect(FIELD_WORKER_LOGIN_NAMESPACE).not.toBe(MEMBER_IDENTITY_NAMESPACE);
  });

  it('is the blind index of the number under the fixed namespace — and differs from the worker and member hashes', async () => {
    const login = await fieldWorkerLoginIndex(E164, enc);
    expect(login).toBe(
      await blindIndex(FIELD_WORKER_LOGIN_FIELD_CLASS, E164, { pariwarId: FIELD_WORKER_LOGIN_NAMESPACE }, enc.kms, enc.hmacKeyRef),
    );
    const perPariwar = await blindIndex(FIELD_WORKER_MOBILE_FIELD_CLASS, E164, { pariwarId: PARIWAR_A }, enc.kms, enc.hmacKeyRef);
    const member = await mobileBlindIndex(E164, enc);
    expect(login).not.toBe(perPariwar);
    expect(login).not.toBe(member);
  });

  it('is deterministic (the same number gives the same hash, so one number in two Pariwars is one login hash)', async () => {
    expect(await fieldWorkerLoginIndex(E164, enc)).toBe(await fieldWorkerLoginIndex(E164, enc));
    expect(await fieldWorkerLoginIndex(E164, enc)).not.toBe(await fieldWorkerLoginIndex('+919876543211', enc));
  });

  it('the batch form equals the single form whatever Pariwar its audit line names (footgun #78)', async () => {
    const one = await fieldWorkerLoginIndex(E164, enc);
    const [a] = await fieldWorkerLoginIndexMany([E164], enc, { pariwarId: PARIWAR_A, purpose: 'field_worker_login_backfill' });
    const [b] = await fieldWorkerLoginIndexMany([E164], enc, { pariwarId: PARIWAR_B, purpose: 'field_worker_login_backfill' });
    expect(a).toBe(one);
    expect(b).toBe(one);
  });

  it('the batch form writes ONE audit line for the batch, naming the caller Pariwar', async () => {
    audits.length = 0;
    await fieldWorkerLoginIndexMany(['+919876543210', '+919876543211', '+919876543212'], enc, {
      pariwarId: PARIWAR_A,
      purpose: 'field_worker_login_backfill',
    });
    expect(audits).toHaveLength(1);
    expect(audits[0]!.ctx.pariwarId).toBe(PARIWAR_A);
  });
});

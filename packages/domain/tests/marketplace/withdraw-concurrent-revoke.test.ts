// Story 12.3 (Task 3; AC7; QE17; checklist family 2) — code review P13: the withdraw's `ConsentStateError` arm, entered DETERMINISTICALLY.
//
// `withdrawLeadInterest` revokes each OPEN consent of the member's lead; a withdraw that races another (two taps, two devices) loses the
// `UPDATE … WHERE revoked_at IS NULL` and `revokeConsent` throws `ConsentStateError` — which must NOT be an error (QE17: a concurrent
// second withdraw is a 200). The live sequential repeat takes the `c.revokedAt !== null` branch and never reaches the catch, so deleting
// the try/catch left every test green. The consent layer is mocked here so the race is reproduced exactly, not left to timing.

import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ConsentStateError } from '../../src/consent/errors.js';
import { listConsentsForArtifact } from '../../src/consent/read.js';
import { revokeConsent } from '../../src/consent/write.js';
import type { Db } from '../../src/db.js';
import { memberExists } from '../../src/member/read.js';
import { withdrawLeadInterest } from '../../src/marketplace/interests.js';
import { readMemberStandingP2toP5 } from '../../src/marketplace/lead-handoff.js';

vi.mock('../../src/consent/read.js', () => ({ listConsentsForArtifact: vi.fn() }));
vi.mock('../../src/consent/write.js', () => ({ revokeConsent: vi.fn() }));
vi.mock('../../src/member/read.js', () => ({ memberExists: vi.fn() }));
vi.mock('../../src/marketplace/lead-handoff.js', () => ({ readMemberStandingP2toP5: vi.fn() }));

const P = '11111111-1111-4111-8111-111111111111';
const M = '22222222-2222-4222-8222-222222222222';
const MOD = '33333333-3333-4333-8333-333333333333';
const AUDIT = '44444444-4444-4444-8444-444444444444';

const open = (consentId: string) => ({ consentId, revokedAt: null });
const input = { pariwarId: P as never, memberId: M as never, moduleId: MOD as never, auditId: AUDIT };
const db = {} as Db;
const client = { query: vi.fn() };

beforeEach(() => {
  vi.mocked(memberExists).mockResolvedValue(true);
  vi.mocked(readMemberStandingP2toP5).mockResolvedValue(null);
  client.query.mockResolvedValue({ rows: [{ lead_id: 'lead-1' }] });
  vi.mocked(listConsentsForArtifact).mockReset();
  vi.mocked(revokeConsent).mockReset();
});

describe('withdrawLeadInterest — a concurrent revoke (QE17)', () => {
  it('a revoke that LOSES the race (ConsentStateError) is not an error: the winner\'s revoke stands, this one counts 0', async () => {
    vi.mocked(listConsentsForArtifact).mockResolvedValue([open('c1')] as never);
    vi.mocked(revokeConsent).mockRejectedValue(new ConsentStateError('c1', 'consent is already revoked'));
    await expect(withdrawLeadInterest(db, client, input)).resolves.toEqual({ ok: true, revoked: 0 });
    expect(revokeConsent).toHaveBeenCalledTimes(1);
  });

  it('the loop goes ON after a lost race: with two open consents, the one that wins is counted', async () => {
    vi.mocked(listConsentsForArtifact).mockResolvedValue([open('c1'), open('c2')] as never);
    vi.mocked(revokeConsent)
      .mockRejectedValueOnce(new ConsentStateError('c1', 'consent is already revoked'))
      .mockResolvedValueOnce({} as never);
    await expect(withdrawLeadInterest(db, client, input)).resolves.toEqual({ ok: true, revoked: 1 });
    expect(revokeConsent).toHaveBeenCalledTimes(2);
  });

  it('ANY OTHER error is rethrown — the catch swallows ConsentStateError and nothing else', async () => {
    vi.mocked(listConsentsForArtifact).mockResolvedValue([open('c1')] as never);
    vi.mocked(revokeConsent).mockRejectedValue(new Error('connection reset'));
    await expect(withdrawLeadInterest(db, client, input)).rejects.toThrow('connection reset');
  });

  it('an already-revoked consent is skipped without a write (the sequential repeat — the branch the live spec exercises)', async () => {
    vi.mocked(listConsentsForArtifact).mockResolvedValue([{ consentId: 'c1', revokedAt: new Date() }] as never);
    await expect(withdrawLeadInterest(db, client, input)).resolves.toEqual({ ok: true, revoked: 0 });
    expect(revokeConsent).not.toHaveBeenCalled();
  });
});

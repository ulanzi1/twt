// Story 3.19 (Task 1.4 / 6.1; AC1, AC2) — `member_kyc_profiles.identity_verified_at` (migration 0237) agrees with THE definition of
// "verified" (`isKycIdentityVerified`) BY THE DATABASE: a trigger keeps it (write-once while verified, NULL when not), a CHECK backs it
// even with triggers off. Then `getMembershipYear` (the as-of reader) over real rows. Live DB, each test in its own rolled-back tx.
//
// ⚠ Inside one transaction `now()` is constant — so "the moment of the verifying write" is the tx's `now()`, and write-once is proven
// against an EARLIER explicit value (the fixtures' path).

import { randomUUID } from 'node:crypto';

import type pg from 'pg';
import { describe, expect, it } from 'vitest';

import { memberId as toMemberId, type MemberId } from '../../../src/ids/index.js';
import { getMemberKycProfile, isKycIdentityVerified, upsertMemberKycProfile } from '../../../src/kyc/index.js';
import {
  addMembershipYears,
  getMembershipYear,
  recordIdentityValidation,
  type RecordOtherRouteIdentityValidationInput,
  type RecordUploadReviewIdentityValidationInput,
} from '../../../src/member/index.js';
import * as schema from '../../../src/schema/index.js';
import { getTx, hasDatabase, setupLiveDb } from '../../../src/test-utils/integration-setup.js';
import { PARIWAR_A, enterAppScope, seedEvent } from '../_helpers.js';

type Tx = ReturnType<typeof getTx>['tx'];
const STAFF_ACTOR = randomUUID();

const STREAM_TO = {
  'lock-in': ['member.signup_initiated', 'member.kyc_manual_fallback', 'member.vyawastha_shulk_paid'],
  'pending-valid': ['member.signup_initiated', 'member.kyc_manual_fallback', 'member.vyawastha_shulk_paid', 'member.lock_in_expired:false'],
} as const;

type Strength = 'aadhaar_kyc' | 'self_declared' | 'documents_uploaded';

/** Seed (superuser) a member whose stream replays to `state`, optionally with a KYC row. */
async function seedMember(
  tx: Tx,
  opts: { state?: keyof typeof STREAM_TO; kyc?: { strength: Strength; trusteeVerified?: boolean; identityVerifiedAt?: Date } | null } = {},
): Promise<MemberId> {
  const memberId = randomUUID();
  const events = STREAM_TO[opts.state ?? 'lock-in'];
  for (const [i, spec] of events.entries()) {
    const [eventType, flag] = spec.split(':');
    await seedEvent(tx, PARIWAR_A, {
      streamId: memberId,
      eventType,
      payload: flag === undefined ? {} : { kyc_verified: flag === 'true' },
      eventVersion: i + 1,
    });
  }
  await tx.insert(schema.members).values({
    memberId: toMemberId(memberId),
    pariwarId: PARIWAR_A,
    state: (opts.state ?? 'lock-in') as never,
    stateEventVersion: events.length,
  });
  const kyc = opts.kyc === undefined ? { strength: 'self_declared' as const } : opts.kyc;
  if (kyc !== null) {
    await tx.insert(schema.memberKycProfiles).values({
      memberId: toMemberId(memberId),
      pariwarId: PARIWAR_A,
      nameCiphertext: 'enc:v1:name',
      dobCiphertext: 'enc:v1:dob',
      photoCiphertext: 'enc:v1:photo',
      aadhaarMaskedId: null,
      verificationStrength: kyc.strength,
      source: kyc.strength === 'aadhaar_kyc' ? 'digilocker' : 'manual',
      trusteeVerified: kyc.trusteeVerified ?? false,
      ...(kyc.identityVerifiedAt !== undefined ? { identityVerifiedAt: kyc.identityVerifiedAt } : {}),
      updatedAt: new Date('2026-06-01T00:00:00Z'),
    });
  }
  return toMemberId(memberId);
}

const CONFIRM: Omit<RecordOtherRouteIdentityValidationInput, 'memberId' | 'pariwarId'> = {
  outcome: 'confirmed',
  evidenceKind: 'photo_id_in_person',
  documentKind: 'voter_id',
  notConfirmedReason: null,
  noteCiphertext: null,
  actorId: STAFF_ACTOR,
  actorDisplay: 'Asha District Admin',
  route: 'in_person',
};
const NOT_CONFIRMED: Omit<RecordOtherRouteIdentityValidationInput, 'memberId' | 'pariwarId'> = {
  ...CONFIRM,
  outcome: 'not_confirmed',
  notConfirmedReason: 'details_do_not_match',
  noteCiphertext: 'enc:v1:the-note',
};

/** The DigiLocker callback's write (`kyc.handlers.ts` — `upsertMemberKycProfile` with `aadhaar_kyc`). */
async function digiLockerCallback(tx: Tx, memberId: MemberId): Promise<void> {
  await upsertMemberKycProfile(tx, {
    memberId,
    pariwarId: PARIWAR_A,
    nameCiphertext: 'enc:v1:dl-name',
    dobCiphertext: 'enc:v1:dl-dob',
    photoCiphertext: 'enc:v1:dl-photo',
    aadhaarMaskedId: 'XXXX1234',
    verificationStrength: 'aadhaar_kyc',
    source: 'digilocker',
  });
}

async function txNow(client: pg.PoolClient): Promise<Date> {
  return (await client.query<{ now: Date }>('SELECT now() AS now')).rows[0]!.now;
}
async function verifiedAt(client: pg.PoolClient, memberId: string): Promise<Date | null> {
  const r = await client.query<{ v: Date | null }>('SELECT identity_verified_at AS v FROM member_kyc_profiles WHERE member_id = $1', [memberId]);
  return r.rows[0]?.v ?? null;
}
/** AC2 (a): the column agrees with THE definition over the profile as read. */
async function expectAgreement(tx: Tx, client: pg.PoolClient, memberId: MemberId): Promise<boolean> {
  const profile = await getMemberKycProfile(tx, PARIWAR_A, memberId);
  const verified = isKycIdentityVerified(profile);
  expect((await verifiedAt(client, memberId)) !== null).toBe(verified);
  return verified;
}

describe.skipIf(!hasDatabase)('Story 3.19 — identity_verified_at agrees with "verified" (AC2, live DB)', { timeout: 30000 }, () => {
  setupLiveDb();

  it('(a) DigiLocker — verified at the write', async () => {
    const { tx, client } = getTx();
    const memberId = await seedMember(tx, { kyc: null });
    await enterAppScope(client, PARIWAR_A);
    await digiLockerCallback(tx, memberId);
    expect(await expectAgreement(tx, client, memberId)).toBe(true);
    expect(await verifiedAt(client, memberId)).toEqual(await txNow(client));
  });

  it('(a) typed-in self_declared, staff CONFIRMED in lock-in — verified at the confirmation', async () => {
    const { tx, client } = getTx();
    const memberId = await seedMember(tx, { state: 'lock-in' });
    await enterAppScope(client, PARIWAR_A);
    expect(await expectAgreement(tx, client, memberId)).toBe(false);
    await recordIdentityValidation(client, { ...CONFIRM, pariwarId: PARIWAR_A, memberId });
    expect(await expectAgreement(tx, client, memberId)).toBe(true);
    expect(await verifiedAt(client, memberId)).toEqual(await txNow(client));
  });

  it('(a) typed-in, confirmed from pending-valid — verified at the confirmation', async () => {
    const { tx, client } = getTx();
    const memberId = await seedMember(tx, { state: 'pending-valid' });
    await enterAppScope(client, PARIWAR_A);
    expect(await expectAgreement(tx, client, memberId)).toBe(false);
    await recordIdentityValidation(client, { ...CONFIRM, pariwarId: PARIWAR_A, memberId });
    expect(await expectAgreement(tx, client, memberId)).toBe(true);
    expect(await verifiedAt(client, memberId)).toEqual(await txNow(client));
  });

  it('(a) documents_uploaded, confirmed on the uploaded copies — verified at the confirmation', async () => {
    const { tx, client } = getTx();
    const memberId = await seedMember(tx, { kyc: { strength: 'documents_uploaded' } });
    const [set] = await tx
      .insert(schema.memberIdentityDocumentSets)
      .values({ pariwarId: PARIWAR_A, memberId, submittedAt: new Date() })
      .returning();
    for (const kind of schema.IDENTITY_DOCUMENT_KINDS) {
      await tx.insert(schema.memberIdentityDocuments).values({
        pariwarId: PARIWAR_A,
        memberId,
        setId: set!.setId,
        kind,
        storageObjectKeyCiphertext: `enc:v1:${kind}`,
        byteSize: 100,
      });
    }
    await enterAppScope(client, PARIWAR_A);
    const E: RecordUploadReviewIdentityValidationInput = {
      outcome: 'confirmed',
      evidenceKind: 'uploaded_documents',
      documentKind: null,
      notConfirmedReason: null,
      noteCiphertext: null,
      actorId: STAFF_ACTOR,
      actorDisplay: 'Asha District Admin',
      route: 'uploaded_documents',
      memberId,
      pariwarId: PARIWAR_A,
      reviewedSetId: set!.setId,
    };
    expect(await expectAgreement(tx, client, memberId)).toBe(false);
    await recordIdentityValidation(client, E);
    expect(await expectAgreement(tx, client, memberId)).toBe(true);
    expect(await verifiedAt(client, memberId)).toEqual(await txNow(client));
  });

  it('(a) typed-in never confirmed / not_confirmed — NOT verified; not_confirmed then confirmed — verified at the confirmation', async () => {
    const { tx, client } = getTx();
    const never = await seedMember(tx);
    const rejected = await seedMember(tx);
    const later = await seedMember(tx);
    await enterAppScope(client, PARIWAR_A);
    expect(await expectAgreement(tx, client, never)).toBe(false);
    await recordIdentityValidation(client, { ...NOT_CONFIRMED, pariwarId: PARIWAR_A, memberId: rejected });
    expect(await expectAgreement(tx, client, rejected)).toBe(false);
    await recordIdentityValidation(client, { ...NOT_CONFIRMED, pariwarId: PARIWAR_A, memberId: later });
    expect(await verifiedAt(client, later)).toBeNull();
    await recordIdentityValidation(client, { ...CONFIRM, pariwarId: PARIWAR_A, memberId: later });
    expect(await expectAgreement(tx, client, later)).toBe(true);
    expect(await verifiedAt(client, later)).toEqual(await txNow(client));
  });

  it('(a) no KYC row — no V (the reader), and isKycIdentityVerified(null) is false', async () => {
    const { tx, client } = getTx();
    const memberId = await seedMember(tx, { kyc: null });
    await enterAppScope(client, PARIWAR_A);
    expect(isKycIdentityVerified(await getMemberKycProfile(tx, PARIWAR_A, memberId))).toBe(false);
    expect((await getMembershipYear(tx, PARIWAR_A, memberId, null)).identityVerifiedAt).toBeNull();
  });

  it('(a) the DigiLocker callback AFTER the typed-in route — verified at the callback (that member now has a year)', async () => {
    const { tx, client } = getTx();
    const memberId = await seedMember(tx, { state: 'lock-in' });
    await enterAppScope(client, PARIWAR_A);
    expect(await expectAgreement(tx, client, memberId)).toBe(false);
    await digiLockerCallback(tx, memberId);
    expect(await expectAgreement(tx, client, memberId)).toBe(true);
    expect(await verifiedAt(client, memberId)).toEqual(await txNow(client));
  });

  it('(b) a second verifying write leaves the value UNCHANGED (write-once) — the callback over a staff-confirmed profile', async () => {
    const { tx, client } = getTx();
    const earlier = new Date('2026-03-01T05:00:00.000Z');
    const memberId = await seedMember(tx, { kyc: { strength: 'self_declared', trusteeVerified: true, identityVerifiedAt: earlier } });
    await enterAppScope(client, PARIWAR_A);
    await digiLockerCallback(tx, memberId);
    expect(await verifiedAt(client, memberId)).toEqual(earlier);
    // …and a direct UPDATE trying to move it is ignored by the trigger.
    await client.query(`UPDATE member_kyc_profiles SET identity_verified_at = now() WHERE member_id = $1`, [memberId]);
    expect(await verifiedAt(client, memberId)).toEqual(earlier);
  });

  it('(b) a profile made UNVERIFIED clears the value (the trigger) — the CHECK holds', async () => {
    const { tx, client } = getTx();
    const memberId = await seedMember(tx, { kyc: { strength: 'self_declared', trusteeVerified: true } });
    await enterAppScope(client, PARIWAR_A);
    expect(await verifiedAt(client, memberId)).not.toBeNull();
    await client.query(`UPDATE member_kyc_profiles SET trustee_verified = false WHERE member_id = $1`, [memberId]);
    expect(await verifiedAt(client, memberId)).toBeNull();
  });

  it('(c) with triggers OFF, an UPDATE that breaks the equivalence is REJECTED by the CHECK (23514)', async () => {
    const { tx, client } = getTx();
    const memberId = await seedMember(tx, { kyc: { strength: 'aadhaar_kyc' } });
    await client.query(`SET LOCAL session_replication_role = 'replica'`);
    // Control: a value moved to ANOTHER non-null value is allowed (what AC13's history shift does).
    await client.query(`SAVEPOINT ok`);
    await client.query(`UPDATE member_kyc_profiles SET identity_verified_at = identity_verified_at - interval '1 day' WHERE member_id = $1`, [memberId]);
    await client.query(`RELEASE SAVEPOINT ok`);
    await client.query(`SAVEPOINT bad`);
    const err = await client
      .query(`UPDATE member_kyc_profiles SET identity_verified_at = NULL WHERE member_id = $1`, [memberId])
      .then(() => null, (e: { code?: string }) => e);
    await client.query(`ROLLBACK TO SAVEPOINT bad`);
    expect(err?.code).toBe('23514');
    const err2 = await client
      .query(`UPDATE member_kyc_profiles SET verification_strength = 'self_declared' WHERE member_id = $1`, [memberId])
      .then(() => null, (e: { code?: string }) => e);
    expect(err2?.code).toBe('23514');
  });

  it('(d) a direct INSERT of a verified row with no value gets now(); with an explicit value keeps it; unverified with a value ⇒ NULL', async () => {
    const { tx, client } = getTx();
    const noValue = await seedMember(tx, { kyc: { strength: 'aadhaar_kyc' } });
    const explicit = new Date('2025-11-11T11:11:11.000Z');
    const withValue = await seedMember(tx, { kyc: { strength: 'self_declared', trusteeVerified: true, identityVerifiedAt: explicit } });
    const unverified = await seedMember(tx, { kyc: { strength: 'self_declared', identityVerifiedAt: explicit } });
    expect(await verifiedAt(client, noValue)).toEqual(await txNow(client));
    expect(await verifiedAt(client, withValue)).toEqual(explicit);
    expect(await verifiedAt(client, unverified)).toBeNull();
  });
});

describe.skipIf(!hasDatabase)('Story 3.19 — getMembershipYear, as of `at` (AC1, live DB)', { timeout: 30000 }, () => {
  setupLiveDb();

  it('reads L from the FIRST lock_in_entered, V from the column, receipts as of `at`; `null` = unbounded', async () => {
    const { tx, client } = getTx();
    const L = new Date('2025-01-10T04:00:00.000Z');
    const V = new Date('2025-01-20T04:00:00.000Z');
    const memberId = await seedMember(tx, { kyc: { strength: 'self_declared', trusteeVerified: true, identityVerifiedAt: V } });
    await seedEvent(tx, PARIWAR_A, { streamId: memberId, eventType: 'member.lock_in_entered', payload: { bad: 'payload' }, eventVersion: 10, occurredAt: L });
    await seedEvent(tx, PARIWAR_A, {
      streamId: memberId,
      eventType: 'member.lock_in_entered',
      payload: {},
      eventVersion: 11,
      occurredAt: new Date('2025-06-01T00:00:00.000Z'),
    });
    const paidAt = [new Date('2025-01-09T00:00:00.000Z'), new Date('2025-12-01T00:00:00.000Z')];
    for (const [i, at] of paidAt.entries()) {
      await tx.insert(schema.vyawasthaShulkReceipts).values({
        memberId,
        pariwarId: PARIWAR_A,
        tr: `tr-319-${memberId}-${i}`,
        utr: `${100000000000 + i}`,
        amountInr: 110,
        paymentMethod: 'upi_intent',
        paidAt: at,
        validThrough: new Date('2099-01-01T00:00:00.000Z'), // ⛔ read — the year never looks at it
      });
    }
    await enterAppScope(client, PARIWAR_A);
    const G1 = addMembershipYears(V, 1);
    const G2 = addMembershipYears(V, 2);
    const all = await getMembershipYear(tx, PARIWAR_A, memberId, null);
    expect(all).toMatchObject({ lockInStart: L, identityVerifiedAt: V, anchor: V, paidThrough: G2, everPaid: true });
    // As of between the two payments: one payment.
    expect(await getMembershipYear(tx, PARIWAR_A, memberId, new Date('2025-06-01T00:00:00.000Z'))).toMatchObject({
      anchor: V,
      paidThrough: G1,
      everPaid: true,
    });
    // As of before V: no V ⇒ no year, but the payment counts as paid.
    expect(await getMembershipYear(tx, PARIWAR_A, memberId, new Date('2025-01-15T00:00:00.000Z'))).toMatchObject({
      lockInStart: L,
      identityVerifiedAt: null,
      anchor: null,
      paidThrough: null,
      everPaid: true,
    });
    // As of before anything.
    expect(await getMembershipYear(tx, PARIWAR_A, memberId, new Date('2024-12-01T00:00:00.000Z'))).toMatchObject({
      lockInStart: null,
      paidThrough: null,
      everPaid: false,
    });
  });
});

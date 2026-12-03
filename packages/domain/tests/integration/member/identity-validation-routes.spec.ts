// Story 3.16 (DL2 (h), AC 8) — 3.13's writer and its REQUIRED `route`: the A route stays A, the E review needs the photos, and
// the destroy act's record needs the destruction it reports (live DB).
//
// Each refusal leg runs on a member who is otherwise ELIGIBLE for route E (strength `documents_uploaded`, a submitted set
// holding every kind), so the only thing that can refuse it is the route rule under test — and a control on the same member
// proves the record is otherwise writable.

import { randomUUID } from 'node:crypto';

import type pg from 'pg';
import { describe, expect, it } from 'vitest';

import { memberId as toMemberId, type MemberId } from '../../../src/ids/index.js';
import {
  IdentityValidationRefusedError,
  recordIdentityValidation,
  type RecordUploadReviewIdentityValidationInput,
} from '../../../src/member/index.js';
import * as schema from '../../../src/schema/index.js';
import { getTx, hasDatabase, setupLiveDb } from '../../../src/test-utils/integration-setup.js';
import { PARIWAR_A, enterAppScope, seedEvent } from '../_helpers.js';

type Tx = ReturnType<typeof getTx>['tx'];
const STAFF_ACTOR = randomUUID();

interface SeedOpts {
  strength?: 'self_declared' | 'documents_uploaded';
  /** The kinds held in the member's set (default: all three). */
  held?: readonly ('pan_card' | 'aadhaar_masked' | 'selfie')[];
  /** Submit the set (default true). */
  submitted?: boolean;
}

/** Seed (as the superuser) a `lock-in` member with a typed-in KYC row and a set of uploaded copies. */
async function seedUploader(tx: Tx, opts: SeedOpts = {}): Promise<{ memberId: MemberId; setId: string }> {
  const memberId = randomUUID();
  const events = ['member.signup_initiated', 'member.kyc_manual_fallback', 'member.vyawastha_shulk_paid'];
  for (const [i, eventType] of events.entries()) {
    await seedEvent(tx, PARIWAR_A, { streamId: memberId, eventType, payload: {}, eventVersion: i + 1 });
  }
  await tx.insert(schema.members).values({
    memberId: toMemberId(memberId),
    pariwarId: PARIWAR_A,
    state: 'lock-in',
    stateEventVersion: events.length,
  });
  await tx.insert(schema.memberKycProfiles).values({
    memberId: toMemberId(memberId),
    pariwarId: PARIWAR_A,
    nameCiphertext: 'enc:v1:name',
    dobCiphertext: 'enc:v1:dob',
    photoCiphertext: null,
    aadhaarMaskedId: null,
    verificationStrength: opts.strength ?? 'documents_uploaded',
    source: 'manual',
    trusteeVerified: false,
    updatedAt: new Date('2026-06-01T00:00:00Z'),
  });
  const [set] = await tx
    .insert(schema.memberIdentityDocumentSets)
    .values({
      pariwarId: PARIWAR_A,
      memberId: toMemberId(memberId),
      ...(opts.submitted === false ? {} : { submittedAt: new Date() }),
    })
    .returning();
  for (const kind of opts.held ?? schema.IDENTITY_DOCUMENT_KINDS) {
    await tx.insert(schema.memberIdentityDocuments).values({
      pariwarId: PARIWAR_A,
      memberId: toMemberId(memberId),
      setId: set!.setId,
      kind,
      storageObjectKeyCiphertext: `enc:v1:${kind}`,
      byteSize: 100,
    });
  }
  return { memberId: toMemberId(memberId), setId: set!.setId };
}

// Story 3.16a DL6 — the E review names the set staff saw (`reviewedSetId`, required by type): each call passes the seeded set's id.
const E_CONFIRM: Omit<RecordUploadReviewIdentityValidationInput, 'memberId' | 'pariwarId' | 'reviewedSetId'> = {
  outcome: 'confirmed',
  evidenceKind: 'uploaded_documents',
  documentKind: null,
  notConfirmedReason: null,
  noteCiphertext: null,
  actorId: STAFF_ACTOR,
  actorDisplay: 'Asha District Admin',
  route: 'uploaded_documents',
};
const E_UNREADABLE = { ...E_CONFIRM, outcome: 'not_confirmed' as const, notConfirmedReason: 'documents_unreadable' as const, noteCiphertext: 'enc:v1:note' };
const DESTROY = {
  ...E_CONFIRM,
  outcome: 'not_confirmed' as const,
  notConfirmedReason: 'aadhaar_number_visible' as const,
  noteCiphertext: 'enc:v1:note',
  route: 'destroy' as const,
};

async function refusal(p: Promise<unknown>): Promise<IdentityValidationRefusedError> {
  const err = await p.then(
    () => undefined,
    (e: unknown) => e,
  );
  expect(err).toBeInstanceOf(IdentityValidationRefusedError);
  return err as IdentityValidationRefusedError;
}
async function validationCount(client: pg.PoolClient, memberId: string): Promise<number> {
  const r = await client.query<{ n: string }>(`SELECT count(*) AS n FROM member_identity_validations WHERE member_id = $1`, [memberId]);
  return Number(r.rows[0]!.n);
}
/** The destroy act's own mark, as its domain function will write it (Task 5) — in THIS transaction. */
// The destroyer is NAMED (code review R18): the record is written only after THIS actor destroyed the copy, so a leg that destroys it
// as someone else must say so — it used to stamp a literal 'staff' that matched nothing the record's actor was.
async function markAadhaarVisible(client: pg.PoolClient, setId: string, at = 'clock_timestamp()', actor: string = STAFF_ACTOR): Promise<void> {
  const r = await client.query(
    `UPDATE member_identity_documents SET destroyed_at = ${at}, destroyed_reason = 'aadhaar_number_visible', destroyed_by_actor_id = $2
      WHERE set_id = $1 AND kind = 'aadhaar_masked' AND destroyed_at IS NULL`,
    [setId, actor],
  );
  expect(r.rowCount).toBe(1);
}

describe.skipIf(!hasDatabase)('Story 3.16 — recordIdentityValidation’s route (DL2 (h), live DB)', { timeout: 30000 }, () => {
  setupLiveDb();

  it('⭐ the E review records a confirmation for a member whose photos are all held (the control) — and flips `trustee_verified`', async () => {
    const { tx, client } = getTx();
    const { memberId, setId } = await seedUploader(tx);
    await enterAppScope(client, PARIWAR_A);
    const result = await recordIdentityValidation(client, { ...E_CONFIRM, pariwarId: PARIWAR_A, memberId, reviewedSetId: setId });
    expect(result.outcome).toBe('confirmed');
    const kyc = await client.query(`SELECT trustee_verified FROM member_kyc_profiles WHERE member_id = $1`, [memberId]);
    expect(kyc.rows[0]).toEqual({ trustee_verified: true });
    const row = await client.query(`SELECT evidence_kind, document_kind FROM member_identity_validations WHERE member_id = $1`, [memberId]);
    expect(row.rows[0]).toEqual({ evidence_kind: 'uploaded_documents', document_kind: null });
  });

  it('⭐ the A route REFUSES `uploaded_documents` and both upload-only reasons (invalid_shape) — on a member E would accept', async () => {
    const { tx, client } = getTx();
    const { memberId } = await seedUploader(tx);
    await enterAppScope(client, PARIWAR_A);
    for (const [label, over] of [
      ['a confirmation from uploads', { ...E_CONFIRM }],
      ['"could not be read"', { ...E_UNREADABLE }],
      ['"showed the whole number"', { ...DESTROY }],
    ] as const) {
      const err = await refusal(recordIdentityValidation(client, { ...over, route: 'in_person', pariwarId: PARIWAR_A, memberId }));
      expect(err.reason, label).toBe('invalid_shape');
    }
    expect(await validationCount(client, memberId)).toBe(0);
  });

  it('⭐ `aadhaar_number_visible` is the destroy act’s alone — the E review refuses it, and refuses A evidence', async () => {
    const { tx, client } = getTx();
    const { memberId, setId } = await seedUploader(tx);
    await enterAppScope(client, PARIWAR_A);
    expect((await refusal(recordIdentityValidation(client, { ...DESTROY, route: 'uploaded_documents', pariwarId: PARIWAR_A, memberId, reviewedSetId: setId }))).reason).toBe(
      'invalid_shape',
    );
    expect(
      (
        await refusal(
          recordIdentityValidation(client, {
            ...E_CONFIRM,
            evidenceKind: 'photo_id_in_person',
            documentKind: 'voter_id',
            pariwarId: PARIWAR_A,
            memberId,
            reviewedSetId: setId,
          }),
        )
      ).reason,
    ).toBe('invalid_shape');
    // the control: the same member, the E review's own value
    await recordIdentityValidation(client, { ...E_UNREADABLE, pariwarId: PARIWAR_A, memberId, reviewedSetId: setId });
    expect(await validationCount(client, memberId)).toBe(1);
  });

  for (const [label, opts] of [
    ['a typed-in member who sent no photos (`self_declared`)', { strength: 'self_declared' }],
    ['a set missing the selfie', { held: ['pan_card', 'aadhaar_masked'] }],
    ['a set that was never submitted', { submitted: false }],
  ] as const) {
    it(`⭐ the E review refuses ${label} (invalid_shape, read under the intake lock)`, async () => {
      const { tx, client } = getTx();
      const { memberId, setId } = await seedUploader(tx, opts);
      await enterAppScope(client, PARIWAR_A);
      expect((await refusal(recordIdentityValidation(client, { ...E_CONFIRM, pariwarId: PARIWAR_A, memberId, reviewedSetId: setId }))).reason).toBe('invalid_shape');
      expect(await validationCount(client, memberId)).toBe(0);
    });
  }

  it('⭐ the destroy act’s record is refused until THIS transaction destroyed the Aadhaar copy — then written', async () => {
    const { tx, client } = getTx();
    const { memberId, setId } = await seedUploader(tx);
    await enterAppScope(client, PARIWAR_A);
    expect((await refusal(recordIdentityValidation(client, { ...DESTROY, pariwarId: PARIWAR_A, memberId }))).reason).toBe('invalid_shape');
    await markAadhaarVisible(client, setId);
    const result = await recordIdentityValidation(client, { ...DESTROY, pariwarId: PARIWAR_A, memberId });
    expect(result.outcome).toBe('not_confirmed');
  });

  it('⭐ a destroy whose PAN copy is already gone still writes its record (the other copies may be gone)', async () => {
    const { tx, client } = getTx();
    const { memberId, setId } = await seedUploader(tx);
    await client.query(
      `UPDATE member_identity_documents SET destroyed_at = now() - interval '1 day', destroyed_reason = 'erased'
        WHERE set_id = $1 AND kind = 'pan_card'`,
      [setId],
    );
    await enterAppScope(client, PARIWAR_A);
    await markAadhaarVisible(client, setId);
    await recordIdentityValidation(client, { ...DESTROY, pariwarId: PARIWAR_A, memberId });
    expect(await validationCount(client, memberId)).toBe(1);
  });

  it('⭐ R18 — an Aadhaar copy destroyed in THIS transaction by ANOTHER actor does not license this actor’s destroy record; the same actor’s does', async () => {
    const { tx, client } = getTx();
    const { memberId, setId } = await seedUploader(tx);
    await enterAppScope(client, PARIWAR_A);
    await markAadhaarVisible(client, setId, 'clock_timestamp()', 'another-staff-member');
    expect((await refusal(recordIdentityValidation(client, { ...DESTROY, pariwarId: PARIWAR_A, memberId }))).reason).toBe('invalid_shape');
    expect(await validationCount(client, memberId)).toBe(0);
    // the control: the record's OWN actor destroyed another member's copy in the same way and IS licensed
    const control = await seedUploader(tx);
    await markAadhaarVisible(client, control.setId);
    await recordIdentityValidation(client, { ...DESTROY, pariwarId: PARIWAR_A, memberId: control.memberId });
    expect(await validationCount(client, control.memberId)).toBe(1);
  });

  it('⭐ an Aadhaar copy destroyed by an EARLIER transaction does not license a destroy record', async () => {
    const { tx, client } = getTx();
    const { memberId, setId } = await seedUploader(tx);
    await markAadhaarVisible(client, setId, `now() - interval '1 minute'`);
    await enterAppScope(client, PARIWAR_A);
    expect((await refusal(recordIdentityValidation(client, { ...DESTROY, pariwarId: PARIWAR_A, memberId }))).reason).toBe('invalid_shape');
    expect(await validationCount(client, memberId)).toBe(0);
  });
});

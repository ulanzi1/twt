// Story 3.16a (Tasks 2.1–2.5; AC 3, AC 4, AC 7, AC 8, AC 9, AC 10, AC 14) — the re-send in the domain, against the live DB:
// the current and the earlier sets (DL2), the supersede-then-stamp order, the one re-send rule over real facts (DL3, compared IN
// SQL), the staff decision bound to the set staff saw (DL6), an EARLIER set's Aadhaar destroy writes no record (PQ3 A), the queue's
// and the detail's "new photos" signal (DL8), the notice's `resend` (DL9), and retention as built (PQ4 A).
//
// Each test runs in its own rolled-back transaction. Stamps are `clock_timestamp()` — they advance statement by statement inside
// one transaction, so "sent after the decision" is a real comparison here ([[project_db_clock_ordering_tests_tie]] — it is
// `now()` that ties).

import { randomUUID } from 'node:crypto';

import type pg from 'pg';
import { describe, expect, it, vi } from 'vitest';

import { assembleMemberExport } from '../../../src/data-export/index.js';
import { createFakeKmsProvider, encryptTier1, serializeEnvelope } from '../../../src/encryption/index.js';
import { memberId as toMemberId, type MemberId } from '../../../src/ids/index.js';
import {
  markIdentityDocumentsForMemberExit,
  readEarlierIdentityDocumentSets,
  readSubmittedIdentityDocumentSet,
  selectIdentityDocumentSweepCandidates,
  supersedeAndSubmitIdentityDocumentSet,
} from '../../../src/kyc/identity-documents.js';
import {
  IdentityValidationRefusedError,
  identityDocumentResendIneligibility,
  listIdentityCheckQueuePage,
  readIdentityCheckDetail,
  readIdentityDocumentResendFacts,
  readMemberIdentityCheckNotice,
  recordIdentityValidation,
} from '../../../src/member/index.js';
import * as schema from '../../../src/schema/index.js';
import { getTx, hasDatabase, setupLiveDb } from '../../../src/test-utils/integration-setup.js';
import { PARIWAR_A, enterAppScope, seedEvent } from '../_helpers.js';

type Tx = ReturnType<typeof getTx>['tx'];
type Kind = (typeof schema.IDENTITY_DOCUMENT_KINDS)[number];
const STAFF = randomUUID();
const ALL: readonly Kind[] = schema.IDENTITY_DOCUMENT_KINDS;

/** Seed (as the superuser) a `lock-in` member who sent photos at joining: KYC `documents_uploaded`, ONE submitted set holding all three. */
async function seedJoined(tx: Tx): Promise<{ memberId: MemberId; setId: string }> {
  const memberId = randomUUID();
  const events = ['member.signup_initiated', 'member.kyc_manual_fallback', 'member.vyawastha_shulk_paid'];
  for (const [i, eventType] of events.entries()) {
    await seedEvent(tx, PARIWAR_A, { streamId: memberId, eventType, payload: {}, eventVersion: i + 1 });
  }
  await tx.insert(schema.members).values({ memberId: toMemberId(memberId), pariwarId: PARIWAR_A, state: 'lock-in', stateEventVersion: events.length });
  await tx.insert(schema.memberKycProfiles).values({
    memberId: toMemberId(memberId),
    pariwarId: PARIWAR_A,
    nameCiphertext: 'enc:v1:name',
    dobCiphertext: 'enc:v1:dob',
    photoCiphertext: null,
    aadhaarMaskedId: null,
    verificationStrength: 'documents_uploaded',
    source: 'manual',
    trusteeVerified: false,
    updatedAt: new Date('2026-06-01T00:00:00Z'),
  });
  const setId = await insertSet(tx, memberId, { submittedAt: new Date(Date.now() - 86_400_000) });
  await copies(tx, memberId, setId, ALL);
  return { memberId: toMemberId(memberId), setId };
}

async function insertSet(tx: Tx, memberId: string, over: { submittedAt?: Date; supersededAt?: Date } = {}): Promise<string> {
  const [row] = await tx
    .insert(schema.memberIdentityDocumentSets)
    .values({ pariwarId: PARIWAR_A, memberId: toMemberId(memberId), ...over })
    .returning();
  return row!.setId;
}

async function copies(tx: Tx, memberId: string, setId: string, kinds: readonly Kind[], capturedAt?: Date): Promise<Record<string, string>> {
  const out: Record<string, string> = {};
  for (const kind of kinds) {
    const [row] = await tx
      .insert(schema.memberIdentityDocuments)
      .values({
        pariwarId: PARIWAR_A,
        memberId: toMemberId(memberId),
        setId: setId as never,
        kind,
        storageObjectKeyCiphertext: `enc:v1:${kind}`,
        byteSize: 100,
        ...(capturedAt !== undefined ? { capturedAt } : {}),
      })
      .returning();
    out[kind] = row!.documentId;
  }
  return out;
}

/** Staff find the photos of `setId` unreadable (the E review — `documents_unreadable`). */
async function recordUnreadable(client: pg.PoolClient, memberId: MemberId, setId: string): Promise<void> {
  await recordIdentityValidation(client, {
    outcome: 'not_confirmed',
    evidenceKind: 'uploaded_documents',
    documentKind: null,
    notConfirmedReason: 'documents_unreadable',
    noteCiphertext: 'enc:v1:note',
    actorId: STAFF,
    actorDisplay: 'Asha District Admin',
    route: 'uploaded_documents',
    reviewedSetId: setId,
    pariwarId: PARIWAR_A,
    memberId,
  });
}

async function refusal(p: Promise<unknown>): Promise<IdentityValidationRefusedError> {
  const err = await p.then(
    () => undefined,
    (e: unknown) => e,
  );
  expect(err).toBeInstanceOf(IdentityValidationRefusedError);
  return err as IdentityValidationRefusedError;
}

/** A complete draft, re-sent (supersede the current set, stamp the draft). */
async function resend(tx: Tx, memberId: MemberId): Promise<string> {
  const draft = await insertSet(tx, memberId);
  await copies(tx, memberId, draft, ALL);
  const r = await supersedeAndSubmitIdentityDocumentSet(tx, PARIWAR_A, memberId);
  expect(r.ok).toBe(true);
  return draft;
}

describe.skipIf(!hasDatabase)('Story 3.16a — the re-send in the domain (live DB)', { timeout: 30000 }, () => {
  setupLiveDb();

  // ── AC 3 — the reads and the supersede-then-stamp ──────────────────────────────────────────────────────────────────

  it('⭐ AC 3 — `readSubmittedIdentityDocumentSet` returns the CURRENT set; `readEarlierIdentityDocumentSets` the superseded ones NEWEST first, each with its copies', async () => {
    const { tx, client } = getTx();
    const { memberId, setId: first } = await seedJoined(tx);
    await client.query(`UPDATE member_identity_document_sets SET superseded_at = clock_timestamp() WHERE set_id = $1`, [first]);
    const second = await insertSet(tx, memberId, { submittedAt: new Date(Date.now() - 3_600_000), supersededAt: new Date() });
    await copies(tx, memberId, second, ['pan_card'])
    const current = await insertSet(tx, memberId, { submittedAt: new Date() });
    await copies(tx, memberId, current, ALL);
    await enterAppScope(client, PARIWAR_A);
    const cur = await readSubmittedIdentityDocumentSet(tx, PARIWAR_A, memberId);
    expect(cur?.setId).toBe(current);
    expect(cur?.documents.map((d) => d.kind).sort()).toEqual([...ALL].sort());
    const earlier = await readEarlierIdentityDocumentSets(tx, PARIWAR_A, memberId);
    expect(earlier.map((e) => e.setId)).toEqual([second, first]);
    expect(earlier[0]!.documents.map((d) => d.kind)).toEqual(['pan_card']);
    expect(earlier[1]!.documents).toHaveLength(3);
    expect(earlier.every((e) => e.supersededAt instanceof Date)).toBe(true);
  });

  it('⭐ AC 3 — supersede-then-stamp: an INCOMPLETE draft returns `missing` and supersedes NOTHING; a complete one supersedes the current set and stamps the draft', async () => {
    const { tx, client } = getTx();
    const { memberId, setId } = await seedJoined(tx);
    const draft = await insertSet(tx, memberId);
    await copies(tx, memberId, draft, ['pan_card', 'selfie']);
    await enterAppScope(client, PARIWAR_A);
    expect(await supersedeAndSubmitIdentityDocumentSet(tx, PARIWAR_A, memberId)).toEqual({ ok: false, missing: ['aadhaar_masked'] });
    expect((await readSubmittedIdentityDocumentSet(tx, PARIWAR_A, memberId))?.setId).toBe(setId); // ⛔ superseded
    await client.query('RESET ROLE');
    await copies(tx, memberId, draft, ['aadhaar_masked']);
    await enterAppScope(client, PARIWAR_A);
    expect(await supersedeAndSubmitIdentityDocumentSet(tx, PARIWAR_A, memberId)).toEqual({ ok: true, setId: draft, supersededSetId: setId });
    expect((await readSubmittedIdentityDocumentSet(tx, PARIWAR_A, memberId))?.setId).toBe(draft);
    expect((await readEarlierIdentityDocumentSets(tx, PARIWAR_A, memberId)).map((e) => e.setId)).toEqual([setId]);
    // the earlier set's photos stay HELD (`-546` O1 (A))
    const held = await client.query(`SELECT count(*)::int AS n FROM member_identity_documents WHERE set_id = $1 AND destroyed_at IS NULL`, [setId]);
    expect(held.rows[0]).toEqual({ n: 3 });
  });

  it('AC 3 — ⛔ current set ⇒ `no_current_set`, and the draft stays OPEN', async () => {
    const { tx, client } = getTx();
    const memberId = toMemberId(randomUUID());
    await seedEvent(tx, PARIWAR_A, { streamId: memberId, eventType: 'member.signup_initiated', payload: {}, eventVersion: 1 });
    await tx.insert(schema.members).values({ memberId, pariwarId: PARIWAR_A, state: 'pending-kyc', stateEventVersion: 1 });
    const draft = await insertSet(tx, memberId);
    await copies(tx, memberId, draft, ALL);
    await enterAppScope(client, PARIWAR_A);
    expect(await supersedeAndSubmitIdentityDocumentSet(tx, PARIWAR_A, memberId)).toEqual({ ok: false, reason: 'no_current_set' });
    const open = await client.query(`SELECT submitted_at FROM member_identity_document_sets WHERE set_id = $1`, [draft]);
    expect(open.rows[0]).toEqual({ submitted_at: null });
  });

  // ── AC 4 / 9 / 10 — the one rule over real facts ─────────────────────────────────────────────────────────────────────

  it('⭐ AC 4 / 9 / 10 — "could not be read" ⇒ may re-send (`available`); after the re-send ⇒ `awaiting_review` (`sent`), the queue and the detail say new photos — the comparison made IN SQL', async () => {
    const { tx, client } = getTx();
    const { memberId, setId } = await seedJoined(tx);
    await enterAppScope(client, PARIWAR_A);
    await recordUnreadable(client, memberId, setId);
    const factsBefore = await readIdentityDocumentResendFacts(tx, PARIWAR_A, memberId, { deathReported: false, routeClosed: false });
    expect(factsBefore.currentSetSentAfterLiveDecision).toBe(false);
    expect(identityDocumentResendIneligibility(factsBefore)).toBeNull();
    const open = vi.fn(async () => false);
    expect(await readMemberIdentityCheckNotice(tx, PARIWAR_A, memberId, { resolveRouteClosed: open })).toEqual({ reason: 'documents_unreadable', resend: 'available' });
    expect(open).toHaveBeenCalledTimes(1);
    expect(await readMemberIdentityCheckNotice(tx, PARIWAR_A, memberId, { resolveRouteClosed: async () => true })).toEqual({ reason: 'documents_unreadable', resend: null });
    const at = new Date(Date.now() + 60_000);
    const queueRow = async () => (await listIdentityCheckQueuePage(tx, PARIWAR_A, { at, district: null, limit: 200 })).entries.find((e) => e.memberId === memberId);
    expect((await queueRow())?.newPhotos).toBe(false);
    expect((await readIdentityCheckDetail(tx, PARIWAR_A, memberId, at))?.newPhotos).toBe(false);

    await resend(tx, memberId);
    const factsAfter = await readIdentityDocumentResendFacts(tx, PARIWAR_A, memberId, { deathReported: false, routeClosed: false });
    expect(factsAfter.currentSetSentAfterLiveDecision).toBe(true);
    expect(identityDocumentResendIneligibility(factsAfter)).toBe('awaiting_review');
    // ⭐ photos sent BEFORE the switch closed the route are still "sent" (DL3 step 6 precedes step 7) — and the seam is ⛔ asked
    const closed = vi.fn(async () => true);
    expect(await readMemberIdentityCheckNotice(tx, PARIWAR_A, memberId, { resolveRouteClosed: closed })).toEqual({ reason: 'documents_unreadable', resend: 'sent' });
    expect(closed).not.toHaveBeenCalled();
    expect((await queueRow())?.newPhotos).toBe(true);
    expect((await readIdentityCheckDetail(tx, PARIWAR_A, memberId, at))?.newPhotos).toBe(true);

    // staff look at the new photos and find them unreadable AGAIN ⇒ the re-send is offered again (AC 16's second card state)
    const now = await readSubmittedIdentityDocumentSet(tx, PARIWAR_A, memberId);
    await recordUnreadable(client, memberId, now!.setId);
    expect(await readMemberIdentityCheckNotice(tx, PARIWAR_A, memberId, { resolveRouteClosed: async () => false })).toEqual({ reason: 'documents_unreadable', resend: 'available' });
    expect((await queueRow())?.newPhotos).toBe(false);
  });

  it('⭐ code review round 2 / checklist 12 (b) — a NEIGHBOUR in the same Pariwar who sends a set AFTER this member’s live decision does ⛔ make THIS member "sent": the comparison is on the member’s OWN current set (the facts, the notice, the queue, the detail)', async () => {
    const { tx, client } = getTx();
    const a = await seedJoined(tx);
    const b = await seedJoined(tx); // the neighbour: their own set, a day old
    await enterAppScope(client, PARIWAR_A);
    await recordUnreadable(client, a.memberId, a.setId); // THIS member's live decision — now
    await resend(tx, b.memberId); // the neighbour's NEW current set is submitted AFTER it
    const at = new Date(Date.now() + 60_000);
    const queueRow = async (id: MemberId) => (await listIdentityCheckQueuePage(tx, PARIWAR_A, { at, district: null, limit: 200 })).entries.find((e) => e.memberId === id);
    const facts = await readIdentityDocumentResendFacts(tx, PARIWAR_A, a.memberId, { deathReported: false, routeClosed: false });
    expect(facts.currentSetSentAfterLiveDecision).toBe(false); // ⛔ true — the neighbour's set is newer than the decision
    expect(identityDocumentResendIneligibility(facts)).toBeNull();
    expect(await readMemberIdentityCheckNotice(tx, PARIWAR_A, a.memberId, { resolveRouteClosed: async () => false })).toEqual({ reason: 'documents_unreadable', resend: 'available' });
    expect((await queueRow(a.memberId))?.newPhotos).toBe(false);
    expect((await readIdentityCheckDetail(tx, PARIWAR_A, a.memberId, at))?.newPhotos).toBe(false);
    // The control: the neighbour has no decision of their own, so nothing about THEIR set reads as "sent" either.
    expect((await queueRow(b.memberId))?.newPhotos).toBe(false);
  });

  it('AC 10 — another reason ⇒ `resend: null` and the seam is ⛔ asked; ⛔ resolver given ⇒ treated as closed', async () => {
    const { tx, client } = getTx();
    const { memberId, setId } = await seedJoined(tx);
    await enterAppScope(client, PARIWAR_A);
    await recordIdentityValidation(client, {
      outcome: 'not_confirmed',
      evidenceKind: 'uploaded_documents',
      documentKind: null,
      notConfirmedReason: 'photo_does_not_match',
      noteCiphertext: 'enc:v1:note',
      actorId: STAFF,
      actorDisplay: 'Asha District Admin',
      route: 'uploaded_documents',
      reviewedSetId: setId,
      pariwarId: PARIWAR_A,
      memberId,
    });
    const seam = vi.fn(async () => false);
    expect(await readMemberIdentityCheckNotice(tx, PARIWAR_A, memberId, { resolveRouteClosed: seam })).toEqual({ reason: 'photo_does_not_match', resend: null });
    expect(seam).not.toHaveBeenCalled();
    const control = await seedJoined(tx);
    await enterAppScope(client, PARIWAR_A);
    await recordUnreadable(client, control.memberId, control.setId);
    expect(await readMemberIdentityCheckNotice(tx, PARIWAR_A, control.memberId)).toEqual({ reason: 'documents_unreadable', resend: null });
  });

  // ── AC 7 — the staff decision binds to the set (DL6) ──────────────────────────────────────────────────────────────────

  it('⭐ AC 7 — after a re-send, a review naming the EARLIER set is refused `invalid_shape` (no row written); naming the current set records', async () => {
    const { tx, client } = getTx();
    const { memberId, setId } = await seedJoined(tx);
    await enterAppScope(client, PARIWAR_A);
    await recordUnreadable(client, memberId, setId);
    const current = await resend(tx, memberId);
    const count = async () => Number((await client.query(`SELECT count(*) AS n FROM member_identity_validations WHERE member_id = $1`, [memberId])).rows[0].n);
    const before = await count();
    const err = await refusal(recordUnreadable(client, memberId, setId));
    expect(err.reason).toBe('invalid_shape');
    expect(err.why).toBe('the photos to review changed');
    expect(await count()).toBe(before);
    await recordUnreadable(client, memberId, current.toUpperCase()); // the control (and a set id in upper case is the same id)
    expect(await count()).toBe(before + 1);
  });

  // ── AC 8 — PQ3 A: an EARLIER set's Aadhaar ───────────────────────────────────────────────────────────────────────────

  it('⭐ AC 8 (PQ3 A) — the destroy record is refused for an EARLIER set’s Aadhaar destroyed in this transaction (the belt); a CURRENT set’s is written', async () => {
    const { tx, client } = getTx();
    const { memberId, setId } = await seedJoined(tx);
    await enterAppScope(client, PARIWAR_A);
    await recordUnreadable(client, memberId, setId);
    const current = await resend(tx, memberId);
    const destroyIn = async (set: string) =>
      expect(
        (
          await client.query(
            `UPDATE member_identity_documents SET destroyed_at = clock_timestamp(), destroyed_reason = 'aadhaar_number_visible', destroyed_by_actor_id = $2
              WHERE set_id = $1 AND kind = 'aadhaar_masked' AND destroyed_at IS NULL`,
            [set, STAFF],
          )
        ).rowCount,
      ).toBe(1);
    const DESTROY = {
      outcome: 'not_confirmed' as const,
      evidenceKind: 'uploaded_documents' as const,
      documentKind: null,
      notConfirmedReason: 'aadhaar_number_visible' as const,
      noteCiphertext: 'enc:v1:note',
      actorId: STAFF,
      actorDisplay: 'Asha District Admin',
      route: 'destroy' as const,
      pariwarId: PARIWAR_A,
      memberId,
    };
    await destroyIn(setId);
    expect((await refusal(recordIdentityValidation(client, DESTROY))).reason).toBe('invalid_shape');
    await destroyIn(current);
    expect((await recordIdentityValidation(client, DESTROY)).outcome).toBe('not_confirmed');
  });

  // ── AC 14 — retention and the download, as built (PQ4 A) ────────────────────────────────────────────────────────────

  it('⭐ AC 14 (PQ4 A) — a JOINED member’s never-sent re-send draft over 30 days is swept as `draft_abandoned`; their EARLIER (superseded) set is NOT', async () => {
    const { tx, client } = getTx();
    const { memberId, setId } = await seedJoined(tx);
    await client.query(`UPDATE member_identity_document_sets SET superseded_at = clock_timestamp() WHERE set_id = $1`, [setId]);
    // an EARLIER set whose photos are OLD (60 days) — the leg is non-vacuous: its age alone would qualify a draft
    const old = await insertSet(tx, memberId, { submittedAt: new Date(Date.now() - 59 * 86_400_000), supersededAt: new Date(Date.now() - 50 * 86_400_000) });
    await copies(tx, memberId, old, ALL, new Date(Date.now() - 60 * 86_400_000));
    const current = await insertSet(tx, memberId, { submittedAt: new Date(Date.now() - 40 * 86_400_000) });
    await copies(tx, memberId, current, ALL, new Date(Date.now() - 41 * 86_400_000));
    const draft = await insertSet(tx, memberId);
    await copies(tx, memberId, draft, ['pan_card'], new Date(Date.now() - 31 * 86_400_000));
    const mine = (await selectIdentityDocumentSweepCandidates(tx, { limit: 500 })).filter((c) => c.memberId === memberId);
    expect(mine).toEqual([{ pariwarId: PARIWAR_A, memberId, setId: draft, rule: 'draft_abandoned' }]);
  });

  it('⭐ AC 14 — the download lists the EARLIER set’s photos as `held`; a withdrawal / erasure marks EVERY set’s copies', async () => {
    const { tx, client } = getTx();
    const { memberId, setId } = await seedJoined(tx);
    await enterAppScope(client, PARIWAR_A);
    await recordUnreadable(client, memberId, setId);
    await resend(tx, memberId);
    const kms = createFakeKmsProvider({ kekBytes: new Uint8Array(32).fill(7), hmacKeyBytes: new Uint8Array(32).fill(9) });
    const kekRef = { resourceName: 'fake:3-16a' };
    const enc = async (v: string) => serializeEnvelope(await encryptTier1(Buffer.from(v, 'utf-8'), { pariwarId: PARIWAR_A, fieldClass: 'member_kyc' }, kms, kekRef));
    await client.query('RESET ROLE');
    await client.query(`UPDATE member_kyc_profiles SET name_ciphertext = $2, dob_ciphertext = $3 WHERE member_id = $1`, [memberId, await enc('Sunita Devi'), await enc('1980-01-18')]);
    await enterAppScope(client, PARIWAR_A);
    const sections = await assembleMemberExport(tx, { kms, kekRef }, { exportId: randomUUID(), memberId, pariwarId: PARIWAR_A, now: new Date() });
    const docs = (sections['profile.json'] as { identityDocuments: { kind: string; status: string }[] }).identityDocuments;
    expect(docs).toHaveLength(6);
    expect(docs.every((d) => d.status === 'held')).toBe(true);
    const marked = await markIdentityDocumentsForMemberExit(tx, PARIWAR_A, memberId, 'member_withdrew');
    expect(marked).toHaveLength(6);
    const left = await client.query(`SELECT count(*)::int AS n FROM member_identity_documents WHERE member_id = $1 AND destroyed_at IS NULL`, [memberId]);
    expect(left.rows[0]).toEqual({ n: 0 });
  });
});

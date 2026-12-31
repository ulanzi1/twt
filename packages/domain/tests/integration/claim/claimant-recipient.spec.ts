// Story 6.41 (AC2, AC3; DL1, DL3) — who the claimant is, and the nominee a code goes to before filing. Live DB, per-test ROLLBACK. Story 6.42's own spec
// (`answer-notice.spec.ts`) runs the same function through its re-check, UNEDITED; here are `who`, the direct answers and the ORDER 6.42 depends on.

import { randomUUID } from 'node:crypto';

import { eq } from 'drizzle-orm';
import { describe, expect, it } from 'vitest';

import {
  addSuccessionProof,
  adjudicateClaim,
  authoriseSuccession,
  beginAnswerNotice,
  readClaimantOnFile,
  readPrefileNominee,
  readStandingMembershipRefusal,
  recordSuccessionClaim,
  withdrawSuccession,
} from '../../../src/claim/index.js';
import { claimId, claimSuccessionClaimId, claimSuccessionProofId, memberId as toMemberId, pariwarId as toPariwarId, type ClaimId } from '../../../src/ids/index.js';
import { replaceMemberNominees } from '../../../src/nominee/index.js';
import * as schema from '../../../src/schema/index.js';
import { getTx, hasDatabase, setupLiveDb } from '../../../src/test-utils/integration-setup.js';
import {
  PARIWAR_A,
  driveClaimTo,
  enterAppScope,
  seedAcceptedDeathCertificate,
  seedClaimContact,
  seedMembershipCheck,
  seedNomineeDeclaration,
  seedNomineeNameCheck,
} from '../_helpers.js';
import { HELPLINE, LATER, answer, claimantIs, declarationOf, determinedClaim, earlierEntriesStand, found, foundAndOver, raise, refuse, seedTrustee, unconfirmedClaim, versionsOf } from './_nominee-finding-fixtures.js';
import { emitClaim } from './_one-payment-fixtures.js';
import { DA, appealAtStage, refusedClaim, reverseAtStage1, seedAppealPanel } from './_suspicion-refusal-fixtures.js';

const A = toPariwarId(PARIWAR_A);
type Client = ReturnType<typeof getTx>['client'];

const onFile = (cid: ClaimId, mid: string) => readClaimantOnFile(getTx().tx, A, cid, toMemberId(mid));
const prefile = (mid: string) => readPrefileNominee(getTx().tx, A, toMemberId(mid));

/** Correct `versionId`'s entry: the same person, a new version. */
async function corrected(versionId: string, mobile: string): Promise<string> {
  const { tx } = getTx();
  const [entry] = await tx.select().from(schema.memberNomineeVersions).where(eq(schema.memberNomineeVersions.versionId, versionId as never));
  const [row] = await tx
    .insert(schema.memberNomineeVersions)
    .values({
      memberId: entry!.memberId, pariwarId: A, rank: entry!.rank, versionNo: entry!.versionNo + 1, declarationId: randomUUID(), kind: 'declared', source: 'correction',
      nameCiphertext: 'enc:v1:corrected-name', relationship: entry!.relationship, mobileCiphertext: mobile, addressCiphertext: null, splitPct: entry!.splitPct,
      recordedAt: new Date(), effectiveAt: entry!.effectiveAt, correctsVersionId: entry!.versionId,
    })
    .returning();
  return row!.versionId;
}
/** Make the claimant somebody who is ⛔ a nominee. */
const notANominee = (client: Client, cid: string) =>
  client.query(
    `UPDATE claim_contacts SET claimant_nominee_version_id = NULL, claimant_name_ciphertext = 'enc:v1:n', claimant_mobile_ciphertext = 'enc:v1:own', claimant_address_ciphertext = 'enc:v1:a' WHERE claim_case_id = $1`,
    [cid],
  );

describe.skipIf(!hasDatabase)('Story 6.41 — the claimant now on file (live DB)', { timeout: 60_000 }, () => {
  setupLiveDb();

  async function refused(contact = true) {
    const { client, tx } = getTx();
    await enterAppScope(client, PARIWAR_A);
    const mid = randomUUID();
    await seedNomineeDeclaration(tx, PARIWAR_A, mid);
    const cid = await refusedClaim(client, PARIWAR_A, mid, { reason: 'other' });
    if (contact) await seedClaimContact(client, PARIWAR_A, cid);
    return { client, cid, mid };
  }

  it('⛔ contact record ⇒ nobody', async () => {
    const { cid, mid } = await refused(false);
    expect(await onFile(cid, mid)).toEqual({ kind: 'no_contact_record', contact: null });
  });

  it('a nominee: `who` is their entry’s version, the number its own; ⭐ corrected ⇒ another `who`, at the corrected number', async () => {
    const { cid, mid } = await refused();
    const [first] = [...(await versionsOf(mid)).values()];
    expect(await onFile(cid, mid)).toMatchObject({ kind: 'claimant', who: first, recipient: { source: 'member_nominee', mobileCiphertext: 'enc:v1:nominee-mobile-1' } });
    const next = await corrected(first!, 'enc:v1:corrected-mobile');
    expect(await onFile(cid, mid)).toMatchObject({ kind: 'claimant', who: next, recipient: { mobileCiphertext: 'enc:v1:corrected-mobile' } });
  });

  it('⛔ a nominee: the number on the request; `who` names the record AND its generation, so a new claimant is another `who`', async () => {
    const { client, cid, mid } = await refused();
    await notANominee(client, cid);
    const before = await onFile(cid, mid);
    expect(before).toMatchObject({ kind: 'claimant', recipient: { source: 'claim_contact', mobileCiphertext: 'enc:v1:own', versionId: null } });
    if (before.kind !== 'claimant') throw new Error('unreachable');
    expect(before.who).toBe(`claimant:${before.contact.contactId}:1`);
    await client.query('UPDATE claim_contacts SET claimant_generation = claimant_generation + 1 WHERE claim_case_id = $1', [cid]);
    expect(await onFile(cid, mid)).toMatchObject({ who: `claimant:${before.contact.contactId}:2` });
  });

  it('⭐ `-716` — found to have taken part ⇒ ⛔; the OTHER nominee found ⇒ this one is cleared', async () => {
    for (const [rank, kind] of [[1, 'claimant_not_authorised'], [2, 'claimant']] as const) {
      const c = await determinedClaim();
      await seedClaimContact(c.client, PARIWAR_A, c.cid); // the claimant is the rank-1 entry
      await foundAndOver(c, rank);
      expect((await onFile(c.cid, c.mid)).kind, `found rank ${rank}`).toBe(kind);
    }
  });

  it('⭐ `-716` Q2 B — a finding stands and nobody has cleared this entry ⇒ wait (the same claim before the finding ⇒ the claimant)', async () => {
    const c = await determinedClaim(1);
    await seedNomineeDeclaration(getTx().tx, PARIWAR_A, c.mid, { nominees: [{}], declaredAt: LATER });
    const other = await determinedClaim(1, { mid: c.mid, determine: false });
    await seedClaimContact(other.client, PARIWAR_A, other.cid);
    expect((await onFile(other.cid, c.mid)).kind).toBe('claimant');
    await foundAndOver(c, 1);
    expect((await onFile(other.cid, c.mid)).kind).toBe('wait');
  });

  describe('⭐ Story 6.45 (DL5, AC5) — cleared by every finding of the DEATH, whether or not they stand on this claim', () => {
    /** A refused claim of `mid` with ⛔ determination, its claimant the entry `versionId`. */
    async function undetermined(mid: string, versionId: string) {
      const other = await determinedClaim(2, { mid, determine: false });
      await claimantIs(other, versionId);
      await refuse(other);
      expect((await declarationOf(other.cid)).status).toBe('undetermined');
      return other;
    }

    it('⛔ determination: whoever stood beside the person found ⇒ the claimant; the person found ⇒ ⛔', async () => {
      for (const [rank, kind] of [[2, 'claimant'], [1, 'claimant_not_authorised']] as const) {
        const c = await determinedClaim();
        const other = await undetermined(c.mid, (await versionsOf(c.mid)).get('1:1')!);
        await foundAndOver(c, rank);
        expect((await onFile(other.cid, c.mid)).kind, `found rank ${rank}`).toBe(kind);
      }
    });

    it('⛔ determination: answered on ANOTHER claim, "a different person" ⇒ the claimant, "the same" ⇒ ⛔; ⛔ answered ⇒ wait', async () => {
      const c = await unconfirmedClaim();
      const other = await undetermined(c.mid, c.one);
      await refuse(c);
      expect((await onFile(other.cid, c.mid)).kind).toBe('wait');
      for (const [said, kind] of [['different_person', 'claimant'], ['same_person', 'claimant_not_authorised']] as const) {
        await c.client.query('SAVEPOINT said');
        await answer(c, c.inv, c.one, said);
        expect((await onFile(other.cid, c.mid)).kind, said).toBe(kind);
        await c.client.query('ROLLBACK TO SAVEPOINT said');
      }
    });

    it('a determination that does ⛔ leave their entry standing ⇒ the claimant all the same', async () => {
      const c = await determinedClaim();
      const [first, second] = [(await versionsOf(c.mid)).get('1:1')!, (await versionsOf(c.mid)).get('2:1')!];
      await foundAndOver(c, 2); // rank 1 stood beside them
      await seedNomineeDeclaration(getTx().tx, PARIWAR_A, c.mid, { nominees: [{}, {}], declaredAt: LATER });
      const other = await determinedClaim(2, { mid: c.mid });
      await claimantIs(other, first);
      const standing = (await declarationOf(other.cid)).standing.map((p) => p.rootVersionId as string);
      expect(standing).toHaveLength(2);
      expect(standing).not.toContain(first);
      expect((await onFile(other.cid, c.mid)).kind).toBe('claimant');
      await claimantIs(other, second);
      expect((await onFile(other.cid, c.mid)).kind).toBe('claimant_not_authorised');
    });

    it('⭐ one of TWO live findings has ⛔ settled them ⇒ wait', async () => {
      const c = await determinedClaim();
      const honest = (await versionsOf(c.mid)).get('2:1')!;
      const other = await undetermined(c.mid, honest);
      const one = await foundAndOver(c, 1); // `2:1` stood beside: settled by this one
      expect((await onFile(other.cid, c.mid)).kind).toBe('claimant');
      await seedNomineeDeclaration(getTx().tx, PARIWAR_A, c.mid, { nominees: [{}, {}], declaredAt: LATER });
      const later = await determinedClaim(2, { mid: c.mid });
      const v = await versionsOf(c.mid);
      await answer(later, one.investigationId, v.get('1:2')!, 'different_person');
      await answer(later, one.investigationId, v.get('2:2')!, 'different_person');
      const two = await raise(later, 1);
      await found(later, two.investigationId); // `2:2` stood beside: of `2:1` this one says nothing
      expect((await onFile(other.cid, c.mid)).kind).toBe('wait');
      await earlierEntriesStand(c);
      await answer(c, two.investigationId, honest, 'different_person');
      expect((await onFile(other.cid, c.mid)).kind).toBe('claimant');
    });
  });

  it('⭐ the ORDER 6.42 depends on: the agreement ⛔ live AND the claimant ⛔ authorised ⇒ its text ends `agreement_not_live`', async () => {
    const c = await determinedClaim();
    await seedClaimContact(c.client, PARIWAR_A, c.cid, { agreementRevoked: true });
    await foundAndOver(c, 1);
    expect((await onFile(c.cid, c.mid)).kind).toBe('claimant_not_authorised');
    await adjudicateClaim(c.client, {
      claimCaseId: c.cid, pariwarId: A, outcome: 'denied', reasonCode: 'concealment_flag_uphold', rationaleCiphertext: 'enc:v1:why', actorId: randomUUID(), actorDisplay: 'DA', actor: 'operator',
    });
    const { rows } = await c.client.query<{ v: string }>(`SELECT event_version::text AS v FROM events_log WHERE stream_id = $1 AND event_type = 'claim.verifier_denied'`, [c.cid]);
    const begun = await beginAnswerNotice(c.client, { pariwarId: A, claimCaseId: c.cid, answerEventVersion: Number(rows[0]!.v), jobId: 'job-1', now: new Date() });
    expect(begun).toEqual({ kind: 'no_target', detail: 'no_target:agreement_not_live' });
  });

  it('⭐ both successor rules: (a) one is authorised but ⛔ on the record; (b) the record names one whose authority was taken back', async () => {
    const { client, tx } = getTx();
    await enterAppScope(client, PARIWAR_A);
    const mid = randomUUID();
    await seedNomineeDeclaration(tx, PARIWAR_A, mid);
    const cid = claimId(randomUUID());
    await driveClaimTo(client, PARIWAR_A, cid, mid, 'verifier_approved');
    await seedNomineeNameCheck(client, PARIWAR_A, cid);
    const trustee = await seedTrustee(client, A);
    await foundAndOver({ client, pid: A, cid, mid, trustee } as never);
    await notANominee(client, cid);
    expect((await onFile(cid, mid)).kind).toBe('claimant'); // the control: ⛔ successor anywhere
    const act = (actorId: string) => ({ claimCaseId: cid, pariwarId: A, actorId, actorDisplay: 'Staff', actor: 'operator' as const });
    const successor = claimSuccessionClaimId(randomUUID());
    await recordSuccessionClaim(client, {
      ...act(HELPLINE), successionClaimId: successor, nameCiphertext: 'enc:v1:Meena', mobileCiphertext: 'enc:v1:+919800000001', addressCiphertext: 'enc:v1:Gaya', relationship: 'daughter',
      noteCiphertext: null, confirmedNotAPersonFound: true,
    } as never);
    await addSuccessionProof(client, {
      ...act(HELPLINE), successionClaimId: successor, proofId: claimSuccessionProofId(randomUUID()), objectKeyCiphertext: 'enc:v1:key', contentType: 'application/pdf', sizeBytes: 10,
    } as never);
    await authoriseSuccession(client, { ...act(trustee), successionClaimId: successor, noteCiphertext: 'enc:v1:seen' } as never);
    expect((await onFile(cid, mid)).kind, '(a)').toBe('claimant_not_authorised');
    await client.query('UPDATE claim_contacts SET claimant_succession_claim_id = $2 WHERE claim_case_id = $1', [cid, successor]);
    expect((await onFile(cid, mid)).kind, 'recorded').toBe('claimant');
    await withdrawSuccession(client, { ...act(trustee), successionClaimId: successor, noteCiphertext: 'enc:v1:back' } as never);
    expect((await onFile(cid, mid)).kind, '(b)').toBe('claimant_not_authorised');
  });
});

describe.skipIf(!hasDatabase)('Story 6.41 — the nominee before filing (live DB)', { timeout: 60_000 }, () => {
  setupLiveDb();

  it('the declared nominee’s number, `who` the newest rank-1 version; ⭐ declared again ⇒ another `who`', async () => {
    const { client, tx } = getTx();
    await enterAppScope(client, PARIWAR_A);
    const mid = randomUUID();
    await seedNomineeDeclaration(tx, PARIWAR_A, mid, { nominees: [{}, {}] });
    const one = await versionsOf(mid);
    expect(await prefile(mid)).toEqual({ who: one.get('1:1'), mobileCiphertext: 'enc:v1:nominee-mobile-1' });
    await seedNomineeDeclaration(tx, PARIWAR_A, mid, { nominees: [{ mobileCiphertext: 'enc:v1:again' }], declaredAt: LATER });
    const two = await versionsOf(mid);
    expect(two.get('1:2')).not.toBe(one.get('1:1'));
    expect(await prefile(mid)).toEqual({ who: two.get('1:2'), mobileCiphertext: 'enc:v1:again' });
  });

  it('⭐ an OLDER declaration’s entry corrected after a later one: the number stays the app’s own, `who` is the newest version', async () => {
    const { client, tx } = getTx();
    await enterAppScope(client, PARIWAR_A);
    const mid = randomUUID();
    await seedNomineeDeclaration(tx, PARIWAR_A, mid, { nominees: [{}] });
    await seedNomineeDeclaration(tx, PARIWAR_A, mid, { nominees: [{ mobileCiphertext: 'enc:v1:again' }], declaredAt: LATER });
    const older = (await versionsOf(mid)).get('1:1')!;
    const [entry] = await tx.select().from(schema.memberNomineeVersions).where(eq(schema.memberNomineeVersions.versionId, older as never));
    // What `nominee-correction-persist.ts` writes for a version that is ⛔ the head: the next number, and `member_nominees` untouched.
    const [fixed] = await tx
      .insert(schema.memberNomineeVersions)
      .values({
        memberId: entry!.memberId, pariwarId: A, rank: 1, versionNo: 3, declarationId: randomUUID(), kind: 'declared', source: 'correction',
        nameCiphertext: 'enc:v1:older-fixed', relationship: entry!.relationship, mobileCiphertext: 'enc:v1:older-number', addressCiphertext: null, splitPct: entry!.splitPct,
        recordedAt: new Date(), effectiveAt: entry!.effectiveAt, correctsVersionId: entry!.versionId,
      })
      .returning();
    expect(await prefile(mid)).toEqual({ who: fixed!.versionId, mobileCiphertext: 'enc:v1:again' });
  });

  it('⛔ version at all ⇒ the declared nominee, `who` = `latest`; ⛔ nominee ⇒ nobody', async () => {
    const { client, tx } = getTx();
    await enterAppScope(client, PARIWAR_A);
    const mid = randomUUID();
    expect(await prefile(mid)).toBeNull();
    await tx.insert(schema.members).values({ memberId: toMemberId(mid), pariwarId: A, state: 'active', stateEventVersion: 1 });
    await replaceMemberNominees(tx, {
      memberId: toMemberId(mid), pariwarId: A,
      nominees: [{ rank: 1, splitPct: 100, relationship: 'spouse', nameCiphertext: 'enc:v1:n', mobileCiphertext: 'enc:v1:old', addressCiphertext: null }],
    } as never);
    expect(await prefile(mid)).toEqual({ who: 'latest', mobileCiphertext: 'enc:v1:old' });
  });

  it('⭐ the first nominee is found ⇒ the code goes to the other; the only one is found ⇒ nobody (`-649` Q3 (c))', async () => {
    const two = await determinedClaim(2);
    await foundAndOver(two, 1);
    expect(await prefile(two.mid)).toMatchObject({ who: (await versionsOf(two.mid)).get('2:1') });
    const only = await determinedClaim(1);
    await foundAndOver(only, 1);
    expect(await prefile(only.mid)).toBeNull();
  });
});

describe.skipIf(!hasDatabase)('Story 6.41 (AC4) — the reason during a review (live DB)', { timeout: 60_000 }, () => {
  setupLiveDb();
  const reason = (cid: ClaimId, whileUnderAppeal: boolean) => readStandingMembershipRefusal(getTx().tx, A, cid, { whileUnderAppeal });

  async function refusedFor(code: string, lapse?: 'lapsed_within_90_days' | 'lapsed_over_90_days') {
    const { client, tx } = getTx();
    await enterAppScope(client, PARIWAR_A);
    const mid = randomUUID();
    const cid = claimId(randomUUID());
    await driveClaimTo(client, PARIWAR_A, cid, mid, 'verifier_review');
    if (lapse) {
      await seedMembershipCheck(tx, {
        pariwarId: PARIWAR_A, claimCaseId: cid, deceasedMemberId: mid, lapseOutcome: lapse,
        reviewId: await seedAcceptedDeathCertificate(client, { pariwarId: PARIWAR_A, claimCaseId: cid }),
      });
    }
    await emitClaim(client, PARIWAR_A, cid, mid, 'verifier_review', 'denied', 'claim.verifier_denied', { actor: 'operator' }, DA);
    await tx.insert(schema.claimVerifierDecisions).values({
      claimCaseId: cid, pariwarId: A, outcome: 'denied', reasonCode: code as never, rationaleCiphertext: 'enc:v1:why', actorId: DA, actorDisplay: 'District Admin',
    });
    return { client, cid };
  }

  it.each([
    ['fee_paid_after_death', { reason: 'fee_paid_after_death' }],
    ['died_within_joining_wait', { reason: 'died_within_joining_wait' }],
  ] as const)('%s — kept at all three stages when asked for; ⛔ by default; gone once the review reversed it', async (code, told) => {
    for (const stage of [1, 2, 3] as const) {
      const { client, cid } = await refusedFor(code);
      const panel = await seedAppealPanel(client, PARIWAR_A);
      expect(await reason(cid, true)).toEqual(told);
      await appealAtStage(client, PARIWAR_A, cid, stage, panel);
      expect(await reason(cid, true), `stage ${stage}`).toEqual(told);
      expect(await reason(cid, false), `stage ${stage}, by default`).toBeNull();
    }
    const { client, cid } = await refusedFor(code);
    await appealAtStage(client, PARIWAR_A, cid, 1, []);
    await reverseAtStage1(client, PARIWAR_A, cid);
    expect(await reason(cid, true)).toBeNull();
  });

  it.each([
    ['lapsed_within_90_days', true],
    ['lapsed_over_90_days', false],
  ] as const)('a lapse (%s) — kept while the trustee looks (stage 1: a lapse has ⛔ other stage)', async (lapse, lapsedWithin90Days) => {
    const { client, cid } = await refusedFor('lapsed_before_death', lapse);
    await appealAtStage(client, PARIWAR_A, cid, 1, []);
    expect(await reason(cid, true)).toEqual({ reason: 'lapsed_before_death', lapsedWithin90Days });
  });

  it('⛔ a told reason ⇒ `null` under appeal too', async () => {
    const { client, cid } = await refusedFor('other');
    await appealAtStage(client, PARIWAR_A, cid, 1, []);
    expect(await reason(cid, true)).toBeNull();
  });
});

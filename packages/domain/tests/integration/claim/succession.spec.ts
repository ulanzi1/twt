// Story 6.22c, Task 5 — payment on proof of succession (AC10, AC11, AC13, AC14; DL6, DL8; N5, N6). Live DB, as `twt_app`, through the real
// approval writers. `PQn (ruled X)` names the answer a test builds.

import { randomUUID } from 'node:crypto';

import { describe, expect, it } from 'vitest';

import {
  addSuccessionProof,
  assertClaimApprovable,
  authoriseSuccession,
  beginAnswerNotice,
  commitCycleFreeze,
  declineSuccession,
  getAuthorisedSuccessor,
  getEffectiveNomineeDeclaration,
  listNomineeWork,
  readCertificateRecipients,
  readClaimContactPresence,
  readClaimantOnFile,
  readCorrectionRecipients,
  recordSuccessionClaim,
  recordSuccessionYield,
  resolveClaimNomineeRecipient,
  voteOnFrozenClaim,
  withdrawSuccession,
  writeClaimContact,
} from '../../../src/claim/index.js';
import { bindScopedDb } from '../../../src/db.js';
import {
  claimId as toClaimId,
  claimSuccessionClaimId,
  claimSuccessionProofId,
  memberId as toMemberId,
  pariwarId as toPariwarId,
  type ClaimId,
  type CycleFreezeCommitId,
  type PariwarId,
} from '../../../src/ids/index.js';
import * as schema from '../../../src/schema/index.js';
import { getTx, hasDatabase, setupLiveDb } from '../../../src/test-utils/integration-setup.js';
import { driveClaimTo, enterAppScope, seedClaimContact, seedNomineeDeclaration, seedNomineeDetermination, seedNomineeNameCheck, seedRoleGrant, seedContributionAmount } from '../_helpers.js';
import { emitClaim } from './_one-payment-fixtures.js';
import {
  FINDER,
  HELPLINE,
  LATER,
  RAISER,
  answer,
  asked,
  claimantIsTheSurvivor,
  eventsOf,
  found,
  foundAndOver,
  raise,
  reasonOf,
  refuse,
  review,
  seedTrustee,
  stateOf,
  told,
  type Client,
} from './_nominee-finding-fixtures.js';

const PA = 'b3b3b3b3-0000-4000-8000-00000000f105';
const crypto = { encrypt: async (p: string) => `enc:v1:${p}`, decrypt: async (c: string) => c.replace('enc:v1:', '') };

interface Ctx {
  readonly client: Client;
  readonly pid: PariwarId;
  readonly cid: ClaimId;
  readonly mid: string;
  readonly trustee: string;
}

/** A claim in its own Pariwar, `verifier_approved`, complete but for its nominees: a LONE nominee, found to have taken part, days over. */
async function nobodyLeft(opts: { found?: boolean } = {}): Promise<Ctx> {
  const { client, tx } = getTx();
  const pid = toPariwarId(randomUUID());
  await enterAppScope(client, pid);
  const mid = randomUUID();
  await seedNomineeDeclaration(tx, pid, mid);
  const cid = toClaimId(randomUUID());
  await driveClaimTo(client, pid, cid, mid, 'verifier_approved');
  await seedNomineeNameCheck(client, pid, cid);
  const trustee = await seedTrustee(client, pid);
  const ctx = { client, pid, cid, mid, trustee };
  if (opts.found !== false) await foundAndOver(ctx);
  return ctx;
}

const act = (ctx: Ctx, actorId: string) => ({ claimCaseId: ctx.cid, pariwarId: ctx.pid, actorId, actorDisplay: 'Staff Member', actor: 'operator' as const });
const record = async (ctx: Ctx, over: Record<string, unknown> = {}) => {
  const id = claimSuccessionClaimId(randomUUID());
  const r = await recordSuccessionClaim(ctx.client, {
    ...act(ctx, HELPLINE), successionClaimId: id, nameCiphertext: 'enc:v1:Meena', mobileCiphertext: 'enc:v1:+919800000001', addressCiphertext: 'enc:v1:Gaya',
    relationship: 'daughter', noteCiphertext: null, confirmedNotAPersonFound: true, ...over,
  } as never);
  return r.successionClaimId;
};
const paper = (ctx: Ctx, id: string, over: Record<string, unknown> = {}) =>
  addSuccessionProof(ctx.client, {
    ...act(ctx, HELPLINE), successionClaimId: id, proofId: claimSuccessionProofId(randomUUID()), objectKeyCiphertext: `enc:v1:key-${randomUUID()}`,
    contentType: 'application/pdf', sizeBytes: 1000, ...over,
  } as never);
const authorise = (ctx: Ctx, id: string, over: Record<string, unknown> = {}) =>
  authoriseSuccession(ctx.client, { ...act(ctx, ctx.trustee), successionClaimId: id, noteCiphertext: 'enc:v1:seen the certificate', ...over } as never);
const decline = (ctx: Ctx, id: string, over: Record<string, unknown> = {}) =>
  declineSuccession(ctx.client, { ...act(ctx, ctx.trustee), successionClaimId: id, noteCiphertext: 'enc:v1:own', toldMissingCiphertext: 'enc:v1:no seal', ...over } as never);
const withdraw = (ctx: Ctx, id: string, over: Record<string, unknown> = {}) =>
  withdrawSuccession(ctx.client, { ...act(ctx, ctx.trustee), successionClaimId: id, noteCiphertext: 'enc:v1:back', ...over } as never);
const gaveWay = (ctx: Ctx, id: string, to: string, basis: 'agrees' | 'court_paper' = 'agrees') =>
  recordSuccessionYield(ctx.client, { ...act(ctx, HELPLINE), successionClaimId: id as never, yieldsToId: to, basis, noteCiphertext: 'enc:v1:by phone' });
const declaration = (ctx: Ctx) => getEffectiveNomineeDeclaration(bindScopedDb(ctx.client), ctx.pid, ctx.cid);
const gate = (ctx: Ctx, nameCheck?: 'waived_251') =>
  assertClaimApprovable(bindScopedDb(ctx.client), ctx.pid, ctx.cid, toMemberId(ctx.mid), { approvingActorIds: [PA], step: 'final', ...(nameCheck ? { nameCheck } : {}) });
const check = (ctx: Ctx, over: Parameters<typeof seedNomineeNameCheck>[3] = {}) =>
  seedNomineeNameCheck(ctx.client, ctx.pid, ctx.cid, { reuseAccounts: true, contact: 'skip', ...over });
const vote = (ctx: Ctx) =>
  voteOnFrozenClaim(ctx.client, { claimCaseId: ctx.cid, pariwarId: ctx.pid, outcome: 'approved', reasonCode: null, rationaleCiphertext: null, actorId: PA, actorDisplay: 'Pariwar Admin', actor: 'trustee' });
const commit = async (ctx: Ctx) => {
  await seedContributionAmount(ctx.client, ctx.pid);
  return (await commitCycleFreeze(ctx.client, { pariwarId: ctx.pid, commitId: randomUUID() as CycleFreezeCommitId, actorId: PA, actorDisplay: 'Pariwar Admin', actor: 'trustee' })).committedClaimIds;
};
/** The helpline records the authorised person as the claimant — the block comes from their record, through the real writer. */
const claimant = (ctx: Ctx, id: string, over: Record<string, unknown> = {}) => {
  const db = bindScopedDb(ctx.client);
  return writeClaimContact(db, {
    surface: 'helpline', pariwarId: ctx.pid, claimCaseId: ctx.cid, actorId: HELPLINE, locale: 'hi', rows: [], agreed: true, crypto,
    claimantBlock: { name: 'Meena', mobile: '+919800000001', address: 'Gaya', successionClaimId: id },
    recordAgreement: async (deceased: string) =>
      (
        await db
          .insert(schema.consentRecords)
          .values({ subjectId: deceased as never, pariwarId: ctx.pid, consentType: 'claim_contact_agreement', consentArtifactRef: ctx.cid, grantedViaActor: 'staff_assisted', consentPayload: {}, grantedAt: new Date() })
          .returning({ id: schema.consentRecords.consentId })
      )[0]!.id,
    ...over,
  } as never);
};
async function refused(client: Client, fn: () => Promise<unknown>): Promise<Record<string, unknown>> {
  await client.query('SAVEPOINT sc');
  const err = await fn().then(
    () => ({ name: 'SUCCEEDED' }),
    (e: unknown) => e as Record<string, unknown>,
  );
  await client.query('ROLLBACK TO SAVEPOINT sc');
  return err;
}
const why = async (client: Client, fn: () => Promise<unknown>) => (await refused(client, fn))['reason'];

describe.skipIf(!hasDatabase)('Story 6.22c — payment on proof of succession (live DB)', { timeout: 30000 }, () => {
  setupLiveDb();

  it('⭐ AC13 — from `verifier_approved`, through a record, a paper, a trustee’s yes, the claimant, a check and a vote, to a COMMITTED claim', async () => {
    const ctx = await nobodyLeft();
    expect(await refused(ctx.client, () => gate(ctx))).toMatchObject({ reason: 'no_honest_nominee', review: null });
    const id = await record(ctx);
    // Recorded is ⛔ agreed.
    expect(await why(ctx.client, () => gate(ctx))).toBe('no_honest_nominee');
    await paper(ctx, id);
    expect(await authorise(ctx, id)).toMatchObject({ status: 'authorised', replayed: false });
    const d = await declaration(ctx);
    expect(d).toMatchObject({ status: 'succession', emptiedBy: 'disqualification', successionClaimId: id, entries: [] });
    expect((await getAuthorisedSuccessor(bindScopedDb(ctx.client), ctx.pid, ctx.cid))!.successionClaimId).toBe(id);
    // The old check was about the person found — and the `-251` waiver does ⛔ skip it (DL15).
    expect(await why(ctx.client, () => gate(ctx))).toBe('stale');
    expect(await why(ctx.client, () => gate(ctx, 'waived_251'))).toBe('required_after_finding');
    await check(ctx);
    await gate(ctx);
    await gate(ctx, 'waived_251');
    // G13 — the stored claimant is still the person found.
    expect(await refused(ctx.client, () => vote(ctx))).toMatchObject({ name: 'ClaimContactRequiredError', reason: 'claimant_details_missing' });
    await claimant(ctx, id);
    await vote(ctx);
    expect(await commit(ctx)).toEqual([ctx.cid]);
    expect(await stateOf(ctx.client, ctx.cid)).toBe('approved');
  });

  it('N5 — every OTHER conjunct still refuses a succession payment', async () => {
    const ctx = await nobodyLeft();
    const id = await record(ctx);
    await paper(ctx, id);
    await authorise(ctx, id);
    await check(ctx);
    await gate(ctx);
    const without = async (sqlText: string) => {
      await ctx.client.query('SAVEPOINT leg');
      await ctx.client.query('RESET ROLE');
      await ctx.client.query("SET LOCAL session_replication_role = 'replica'");
      await ctx.client.query(sqlText, [ctx.cid]);
      await ctx.client.query("SET LOCAL session_replication_role = 'origin'");
      await enterAppScope(ctx.client, ctx.pid);
      const err = await gate(ctx).then(() => 'SUCCEEDED', (e: unknown) => (e as Error).name);
      await ctx.client.query('ROLLBACK TO SAVEPOINT leg');
      return err;
    };
    expect(await without('DELETE FROM claim_death_certificate_reviews WHERE claim_case_id = $1')).toBe('DeathCertificateAcceptanceRequiredError');
    expect(await without('DELETE FROM claim_nominee_bank_accounts WHERE claim_case_id = $1 AND account_rank = 2')).toBe('NomineeBankAccountsRequiredError');
    expect(await without('DELETE FROM claim_ground_inspections WHERE claim_case_id = $1')).toBe('GroundInspectionRequiredError');
    expect(await without('DELETE FROM claim_membership_checks WHERE claim_case_id = $1')).toBe('MembershipCheckRequiredError');
    expect(
      await without(
        `INSERT INTO claim_fraud_investigation_steps (step_id, claim_case_id, pariwar_id, deceased_member_id, step, note_ciphertext, actor_id, actor_display)
         SELECT gen_random_uuid(), claim_case_id, pariwar_id, deceased_member_id, 'flagged', 'enc:v1:x', 'x', 'X' FROM claims WHERE claim_case_id = $1`,
      ),
    ).toBe('FraudFlagOpenError');
    // One payment per death.
    const other = toClaimId(randomUUID());
    await driveClaimTo(ctx.client, ctx.pid, other, ctx.mid, 'verifier_approved');
    await ctx.client.query("SET LOCAL app.claim_state_writer = 'on'");
    await ctx.client.query(`UPDATE claims SET current_state = 'approved' WHERE claim_case_id = $1`, [other]);
    await ctx.client.query("SET LOCAL app.claim_state_writer = 'off'");
    expect((await refused(ctx.client, () => gate(ctx)))['name']).toBe('DeathAlreadyFinallyApprovedError');
  });

  describe('AC11 — who may be recorded, and when', () => {
    it('TR3 — ⛔ while an honest nominee stands, and ⛔ on a set the DETERMINATION emptied (row 6-22h)', async () => {
      const ctx = await nobodyLeft({ found: false });
      expect(await reasonOf(record(ctx))).toBe('honest_nominee_stands');
      const { seedNomineeDetermination } = await import('../_helpers.js');
      const { rows } = await ctx.client.query<{ v: string }>('SELECT version_id::text AS v FROM member_nominee_versions WHERE member_id = $1', [ctx.mid]);
      await seedNomineeDetermination(ctx.client, ctx.pid, ctx.cid, { certificateDate: '2026-01-01', marks: rows.map((r) => ({ versionId: r.v, mark: 'discarded' as const })) });
      expect((await declaration(ctx)).emptiedBy).toBe('determination');
      expect(await reasonOf(record(ctx))).toBe('no_finding');
    });

    it('the tick is required, a replay writes ⛔, an id used otherwise is `id_conflict`', async () => {
      const ctx = await nobodyLeft();
      expect(await reasonOf(record(ctx, { confirmedNotAPersonFound: false }))).toBe('not_confirmed');
      const id = await record(ctx);
      expect(await record(ctx, { successionClaimId: id })).toBe(id);
      expect((await ctx.client.query('SELECT 1 FROM claim_succession_claims WHERE claim_case_id = $1', [ctx.cid])).rowCount).toBe(1);
      expect(await reasonOf(record(ctx, { successionClaimId: id, actorId: randomUUID() }))).toBe('id_conflict');
    });

    it('⭐ DL8 — a later paper ⛔ replaces an earlier one; ⛔ more papers once answered', async () => {
      const ctx = await nobodyLeft();
      const id = await record(ctx);
      const proofId = claimSuccessionProofId(randomUUID());
      await paper(ctx, id, { proofId });
      expect(await paper(ctx, id, { proofId })).toMatchObject({ replayed: true });
      await paper(ctx, id);
      expect((await ctx.client.query('SELECT 1 FROM claim_succession_proofs WHERE succession_claim_id = $1', [id])).rowCount).toBe(2);
      await decline(ctx, id);
      expect(await reasonOf(paper(ctx, id))).toBe('not_waiting');
    });
  });

  describe('AC11 — who may agree', () => {
    it('PQ4 (a) (ruled A): a Trustee Panel member of THIS Pariwar with ⛔ part in the finding, its review or the record; ⛔ a Super Admin', async () => {
      const ctx = await nobodyLeft();
      const id = await record(ctx);
      await paper(ctx, id);
      await ctx.client.query('RESET ROLE');
      const { tx } = getTx();
      const sa = await seedRoleGrant(tx, ctx.pid, { role: 'super_admin', scopeDimension: 'global', scopeValue: null });
      for (const userId of [RAISER, FINDER, HELPLINE]) await seedRoleGrant(tx, ctx.pid, { userId, role: 'trustee_panel', scopeDimension: 'pariwar', scopeValue: ctx.pid });
      const elsewhere = await seedRoleGrant(tx, randomUUID(), { role: 'trustee_panel', scopeDimension: 'pariwar', scopeValue: ctx.pid });
      await enterAppScope(ctx.client, ctx.pid);
      expect(await reasonOf(authorise(ctx, id, { actorId: sa }))).toBe('not_trustee');
      expect(await reasonOf(authorise(ctx, id, { actorId: elsewhere }))).toBe('not_trustee');
      expect(await reasonOf(authorise(ctx, id, { actorId: RAISER }))).toBe('trustee_had_a_part');
      expect(await reasonOf(authorise(ctx, id, { actorId: FINDER }))).toBe('trustee_had_a_part');
      expect(await reasonOf(authorise(ctx, id, { actorId: HELPLINE }))).toBe('trustee_had_a_part'); // recorded the person
      expect((await authorise(ctx, id)).status).toBe('authorised');
    });

    it('…and ⛔ the trustee who decided the review ("with only one, a claim that had a review waits")', async () => {
      const ctx = await nobodyLeft({ found: false });
      const r = await raise(ctx);
      await found(ctx, r.investigationId);
      await told(ctx, r.investigationId, r.rootVersionId);
      const id = await record(ctx);
      await paper(ctx, id);
      expect(await refused(ctx.client, () => authorise(ctx, id))).toMatchObject({ reason: 'review_running', reviewEndsOn: expect.stringMatching(/^\d{4}-/) as unknown });
      await asked(ctx, r.investigationId, r.rootVersionId);
      expect(await why(ctx.client, () => authorise(ctx, id))).toBe('review_undecided');
      await review(ctx, r.investigationId, r.rootVersionId, 'upheld', ctx.trustee);
      expect(await reasonOf(authorise(ctx, id))).toBe('trustee_had_a_part');
      const second = await seedTrustee(ctx.client, ctx.pid);
      expect((await authorise(ctx, id, { actorId: second })).status).toBe('authorised');
    });

    it('⛔ without a paper, ⛔ without a written reason, ⛔ while a doubt about a nominee is open', async () => {
      const ctx = await nobodyLeft();
      const id = await record(ctx);
      expect(await reasonOf(authorise(ctx, id))).toBe('no_proof');
      await paper(ctx, id);
      expect(await reasonOf(authorise(ctx, id, { noteCiphertext: ' ' }))).toBe('missing_note');
      expect(await reasonOf(decline(ctx, id, { toldMissingCiphertext: '' }))).toBe('missing_told_missing');
    });

    it('PQ4 (d) (ruled A) / `-651`: declined ⇒ told what was missing, and may be recorded AGAIN with more papers', async () => {
      const ctx = await nobodyLeft();
      const id = await record(ctx);
      await paper(ctx, id);
      expect((await decline(ctx, id)).status).toBe('declined');
      expect((await decline(ctx, id)).replayed).toBe(true);
      expect(await reasonOf(authorise(ctx, id))).toBe('already_declined');
      const again = await record(ctx);
      await paper(ctx, again);
      expect((await authorise(ctx, again)).status).toBe('authorised');
    });
  });

  describe('PQ4 (c) (ruled A) — one person is paid; relatives who disagree wait', () => {
    it('a second person coming forward refuses the yes until they agree, or a court’s paper decides', async () => {
      const ctx = await nobodyLeft();
      const [one, two, three] = [await record(ctx), await record(ctx), await record(ctx)];
      await paper(ctx, one);
      expect(await why(ctx.client, () => authorise(ctx, one))).toBe('relatives_disagree');
      await gaveWay(ctx, two, one);
      expect(await why(ctx.client, () => authorise(ctx, one))).toBe('relatives_disagree');
      await gaveWay(ctx, three, one, 'court_paper');
      expect((await gaveWay(ctx, three, one, 'court_paper')).replayed).toBe(true);
      expect(await reasonOf(gaveWay(ctx, three, two))).toBe('already_gave_way');
      expect((await authorise(ctx, one)).status).toBe('authorised');
      expect(await reasonOf(authorise(ctx, two))).toBe('another_authorised');
    });

    it('⭐ someone who comes forward AFTER the yes holds the approval AND the commit, until they give way', async () => {
      const ctx = await nobodyLeft();
      const one = await record(ctx);
      await paper(ctx, one);
      await authorise(ctx, one);
      await check(ctx);
      await claimant(ctx, one);
      const two = await record(ctx);
      expect(await refused(ctx.client, () => vote(ctx))).toMatchObject({ name: 'NomineeFindingWaitError', wait: { reason: 'relatives_disagree' } });
      await gaveWay(ctx, two, one);
      await vote(ctx);
      const three = await record(ctx);
      expect(await commit(ctx)).toEqual([]);
      expect(await stateOf(ctx.client, ctx.cid)).toBe('state_trustee_approved');
      await gaveWay(ctx, three, one);
      expect(await commit(ctx)).toEqual([ctx.cid]);
    });
  });

  describe('AC13 — taking a yes back (PQ4 (d), ruled A)', () => {
    it('before the vote: the check goes stale, the claim has nobody to pay, and a NEW yes can follow', async () => {
      const ctx = await nobodyLeft();
      const one = await record(ctx);
      await paper(ctx, one);
      await authorise(ctx, one);
      await check(ctx);
      const w = await withdraw(ctx, one);
      expect(w).toMatchObject({ status: 'withdrawn', movedBackClaimIds: [] });
      expect(await why(ctx.client, () => gate(ctx))).toBe('no_honest_nominee');
      // AC15 — an authorise retried after the withdrawal is refused, ⛔ answered "authorised".
      expect(await reasonOf(authorise(ctx, one))).toBe('already_withdrawn');
      expect((await withdraw(ctx, one)).replayed).toBe(true);
      const again = await record(ctx);
      await paper(ctx, again);
      await authorise(ctx, again);
      expect(await why(ctx.client, () => gate(ctx))).toBe('stale');
    });

    it('⭐ after the vote: back to `verifier_approved` with the vote superseded, and a new yes carries it to payment', async () => {
      const ctx = await nobodyLeft();
      const one = await record(ctx);
      await paper(ctx, one);
      await authorise(ctx, one);
      await check(ctx);
      await claimant(ctx, one);
      await vote(ctx);
      expect((await withdraw(ctx, one)).movedBackClaimIds).toEqual([ctx.cid]);
      expect(await stateOf(ctx.client, ctx.cid)).toBe('verifier_approved');
      const [event] = await eventsOf(ctx.client, ctx.cid, 'claim.succession_authorisation_withdrawn');
      expect(event!.payload).toMatchObject({ succession_claim_id: one, from_state: 'state_trustee_approved', to_state: 'verifier_approved' });
      expect(JSON.stringify(event)).not.toMatch(/Meena|note|back/);
      expect(await commit(ctx)).toEqual([]);
      const two = await record(ctx, { nameCiphertext: 'enc:v1:Ravi' });
      await paper(ctx, two);
      await authorise(ctx, two);
      await check(ctx);
      expect(await refused(ctx.client, () => vote(ctx))).toMatchObject({ reason: 'claimant_details_missing' });
      await claimant(ctx, two, { claimantBlock: { name: 'Ravi', mobile: '+919800000002', address: 'Gaya', successionClaimId: two } });
      await vote(ctx);
      expect(await commit(ctx)).toEqual([ctx.cid]);
      expect(await reasonOf(withdraw(ctx, two))).toBe('claim_committed');
    });
  });

  it('⭐ N6 / DL8 — ANY change to the declaration voids a yes for good, though nobody stands again; the way on is a new record', async () => {
    const ctx = await nobodyLeft();
    const one = await record(ctx);
    await paper(ctx, one);
    await authorise(ctx, one);
    const { seedNomineeDetermination } = await import('../_helpers.js');
    await seedNomineeDetermination(ctx.client, ctx.pid, ctx.cid); // determined again: the same people, a new determination
    expect(await declaration(ctx)).toMatchObject({ status: 'empty', emptiedBy: 'disqualification', successionClaimId: null });
    expect(await why(ctx.client, () => gate(ctx))).toBe('no_honest_nominee');
    expect(await reasonOf(authorise(ctx, one))).toBe('authorisation_void');
    expect(await reasonOf(withdraw(ctx, one))).toBe('authorisation_void');
    const two = await record(ctx);
    await paper(ctx, two);
    expect((await authorise(ctx, two)).status).toBe('authorised');
    const { rows } = await ctx.client.query<{ v: boolean }>('SELECT voided_at IS NOT NULL AS v FROM claim_succession_claims WHERE succession_claim_id = $1', [one]);
    expect(rows[0]!.v).toBe(true);
  });

  it('⭐ a review that CLEARS the nominee ends a succession route: they stand, the yes is void, and the claimant can be them again', async () => {
    const ctx = await nobodyLeft({ found: false });
    const r = await raise(ctx);
    await found(ctx, r.investigationId);
    await told(ctx, r.investigationId, r.rootVersionId);
    await asked(ctx, r.investigationId, r.rootVersionId);
    const one = await record(ctx);
    const other = await seedTrustee(ctx.client, ctx.pid);
    await review(ctx, r.investigationId, r.rootVersionId, 'set_aside', other);
    await paper(ctx, one);
    expect(await reasonOf(authorise(ctx, one))).toBe('honest_nominee_stands');
    await check(ctx);
    await vote(ctx);
    expect(await commit(ctx)).toEqual([ctx.cid]);
  });

  describe('AC14 — every consumer has an arm', () => {
    it('contact: ⛔ nominee is offered; ⛔ anybody but the authorised person can be the claimant; reminders go to them', async () => {
      const ctx = await nobodyLeft();
      const db = bindScopedDb(ctx.client);
      // Before a yes: the person found is ⛔ offered, and ⛔ reminded.
      expect((await readClaimContactPresence(db, ctx.pid, ctx.cid))!.nominees).toEqual([]);
      expect(await readCertificateRecipients(db, ctx.pid, ctx.cid)).toMatchObject({ cannotRemind: 'nominee_withheld', people: [] });
      expect(await readCorrectionRecipients(db, ctx.pid, ctx.cid)).toMatchObject({ cannotRemind: 'undetermined', people: [] });
      expect(await resolveClaimNomineeRecipient(db, ctx.pid, ctx.mid as never)).toEqual({ kind: 'none', because: 'survivor' });
      const one = await record(ctx);
      await paper(ctx, one);
      await authorise(ctx, one);
      expect(await refused(ctx.client, () => claimant(ctx, one, { claimantBlock: { name: 'Someone', mobile: '+919800000009', address: 'x' } }))).toMatchObject({ code: 'nominee_set_mismatch' });
      expect(await readCorrectionRecipients(db, ctx.pid, ctx.cid)).toMatchObject({ cannotRemind: 'no_contact_record' });
      await claimant(ctx, one);
      expect(await readClaimContactPresence(db, ctx.pid, ctx.cid)).toMatchObject({ missing: null, successionClaimId: one, claimantSide: 'claimant' });
      expect((await readCorrectionRecipients(db, ctx.pid, ctx.cid)).people.map((p) => p.personKey)).toEqual(['claimant']);
      expect((await readCertificateRecipients(db, ctx.pid, ctx.cid)).people.map((p) => p.personKey)).toEqual(['claimant']);
    });
  });

  it('AC9 / N8 — the work-list, at every point of the way', async () => {
    const ctx = await nobodyLeft({ found: false });
    const kinds = async () => (await listNomineeWork(bindScopedDb(ctx.client), ctx.pid)).items.map((i) => i.kind);
    expect(await kinds()).toEqual([]);
    const r = await raise(ctx);
    expect(await kinds()).toEqual(['decide']);
    await found(ctx, r.investigationId);
    expect(await kinds()).toEqual(['tell']);
    await told(ctx, r.investigationId, r.rootVersionId);
    // The days run: nobody has anything to do, and ⛔ the helpline is sent to look for a successor.
    expect(await kinds()).toEqual([]);
    await asked(ctx, r.investigationId, r.rootVersionId);
    expect(await kinds()).toEqual(['review']);
    await review(ctx, r.investigationId, r.rootVersionId, 'upheld', ctx.trustee);
    expect(await kinds()).toEqual(['find_successor']);
    const one = await record(ctx);
    expect(await kinds()).toEqual(['authorise']);
    await paper(ctx, one);
    const trustee = await seedTrustee(ctx.client, ctx.pid);
    await authorise(ctx, one, { actorId: trustee });
    // ⭐ `-649` Q4 (d) — the yes can be taken back until the drive opens: somebody's list says so.
    expect(await kinds()).toEqual(['authorised']);
    const two = await record(ctx);
    expect(await kinds()).toEqual(['authorised', 'authorise']);
    // Having given way, the second has nothing for a trustee to decide.
    await gaveWay(ctx, two, one);
    expect(await kinds()).toEqual(['authorised']);
    await withdraw(ctx, one, { actorId: trustee });
    expect(await kinds()).toEqual(['authorise']);
  });

  describe('the code review of 2026-12-26 — "gives way" binds, and never strands', () => {
    it('two people cannot each give way to the other; a court’s paper DECIDES it; who gave way is ⛔ paid', async () => {
      const ctx = await nobodyLeft();
      const [one, two] = [await record(ctx), await record(ctx)];
      await paper(ctx, one);
      await paper(ctx, two);
      await gaveWay(ctx, one, two);
      expect(await reasonOf(gaveWay(ctx, two, one))).toBe('already_gave_way');
      expect(await why(ctx.client, () => authorise(ctx, one))).toBe('already_gave_way');
      await gaveWay(ctx, two, one, 'court_paper');
      expect(await why(ctx.client, () => authorise(ctx, two))).toBe('already_gave_way');
      expect((await authorise(ctx, one)).status).toBe('authorised');
    });

    it('whoever was given way to has since given way themselves ⇒ the first may name another', async () => {
      const ctx = await nobodyLeft();
      const [one, two, three] = [await record(ctx), await record(ctx), await record(ctx)];
      await paper(ctx, one);
      await gaveWay(ctx, three, two);
      await gaveWay(ctx, two, one);
      await gaveWay(ctx, three, one);
      expect((await authorise(ctx, one)).status).toBe('authorised');
    });

    it('a chain (one → two → three) leaves the first to name the third; a circle is refused', async () => {
      const ctx = await nobodyLeft();
      const [one, two, three] = [await record(ctx), await record(ctx), await record(ctx)];
      await paper(ctx, three);
      await gaveWay(ctx, one, two);
      await gaveWay(ctx, two, three);
      expect(await reasonOf(gaveWay(ctx, three, one))).toBe('already_gave_way');
      expect(await why(ctx.client, () => authorise(ctx, three))).toBe('relatives_disagree');
      await gaveWay(ctx, one, three);
      expect((await authorise(ctx, three)).status).toBe('authorised');
    });

    it('the one given way to is declined ⇒ the other asks again, and can be agreed to', async () => {
      const ctx = await nobodyLeft();
      const [one, two] = [await record(ctx), await record(ctx)];
      await gaveWay(ctx, one, two);
      await decline(ctx, two);
      await paper(ctx, one);
      expect((await authorise(ctx, one)).status).toBe('authorised');
    });

    it('AC15 — an act on a person answered since is ⛔ replayed as if it stood', async () => {
      const ctx = await nobodyLeft();
      const [one, two] = [await record(ctx), await record(ctx)];
      await gaveWay(ctx, two, one);
      await decline(ctx, two);
      expect(await reasonOf(gaveWay(ctx, two, one))).toBe('not_waiting');
      expect(await reasonOf(record(ctx, { successionClaimId: two }))).toBe('not_waiting');
    });

    it('AC14 — a yes taken back: the recorded claimant is ⛔ reminded, chased or accepted as the claimant any more', async () => {
      const ctx = await nobodyLeft();
      const db = bindScopedDb(ctx.client);
      const one = await record(ctx);
      await paper(ctx, one);
      await authorise(ctx, one);
      await claimant(ctx, one);
      expect((await readCertificateRecipients(db, ctx.pid, ctx.cid)).people.map((p) => p.personKey)).toEqual(['claimant']);
      await withdraw(ctx, one);
      expect(await readCertificateRecipients(db, ctx.pid, ctx.cid)).toMatchObject({ cannotRemind: 'nominee_withheld', people: [] });
      expect((await readCorrectionRecipients(db, ctx.pid, ctx.cid)).people).toEqual([]);
      expect((await readClaimContactPresence(db, ctx.pid, ctx.cid))!.missing).not.toBeNull();
    });
  });

  describe('⭐ Story 6.45 (DL9; `2026-12-31-750` Q2 (b) B) — *"the payment is not touched"*: an answer on a refused claim, and a yes already paid on', () => {
    /** Another claim of the death, in review, determined ("no discards") now. */
    async function claimOf(ctx: Ctx): Promise<Ctx> {
      const cid = toClaimId(randomUUID());
      await driveClaimTo(ctx.client, ctx.pid, cid, ctx.mid, 'verifier_review');
      await seedNomineeDetermination(ctx.client, ctx.pid, cid);
      return { ...ctx, cid };
    }
    /** A yes to one person on `ctx`, with both accounts checked and the claimant recorded: ready for the vote. */
    async function agreed(ctx: Ctx): Promise<string> {
      const id = await record(ctx);
      await paper(ctx, id);
      await authorise(ctx, id);
      await check(ctx);
      await claimant(ctx, id);
      return id;
    }
    /**
     * The doubt is raised and found on claim A; B is determined BEFORE the entry is declared again, so only the person found stands there; A, determined
     * again after it, has the entry nobody has told apart. B then agrees to pay a person who proved succession.
     */
    async function twoClaims() {
      const b = await nobodyLeft({ found: false });
      const a = await claimOf(b);
      const f = await foundAndOver(a);
      await seedNomineeDeclaration(getTx().tx, b.pid, b.mid, { declaredAt: LATER }); // ⚠ before the yes: a new version moves the token too
      await seedNomineeDetermination(a.client, a.pid, a.cid);
      const unanswered = (await declaration(a)).standing[0]!;
      expect(unanswered.unansweredFindingIds).toEqual([f.findingId]);
      const id = await agreed(b);
      return { a, b, id, inv: f.investigationId, entry: unanswered.versionId as string };
    }
    /** The final vote on B: a second claim of the death shows a warning, so the vote gives a reason and a note. */
    const finalVote = (ctx: Ctx) =>
      voteOnFrozenClaim(ctx.client, {
        claimCaseId: ctx.cid, pariwarId: ctx.pid, outcome: 'approved', reasonCode: null, rationaleCiphertext: 'enc:v1:seen', warningReasonCode: 'warnings_reviewed',
        actorId: PA, actorDisplay: 'Pariwar Admin', actor: 'trustee',
      });
    const approvalText = async (ctx: Ctx) => {
      const [approval] = await eventsOf(ctx.client, ctx.cid, 'claim.state_trustee_approved');
      return beginAnswerNotice(ctx.client, { pariwarId: ctx.pid, claimCaseId: ctx.cid, answerEventVersion: approval!.version, jobId: 'job-1', now: new Date() });
    };
    const seen = async (ctx: Ctx) => {
      const db = bindScopedDb(ctx.client);
      const { status, successionClaimId, emptiedBy } = await declaration(ctx);
      return {
        status, successionClaimId, emptiedBy,
        state: await stateOf(ctx.client, ctx.cid),
        onFile: await readClaimantOnFile(db, ctx.pid, ctx.cid, toMemberId(ctx.mid)),
        successor: (await getAuthorisedSuccessor(db, ctx.pid, ctx.cid))?.successionClaimId,
        events: await eventsOf(ctx.client, ctx.cid),
      };
    };

    it.each([
      ['same_person', false, 'approved'], ['different_person', false, 'approved'], ['same_person', true, 'approved'], ['different_person', true, 'approved'],
      ['same_person', false, 'settled'], ['different_person', false, 'settled'],
    ] as const)('⭐ B approved for an authorised person, "%s" said on the refused A (a third claim open: %s; B is %s) ⇒ B stays exactly as it was, and its text goes', async (said, third, paid) => {
      const { a, b, id, inv, entry } = await twoClaims();
      await finalVote(b);
      expect(await commit(b)).toEqual([b.cid]);
      if (paid === 'settled') await emitClaim(b.client, b.pid, b.cid, b.mid, 'approved', 'settled', 'claim.settled', { deceased_member_id: b.mid });
      await refuse(a);
      if (third) await claimOf(a);
      const before = await seen(b);
      expect(before).toMatchObject({ status: 'succession', successionClaimId: id, successor: id, state: paid, onFile: { kind: 'claimant' } });
      const token = (await declaration(b)).token;
      expect((await answer(a, inv, entry, said)).movedBackClaimIds).toEqual([]);
      expect((await declaration(b)).token).not.toBe(token); // F13: the token DOES move — it is the yes that no longer hangs on it
      expect(await seen(b)).toEqual(before);
      expect(await approvalText(b)).toMatchObject({ kind: 'begun', recipient: { mobileCiphertext: 'enc:v1:+919800000001' } });
    });

    it('⭐ BEFORE payment nothing changes: the same answer ends the yes for good, though the contact record names that person', async () => {
      const { a, b, id, inv, entry } = await twoClaims();
      await refuse(a);
      expect(await seen(b)).toMatchObject({ status: 'succession', successionClaimId: id, state: 'verifier_approved', onFile: { kind: 'claimant' } });
      await answer(a, inv, entry, 'different_person');
      expect(await seen(b)).toMatchObject({ status: 'empty', successionClaimId: null, onFile: { kind: 'claimant_not_authorised' } });
      expect(await reasonOf(authorise(b, id))).toBe('authorisation_void');
    });

    it('⛔ committed while the record names an EARLIER yes than the one given now (`2026-12-31-754`): B waits until the record is put right', async () => {
      const { a, b, id, inv, entry } = await twoClaims();
      await finalVote(b);
      await refuse(a);
      await answer(a, inv, entry, 'different_person'); // ends the yes; does ⛔ take B back from the final vote
      const again = await record(b);
      await paper(b, again);
      await authorise(b, again);
      expect(await declaration(b)).toMatchObject({ status: 'succession', successionClaimId: again });
      expect(again).not.toBe(id);
      expect(await commit(b)).toEqual([]);
      expect(await stateOf(b.client, b.cid)).toBe('state_trustee_approved');
      await claimant(b, again); // the way out: the helpline records the person agreed to now
      expect(await commit(b)).toEqual([b.cid]);
    });

    it('⛔ committed for a NOMINEE while the record still names the relative (`2026-12-31-754`, the mirror case): it waits until the record is put right', async () => {
      const b = await nobodyLeft();
      await agreed(b);
      await vote(b);
      // A BACKSTOP: ⛔ writer can set a finding aside after the final vote (the approval waits for every review), so the row is written by hand.
      await b.client.query('RESET ROLE');
      await b.client.query(`SET LOCAL session_replication_role = 'replica'`);
      await b.client.query(
        `INSERT INTO claim_nominee_investigation_steps
           (step_id, investigation_id, claim_case_id, pariwar_id, deceased_member_id, nominee_version_id, nominee_root_version_id, step, actor_id, actor_display, acted_at, note_ciphertext)
         SELECT gen_random_uuid(), investigation_id, claim_case_id, pariwar_id, deceased_member_id, nominee_version_id, nominee_root_version_id, 'review_set_aside', $2, 'Trustee', now(), 'enc:v1:set-aside'
           FROM claim_nominee_investigation_steps WHERE claim_case_id = $1 AND step = 'raised'`,
        [b.cid, b.trustee],
      );
      await b.client.query(`SET LOCAL session_replication_role = 'origin'`);
      await enterAppScope(b.client, b.pid);
      expect(await declaration(b)).toMatchObject({ status: 'effective', successionClaimId: null });
      expect(await commit(b)).toEqual([]);
      expect(await stateOf(b.client, b.cid)).toBe('state_trustee_approved');
      await claimantIsTheSurvivor(b); // the way out: the helpline records the nominee
      expect(await commit(b)).toEqual([b.cid]);
    });

    it('⭐ a yes that had LAPSED before the claim was approved for a nominee stays lapsed when that nominee is found later', async () => {
      const b = await nobodyLeft();
      const first = (await b.client.query<{ i: string }>(`SELECT investigation_id::text AS i FROM claim_nominee_investigation_steps WHERE claim_case_id = $1 AND step = 'raised'`, [b.cid])).rows[0]!.i;
      const id = await agreed(b);
      // Another entry stands after all, and a District Admin says it is a different person: that nominee is paid, ⛔ the relative.
      await seedNomineeDeclaration(getTx().tx, b.pid, b.mid, { declaredAt: LATER });
      await seedNomineeDetermination(b.client, b.pid, b.cid);
      await answer(b, first, (await declaration(b)).standing[0]!.versionId, 'different_person');
      await check(b);
      await claimantIsTheSurvivor(b);
      await seedClaimContact(b.client, b.pid, b.cid); // the fixture's own record, topped up with the new entry's address
      await vote(b);
      expect(await commit(b)).toEqual([b.cid]);
      const { rows } = await b.client.query('SELECT status, voided_at FROM claim_succession_claims WHERE succession_claim_id = $1', [id]);
      expect(rows).toEqual([{ status: 'authorised', voided_at: null }]); // ⛔ nobody has stamped it: only the read can tell
      const a = await claimOf(b);
      const r = await raise(a);
      await found(a, r.investigationId);
      expect(await declaration(b)).toMatchObject({ status: 'empty', emptiedBy: 'disqualification', successionClaimId: null });
    });
  });
});

// Story 6.39c — the two reads and the erasure around a trustee's decision that need rows, ⛔ the decision writer: WHO the trustee asks and whether there is a number
// (DL10a, `readLapseClaimant`), and what an erasure leaves (AC11, as `twt_app`). Live DB, per-test ROLLBACK.

import { randomUUID } from 'node:crypto';

import { eq } from 'drizzle-orm';
import { describe, expect, it } from 'vitest';

import { readLapseClaimant } from '../../../src/claim/lapse-claimant-read.js';
import { CLAIM_LAPSE_EXCEPTION_FIELD_CLASS, createFakeKmsProvider } from '../../../src/encryption/index.js';
import { decryptTier1, parseEnvelope } from '../../../src/encryption/envelope.js';
import { claimId as toClaimId, memberId as toMemberId, pariwarId as toPariwarId } from '../../../src/ids/index.js';
import { ANONYMIZED_SENTINEL, anonymizeMember } from '../../../src/member/anonymize.js';
import * as schema from '../../../src/schema/index.js';
import { getTx, hasDatabase, setupLiveDb } from '../../../src/test-utils/integration-setup.js';
import { driveClaimTo, enterAppScope, seedAcceptedDeathCertificate, seedMembershipCheck, seedNomineeDeclaration, seedNomineeDetermination } from '../_helpers.js';
import { foundAndOver } from './_nominee-finding-fixtures.js';

const kms = createFakeKmsProvider({ kekBytes: new Uint8Array(32).fill(7), hmacKeyBytes: new Uint8Array(32).fill(9) });
const kekRef = { resourceName: 'fake:lapse-exception-kek' };

describe.skipIf(!hasDatabase)('Story 6.39c — the claimant, and the erasure', { timeout: 30000 }, () => {
  setupLiveDb();

  async function world(inPariwar?: ReturnType<typeof toPariwarId>) {
    const { client, tx } = getTx();
    const pid = inPariwar ?? toPariwarId(randomUUID());
    await enterAppScope(client, pid);
    const mid = randomUUID();
    await seedNomineeDeclaration(tx, pid, mid);
    const cid = toClaimId(randomUUID());
    await driveClaimTo(client, pid, cid, mid, 'verifier_review');
    await seedNomineeDetermination(client, pid, cid);
    return { client, tx, pid, mid, cid };
  }
  type W = Awaited<ReturnType<typeof world>>;

  const contactOf = async (w: W) => (await w.tx.select().from(schema.claimContacts).where(eq(schema.claimContacts.claimCaseId, w.cid)))[0];
  const read = (w: W, nomineeCallsCleared = true) => readLapseClaimant(w.tx, w.pid, w.cid, { nomineeCallsCleared });
  /** The claim's contact record, rewritten: the claimant is a nominee version, or a person of their own. */
  async function claimant(w: W, who: { nominee: string } | { name: string; mobile: string }) {
    await w.client.query('RESET ROLE');
    await w.client.query('DELETE FROM claim_contact_nominees WHERE claim_case_id = $1', [w.cid]);
    await w.client.query('DELETE FROM claim_contacts WHERE claim_case_id = $1', [w.cid]);
    const consent = await w.client.query<{ consent_id: string }>(
      `INSERT INTO consent_records (subject_id, pariwar_id, consent_type, consent_artifact_ref, granted_via_actor, consent_payload)
       VALUES ($1, $2, 'claim_contact_agreement', $3, 'member_self', '{"checkboxTextShown":"fixture","locale":"en"}'::jsonb) RETURNING consent_id`,
      [w.mid, w.pid, w.cid],
    );
    const own = 'name' in who;
    await w.client.query(
      `INSERT INTO claim_contacts (claim_case_id, pariwar_id, deceased_member_id, claimant_nominee_version_id, claimant_name_ciphertext, claimant_mobile_ciphertext,
         claimant_address_ciphertext, agreement_consent_id, recorded_by_actor, recorded_via)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'fixture', 'member_app')`,
      [w.cid, w.pid, w.mid, own ? null : who.nominee, own ? who.name : null, own ? who.mobile : null, own ? 'enc:v1:address' : null, consent.rows[0]!.consent_id],
    );
    await enterAppScope(w.client, w.pid);
    return consent.rows[0]!.consent_id;
  }
  const firstVersion = async (w: W) =>
    (await w.client.query<{ v: string; n: string; m: string }>(
      `SELECT version_id AS v, name_ciphertext AS n, mobile_ciphertext AS m FROM member_nominee_versions WHERE member_id = $1 ORDER BY rank, version_no LIMIT 1`,
      [w.mid],
    )).rows[0]!;

  it('a claimant of their own: their name and number, whatever Row 34 says; ⛔ the address', async () => {
    const w = await world();
    await claimant(w, { name: 'enc:v1:own-name', mobile: 'enc:v1:own-mobile' });
    for (const cleared of [true, false]) {
      expect(await read(w, cleared)).toEqual({
        name: { ciphertext: 'enc:v1:own-name', source: 'claim_contact' },
        number: 'available',
        mobile: { ciphertext: 'enc:v1:own-mobile', source: 'claim_contact' },
      });
    }
  });

  it('⭐ a claimant who is a nominee: the name always; the number only once nominee calls are cleared (Row 34)', async () => {
    const w = await world();
    const v = await firstVersion(w);
    await claimant(w, { nominee: v.v });
    expect(await read(w, false)).toEqual({ name: { ciphertext: v.n, source: 'member_nominee' }, number: 'nominee_not_cleared', mobile: null });
    expect(await read(w, true)).toEqual({ name: { ciphertext: v.n, source: 'member_nominee' }, number: 'available', mobile: { ciphertext: v.m, source: 'member_nominee' } });
  });

  it('⛔ a number when the agreement was withdrawn, or nobody was recorded', async () => {
    const w = await world();
    const consentId = await claimant(w, { name: 'enc:v1:own-name', mobile: 'enc:v1:own-mobile' });
    await w.client.query('RESET ROLE');
    await w.client.query('UPDATE consent_records SET revoked_at = now() WHERE consent_id = $1', [consentId]);
    await enterAppScope(w.client, w.pid);
    expect(await read(w)).toMatchObject({ name: { ciphertext: 'enc:v1:own-name' }, number: 'agreement_not_live', mobile: null });
    const other = await world();
    await other.client.query('RESET ROLE');
    await other.client.query('DELETE FROM claim_contact_nominees WHERE claim_case_id = $1', [other.cid]);
    await other.client.query('DELETE FROM claim_contacts WHERE claim_case_id = $1', [other.cid]);
    await enterAppScope(other.client, other.pid);
    expect(await contactOf(other)).toBeUndefined();
    expect(await read(other)).toEqual({ name: null, number: 'no_record', mobile: null });
  });

  it('⭐ ⛔ the number of a nominee found to have taken part in a fraud (Story 6.22c, AC8)', async () => {
    const w = await world();
    await claimant(w, { nominee: (await firstVersion(w)).v });
    await foundAndOver({ client: w.client, cid: w.cid, pid: w.pid });
    expect(await read(w)).toMatchObject({ number: 'nominee_withheld', mobile: null });
  });

  it('⭐ AC11 — an erasure, as twt_app: the words → sentinel, the code → `erased`, a NULL stays NULL; the decision, its date and who made it stay; another member’s row is ⛔ touched', async () => {
    const seed = async (inPariwar?: ReturnType<typeof toPariwarId>) => {
      const w = await world(inPariwar);
      const checkId = await seedMembershipCheck(w.tx, {
        pariwarId: w.pid, claimCaseId: w.cid, deceasedMemberId: w.mid, reviewId: await seedAcceptedDeathCertificate(w.client, { pariwarId: w.pid, claimCaseId: w.cid }),
        lapseOutcome: 'lapsed_within_90_days', graceExpiredEventId: randomUUID(),
      });
      const row = { claimCaseId: w.cid, pariwarId: w.pid, deceasedMemberId: toMemberId(w.mid), membershipCheckId: checkId as never, notInvolvedConfirmed: true, decidedByActorId: randomUUID(), decidedByDisplay: 'A Trustee', exceptionReasonsCiphertext: 'enc:v1:ZZ-reasons' };
      await w.tx.insert(schema.claimLapseExceptions).values([
        { ...row, exceptionId: randomUUID() as never, graceExpiredEventId: randomUUID() as never, decision: 'allowed', reasonCode: 'hospital_stay', exceptionProofCiphertext: 'enc:v1:ZZ-proof', familyContact: 'asked' },
        { ...row, exceptionId: randomUUID() as never, graceExpiredEventId: randomUUID() as never, decision: 'refused', familyContact: 'could_not_reach' },
      ]);
      return w;
    };
    const rows = (w: W) => w.tx.select().from(schema.claimLapseExceptions).where(eq(schema.claimLapseExceptions.claimCaseId, w.cid)).orderBy(schema.claimLapseExceptions.decision);
    const other = await seed();
    // The SAME Pariwar: in another, row-level security alone would hide the row and the member filter would never be tested.
    const w = await seed(other.pid);
    const before = await rows(w);
    await anonymizeMember(w.tx, { kms, kekRef }, { memberId: toMemberId(w.mid), pariwarId: w.pid });
    const after = await rows(w);
    const open = async (c: string) => Buffer.from(await decryptTier1(parseEnvelope(c), { pariwarId: w.pid, fieldClass: CLAIM_LAPSE_EXCEPTION_FIELD_CLASS }, kms, kekRef)).toString('utf-8');
    const [allowed, refused] = after;
    expect([await open(allowed!.exceptionReasonsCiphertext), await open(allowed!.exceptionProofCiphertext!), allowed!.reasonCode]).toEqual([ANONYMIZED_SENTINEL, ANONYMIZED_SENTINEL, 'erased']);
    expect([await open(refused!.exceptionReasonsCiphertext), refused!.exceptionProofCiphertext, refused!.reasonCode]).toEqual([ANONYMIZED_SENTINEL, null, null]);
    const kept = (r: (typeof after)[number]) => ({ ...r, exceptionReasonsCiphertext: '', exceptionProofCiphertext: '', reasonCode: null });
    expect(after.map(kept)).toEqual(before.map(kept));
    await enterAppScope(other.client, other.pid);
    expect(JSON.stringify(await rows(other))).toContain('ZZ-reasons');
  });
});

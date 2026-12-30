// anonymizeMember unit tests — Story 3.12 (Task 6; AC1/AC4). DB-FREE.
//
// The reducer transitions (`withdrawn → anonymized`, identity no-ops from `anonymized` + non-withdrawn
// states) are ALREADY covered in state.test.ts:83-93 + withdrawal.test.ts:76-79 — NOT duplicated here.
// These tests exercise the `anonymizeMember` WRITE core itself: a mocked Drizzle `client` captures every
// `.update(table).set(obj)` call, and a REAL fake-KMS round-trip proves each NOT-NULL column got the
// anonymized sentinel while each nullable column got NULL. The load-bearing AC4 guard is asserted at the
// unit level: `mobile_blind_index` is NEVER written (only `mobile_ciphertext` is).

import { randomUUID } from 'node:crypto';

import { type SQL } from 'drizzle-orm';
import { PgDialect } from 'drizzle-orm/pg-core';
import { describe, expect, it } from 'vitest';

import type { Db } from '../../src/db.js';
import { createFakeKmsProvider } from '../../src/encryption/index.js';
import { decryptTier1, parseEnvelope } from '../../src/encryption/envelope.js';
import type { KmsKeyRef, KmsProvider } from '../../src/encryption/kms-provider.js';
import { ANONYMIZED_SENTINEL, anonymizeMember } from '../../src/member/anonymize.js';
import { memberId as toMemberId, pariwarId as toPariwarId } from '../../src/ids/index.js';
import {
  dataExportDeliveryGrants,
  marketplaceLeadHandoffs,
  marketplacePartnerFormVisits,
  memberAuthOtps,
  dataExports,
  memberAddresses,
  memberDataRightsCorrections,
  memberIdentities,
  memberKycProfiles,
  memberMedicalDisclosures,
  memberModerationActions,
  memberModerationGrounds,
  memberModerationAppeals,
  memberNominees,
  memberNomineeVersions,
  memberWithdrawals,
  nomineeCorrections,
  claimDeathCertificateReviews,
  claimFraudInvestigationSteps,
  claimNomineeInvestigationSteps,
  claimSuccessionClaims,
  claimSuccessionProofs,
  claimAppealPapers,
  claimAppealStatements,
  claimLapseExceptions,
  claimRefileConfirmations,
  fraudRegisterBanSteps,
  claimMembershipChecks,
  claimFeeBankDates,
  memberIdentityDocuments,
  memberIdentityValidations,
  claimWarningApprovals,
  claimGroundInspections,
  claimPeerMeshReplyAnswers,
  claimGroundInspectionDiscrepancyNotes,
  claimGroundInspectionAnswers,
  claims,
  memberKnownPeople,
  memberNomineeLinks,
  memorialReviewDecisions,
  memorialSubmissions,
  memorialWithdrawals,
  nomineeDeterminations,
  workplaceRequests,
  memberDesignations,
  memberInviteLinks,
  registrationDrafts,
  registrationDraftRefusals,
} from '../../src/schema/index.js';

// The fixed namespace the member mobile Tier-1 envelope keys on (login runs pre-scope). Duplicated by
// value from anonymize.ts / apps/api context.ts — see anonymize.ts header.
const MEMBER_IDENTITY_NAMESPACE = '00000000-0000-0000-0000-000000000001';

function fakeKms(): { kms: KmsProvider; kekRef: KmsKeyRef } {
  const kms = createFakeKmsProvider({
    kekBytes: new Uint8Array(32).fill(7),
    hmacKeyBytes: new Uint8Array(32).fill(9),
  });
  return { kms, kekRef: { resourceName: 'fake:rtbf-unit-test-kek' } };
}

interface Captured {
  table: unknown;
  set: Record<string, unknown>;
  /** The `.where(cond)` argument (Story 6.26a — the inspection scrub's filter is asserted in SQL). */
  where?: unknown;
  /** The `.from(source)` argument, when the statement joins one (Story 6.36b review round 2, P6). */
  from?: unknown;
}

/** A mock Drizzle client that records every `update(table).set(obj).where(cond)` chain (DB-free) — and (Story 12.5b, QE8) every
 *  `delete(table).where(cond)` the same way (`set` = {}), so the statement and table counts see the visit record's DELETE.
 *  ⭐ Story 6.26a (GI13): it also answers the ONE read the anonymizer makes — the deceased's claim ids
 *  (`select(...).from(claims).where(...)`) — with `claimIds`, so the inspection scrub runs. */
function mockClient(
  captured: Captured[],
  claimIds: readonly string[] = [randomUUID()],
  // ⭐ Story 11b.4 (MA15): the SECOND read — the family memorial's versions about the member (+ their photo keys).
  memorials: readonly { submissionId: string; photoObjectKey: string | null }[] = [
    { submissionId: randomUUID(), photoObjectKey: 'memorial/photo-1.jpg' },
  ],
  // ⭐ Story 3.16 (code review R18 (d)): the HELD identity photos the exit-mark reads — none by default (every older leg), real rows
  // for the leg that proves their keys come back; `lockModes` records every `.for(mode)` the read took.
  heldPhotos: readonly { documentId: string; kind: string; storageObjectKeyCiphertext: string | null }[] = [],
  lockModes: string[] = [],
): Db {
  return {
    select() {
      return {
        from(table: unknown) {
          if (table === memorialSubmissions) return { where: () => Promise.resolve(memorials) };
          // Story 3.16 (DL7 (c)) — the held identity photos' keys are read before they are marked `erased`, under a row lock
          // (`.for('update')`, code review R18) — the callers' advisory locks are the first line, this the second.
          if (table === memberIdentityDocuments) {
            return {
              where: () => ({
                for: (mode: string) => {
                  lockModes.push(mode);
                  return Promise.resolve(heldPhotos);
                },
              }),
            };
          }
          // Story 6.22c (AC12) — the succession papers' storage keys are read before they are scrubbed; the caller deletes the objects.
          if (table === claimSuccessionProofs) return { where: () => Promise.resolve([{ key: 'enc:v1:proof-key' }]) };
          // Story 6.43 (AC15) — the papers a family sent with a review: one never darkened, one whose first file still waits to be deleted.
          if (table === claimAppealPapers) return { where: () => Promise.resolve([{ key: 'enc:v1:paper', originalKey: null }, { key: 'enc:v1:dark', originalKey: 'enc:v1:first' }]) };
          // Story 13.9 (AC14) — the person's number index, then the drafts on it.
          if (table === memberIdentities) return { where: () => Promise.resolve([{ index: 'their-number-index' }]) };
          if (table === registrationDrafts) return { where: () => Promise.resolve([{ draftId: randomUUID() }]) };
          if (table !== claims) throw new Error('anonymizeMember: unexpected read');
          return { where: () => Promise.resolve(claimIds.map((claimCaseId) => ({ claimCaseId }))) };
        },
      };
    },
    delete(table: unknown) {
      return {
        where(cond: unknown) {
          captured.push({ table, set: {}, where: cond });
          // Story 13.9 — the one remover of drafts asks which rows went.
          return Object.assign(Promise.resolve(), { returning: () => Promise.resolve([]) });
        },
      };
    },
    update(table: unknown) {
      return {
        set(obj: Record<string, unknown>) {
          const entry: Captured = { table, set: obj };
          captured.push(entry);
          const chain = {
            // Story 6.36b review round 2 (P6): the people-who-know-me erasure joins ONE instant (`… FROM (SELECT
            // clock_timestamp())`) before its WHERE — still ONE statement.
            from: (source: unknown) => {
              entry.from = source;
              return chain;
            },
            where: (cond: unknown) => {
              entry.where = cond;
              return Promise.resolve();
            },
          };
          return chain;
        },
      };
    },
  } as unknown as Db;
}

describe('anonymizeMember — field-level PII overwrite (DB-free)', () => {
  const { kms, kekRef } = fakeKms();

  it('⭐ Story 6.22c (AC12): a succession person and their papers — every Tier-1 column → sentinel, a NULL note stays NULL, the keys are RETURNED', async () => {
    const captured: Captured[] = [];
    const result = await anonymizeMember(mockClient(captured), { kms, kekRef }, { memberId: toMemberId(randomUUID()), pariwarId: toPariwarId(randomUUID()) });
    expect(result.successionProofKeyCiphertexts).toEqual(['enc:v1:proof-key']);
    const set = (t: unknown) => Object.keys(captured.find((c) => c.table === t)!.set).sort();
    expect(set(claimSuccessionClaims)).toEqual(
      ['addressCiphertext', 'decisionNoteCiphertext', 'mobileCiphertext', 'nameCiphertext', 'noteCiphertext', 'toldMissingCiphertext', 'withdrawalNoteCiphertext', 'yieldNoteCiphertext'].sort(),
    );
    expect(set(claimSuccessionProofs)).toEqual(['objectKeyCiphertext']);
    expect(set(claimNomineeInvestigationSteps)).toEqual(['noteCiphertext', 'toldReasonCiphertext']);
  });

  it('⭐ Story 6.43 (AC15): what a family wrote and sent with a review — the text and both storage keys → sentinel; EVERY key still held is RETURNED, a first file waiting to be deleted too', async () => {
    const captured: Captured[] = [];
    const pariwar = toPariwarId(randomUUID());
    const result = await anonymizeMember(mockClient(captured), { kms, kekRef }, { memberId: toMemberId(randomUUID()), pariwarId: pariwar });
    expect(result.appealPaperKeyCiphertexts).toEqual(['enc:v1:paper', 'enc:v1:dark', 'enc:v1:first']);
    const [texts, papers] = [claimAppealStatements, claimAppealPapers].map((t) => captured.find((c) => c.table === t)!.set as Record<string, unknown>);
    expect(Object.keys(texts!)).toEqual(['familyWordsCiphertext']);
    expect(Object.keys(papers!).sort()).toEqual(['objectKeyCiphertext', 'originalKeyCiphertext']);
    for (const value of [texts!.familyWordsCiphertext, papers!.objectKeyCiphertext]) {
      const bytes = await decryptTier1(parseEnvelope(value as string), { pariwarId: pariwar, fieldClass: 'claim_appeal_family' }, kms, kekRef);
      expect(Buffer.from(bytes).toString('utf-8')).toBe(ANONYMIZED_SENTINEL);
    }
    // ⛔ A key invented where none waits (0273's CHECK refuses one).
    expect(new PgDialect().sqlToQuery(papers!.originalKeyCiphertext as SQL).sql).toMatch(/CASE WHEN "claim_appeal_papers"\."original_key_ciphertext" IS NULL THEN NULL ELSE/);
  });

  it('⭐ Story 6.39c (AC11): a trustee\'s decision — the reasons, the proof note and the reason CODE are scrubbed; the decision and who made it are not named', async () => {
    const captured: Captured[] = [];
    await anonymizeMember(mockClient(captured), { kms, kekRef }, { memberId: toMemberId(randomUUID()), pariwarId: toPariwarId(randomUUID()) });
    expect(Object.keys(captured.find((c) => c.table === claimLapseExceptions)!.set).sort()).toEqual(['exceptionProofCiphertext', 'exceptionReasonsCiphertext', 'reasonCode']);
  });

  it('⭐ Story 13.9 (AC14): the draft and the refusal’s record on their number are DELETED, not scrubbed', async () => {
    const captured: Captured[] = [];
    await anonymizeMember(mockClient(captured), { kms, kekRef }, { memberId: toMemberId(randomUUID()), pariwarId: toPariwarId(randomUUID()) });
    for (const table of [registrationDrafts, registrationDraftRefusals]) {
      expect(captured.filter((c) => c.table === table).map((c) => c.set)).toEqual([{}]);
    }
    const refusals = new PgDialect().sqlToQuery(captured.find((c) => c.table === registrationDraftRefusals)!.where as SQL);
    expect(refusals.params).toContain('their-number-index');
  });

  /** Decrypt a captured sentinel envelope with its field-class context → plaintext. */
  async function dec(serialized: unknown, pariwarId: string, fieldClass: string): Promise<string> {
    const ct = parseEnvelope(serialized as string);
    const bytes = await decryptTier1(ct, { pariwarId, fieldClass }, kms, kekRef);
    return Buffer.from(bytes).toString('utf-8');
  }

  async function run(
    claimIds?: readonly string[],
    memorials?: readonly { submissionId: string; photoObjectKey: string | null }[],
  ): Promise<{ captured: Captured[]; pariwar: string; memorialPhotoKeys: string[] }> {
    const captured: Captured[] = [];
    const memberId = toMemberId(randomUUID());
    const pariwar = randomUUID();
    const { memorialPhotoKeys } = await anonymizeMember(mockClient(captured, claimIds, memorials), { kms, kekRef }, {
      memberId,
      pariwarId: toPariwarId(pariwar),
    });
    return { captured, pariwar, memorialPhotoKeys };
  }

  function setFor(captured: Captured[], table: unknown): Record<string, unknown> {
    const found = captured.find((c) => c.table === table);
    if (!found) throw new Error('no update captured for table');
    return found.set;
  }

  // ⭐ Story 6.32 (AC9): the title corrected — it named twenty-six / twenty-nine while the pins below said 27 / 30 (now 28 / 31).
  it('updates exactly the TWENTY-EIGHT member tables (thirty-one statements), once each except the three documented doubles', async () => {
    // Seven since Story 10.10's review pass added `member_moderation_actions`; EIGHT since Story
    // 10.20 added `member_moderation_grounds`. This count is the completeness check for the RTBF
    // surface — a new Tier-1 column landing in a table absent from this list is exactly how the
    // moderation rationale came to survive an erasure request in the first place.
    //
    // ⚠ REWRITTEN by Story 10.21 (AC11): NINE tables, TEN statements. `data_exports` joined the surface
    // — its `artifact_ciphertext` is `piiColumn(1, 'data_export')`, i.e. the member's WHOLE assembled
    // dossier as one Tier-1 envelope — and it takes TWO statements, deliberately:
    //   1. an unconditional NULL of `artifact_ciphertext` on every row of the member; and
    //   2. a status flip to `expired` restricted to `pending`/`ready` rows ONLY.
    // ⛔ The two are NOT collapsible. (2) is scoped and (1) is not, because the `consumed` STATUS is
    // deliberately left untouched by RULING (`2026-08-14-109` cl.6) while its ciphertext is still zeroed. And the
    // `pending` flip is the load-bearing guard that stops an in-flight DATA_EXPORT_BUILD resurrecting
    // the dossier after the erasure commits.
    // ⛔ This assertion was NOT named as collateral by the story spec; it was found by running the
    // suite. It is REWRITTEN to the new truth, never weakened — the count is the completeness check.
    //
    // ⭐ MOVED UPWARD AGAIN by the Story 10.21 ROUND-2 REVIEW: TWELVE tables, FOURTEEN statements.
    // The two added statements are the REVOCATION half — `data_export_delivery_grants` is updated a
    // SECOND time (status `pending` → `expired`) and `member_auth_otps` is burned on the delivery pool.
    // ⛔ Scrubbing the attestation is not revoking the grant: without these, an erasure left a live
    // grant and a live OTP in the member's hands, safe only by the INCIDENTAL 404 that `redeemDelivery`
    // returns on a null artifact.
    // ⚠ Story 10.21 AC-R1/AC-R2 had already moved it to ELEVEN tables / TWELVE statements:
    // `data_export_delivery_grants` (the staff ATTESTATION) and `member_data_rights_corrections` (the
    // member's requested change + the staff action taken) both carry Tier-1 columns, so both MUST be
    // scrubbed. ⚠ This assertion is the mechanism that forced them in: adding the columns without the
    // scrub failed HERE, which is precisely what it exists to do. ⛔ Whoever adds the next Tier-1
    // column raises this number in the same commit — a Tier-1 column outside `anonymizeMember` is how
    // the 10.10 moderation rationale survived an erasure request.
    //
    // ⭐ MOVED AGAIN by Story 10.22 (AC9): THIRTEEN tables, SIXTEEN statements.
    // `member_moderation_appeals` (Niyamavali §8.8) carries TWO Tier-1 columns — the member's own
    // GROUNDS of appeal and the adjudicator's REASONED OUTCOME — and it takes TWO statements, for a
    // reason that is not cosmetic:
    //   1. `grounds_ciphertext` is NOT NULL, so it is scrubbed unconditionally; and
    //   2. `reasoned_outcome_ciphertext` is NULLABLE and is scrubbed ONLY WHERE NON-NULL, because
    //      migration 0107's `member_moderation_appeals_decision_coherence_check` requires every
    //      decision field to be NULL while `status = 'open'`. An unconditional scrub would write a
    //      sentinel into an OPEN appeal and make every erasure of a member with a pending appeal FAIL.
    // ⛔ The two are therefore NOT collapsible into one statement.
    // ⚠ This assertion did its job again: the appeal columns were added, this count failed, and the
    // scrub followed. That is what it is for.
    //
    // ⭐ MOVED AGAIN by Story 6.20 (D11, AC9, invariant 7): SIXTEEN tables, NINETEEN statements. The
    // nominee declaration HISTORY adds THREE PII-bearing tables and each takes ONE statement:
    // `member_nominee_versions` (every DECLARED version — a tombstone holds nothing and its coherence
    // CHECK forbids a name), `nominee_determinations` (the certificate date + note, keyed on the
    // DECEASED member) and `nominee_corrections` (the proposed nominee + every note; a step note is
    // replaced only where present, in the same statement, because the step-coherence CHECK requires an
    // undecided step's note to stay NULL). ⛔ Raised, never weakened — the versions alone would have
    // left the determination's date of death and the correction's proposed person behind.
    //
    // ⭐ MOVED AGAIN by Story 6.21a (D11): SEVENTEEN tables, TWENTY statements. `claim_death_certificate_reviews`
    // holds the District Admin's accepted DATE OF DEATH and NOTE (Tier-1, keyed on the DECEASED member) and
    // takes ONE statement — the date replaced only where present, because a REJECTED review's date must stay
    // NULL (the verdict-coherence CHECK). ⛔ The uploads table has no PII column and needs none, and the
    // CERTIFICATES are ⛔ not erased — by ruling (`2026-09-25-243`, option C; counsel's basis owed before
    // go-live). Raised, never weakened.
    //
    // ⭐ MOVED AGAIN by Story 6.23a (NW13, Trap 14): EIGHTEEN tables, TWENTY-ONE statements. `claim_warning_approvals`
    // holds a late-warning reason's NOTE (Tier-1, keyed on the DECEASED member) and takes ONE statement — the note
    // replaced only where present (0143's step ⇔ note CHECK keeps every other row's NULL).
    //
    // ⭐ MOVED AGAIN by Story 6.26a (GI13, AC11): NINETEEN tables, TWENTY-TWO statements. `claim_ground_inspections`
    // holds the inspector's record of the DATE and TIME of death (Tier-1) and its blind index, on the DECEASED
    // member's claims (read first — the table has ⛔ no `deceased_member_id`), and takes ONE statement, restricted to
    // rows whose date is present (a pre-6.26 completed row fails 0147's NOT VALID CHECK on any rewrite).
    //
    // ⭐ MOVED AGAIN by Story 6.27a (PM17, AC8): TWENTY tables, TWENTY-THREE statements. `claim_peer_mesh_reply_answers`
    // holds the neighbours' SENSITIVE answers about the death (the date, the cause, the illness — Tier-1) and the date's
    // three keyed indexes, on the DECEASED member's claims (the claim ids read once for the inspection scrub above), and
    // takes ONE statement, restricted to rows WITH a ciphertext (a non-sensitive row keeps its codes). The replies table
    // holds ⛔ PII. Raised, never weakened.
    //
    // ⭐ MOVED AGAIN by Story 6.27d (PM17 d's half, AC8): TWENTY-ONE tables, TWENTY-FOUR statements.
    // `claim_ground_inspection_discrepancy_notes` holds the inspector's re-ask notes — the family's re-told account of the
    // death (Tier-1, `ground_inspection`) — on the DECEASED member's claims, ONE statement inside the same block. The
    // showings table holds ⛔ PII (keys and a time). Raised, never weakened.
    //
    // ⭐ MOVED AGAIN by Story 6.36a (AC9): TWENTY-TWO tables, TWENTY-FIVE statements. `workplace_requests` holds the
    // member's TYPED workplace name and place (*"my workplace isn't listed"* — member-authored free text, plaintext) and
    // takes ONE statement: the text → NULL in every state, an open request → `closed`, together (0161's guard's erasure
    // arm). The postings are kept (non-PII Tier 3). Raised, never weakened.
    //
    // ⭐ MOVED AGAIN by Story 6.36b (SW17, AC12): TWENTY-THREE tables, TWENTY-SIX statements (with 6.36a's). `member_known_people` holds ⛔
    // PII (member ids, states, dates) but its LIVE links must END on either member's erasure (`erased`, ⛔ deleted — the
    // history is kept, the ids opaque), so 6.36 never asks an erased person and a namer's row vanishes. ONE statement: a
    // stale `asked` row is recorded `lapsed` (dated `asked_at + 30 days`), every other live row `erased`.
    //
    // ⭐ MOVED AGAIN by Story 6.36e (NE10, AC8): TWENTY-FOUR tables, TWENTY-SEVEN statements. `member_nominee_links` holds ⛔
    // PII (member ids, answers, dates) but every LIVE mark where the member is the declarer OR the nominee must become
    // `erased` (⛔ deleted), so ⛔ marked member is ever left out of the five on an erased person's account. ONE statement.
    // ⭐ MOVED AGAIN by Story 11b.4 (MA15, Trap 10): TWENTY-SEVEN tables, THIRTY statements (with 6.36e's). The family memorial ABOUT
    // the member — `memorial_submissions` (the family's words + the photo's alt text, Tier-1), `memorial_review_decisions`
    // and `memorial_withdrawals` (the reviewer's internal notes, Tier-1) — keyed on `deceased_member_id`, ONE statement
    // each, read FIRST and run whatever the member's claims (⛔ inside the has-claims block). Raised, never weakened.
    // ⭐ MOVED AGAIN by Story 6.32 (AC9): TWENTY-EIGHT tables, THIRTY-ONE statements. `claim_ground_inspection_answers` — the
    // FAMILY's cause and illness at the inspection (Tier-1) + their keyed code indexes — ONE statement inside the has-claims
    // block. The neighbours' new `value_code_indexes` rides THEIR existing statement (⛔ a new one).
    // ⭐ MOVED AGAIN by Story 6.22 (DL15): TWENTY-NINE tables, THIRTY-TWO statements. `claim_fraud_investigation_steps` — the
    // flag and finding notes about the reported member (Tier-1) — ONE statement keyed on `deceased_member_id`, run whatever
    // the member's claims (⛔ inside the has-claims block — the 6.21a reviews' shape).
    // ⭐ MOVED AGAIN by Story 6.39 (DL14): THIRTY tables, THIRTY-THREE statements. `claim_membership_checks` — the District
    // Admin's note on the membership check (Tier-1, OPTIONAL — scrubbed only where present) — ONE statement keyed on
    // `deceased_member_id`, run whatever the member's claims (⛔ inside the has-claims block — the 6.21a reviews' shape).
    const { captured } = await run();
    // ⭐ MOVED AGAIN by Story 12.5 (QE16): THIRTY-ONE tables, THIRTY-FOUR statements. `marketplace_lead_handoffs` — the sealed lead
    // fields → NULL, a `due` row cancelled — ONE statement, keyed on the member (⛔ claim-scoped).
    // ⭐ MOVED AGAIN by Story 12.5b (QE8): THIRTY-TWO tables, THIRTY-FIVE statements. `marketplace_partner_form_visits` — the 90-day
    // record that the member opened a partner's page — ONE DELETE (the file's first), keyed on the member (⛔ claim-scoped).
    // ⭐ MOVED AGAIN by Story 3.13 (DL14): THIRTY-THREE tables, THIRTY-SIX statements. `member_identity_validations` — the staff
    // note on an identity check in life (Tier-1, scrubbed only where present) — ONE statement keyed on the member (⛔ claim-scoped).
    // ⭐ MOVED AGAIN by Story 6.39a (AC11): THIRTY-FOUR tables, THIRTY-SEVEN statements. `claim_fee_bank_dates` — the finance
    // officer's note on a bank-date record (Tier-1, REQUIRED — every row) — ONE statement keyed on `deceased_member_id`, run
    // whatever the member's claims (⛔ inside the has-claims block — the 6.39 shape).
    // ⭐ MOVED AGAIN by Story 6.22d (AC1): THIRTY-SIX tables, THIRTY-NINE statements. `fraud_register_ban_steps` — the ban
    // steps' reasons (Tier-1) — ONE statement keyed on the ban's ORIGIN subject (`fraud_register_bans.subject_member_id`).
    // ⭐ MOVED AGAIN by Story 3.20 (AC9; DL5 A): THIRTY-SEVEN tables, FORTY statements — `member_designations`' typed text → NULL.
    // ⭐ MOVED AGAIN by Story 6.22f (H3, AC10): THIRTY-EIGHT tables, FORTY-ONE statements. `claim_refile_confirmations` — the note on letting a
    // new claim through (Tier-1) — ONE statement keyed on `deceased_member_id` (⛔ inside the has-claims block).
    // ⭐ MOVED AGAIN by Story 13.7 (AC9; QE9 A): THIRTY-NINE tables, FORTY-TWO statements — the member's invite-link code → NULL.
    // ⭐ MOVED AGAIN by Story 6.22c (AC12): FORTY-TWO tables, FORTY-FIVE statements. `claim_nominee_investigation_steps` (every step's note and the
    // reason read out), `claim_succession_claims` (a NON-member's name, mobile, address and every note) and `claim_succession_proofs` (each
    // paper's storage key) — ONE statement each, keyed on `deceased_member_id` (⛔ inside the has-claims block).
    // ⭐ MOVED AGAIN by Story 6.39c (AC11): FORTY-THREE tables, FORTY-SIX statements. `claim_lapse_exceptions` — the trustee's reasons, the proof note and the reason
    // code (a fact about a person's health) — ONE statement keyed on `deceased_member_id` (⛔ inside the has-claims block).
    expect(captured).toHaveLength(50); // Story 6.43 (AC15) — 48 → 50: what a family wrote and sent with a review (two scrubs); Story 13.9 (AC14) — 46 → 48: `registration_drafts` and `registration_draft_refusals` (two DELETEs); Story 6.39c (AC11) — 45 → 46: a trustee's decision about a lapse; Story 6.22c (AC12) — 42 → 45: a nominee's investigation, the people who prove succession, their papers; Story 13.7 — 41 → 42: `member_invite_links`; Story 6.22f (H3) — 40 → 41: the re-file confirmations' notes; Story 3.20 — 39 → 40: `member_designations`; Story 6.22d (AC1) — 38 → 39: the ban steps' reasons; Story 3.16 (DL7 (c)) — 37 → 38: the identity photos marked `erased`
    const tables = captured.map((c) => c.table);
    for (const t of [
      memberIdentities,
      memberKycProfiles,
      memberAddresses,
      memberNominees,
      memberMedicalDisclosures,
      memberWithdrawals,
      memberModerationActions,
      memberModerationGrounds,
      dataExports,
      dataExportDeliveryGrants,
      memberDataRightsCorrections,
      memberModerationAppeals,
      memberAuthOtps,
      memberNomineeVersions,
      nomineeDeterminations,
      nomineeCorrections,
      claimDeathCertificateReviews,
      claimFraudInvestigationSteps, // Story 6.22 (DL15)
      claimNomineeInvestigationSteps, // Story 6.22c (AC12)
      claimSuccessionClaims, // Story 6.22c (AC12)
      claimSuccessionProofs, // Story 6.22c (AC12)
      claimAppealStatements, // Story 6.43 (AC15)
      claimAppealPapers, // Story 6.43 (AC15)
      fraudRegisterBanSteps, // Story 6.22d (AC1)
      claimRefileConfirmations, // Story 6.22f (H3)
      claimMembershipChecks, // Story 6.39 (DL14)
      claimLapseExceptions, // Story 6.39c (AC11)
      claimFeeBankDates, // Story 6.39a (AC11)
      memberIdentityValidations, // Story 3.13 (DL14)
      claimWarningApprovals,
      claimGroundInspections,
      claimPeerMeshReplyAnswers,
      claimGroundInspectionDiscrepancyNotes,
      claimGroundInspectionAnswers,
      workplaceRequests,
      memberDesignations, // Story 3.20 (DL5 A)
      memberInviteLinks, // Story 13.7 (QE9 A)
      memberKnownPeople,
      memberNomineeLinks,
      memorialSubmissions,
      memorialReviewDecisions,
      memorialWithdrawals,
      marketplaceLeadHandoffs,
      marketplacePartnerFormVisits, // Story 12.5b (QE8)
    ]) {
      expect(tables).toContain(t);
    }
    // Exactly one statement per table, EXCEPT the THREE that take a documented second:
    //   · `data_exports`     — zero the artifact, then flip `pending` → `expired` (the build guard);
    //   · `…delivery_grants` — scrub the attestation, then revoke the live grant;
    //   · `…moderation_appeals` — scrub the NOT NULL grounds, then the NULLABLE reasoned outcome
    //     WHERE NON-NULL (an unconditional scrub trips 0107's decision-coherence CHECK on an open
    //     appeal, failing the erasure of any member with a pending §8.8 appeal).
    expect(tables.filter((t) => t === dataExports)).toHaveLength(2);
    expect(tables.filter((t) => t === dataExportDeliveryGrants)).toHaveLength(2);
    expect(tables.filter((t) => t === memberModerationAppeals)).toHaveLength(2);
    expect(new Set(tables).size).toBe(47); // Story 6.43 (AC15) — 45 → 47: `claim_appeal_statements`, `claim_appeal_papers`; Story 13.9 (AC14) — 43 → 45: `registration_drafts`, `registration_draft_refusals`; Story 6.39c (AC11) — 42 → 43: `claim_lapse_exceptions`; Story 6.22c (AC12) — 39 → 42: `claim_nominee_investigation_steps`, `claim_succession_claims`, `claim_succession_proofs`; Story 13.7 — 38 → 39: `member_invite_links`; Story 6.22f (H3) — 37 → 38: `claim_refile_confirmations`; Story 3.20 — 36 → 37: `member_designations`; Story 6.22d (AC1) — 35 → 36: `fraud_register_ban_steps`; Story 3.16 (DL7 (c)) — 34 → 35: `member_identity_documents`; Story 6.39a (AC11) — 33 → 34: `claim_fee_bank_dates`; Story 3.13 (DL14) — 32 → 33: `member_identity_validations`; Story 12.5b (QE8) — 31 → 32: `marketplace_partner_form_visits` (a DELETE); Story 12.5 (QE16) — 30 → 31: `marketplace_lead_handoffs`; Story 6.39 (DL14) — 29 → 30: `claim_membership_checks`; Story 6.22 (DL15) — 28 → 29: `claim_fraud_investigation_steps`; Story 6.32 (AC9) — 27 → 28: `claim_ground_inspection_answers`; Story 11b.4 (MA15) — 24 → 27: the three memorial tables; Story 6.36e (NE10) — 23 → 24: `member_nominee_links`; Story 6.36b (SW17) — 22 → 23: `member_known_people`; Story 6.36a (AC9) — 21 → 22: `workplace_requests`; Story 6.27d (PM17 d) — 20 → 21: `claim_ground_inspection_discrepancy_notes`; Story 6.27a (PM17) — 19 → 20: `claim_peer_mesh_reply_answers`
  });

  it('⭐ Story 6.26a (GI13): the inspection\'s date and time of death → sentinel, the date\'s blind index → NULL', async () => {
    const { captured, pariwar } = await run();
    const set = setFor(captured, claimGroundInspections);
    expect(await dec(set.deathDateCiphertext, pariwar, 'ground_inspection')).toBe(ANONYMIZED_SENTINEL);
    // The time is optional ⇒ a CASE (replaced only where present), ⛔ never an unconditional write.
    expect(typeof set.deathTimeCiphertext).toBe('object');
    expect(set.deathDateIndex).toBeNull();
    // ⛔ The non-PII record (verdict, compared upload, source) is kept.
    expect(set).not.toHaveProperty('originalCertificateVerdict');
    expect(set).not.toHaveProperty('comparedCertificateUploadId');
    expect(set).not.toHaveProperty('deathDateSource');
  });

  it('⭐⭐ Story 6.26a (AC11): the inspection scrub touches ONLY rows whose date ciphertext is present — a `WHERE`, ⛔ not merely a CASE', async () => {
    // A pre-6.26 completed row (⛔ no FQ11 record, ⛔ never backfilled) FAILS 0147's NOT VALID CHECK, and Postgres re-checks it
    // on EVERY row an UPDATE rewrites — so a scrub that touched it would abort the whole erasure with 23514.
    const claimIds = [randomUUID(), randomUUID()];
    const { captured } = await run(claimIds);
    const found = captured.find((c) => c.table === claimGroundInspections)!;
    const { sql: text, params } = new PgDialect().sqlToQuery(found.where as SQL);
    expect(text).toMatch(/"claim_ground_inspections"\."death_date_ciphertext" is not null/);
    expect(text).toMatch(/"claim_ground_inspections"\."claim_case_id" in \(/);
    for (const id of claimIds) expect(params).toContain(id);
  });

  it('⭐ Story 6.39 (DL14): the membership check\'s note → sentinel in ONE statement — ONLY the note, and only the member\'s rows', async () => {
    const { captured } = await run();
    const found = captured.filter((c) => c.table === claimMembershipChecks);
    expect(found).toHaveLength(1);
    // ⛔ Nothing but the note is written: the outcomes, the review and receipt named, the attribution and the
    // supersession stamp are governance history (and the column grant covers ⛔ anything else but the stamp).
    expect(Object.keys(found[0]!.set)).toEqual(['noteCiphertext']);
    expect(typeof found[0]!.set.noteCiphertext).toBe('string');
  });

  it('⭐ Story 6.22f (H3, AC10): a re-file confirmation\'s note → sentinel in ONE statement — ONLY the note', async () => {
    const { captured, pariwar } = await run();
    const found = captured.filter((c) => c.table === claimRefileConfirmations);
    expect(found).toHaveLength(1);
    expect(Object.keys(found[0]!.set)).toEqual(['noteCiphertext']);
    expect(await dec(found[0]!.set.noteCiphertext as string, pariwar, 'claim_refile_confirmation')).toBe(ANONYMIZED_SENTINEL);
  });

  it('⭐ Story 6.39a (AC11): the bank-date record\'s note → sentinel in ONE statement — ONLY the note (the bank date, the reason and the payment are kept)', async () => {
    const { captured, pariwar } = await run();
    const found = captured.filter((c) => c.table === claimFeeBankDates);
    expect(found).toHaveLength(1);
    expect(Object.keys(found[0]!.set)).toEqual(['noteCiphertext']);
    expect(await dec(found[0]!.set.noteCiphertext as string, pariwar, 'claim_fee_bank_date')).toBe(ANONYMIZED_SENTINEL);
  });

  it('⭐ Story 3.16 (DL7 (c)): the identity photos → marked `erased` in ONE statement, only the member\'s HELD rows, ⛔ a key or a byte rewritten', async () => {
    const { captured, pariwar } = await run();
    const found = captured.filter((c) => c.table === memberIdentityDocuments);
    expect(found).toHaveLength(1);
    expect(Object.keys(found[0]!.set).sort()).toEqual(['destroyedAt', 'destroyedByActorId', 'destroyedReason']);
    expect(found[0]!.set['destroyedReason']).toBe('erased');
    expect(found[0]!.set['destroyedByActorId']).toBeNull();
    const where = new PgDialect().sqlToQuery(found[0]!.where as SQL);
    expect(where.sql).toMatch(/"member_identity_documents"\."pariwar_id" = \$\d+ and "member_identity_documents"\."member_id" = \$\d+ and "member_identity_documents"\."destroyed_at" is null/i);
    expect(where.params).toContain(pariwar);
  });

  it('⭐ Story 3.16 (R18 (d)): the erased copies\' KEYS come back (one per held row), the read is ROW-LOCKED, and a held row with no key THROWS — ⛔ an empty key', async () => {
    const memberId = toMemberId(randomUUID());
    const pariwar = toPariwarId(randomUUID());
    const held = [
      { documentId: randomUUID(), kind: 'pan_card', storageObjectKeyCiphertext: 'envelope-pan' },
      { documentId: randomUUID(), kind: 'aadhaar_masked', storageObjectKeyCiphertext: 'envelope-aadhaar' },
    ];
    const captured: Captured[] = [];
    const lockModes: string[] = [];
    const out = await anonymizeMember(mockClient(captured, undefined, undefined, held, lockModes), { kms, kekRef }, { memberId, pariwarId: pariwar });
    expect(out.identityDocuments.map((c) => [c.documentId, c.kind, c.storageObjectKeyCiphertext])).toEqual(held.map((h) => [h.documentId, h.kind, h.storageObjectKeyCiphertext]));
    expect(lockModes).toEqual(['update']);
    // 0223's coherence CHECK keeps the key until the object is deleted, so a null here is a broken invariant — it THROWS where it is
    // made (it used to become '', which the erasure, the sweep and the replaced-object callers would then try to delete, every run).
    const broken = [{ documentId: randomUUID(), kind: 'selfie', storageObjectKeyCiphertext: null }];
    await expect(anonymizeMember(mockClient([], undefined, undefined, broken), { kms, kekRef }, { memberId, pariwarId: pariwar })).rejects.toThrow(/has no stored key/);
  });

  it('⭐ Story 3.13 (DL14): the identity check\'s note → sentinel in ONE statement — ONLY the note, where present, and only the member\'s rows', async () => {
    const { captured, pariwar } = await run();
    const found = captured.filter((c) => c.table === memberIdentityValidations);
    expect(found).toHaveLength(1);
    // ⛔ Nothing but the note: the outcome, the evidence / document kind, the reason (row 3-13a's) and the attribution are the record.
    expect(Object.keys(found[0]!.set)).toEqual(['noteCiphertext']);
    expect(await dec(found[0]!.set.noteCiphertext as string, pariwar, 'member_identity_validation')).toBe(ANONYMIZED_SENTINEL);
    const where = new PgDialect().sqlToQuery(found[0]!.where as SQL);
    expect(where.sql).toMatch(/"member_identity_validations"\."pariwar_id" = \$\d+ and "member_identity_validations"\."member_id" = \$\d+ and "member_identity_validations"\."note_ciphertext" is not null/i);
    expect(where.params).toContain(pariwar);
  });

  it('⭐ Story 12.5 (QE16): the lead handoffs in ONE statement — the fields NULL, a `due` row cancelled, and a WHERE that skips final rows already empty', async () => {
    const { captured } = await run();
    const found = captured.filter((c) => c.table === marketplaceLeadHandoffs);
    expect(found).toHaveLength(1);
    const set = found[0]!.set;
    expect(Object.keys(set).sort()).toEqual(['memberFieldsCiphertext', 'outcomeDetail', 'status', 'updatedAt']);
    expect(set['memberFieldsCiphertext']).toBeNull();
    const where = new PgDialect().sqlToQuery(found[0]!.where as SQL);
    expect(where.sql).toMatch(/"member_fields_ciphertext" IS NOT NULL OR "marketplace_lead_handoffs"\."status" = 'due'/i);
    expect(where.sql).toMatch(/"member_id" = \$\d+/);
  });

  it('⭐ Story 12.5b (QE8): the partner-form visit records in ONE DELETE keyed on (pariwar_id, member_id) — ⛔ a scrub', async () => {
    const { captured, pariwar } = await run();
    const found = captured.filter((c) => c.table === marketplacePartnerFormVisits);
    expect(found).toHaveLength(1);
    expect(found[0]!.set).toEqual({});
    const where = new PgDialect().sqlToQuery(found[0]!.where as SQL);
    expect(where.sql).toMatch(/"marketplace_partner_form_visits"\."pariwar_id" = \$\d+ and "marketplace_partner_form_visits"\."member_id" = \$\d+/i);
    expect(where.params).toContain(pariwar);
  });

  it('⭐ Story 6.26a (GI13): a member with ⛔ no claims writes ⛔ no inspection statement', async () => {
    const { captured } = await run([]);
    expect(captured.map((c) => c.table)).not.toContain(claimGroundInspections);
    expect(captured.map((c) => c.table)).not.toContain(claimPeerMeshReplyAnswers); // Story 6.27a — ⛔ claims, ⛔ answers
    expect(captured.map((c) => c.table)).not.toContain(claimGroundInspectionDiscrepancyNotes); // Story 6.27d — ⛔ claims, ⛔ notes
    expect(captured.map((c) => c.table)).not.toContain(claimGroundInspectionAnswers); // Story 6.32 — ⛔ claims, ⛔ family answers
    expect(captured).toHaveLength(46); // Story 6.43 (AC15) — 44 → 46: a family's texts and papers (⛔ claim-scoped — keyed on the member); Story 13.9 (AC14) — 42 → 44: a field worker's draft and a refusal's record (⛔ claim-scoped — keyed on the member's number); Story 6.39c (AC11) — 41 → 42: a trustee's decision about a lapse (⛔ claim-scoped — keyed on the member); Story 6.22c (AC12) — 38 → 41: the same three tables (⛔ claim-scoped — keyed on the member); Story 13.7 — 37 → 38: `member_invite_links` (⛔ claim-scoped — keyed on the member); Story 6.22f — 36 → 37: the re-file confirmations' notes (⛔ claim-scoped — keyed on the member); Story 3.20 — 35 → 36: `member_designations` (⛔ claim-scoped — keyed on the member); Story 6.22d — 34 → 35: the ban steps' reasons (⛔ claim-scoped — keyed on the origin subject); Story 3.16 — 33 → 34: the identity photos (⛔ claim-scoped — keyed on the member); Story 6.39a — 32 → 33: the bank-date record's note (⛔ claim-scoped — keyed on the member); Story 3.13 — 31 → 32: the identity check's note (⛔ claim-scoped — keyed on the member); Story 12.5b — 30 → 31: the partner-form visit records (⛔ claim-scoped — keyed on the member); Story 12.5 — 29 → 30: the lead handoffs (⛔ claim-scoped — keyed on the member); Story 6.39 — 28 → 29: the membership check's note (⛔ claim-scoped — keyed on the member); Story 6.22 — 27 → 28: the investigation steps (⛔ claim-scoped — keyed on the member); Story 11b.4 — 24 → 27: the memorial scrub is ⛔ claim-scoped; Story 6.36e — 23 → 24: `member_nominee_links`; Story 6.36b — 22 → 23: `member_known_people`; Story 6.36a — 21 → 22: `workplace_requests` (⛔ claim-scoped)
  });

  it('⭐ Story 6.36a (AC9): the typed workplace → NULL and an open request → closed, in ONE statement, ONLY the member\'s rows', async () => {
    const { captured, pariwar } = await run();
    const found = captured.filter((c) => c.table === workplaceRequests);
    expect(found).toHaveLength(1);
    const { set } = found[0]!;
    expect(Object.keys(set).sort()).toEqual(['resolvedAt', 'state', 'typedName', 'typedPlace']);
    expect(set.typedName).toBeNull();
    expect(set.typedPlace).toBeNull();
    const dialect = new PgDialect();
    expect(dialect.sqlToQuery(set.state as SQL).sql).toMatch(/CASE WHEN "workplace_requests"\."state" IN \('pending', 'suggested'\) THEN 'closed' ELSE "workplace_requests"\."state" END/);
    expect(dialect.sqlToQuery(set.resolvedAt as SQL).sql).toMatch(/THEN now\(\) ELSE "workplace_requests"\."resolved_at" END/);
    const { sql: text, params } = dialect.sqlToQuery(found[0]!.where as SQL);
    expect(text).toMatch(/"workplace_requests"\."pariwar_id" = \$1/);
    expect(text).toMatch(/"workplace_requests"\."member_id" = \$2/);
    // ⚠ A final row whose text is already gone is SKIPPED (the guard refuses a write that changes nothing).
    expect(text).toMatch(/"workplace_requests"\."typed_name" IS NOT NULL OR "workplace_requests"\."typed_place" IS NOT NULL OR "workplace_requests"\."state" IN \('pending', 'suggested'\)/);
    expect(params).toContain(pariwar);
  });

  it('⭐ Story 3.20 (AC9; DL5 A): the typed designation → NULL in ONE statement, ONLY the member\'s rows, SKIPPING rows already erased', async () => {
    const { captured, pariwar } = await run();
    const found = captured.filter((c) => c.table === memberDesignations);
    expect(found).toHaveLength(1);
    const { set } = found[0]!;
    expect(Object.keys(set)).toEqual(['designation']);
    expect(set.designation).toBeNull();
    const { sql: text, params } = new PgDialect().sqlToQuery(found[0]!.where as SQL);
    expect(text).toMatch(/"member_designations"\."pariwar_id" = \$1/);
    expect(text).toMatch(/"member_designations"\."member_id" = \$2/);
    // ⚠ The guard refuses any UPDATE but the erasure arm (non-NULL → NULL) — a re-run on erased rows would abort the whole erasure.
    expect(text).toMatch(/"member_designations"\."designation" IS NOT NULL/);
    expect(params).toContain(pariwar);
  });

  it('⭐ Story 13.7 (AC9; QE9 A): the invite link\'s code → NULL in ONE statement, ONLY the member\'s row, SKIPPING one already erased', async () => {
    const { captured, pariwar } = await run();
    const found = captured.filter((c) => c.table === memberInviteLinks);
    expect(found).toHaveLength(1);
    const { set } = found[0]!;
    expect(Object.keys(set)).toEqual(['linkCode']);
    expect(set.linkCode).toBeNull();
    const { sql: text, params } = new PgDialect().sqlToQuery(found[0]!.where as SQL);
    expect(text).toMatch(/"member_invite_links"\."pariwar_id" = \$1/);
    expect(text).toMatch(/"member_invite_links"\."member_id" = \$2/);
    // ⚠ The guard refuses a second erasure — a re-run on an erased row would abort the whole erasure.
    expect(text).toMatch(/"member_invite_links"\."link_code" IS NOT NULL/);
    expect(params).toContain(pariwar);
  });

  it('⭐ Story 6.36e (NE10): the nominee marks — ONE statement, LIVE only, declarer OR nominee, `erased` with its reason', async () => {
    const { captured, pariwar } = await run([]);
    const found = captured.filter((c) => c.table === memberNomineeLinks);
    expect(found).toHaveLength(1);
    expect(Object.keys(found[0]!.set).sort()).toEqual(['endReason', 'endedAt', 'state']);
    expect(found[0]!.set.state).toBe('erased');
    expect(found[0]!.set.endReason).toBe('erased');
    const { sql: text, params } = new PgDialect().sqlToQuery(found[0]!.where as SQL);
    expect(text).toMatch(/"pariwar_id" = \$1 and \(.*"declarer_member_id" = \$2 or .*"nominee_member_id" = \$3\) and .*"state" = \$4/s);
    expect(params[0]).toBe(pariwar);
    expect(params[3]).toBe('live'); // ⛔ an ended mark's write-once end is rewritten (V21)
  });

  it('⭐ Story 6.36b (SW17): the known-people links END — ONE statement, a stale ask lapsed, every other live link erased', async () => {
    const { captured } = await run([]);
    const found = captured.filter((c) => c.table === memberKnownPeople);
    expect(found).toHaveLength(1);
    expect(Object.keys(found[0]!.set).sort()).toEqual(['endedAt', 'state']);
    const dialect = new PgDialect();
    const render = (v: unknown) => dialect.sqlToQuery(v as SQL).sql;
    expect(render(found[0]!.set.state)).toMatch(/CASE WHEN .*'asked'.* THEN 'lapsed' ELSE 'erased' END/s);
    // ⭐ review round 2 (P6): both CASEs read ONE instant — `kp_now.at`, joined ONCE (⛔ two `clock_timestamp()` calls)
    expect(render(found[0]!.set.state)).toMatch(/<= kp_now\.at\)/);
    // … and ⛔ before a concurrent accept's `responded_at` (EvalPlanQual re-reads the row but REUSES kp_now — round 2)
    expect(render(found[0]!.set.endedAt)).toMatch(/ELSE GREATEST\(kp_now\.at, coalesce\("member_known_people"\."responded_at", kp_now\.at\)\) END/s);
    expect(render(found[0]!.set.endedAt)).not.toMatch(/clock_timestamp/);
    expect(render(found[0]!.from)).toBe('(SELECT clock_timestamp() AS at) AS kp_now');
    // namer OR named, LIVE only, in the member's Pariwar
    expect(render(found[0]!.where)).toMatch(/"pariwar_id" = \$1 and \(.*"namer_member_id" = \$2 or .*"named_member_id" = \$3\) and .*"state" in \(\$4, \$5\)/s);
  });

  it('⭐ Story 6.27d (PM17 d): the re-ask notes → the inspection block\'s sentinel, ONLY on the deceased\'s claims, ONLY rows with a note', async () => {
    const claimIds = [randomUUID(), randomUUID()];
    const { captured, pariwar } = await run(claimIds);
    const found = captured.find((c) => c.table === claimGroundInspectionDiscrepancyNotes)!;
    expect(Object.keys(found.set)).toEqual(['noteCiphertext']);
    // The SAME field class as the inspection block's sentinel (R6 — ⛔ a new class).
    expect(await dec(found.set.noteCiphertext, pariwar, 'ground_inspection')).toBe(ANONYMIZED_SENTINEL);
    expect(found.set.noteCiphertext).toBe(setFor(captured, claimGroundInspections).deathDateCiphertext);
    const { sql: text, params } = new PgDialect().sqlToQuery(found.where as SQL);
    expect(text).toMatch(/"claim_ground_inspection_discrepancy_notes"\."claim_case_id" in \(/);
    expect(text).toMatch(/"claim_ground_inspection_discrepancy_notes"\."note_ciphertext" is not null/);
    for (const id of claimIds) expect(params).toContain(id);
  });

  it('⭐ Story 6.32 (AC9): the family\'s cause / illness → the inspection block\'s sentinel, the code indexes → NULL — ONLY rows with a ciphertext, on the deceased\'s claims', async () => {
    const claimIds = [randomUUID(), randomUUID()];
    const { captured, pariwar } = await run(claimIds);
    const found = captured.filter((c) => c.table === claimGroundInspectionAnswers);
    expect(found).toHaveLength(1);
    const { set, where } = found[0]!;
    expect(Object.keys(set).sort()).toEqual(['valueCiphertext', 'valueCodeIndexes']);
    // The SAME field class as the inspection block's sentinel (IQ5 — ⛔ a new class).
    expect(await dec(set.valueCiphertext, pariwar, 'ground_inspection')).toBe(ANONYMIZED_SENTINEL);
    expect(set.valueCiphertext).toBe(setFor(captured, claimGroundInspections).deathDateCiphertext);
    expect(set.valueCodeIndexes).toBeNull();
    const { sql: text, params } = new PgDialect().sqlToQuery(where as SQL);
    expect(text).toMatch(/"claim_ground_inspection_answers"\."claim_case_id" in \(/);
    // ⚠ ONLY rows with a ciphertext — the head's-letter row keeps its plaintext codes (0189's one-value CHECK).
    expect(text).toMatch(/"claim_ground_inspection_answers"\."value_ciphertext" is not null/);
    for (const id of claimIds) expect(params).toContain(id);
  });

  it('⭐ Story 10.21 (AC-R1/AC-R2): the staff attestation and the correction record are SCRUBBED but RETAINED', async () => {
    // ⚠ SENTINEL, not NULL, and the distinction is deliberate. That a staff actor obtained the export,
    // and that a correction was requested and handled, are AUDIT FACTS the Trust keeps — it is the
    // CONTENT that the erasure removes, not the record of the act. Same posture as the moderation
    // tables. ⛔ A NULL here would erase the fact along with the content.
    const { captured, pariwar } = await run();

    const grants = setFor(captured, dataExportDeliveryGrants);
    expect(grants, 'the staff attestation must be scrubbed').toHaveProperty('attestationCiphertext');

    const corrections = setFor(captured, memberDataRightsCorrections);
    for (const col of ['requestedChangeCiphertext', 'actionTakenCiphertext']) {
      expect(corrections, `${col} must be scrubbed`).toHaveProperty(col);
      expect(await dec(corrections[col], pariwar, 'data_rights_correction')).toBe(ANONYMIZED_SENTINEL);
    }
  });

  it('⭐ Story 10.21 (AC11): the dossier ciphertext is NULLed and `consumed` KEEPS its status', async () => {
    // ⛔ This test must be able to FAIL. It asserts the two data_exports statements by shape, rather
    // than iterating anonymizeMember's own coverage set — that shape is structurally blind to a table
    // outside the set, which is precisely how this gap survived from 3.11 until 10.21.
    const { captured } = await run();
    const exportStatements = captured.filter((c) => c.table === dataExports);
    expect(exportStatements).toHaveLength(2);

    // (1) the unconditional zeroing — NULL, not a sentinel (the column is nullable and the vacuum
    // already NULLs it, so this matches the shipped posture).
    const zeroing = exportStatements.find((c) => 'artifactCiphertext' in c.set);
    expect(zeroing, 'artifact_ciphertext must be zeroed').toBeDefined();
    expect(zeroing!.set.artifactCiphertext).toBeNull();

    // (2) the status flip — and it must NOT be an unconditional 'expired' on every row.
    const flip = exportStatements.find((c) => 'status' in c.set);
    expect(flip, 'pending/ready must flip to expired').toBeDefined();
    expect(flip!.set.status).toBe('expired');
    // ⛔ The two statements are distinct: the zeroing must not also carry the status.
    expect(zeroing).not.toBe(flip);
    expect('status' in zeroing!.set).toBe(false);
  });

  it('⭐ Story 10.20: EVERY new Tier-1 moderation column is scrubbed, BY NAME', async () => {
    // ⛔ A test that asserts "the rationale is scrubbed" and stops is what let migration 0092's gap
    // ship the first time. Premise #4: a Postgres COLUMN-LEVEL grant does not extend to columns
    // added later, so each of these was structurally UN-ERASABLE until 0099 granted it by name —
    // and the failure is silent, surfacing only against a real database.
    const { captured, pariwar } = await run();
    const set = setFor(captured, memberModerationActions);
    for (const col of ['decisionNoteCiphertext', 'immediateTerminationReasonCiphertext']) {
      expect(set, `${col} must be scrubbed`).toHaveProperty(col);
      expect(await dec(set[col], pariwar, 'member_moderation')).toBe(ANONYMIZED_SENTINEL);
    }

    // ⛔ CASE-guarded, NOT a flat overwrite (post-review fix): a flat sentinel here would violate
    // `escalation_iff_terminate` on any non-`terminate` row in the member's history. The captured
    // value is a raw drizzle SQL fragment, not a plain string — assert its shape instead of
    // decrypting it directly: the sentinel is embedded as a param, the CASE keys on the `action`
    // column, and the guard text names `terminate` and falls through to `NULL`.
    for (const col of ['escalationInadequacyCiphertext', 'escalationProportionalityCiphertext']) {
      expect(set, `${col} must be scrubbed`).toHaveProperty(col);
      const fragment = set[col] as { queryChunks: unknown[] };
      expect(
        Array.isArray(fragment?.queryChunks),
        `${col} must be a CASE-guarded SQL fragment, not a flat sentinel`,
      ).toBe(true);
      const embeddedSentinel = fragment.queryChunks.find((c): c is string => typeof c === 'string');
      expect(embeddedSentinel, `${col} must embed the sentinel ciphertext`).toBeDefined();
      expect(await dec(embeddedSentinel, pariwar, 'member_moderation')).toBe(ANONYMIZED_SENTINEL);
      const referencesActionColumn = fragment.queryChunks.some(
        (c) => !!c && typeof c === 'object' && (c as { name?: string }).name === 'action',
      );
      expect(referencesActionColumn, `${col}'s CASE must key on the action column`).toBe(true);
      const guardText = fragment.queryChunks
        .filter((c): c is { value: string[] } => !!c && typeof c === 'object' && 'value' in c)
        .flatMap((c) => c.value)
        .join('');
      expect(guardText).toContain('terminate');
      expect(guardText).toContain('ELSE NULL');
    }

    // ⛔ The NON-PII columns are deliberately NOT scrubbed: a bounded integer and a clause-version
    // id are governance facts the record depends on to stay readable, and `evidence_refs` are
    // bounded REFERENCES rather than prose — a property three CHECK constraints CREATE.
    for (const col of [
      'r7aRestorationsUsedSnapshot',
      'dwellPolicyVersion',
      'evidenceRefs',
      'action',
      'reasonCode',
      'rejoinPermittedAt',
    ]) {
      expect(set, `${col} must be RETAINED`).not.toHaveProperty(col);
    }
  });

  it('⭐ Story 6.26b (GI13 [b]): the death-certificate review scrub also NULLs the accepted date\'s index — in the SAME statement', async () => {
    const { captured } = await run();
    const set = setFor(captured, claimDeathCertificateReviews);
    expect(set).toHaveProperty('acceptedDateIndex', null);
    expect(set).toHaveProperty('noteCiphertext');
    expect(set).toHaveProperty('acceptedDateCiphertext');
    // The register check is a governance code, kept (and immutable — the 0149 trigger).
    expect(set).not.toHaveProperty('registerCheck');
  });

  it('⭐ Story 10.20: the grounds note is scrubbed via the table\'s OWN member_id', async () => {
    // This one-liner is why `member_id` is denormalized onto `member_moderation_grounds`. Every
    // scrub in `anonymize.ts` keys on `<table>.memberId` — an erasure request carries a member id
    // and nothing else. ⛔ A scrub reaching through `moderation_action_id` is the signal that the
    // column was dropped from the migration.
    const { captured } = await run();
    const set = setFor(captured, memberModerationGrounds);
    // NULL, not the sentinel: the column is NULLABLE (a ground need not carry a note), so writing a
    // sentinel where the honest answer is "there was never a note" would fabricate a record.
    expect(set).toHaveProperty('noteCiphertext', null);
    // ⛔ The governance facts stay: code, is_primary, added_at and the evidence references.
    for (const col of ['code', 'isPrimary', 'addedAt', 'evidenceRefs']) {
      expect(set, `${col} must be RETAINED`).not.toHaveProperty(col);
    }
  });

  it('member_moderation_actions: the admin-authored rationale → sentinel, decision fields untouched', async () => {
    // The rationale is free text NAMING WHAT THE MEMBER ALLEGEDLY DID — the most sensitive free
    // text on their record. The governance FACTS (action, reason_code, actor, timestamps,
    // rejoin_permitted_at) are RETAINED deliberately: FR-6's rejoin lock and the audit trail both
    // depend on the row, and they are bounded non-PII vocabulary. Only the prose goes.
    const { captured, pariwar } = await run();
    const set = setFor(captured, memberModerationActions);
    expect(await dec(set['decisionNoteCiphertext'], pariwar, 'member_moderation')).toBe(
      ANONYMIZED_SENTINEL,
    );
    for (const retained of [
      'action',
      'reasonCode',
      'actorId',
      'actorDisplay',
      'rejoinPermittedAt',
      'actedAt',
    ]) {
      expect(set).not.toHaveProperty(retained);
    }
  });

  it('member_identities: mobile_ciphertext → sentinel; RETAINS mobile_blind_index (AC4)', async () => {
    const { captured } = await run();
    const set = setFor(captured, memberIdentities);
    expect(await dec(set['mobileCiphertext'], MEMBER_IDENTITY_NAMESPACE, 'member_mobile')).toBe(
      ANONYMIZED_SENTINEL,
    );
    // The rejoin-lock key is NEVER touched — clearing it would silently break the 12-month lock (AC4).
    expect(set).not.toHaveProperty('mobileBlindIndex');
  });

  it('member_kyc_profiles: name/dob → sentinel; photo + aadhaar_masked_id → NULL', async () => {
    const { captured, pariwar } = await run();
    const set = setFor(captured, memberKycProfiles);
    expect(await dec(set['nameCiphertext'], pariwar, 'member_kyc')).toBe(ANONYMIZED_SENTINEL);
    expect(await dec(set['dobCiphertext'], pariwar, 'member_kyc')).toBe(ANONYMIZED_SENTINEL);
    expect(set['photoCiphertext']).toBeNull();
    expect(set['aadhaarMaskedId']).toBeNull();
  });

  it('member_addresses: address_line → sentinel', async () => {
    const { captured, pariwar } = await run();
    const set = setFor(captured, memberAddresses);
    expect(await dec(set['addressLineCiphertext'], pariwar, 'member_address')).toBe(
      ANONYMIZED_SENTINEL,
    );
  });

  it('member_nominees: name/mobile → sentinel; address → NULL', async () => {
    const { captured, pariwar } = await run();
    const set = setFor(captured, memberNominees);
    expect(await dec(set['nameCiphertext'], pariwar, 'member_nominee')).toBe(ANONYMIZED_SENTINEL);
    expect(await dec(set['mobileCiphertext'], pariwar, 'member_nominee')).toBe(ANONYMIZED_SENTINEL);
    expect(set['addressCiphertext']).toBeNull();
  });

  it('member_medical_disclosures: conditions → sentinel; additional_context → NULL', async () => {
    const { captured, pariwar } = await run();
    const set = setFor(captured, memberMedicalDisclosures);
    expect(await dec(set['disclosedConditionsCiphertext'], pariwar, 'member_medical')).toBe(
      ANONYMIZED_SENTINEL,
    );
    expect(set['additionalContextCiphertext']).toBeNull();
  });

  it('member_withdrawals: reason_text → NULL; reason_code + rejoin columns NOT touched (AC4)', async () => {
    const { captured } = await run();
    const set = setFor(captured, memberWithdrawals);
    expect(set['reasonTextCiphertext']).toBeNull();
    // The rejoin-lock columns + the non-PII reason_code are never written by anonymization.
    expect(set).not.toHaveProperty('reasonCode');
    expect(set).not.toHaveProperty('rejoinPermittedAt');
    expect(set).not.toHaveProperty('withdrawnAt');
    expect(set).not.toHaveProperty('aadhaarHmac');
  });

  it('sentinel is a fixed non-PII marker (safe past the PII-scrape gate)', () => {
    expect(ANONYMIZED_SENTINEL).toBe('[anonymized]');
  });

  it('⭐ Story 6.27a (PM17, AC8): the neighbours\' SENSITIVE answers → sentinel, the date\'s window indexes → NULL — ONLY rows with a ciphertext, on the deceased\'s claims', async () => {
    const claimIds = [randomUUID(), randomUUID()];
    const { captured, pariwar } = await run(claimIds);
    const found = captured.find((c) => c.table === claimPeerMeshReplyAnswers)!;
    expect(await dec(found.set.valueCiphertext, pariwar, 'peer_mesh_answer')).toBe(ANONYMIZED_SENTINEL);
    expect(found.set.deathDateWindowIndexes).toBeNull();
    // ⭐ Story 6.32 (AC9, TR14) — the cause's / illness's keyed code indexes → NULL in the SAME statement (0189's guard admits it).
    expect(found.set.valueCodeIndexes).toBeNull();
    expect(Object.keys(found.set).sort()).toEqual(['deathDateWindowIndexes', 'valueCiphertext', 'valueCodeIndexes']);
    // ⛔ The codes, the question, the provenance and the supersession are kept.
    expect(found.set).not.toHaveProperty('valueCodes');
    expect(found.set).not.toHaveProperty('supersededAt');
    const { sql: text, params } = new PgDialect().sqlToQuery(found.where as SQL);
    expect(text).toMatch(/"claim_peer_mesh_reply_answers"\."value_ciphertext" is not null/);
    expect(text).toMatch(/"claim_peer_mesh_reply_answers"\."claim_case_id" in \(/);
    for (const id of claimIds) expect(params).toContain(id);
  });

  it('⭐ Story 11b.4 (MA15): the family\'s words, the alt text and the reviewer\'s notes → sentinel; the photo keys are RETURNED', async () => {
    const { captured, pariwar, memorialPhotoKeys } = await run([], [
      { submissionId: randomUUID(), photoObjectKey: 'memorial/a.jpg' },
      { submissionId: randomUUID(), photoObjectKey: null },
    ]);
    const sub = setFor(captured, memorialSubmissions);
    expect(await dec(sub.bodyCiphertext, pariwar, 'memorial')).toBe(ANONYMIZED_SENTINEL);
    // The alt text is optional ⇒ a CASE (replaced only where present).
    expect(typeof sub.altTextCiphertext).toBe('object');
    // Story 11b.5a (KL13) — the family list is optional too ⇒ a CASE (NULL stays NULL).
    expect(typeof sub.kinshipCiphertext).toBe('object');
    // ⛔ Only the ciphertexts — the authorisation record, the photo key and the chain are kept (0182's column grant; 0194's).
    expect(Object.keys(sub).sort()).toEqual(['altTextCiphertext', 'bodyCiphertext', 'kinshipCiphertext']);
    expect(Object.keys(setFor(captured, memorialReviewDecisions))).toEqual(['internalNoteCiphertext']);
    expect(Object.keys(setFor(captured, memorialWithdrawals))).toEqual(['internalNoteCiphertext']);
    expect(await dec(setFor(captured, memorialReviewDecisions).internalNoteCiphertext, pariwar, 'memorial')).toBe(
      ANONYMIZED_SENTINEL,
    );
    expect(memorialPhotoKeys).toEqual(['memorial/a.jpg']);
  });

  it('⭐ Story 11b.4 (MA15): a member with ⛔ no memorial writes ⛔ no memorial statement and returns ⛔ no key', async () => {
    const { captured, memorialPhotoKeys } = await run(undefined, []);
    const tables = captured.map((c) => c.table);
    expect(tables).not.toContain(memorialSubmissions);
    expect(tables).not.toContain(memorialReviewDecisions);
    expect(tables).not.toContain(memorialWithdrawals);
    expect(memorialPhotoKeys).toEqual([]);
  });
});

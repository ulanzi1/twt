// `claim_succession_claims` / `claim_succession_proofs` — payment on PROOF OF SUCCESSION (Story 6.22c; DL6, DL8; author-commit `2026-12-25-648`;
// Trustee-ratified `2026-09-21-240` cl. 4, `2026-12-25-649` Q4, `2026-12-26-651` Q1 (b)). Migration 0256.
//
// Where a FINDING left ⛔ nominee to pay, the helpline records a person who says they succeed the member, uploads their papers, and a Trustee
// Panel member with ⛔ part in the finding or its review agrees to pay them, or ⛔. ONE person is paid (`-240` option B: ⛔ an heirs system).
//
//   recorded ──► authorised ──► withdrawn      (taken back, until the cycle commit — `-649` Q4 (d) A)
//        └─────► declined                      (told one sentence on what was missing — `-651`; may be recorded again, as a NEW row)
//
// ⭐ An authorisation is given ON A DECLARATION (`declarationToken`). Any change to it voids the authorisation FOR GOOD: the effective accessor
// compares the token, so it stops counting at once, and the next writer stamps `voidedAt` to free the one-live-authorisation index.
// ⭐ ⛔ Once the claim is `approved` / `settled` with its contact record naming this person: the yes it was approved on keeps counting (Story 6.45 DL9).
// ⭐ While a SECOND person is live the claim waits (`-649` Q4 (c) A) until `yieldsToId` on their row says they agree, or a court's paper decides.
//
// ── PII discipline ────────────────────────────────────────────────────────────────────────────────────────────────────
// ⚠ These people are ⛔ members. Every name, mobile, address, note, spoken line and storage key is Tier-1 ciphertext
// (`CLAIM_SUCCESSION_FIELD_CLASS`); `relationship` is a bounded code. The trustee's OWN note is ⛔ shown to the helpline; `toldMissing` is what the
// helpline reads out. ⛔ None of it in an event, an audit, a log or a saved idempotency response (N7).
// ⚠ Erasure runs for a withdrawn or terminated member, ⛔ on a death: as built these rows have ⛔ end date (roster Row 80 (d)).

import { sql } from 'drizzle-orm';
import { boolean, index, integer, pgTable, text, timestamp, unique, uniqueIndex, uuid } from 'drizzle-orm/pg-core';

import { piiColumn } from '../encryption/column.js';
import { CLAIM_SUCCESSION_FIELD_CLASS } from '../encryption/field-classes.js';
import type { ClaimId, ClaimSuccessionClaimId, ClaimSuccessionProofId, MemberId, PariwarId } from '../ids/index.js';
import type { NomineeRelationshipCode } from '../nominee/relationship.js';
import { claims } from './claims.js';

export const SUCCESSION_CLAIM_STATUSES = ['recorded', 'authorised', 'declined', 'withdrawn'] as const;
export type SuccessionClaimStatus = (typeof SUCCESSION_CLAIM_STATUSES)[number];

/** Why a second person ⛔ longer stands in the way: they AGREE that the other be paid, or a COURT's paper decides it. */
export const SUCCESSION_YIELD_BASES = ['agrees', 'court_paper'] as const;
export type SuccessionYieldBasis = (typeof SUCCESSION_YIELD_BASES)[number];

/** The files a paper may be. ⚠ LOCKSTEP with 0256's CHECK and the upload route. */
export const SUCCESSION_PROOF_CONTENT_TYPES = ['image/jpeg', 'image/png', 'application/pdf'] as const;
export type SuccessionProofContentType = (typeof SUCCESSION_PROOF_CONTENT_TYPES)[number];

const at = (name: string) => timestamp(name, { withTimezone: true, mode: 'date' });

export const claimSuccessionClaims = pgTable(
  'claim_succession_claims',
  {
    successionClaimId: uuid('succession_claim_id').primaryKey().$type<ClaimSuccessionClaimId>(),
    claimCaseId: uuid('claim_case_id')
      .notNull()
      .$type<ClaimId>()
      .references(() => claims.claimCaseId, { onDelete: 'cascade' }),
    pariwarId: uuid('pariwar_id').notNull().$type<PariwarId>(),
    deceasedMemberId: uuid('deceased_member_id').notNull().$type<MemberId>(),
    nameCiphertext: piiColumn(1, CLAIM_SUCCESSION_FIELD_CLASS)('name_ciphertext').notNull(),
    mobileCiphertext: piiColumn(1, CLAIM_SUCCESSION_FIELD_CLASS)('mobile_ciphertext').notNull(),
    addressCiphertext: piiColumn(1, CLAIM_SUCCESSION_FIELD_CLASS)('address_ciphertext').notNull(),
    relationship: text('relationship').notNull().$type<NomineeRelationshipCode>(),
    // The helpline's own statement that this is ⛔ a person found to have taken part (a CHECK keeps it true). ⛔ Computed (N3).
    notAPersonFound: boolean('not_a_person_found').notNull(),
    noteCiphertext: piiColumn(1, CLAIM_SUCCESSION_FIELD_CLASS)('note_ciphertext'),
    recordedByActorId: text('recorded_by_actor_id').notNull(),
    recordedByDisplay: text('recorded_by_display').notNull(),
    recordedAt: at('recorded_at').notNull().defaultNow(),
    status: text('status').notNull().$type<SuccessionClaimStatus>().default('recorded'),

    // The OTHER person this one gives way to. Set by the helpline, with a note the trustee reads.
    yieldsToId: uuid('yields_to_id').$type<ClaimSuccessionClaimId>(),
    yieldBasis: text('yield_basis').$type<SuccessionYieldBasis>(),
    yieldNoteCiphertext: piiColumn(1, CLAIM_SUCCESSION_FIELD_CLASS)('yield_note_ciphertext'),
    yieldedByActorId: text('yielded_by_actor_id'),
    yieldedByDisplay: text('yielded_by_display'),
    yieldedAt: at('yielded_at'),

    decidedByActorId: text('decided_by_actor_id'),
    decidedByDisplay: text('decided_by_display'),
    decidedAt: at('decided_at'),
    decisionNoteCiphertext: piiColumn(1, CLAIM_SUCCESSION_FIELD_CLASS)('decision_note_ciphertext'),
    /** A decline only — one sentence on what was missing or unclear, READ OUT (`-651` Q1 (b) A). */
    toldMissingCiphertext: piiColumn(1, CLAIM_SUCCESSION_FIELD_CLASS)('told_missing_ciphertext'),
    /** The declaration the authorisation was given on (the accessor's token at that instant). */
    declarationToken: text('declaration_token'),
    voidedAt: at('voided_at'),

    withdrawnByActorId: text('withdrawn_by_actor_id'),
    withdrawnByDisplay: text('withdrawn_by_display'),
    withdrawnAt: at('withdrawn_at'),
    withdrawalNoteCiphertext: piiColumn(1, CLAIM_SUCCESSION_FIELD_CLASS)('withdrawal_note_ciphertext'),
  },
  (t) => [
    unique('claim_succession_claims_id_claim_uq').on(t.successionClaimId, t.claimCaseId),
    index('claim_succession_claims_claim_case_id_idx').on(t.claimCaseId),
    index('claim_succession_claims_deceased_member_idx').on(t.pariwarId, t.deceasedMemberId),
    index('claim_succession_claims_open_idx').on(t.pariwarId, t.status).where(sql`status IN ('recorded', 'authorised')`),
    // ⭐ N6 — at most ONE live authorisation per claim.
    uniqueIndex('claim_succession_claims_one_live_authorisation_uq').on(t.claimCaseId).where(sql`status = 'authorised' AND voided_at IS NULL`),
  ],
);

export type ClaimSuccessionClaimRow = typeof claimSuccessionClaims.$inferSelect;

export const claimSuccessionProofs = pgTable(
  'claim_succession_proofs',
  {
    proofId: uuid('proof_id').primaryKey().$type<ClaimSuccessionProofId>(),
    // The composite FK (succession_claim_id, claim_case_id) → the person recorded on this claim lives in SQL.
    successionClaimId: uuid('succession_claim_id').notNull().$type<ClaimSuccessionClaimId>(),
    claimCaseId: uuid('claim_case_id').notNull().$type<ClaimId>(),
    pariwarId: uuid('pariwar_id').notNull().$type<PariwarId>(),
    deceasedMemberId: uuid('deceased_member_id').notNull().$type<MemberId>(),
    // Each paper its own object — a later upload ⛔ replaces an earlier one. ⛔ A file name is kept: people put names in them.
    objectKeyCiphertext: piiColumn(1, CLAIM_SUCCESSION_FIELD_CLASS)('object_key_ciphertext').notNull(),
    contentType: text('content_type').notNull().$type<SuccessionProofContentType>(),
    sizeBytes: integer('size_bytes').notNull(),
    uploadedByActorId: text('uploaded_by_actor_id').notNull(),
    uploadedByDisplay: text('uploaded_by_display').notNull(),
    uploadedAt: at('uploaded_at').notNull().defaultNow(),
  },
  (t) => [
    index('claim_succession_proofs_person_idx').on(t.successionClaimId),
    index('claim_succession_proofs_deceased_member_idx').on(t.pariwarId, t.deceasedMemberId),
  ],
);

export type ClaimSuccessionProofRow = typeof claimSuccessionProofs.$inferSelect;

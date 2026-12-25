// `claim_nominee_investigation_steps` — the investigation of a NOMINEE who may have taken part in a fraud (Story 6.22c; DL2, DL3, DL13;
// author-commit `2026-12-25-648`; Trustee-ratified `2026-12-25-649` Q1–Q3, `2026-12-26-651` Q1 (a)). Migration 0254.
//
// ⛔ `claim_fraud_investigation_steps` (Story 6.22): that one asks whether the MEMBER is alive, its open flag means *"is the member really
// dead"* and its guilty finding freezes the member (G10, N4). THIS one is about a REAL death: it writes ⛔ member finding, ⛔ release, ⛔ freeze.
//
// One row per STEP; the vocabulary and who may do each act are on `NOMINEE_INVESTIGATION_STEPS`. The person a step is about is
// `nomineeRootVersionId` — the root of a correction chain (⛔ a rank, ⛔ a name). `investigationId` IS the `raised` step's id.
//
// ── Append-only (HAND-AUTHORED — the 0197 template) ─────────────────────────────────────────────────────────────────
//   · UPDATE — refused unless ONLY the two Tier-1 columns changed, and ⛔ to or from NULL (the DPDPA-RTBF scrub writes a sentinel);
//   · DELETE — refused, EXCEPT the `claims` cascade (depth > 1); TRUNCATE — refused.
//
// ── PII discipline ────────────────────────────────────────────────────────────────────────────────────────────────────
//   · note_ciphertext        → Tier-1. Required where a person JUDGES (a raise, a finding, an answer, a review decision); optional on a call.
//     Read only by those who decide (the District Admin's console, the trustee's page). ⛔ The helpline never reads it.
//   · told_reason_ciphertext → Tier-1, on `found_took_part` only: what the helpline READS OUT to the person found (`-651` Q1 (a) A).
//   · actor_display          → controlled STAFF data, snapshotted at action time.
// ⛔ None of it in an event, an audit, a log line or a saved idempotency response (N7).

import { sql } from 'drizzle-orm';
import { type AnyPgColumn, date, foreignKey, index, pgTable, text, timestamp, uniqueIndex, uuid } from 'drizzle-orm/pg-core';

import { piiColumn } from '../encryption/column.js';
import { CLAIM_NOMINEE_INVESTIGATION_FIELD_CLASS } from '../encryption/field-classes.js';
import type {
  ClaimId,
  ClaimNomineeFindingId,
  ClaimNomineeInvestigationStepId,
  MemberId,
  NomineeVersionId,
  PariwarId,
} from '../ids/index.js';
import { claimNomineeFindings } from './claim_nominee_findings.js';
import { claims } from './claims.js';
import { memberNomineeVersions } from './member_nominee_versions.js';

/**
 * The steps, and who may record each (`-649`):
 *   · `raised`                   — the helpline, or a District Admin (Q1 (a)); names ONE standing nominee;
 *   · `found_took_part`          — a District Admin who did ⛔ raise it, or the Super Admin; writes the `nominee_disqualified` finding;
 *   · `found_not_took_part`      — the same person, the other way: ⛔ finding row, the declaration unchanged;
 *   · `version_same_person` / `version_different_person` — a District Admin who did ⛔ raise it (Q1 (b)): is another entry the person found?
 *   · `nominee_told`             — the helpline told the person found (the review days start);
 *   · `nominee_not_reached`      — the helpline's THIRD failed call, each on a different day (the review days start);
 *   · `review_asked`             — the helpline records that the person asked, once, inside the days (Q3 (a));
 *   · `review_upheld` / `review_set_aside` — a Trustee Panel member who neither raised nor found.
 */
export const NOMINEE_INVESTIGATION_STEPS = [
  'raised',
  'found_took_part',
  'found_not_took_part',
  'version_same_person',
  'version_different_person',
  'nominee_told',
  'nominee_not_reached',
  'review_asked',
  'review_upheld',
  'review_set_aside',
] as const;
export type NomineeInvestigationStep = (typeof NOMINEE_INVESTIGATION_STEPS)[number];

export const claimNomineeInvestigationSteps = pgTable(
  'claim_nominee_investigation_steps',
  {
    // Supplied by the writer's caller — ⛔ no default — so a retry with the same id replays.
    stepId: uuid('step_id').primaryKey().$type<ClaimNomineeInvestigationStepId>(),
    // The `raised` step's id (a CHECK ties the two on a raise, an FK ties every other step to a raise).
    investigationId: uuid('investigation_id')
      .notNull()
      .$type<ClaimNomineeInvestigationStepId>()
      .references((): AnyPgColumn => claimNomineeInvestigationSteps.stepId),
    claimCaseId: uuid('claim_case_id')
      .notNull()
      .$type<ClaimId>()
      .references(() => claims.claimCaseId, { onDelete: 'cascade' }),
    pariwarId: uuid('pariwar_id').notNull().$type<PariwarId>(),
    // The `claims.deceased_member_id` cache. The death-wide reads (DL16) and the RTBF scrub key on it.
    deceasedMemberId: uuid('deceased_member_id').notNull().$type<MemberId>(),
    nomineeVersionId: uuid('nominee_version_id')
      .notNull()
      .$type<NomineeVersionId>()
      .references(() => memberNomineeVersions.versionId),
    nomineeRootVersionId: uuid('nominee_root_version_id')
      .notNull()
      .$type<NomineeVersionId>()
      .references(() => memberNomineeVersions.versionId),
    step: text('step').notNull().$type<NomineeInvestigationStep>(),
    findingId: uuid('finding_id').$type<ClaimNomineeFindingId>(),
    // GENERATED from `step` — ⛔ never written.
    findingKind: text('finding_kind').generatedAlwaysAs(sql.raw(`CASE step WHEN 'found_took_part' THEN 'nominee_disqualified' END`)),
    // `nominee_not_reached` only: the three IST days a call failed on, ascending and distinct (the CHECK).
    failedCallDates: date('failed_call_dates', { mode: 'string' }).array(),
    noteCiphertext: piiColumn(1, CLAIM_NOMINEE_INVESTIGATION_FIELD_CLASS)('note_ciphertext'),
    toldReasonCiphertext: piiColumn(1, CLAIM_NOMINEE_INVESTIGATION_FIELD_CLASS)('told_reason_ciphertext'),
    actorId: text('actor_id').notNull(),
    actorDisplay: text('actor_display').notNull(),
    actedAt: timestamp('acted_at', { withTimezone: true, mode: 'date' }).notNull().defaultNow(),
  },
  (t) => [
    foreignKey({
      name: 'claim_nominee_investigation_steps_finding_claim_kind_fk',
      columns: [t.findingId, t.claimCaseId, t.findingKind],
      foreignColumns: [claimNomineeFindings.findingId, claimNomineeFindings.claimCaseId, claimNomineeFindings.kind],
    }),
    index('claim_nominee_investigation_steps_claim_case_id_idx').on(t.claimCaseId),
    index('claim_nominee_investigation_steps_deceased_member_idx').on(t.pariwarId, t.deceasedMemberId),
    index('claim_nominee_investigation_steps_finding_id_idx').on(t.findingId).where(sql`finding_id IS NOT NULL`),
    uniqueIndex('claim_nominee_investigation_steps_one_finding_uq')
      .on(t.investigationId)
      .where(sql`step IN ('found_took_part', 'found_not_took_part')`),
    uniqueIndex('claim_nominee_investigation_steps_one_step_per_person_uq').on(t.investigationId, t.nomineeRootVersionId, t.step),
    uniqueIndex('claim_nominee_investigation_steps_one_answer_per_person_uq')
      .on(t.investigationId, t.nomineeRootVersionId)
      .where(sql`step IN ('version_same_person', 'version_different_person')`),
    uniqueIndex('claim_nominee_investigation_steps_one_review_per_person_uq')
      .on(t.investigationId, t.nomineeRootVersionId)
      .where(sql`step IN ('review_upheld', 'review_set_aside')`),
  ],
);

export type ClaimNomineeInvestigationStepRow = typeof claimNomineeInvestigationSteps.$inferSelect;
export type ClaimNomineeInvestigationStepInsert = typeof claimNomineeInvestigationSteps.$inferInsert;

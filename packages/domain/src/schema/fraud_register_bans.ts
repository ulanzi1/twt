// The fraud register's BAN record (Story 6.22d, Task 1.1; AC1; DL1 A — author-commit `2026-12-23-622`; the sanction `-238`
// cl. 2–5, `-240` cl. 5, `-477` Q5 / Q6, the Panel's `-623`).
//
// ONE register, shared with row `6-22e` (6.22b E9) — three tables, all written in the ban's ORIGIN Pariwar:
//   · `fraud_register_bans`      — one row per ban. A MEMBER ban names its `member_found_guilty` finding (one ban per finding)
//                                  and carries the person key `subject_mobile_blind_index` (N1).
//   · `fraud_register_ban_steps` — append-only: `referred` → `imposed` | `imposition_declined` → `lifted` (`lifted` only after
//                                  `imposed`; a declined ban is final — PQ1 B). Each at most once per ban.
//   · `fraud_register_ban_keys`  — written at the imposition: one `member_id` key per membership the ban ENDED (it LISTS them —
//                                  ⛔ a bar key) + one `mobile_flag` key (a FLAG only — ⛔ a bar by mobile number, N5).
//
// ── RLS (migration 0241, HAND-AUTHORED — inline) ────────────────────────────────────────────────────────────────────────
//   · bans + steps: written in the origin scope; READ in the origin scope OR in a Pariwar a key names (the register page there
//     shows the ban and its chain — ⛔ the reasons, which the READER withholds outside the origin — PQ6 A).
//   · keys: inserted in the origin; read by either of their own Pariwar columns. `mobile_flag` keys are read only on servicePool.
//
// ── Append-only, every role (0241's guards) ───────────────────────────────────────────────────────────────────────────
//   UPDATE only of `fraud_register_ban_steps.rationale_ciphertext` (the DPDPA-RTBF scrub, `anonymize.ts`); DELETE only through
//   the `claims` → bans → steps / keys cascade; TRUNCATE refused.
//
// ── PII discipline ────────────────────────────────────────────────────────────────────────────────────────────────────
//   · rationale_ciphertext → Tier-1, REQUIRED on every step, under the ORIGIN Pariwar. Decrypted only in the origin's audited
//     register read; ⛔ never in an event, a log line or an audit context.
//   · subject_mobile_blind_index / a `mobile_flag` key → the HMAC blind index (`member_identities.mobile_blind_index`), ⛔ the
//     number.
//   · actor_display → controlled STAFF data, snapshotted at action time (`getDisplayName`, ⛔ fallback).

import { sql } from 'drizzle-orm';
import { foreignKey, index, pgTable, text, timestamp, unique, uniqueIndex, uuid } from 'drizzle-orm/pg-core';

import { FRAUD_REGISTER_BAN_FIELD_CLASS } from '../encryption/field-classes.js';
import { piiColumn } from '../encryption/column.js';
import type {
  ClaimId,
  ClaimNomineeFindingId,
  FraudRegisterBanId,
  FraudRegisterBanStepId,
  MemberId,
  PariwarId,
} from '../ids/index.js';
import { MEMBER_FINDING_KIND_BY_OUTCOME, claimNomineeFindings } from './claim_nominee_findings.js';
import { claims } from './claims.js';

/** Who a ban is about. Row `6-22e` widens it (its filer kind) — a TEXT CHECK, ⛔ `ALTER TYPE`. */
export const FRAUD_BAN_SUBJECT_KINDS = ['member'] as const;
export type FraudBanSubjectKind = (typeof FRAUD_BAN_SUBJECT_KINDS)[number];

/** The steps of one ban, in order. ⛔ An appeal step: the ban is ⛔ appealable (`-238` cl. 2, N6). */
export const FRAUD_BAN_STEPS = ['referred', 'imposed', 'imposition_declined', 'lifted'] as const;
export type FraudBanStep = (typeof FRAUD_BAN_STEPS)[number];

/** A ban key's kind. `member_id` LISTS a membership the ban ended; `mobile_flag` FLAGS a number (N5). Row `6-22e` adds more. */
export const FRAUD_BAN_KEY_KINDS = ['member_id', 'mobile_flag'] as const;
export type FraudBanKeyKind = (typeof FRAUD_BAN_KEY_KINDS)[number];

export const fraudRegisterBans = pgTable(
  'fraud_register_bans',
  {
    // Supplied by the writer's caller — ⛔ no default — so a retried referral with the same id replays.
    banId: uuid('ban_id').primaryKey().$type<FraudRegisterBanId>(),
    // The ORIGIN Pariwar: the finding's. Every step and key is written here.
    pariwarId: uuid('pariwar_id').notNull().$type<PariwarId>(),
    subjectKind: text('subject_kind').notNull().$type<FraudBanSubjectKind>(),
    // The origin membership found guilty (set for a `member` ban — the coherence CHECK).
    subjectMemberId: uuid('subject_member_id').$type<MemberId>(),
    // The person key (N1): the subject's `member_identities.mobile_blind_index` at the referral.
    subjectMobileBlindIndex: text('subject_mobile_blind_index').notNull(),
    // The `member_found_guilty` finding the ban starts from (N1) — UNIQUE: one ban per finding.
    findingId: uuid('finding_id').$type<ClaimNomineeFindingId>(),
    // GENERATED constant (migration 0241) — the composite FK's kind leg. ⛔ Never written (Postgres refuses).
    findingKind: text('finding_kind').generatedAlwaysAs(sql.raw(`'${MEMBER_FINDING_KIND_BY_OUTCOME.guilty}'`)),
    claimCaseId: uuid('claim_case_id')
      .$type<ClaimId>()
      .references(() => claims.claimCaseId, { onDelete: 'cascade' }),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' })
      .notNull()
      .default(sql`clock_timestamp()`),
  },
  (t) => [
    unique('fraud_register_bans_ban_pariwar_uq').on(t.banId, t.pariwarId),
    unique('fraud_register_bans_finding_id_uq').on(t.findingId),
    foreignKey({
      name: 'fraud_register_bans_finding_claim_kind_fk',
      columns: [t.findingId, t.claimCaseId, t.findingKind],
      foreignColumns: [claimNomineeFindings.findingId, claimNomineeFindings.claimCaseId, claimNomineeFindings.kind],
    }).onDelete('cascade'),
    index('fraud_register_bans_pariwar_id_idx').on(t.pariwarId),
    index('fraud_register_bans_subject_blind_index_idx').on(t.subjectMobileBlindIndex),
    index('fraud_register_bans_subject_member_idx').on(t.pariwarId, t.subjectMemberId),
  ],
);

export const fraudRegisterBanSteps = pgTable(
  'fraud_register_ban_steps',
  {
    stepId: uuid('step_id').primaryKey().$type<FraudRegisterBanStepId>(),
    banId: uuid('ban_id').notNull().$type<FraudRegisterBanId>(),
    // The ban's ORIGIN Pariwar (the composite FK ties it to the ban's).
    pariwarId: uuid('pariwar_id').notNull().$type<PariwarId>(),
    step: text('step').notNull().$type<FraudBanStep>(),
    rationaleCiphertext: piiColumn(1, FRAUD_REGISTER_BAN_FIELD_CLASS)('rationale_ciphertext').notNull(),
    actorId: text('actor_id').notNull(),
    actorDisplay: text('actor_display').notNull(),
    actedAt: timestamp('acted_at', { withTimezone: true, mode: 'date' }).notNull().defaultNow(),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' })
      .notNull()
      .default(sql`clock_timestamp()`),
  },
  (t) => [
    foreignKey({
      name: 'fraud_register_ban_steps_ban_fk',
      columns: [t.banId, t.pariwarId],
      foreignColumns: [fraudRegisterBans.banId, fraudRegisterBans.pariwarId],
    }).onDelete('cascade'),
    unique('fraud_register_ban_steps_one_step_per_ban_uq').on(t.banId, t.step),
    index('fraud_register_ban_steps_ban_idx').on(t.banId),
    // Imposed OR declined, never both (PQ1 B — a declined ban is final for its finding).
    uniqueIndex('fraud_register_ban_steps_one_decision_per_ban_uq')
      .on(t.banId)
      .where(sql`step IN ('imposed', 'imposition_declined')`),
  ],
);

export const fraudRegisterBanKeys = pgTable(
  'fraud_register_ban_keys',
  {
    keyId: uuid('key_id').primaryKey().defaultRandom(),
    banId: uuid('ban_id').notNull().$type<FraudRegisterBanId>(),
    // The ban's ORIGIN Pariwar (the insert policy's column).
    banPariwarId: uuid('ban_pariwar_id').notNull().$type<PariwarId>(),
    keyKind: text('key_kind').notNull().$type<FraudBanKeyKind>(),
    // A `member_id` key: the ended membership's member id. A `mobile_flag` key: the blind index.
    keyValue: text('key_value').notNull(),
    // A `member_id` key: that membership's Pariwar (the read policy's second column). A `mobile_flag` key: NULL.
    keyPariwarId: uuid('key_pariwar_id').$type<PariwarId>(),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' })
      .notNull()
      .default(sql`clock_timestamp()`),
  },
  (t) => [
    foreignKey({
      name: 'fraud_register_ban_keys_ban_fk',
      columns: [t.banId, t.banPariwarId],
      foreignColumns: [fraudRegisterBans.banId, fraudRegisterBans.pariwarId],
    }).onDelete('cascade'),
    unique('fraud_register_ban_keys_one_per_value_uq').on(t.banId, t.keyKind, t.keyValue),
    index('fraud_register_ban_keys_ban_idx').on(t.banId),
    index('fraud_register_ban_keys_value_idx').on(t.keyKind, t.keyValue),
    index('fraud_register_ban_keys_key_pariwar_idx').on(t.keyPariwarId),
  ],
);

export type FraudRegisterBanRow = typeof fraudRegisterBans.$inferSelect;
export type FraudRegisterBanInsert = typeof fraudRegisterBans.$inferInsert;
export type FraudRegisterBanStepRow = typeof fraudRegisterBanSteps.$inferSelect;
export type FraudRegisterBanStepInsert = typeof fraudRegisterBanSteps.$inferInsert;
export type FraudRegisterBanKeyRow = typeof fraudRegisterBanKeys.$inferSelect;
export type FraudRegisterBanKeyInsert = typeof fraudRegisterBanKeys.$inferInsert;

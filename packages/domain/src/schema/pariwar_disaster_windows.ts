// `pariwar_disaster_windows` + `pariwar_disaster_window_signatures` — Story 14.1 (migration 0239; Decision `2026-12-15-594`;
// AC1, DL4, DL6). The per-Pariwar disaster-window declaration and its two-signer record.
//
// ⛔ A state column: "active" is COMPUTED at read time (`getActiveDisasterWindow` — activated ≤ at, effective_from ≤ at <
// expires_at, ended_at NULL or > at, not withdrawn), exactly as degraded mode computes its own. `ended_at` is an INSTANT read
// as time: a window superseded by a future-dated successor carries a FUTURE `ended_at` and keeps reading as active until then.
//
// Two partial UNIQUEs (DL6): one PENDING (activated_at, withdrawn_at, ended_at all NULL) and one ACTIVE (activated, not ended)
// per Pariwar. Neither can see expiry (TR8) — an expired-but-open active row is closed by the next confirm / end.
// The signatures' UNIQUE (window_id, signer_actor_id) proves two different ACCOUNTS (⛔ two people — N4).
//
// CHECKs (caps, lengths, the lifecycle pairs) are declared in SQL only (0239) — the drizzle schema mirrors the columns and the
// unique indexes. Grants: windows SELECT/INSERT + a COLUMN-level UPDATE (the lifecycle columns only — the signed terms are frozen
// from the app role), signatures SELECT/INSERT to twt_app (⛔ DELETE); SELECT to twt_service. A BEFORE INSERT OR UPDATE trigger ties
// `activated_at` to the two signature rows.
// TENANT-ISOLATED (inline RLS in 0239, the 0050 shape). Naming: DB snake_case, TS camelCase.
//
// ⭐ Story 14.1a (0240; Decision `-595` item 5 PQ4 B, `-597`, author-commit `-598`): a window now RESTS ON a recorded Trustee Panel
// decision (`decision_id`, a signed term — ⛔ in the app role's UPDATE grant; ONE window per decision, DL10 B), which an AFTER
// trigger checks at INSERT and at activation for EVERY actor (DL5 A); the signatures are refused for the decision's recorder or
// confirmer (N3) and, for the app role, for anyone without a `pariwar_admin` grant at the Pariwar (DL11 A); an app-role
// `ended_early` needs a CONFIRMED end proposal (two different accounts — N4). The two new tables are below.

import { sql } from 'drizzle-orm';
import { index, integer, pgTable, text, timestamp, unique, uniqueIndex, uuid } from 'drizzle-orm/pg-core';

import type { DisasterDecisionId, DisasterEndProposalId, DisasterWindowId, PariwarId } from '../ids/index.js';

/** The DB's cap bounds (CHECK `pariwar_disaster_windows_monthly_claim_cap_ck`). 500 = `MAX_CYCLE_SPAWN_POOLS` (G7). */
export const DISASTER_WINDOW_CAP_MIN = 1;
export const DISASTER_WINDOW_CAP_MAX = 500;
export const DISASTER_WINDOW_DURATION_MONTHS_MIN = 1;
export const DISASTER_WINDOW_DURATION_MONTHS_MAX = 12;
export const DISASTER_WINDOW_LABEL_MIN = 3;
export const DISASTER_WINDOW_LABEL_MAX = 120;
export const DISASTER_WINDOW_REASON_MIN = 10;
export const DISASTER_WINDOW_REASON_MAX = 2000;

export const DISASTER_WINDOW_END_REASONS = ['ended_early', 'superseded', 'expired'] as const;
export type DisasterWindowEndReason = (typeof DISASTER_WINDOW_END_REASONS)[number];
export const DISASTER_WINDOW_WITHDRAW_REASONS = ['withdrawn', 'proposal_stale'] as const;
export type DisasterWindowWithdrawReason = (typeof DISASTER_WINDOW_WITHDRAW_REASONS)[number];
export const DISASTER_WINDOW_SIGNER_ROLES = ['proposer', 'confirmer'] as const;
export type DisasterWindowSignerRole = (typeof DISASTER_WINDOW_SIGNER_ROLES)[number];

export const pariwarDisasterWindows = pgTable(
  'pariwar_disaster_windows',
  {
    windowId: uuid('window_id').defaultRandom().primaryKey().$type<DisasterWindowId>(),
    pariwarId: uuid('pariwar_id').notNull().$type<PariwarId>(),
    // Free text (3–120, trimmed) — ⛔ code branches on it, so ⛔ enum vocabulary to rule (DL6 (c)).
    disasterLabel: text('disaster_label').notNull(),
    effectiveFrom: timestamp('effective_from', { withTimezone: true, mode: 'date' }).notNull(),
    expectedDurationMonths: integer('expected_duration_months').notNull(),
    // effective_from + expected_duration_months, computed in IST by the propose write.
    expiresAt: timestamp('expires_at', { withTimezone: true, mode: 'date' }).notNull(),
    monthlyClaimCap: integer('monthly_claim_cap').notNull(),
    reason: text('reason').notNull(),
    proposedAt: timestamp('proposed_at', { withTimezone: true, mode: 'date' }).notNull().defaultNow(),
    activatedAt: timestamp('activated_at', { withTimezone: true, mode: 'date' }),
    withdrawnAt: timestamp('withdrawn_at', { withTimezone: true, mode: 'date' }),
    withdrawReason: text('withdraw_reason').$type<DisasterWindowWithdrawReason>(),
    withdrawnByActorId: text('withdrawn_by_actor_id'),
    endedAt: timestamp('ended_at', { withTimezone: true, mode: 'date' }),
    endedByActorId: text('ended_by_actor_id'),
    endReason: text('end_reason').$type<DisasterWindowEndReason>(),
    // The holder's reason for an early end (10–2000). NULL for a supersession or an expiry.
    endNote: text('end_note'),
    supersededByWindowId: uuid('superseded_by_window_id').$type<DisasterWindowId>(),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' }).notNull().defaultNow(),
    // Story 14.1a (0240) — the recorded Panel decision this window rests on (composite FK into its Pariwar). NULL only on rows written
    // before 0240 (never production); every new row is held to a LIVE decision by `pariwar_disaster_windows_decision_check`.
    decisionId: uuid('decision_id').$type<DisasterDecisionId>(),
  },
  (t) => [
    unique('pariwar_disaster_windows_window_pariwar_uq').on(t.windowId, t.pariwarId),
    uniqueIndex('pariwar_disaster_windows_one_pending_uq')
      .on(t.pariwarId)
      .where(sql`${t.activatedAt} IS NULL AND ${t.withdrawnAt} IS NULL AND ${t.endedAt} IS NULL`),
    uniqueIndex('pariwar_disaster_windows_one_active_uq')
      .on(t.pariwarId)
      .where(sql`${t.activatedAt} IS NOT NULL AND ${t.endedAt} IS NULL`),
    index('pariwar_disaster_windows_pariwar_proposed_idx').on(t.pariwarId, t.proposedAt),
    uniqueIndex('pariwar_disaster_windows_one_per_decision_uq').on(t.decisionId).where(sql`${t.withdrawnAt} IS NULL`),
  ],
);

export type PariwarDisasterWindowRow = typeof pariwarDisasterWindows.$inferSelect;
export type PariwarDisasterWindowInsert = typeof pariwarDisasterWindows.$inferInsert;

export const pariwarDisasterWindowSignatures = pgTable(
  'pariwar_disaster_window_signatures',
  {
    signatureId: uuid('signature_id').defaultRandom().primaryKey(),
    // Composite FK (window_id, pariwar_id) → the window, declared in 0239.
    windowId: uuid('window_id').notNull().$type<DisasterWindowId>(),
    pariwarId: uuid('pariwar_id').notNull().$type<PariwarId>(),
    signerActorId: text('signer_actor_id').notNull(),
    // The R5 sign-time snapshot of `users.display_name` — fail closed on a missing name (⛔ fallback).
    signerDisplay: text('signer_display').notNull(),
    role: text('role').notNull().$type<DisasterWindowSignerRole>(),
    signedAt: timestamp('signed_at', { withTimezone: true, mode: 'date' }).notNull().defaultNow(),
  },
  (t) => [
    unique('pariwar_disaster_window_signatures_one_per_signer_uq').on(t.windowId, t.signerActorId),
    unique('pariwar_disaster_window_signatures_one_per_role_uq').on(t.windowId, t.role),
  ],
);

export type PariwarDisasterWindowSignatureRow = typeof pariwarDisasterWindowSignatures.$inferSelect;

// ── Story 14.1a (0240) ────────────────────────────────────────────────────────────────────────────────────────────────

/** The DB's decision bounds (CHECKs `pariwar_disaster_decisions_ref_ck`, `_summary_ck`, `_revoke_reason_ck`). Code points. */
export const DISASTER_DECISION_REF_MIN = 1;
export const DISASTER_DECISION_REF_MAX = 64;
export const DISASTER_DECISION_SUMMARY_MIN = 10;
export const DISASTER_DECISION_SUMMARY_MAX = 2000;
export const DISASTER_DECISION_REVOKE_REASON_MIN = 10;
export const DISASTER_DECISION_REVOKE_REASON_MAX = 2000;
/** The longest decision period: 30 days' lead THEN 12 IST calendar months (CHECK `pariwar_disaster_decisions_period_ck`). */
export const DISASTER_DECISION_PERIOD_MONTHS_MAX = 12;

/**
 * `pariwar_disaster_decisions` — the Trustee Panel's RECORDED decision (DL1 A, DL2 "D-two"). Recorded by one `trustee_panel` account
 * at the Pariwar, confirmed by a DIFFERENT one; LIVE = confirmed, not withdrawn, not revoked, `valid_from ≤ at ≤ valid_until`.
 * Append-only: the app role UPDATEs only the lifecycle columns, each set once (a BEFORE trigger). CHECKs are SQL-only (0240).
 */
export const pariwarDisasterDecisions = pgTable(
  'pariwar_disaster_decisions',
  {
    decisionId: uuid('decision_id').defaultRandom().primaryKey().$type<DisasterDecisionId>(),
    pariwarId: uuid('pariwar_id').notNull().$type<PariwarId>(),
    // The Panel's OWN reference for its decision (a minute or resolution number) — 1–64, trimmed; ⛔ a `.decision-log.md` format.
    decisionRef: text('decision_ref').notNull(),
    maxMonthlyClaimCap: integer('max_monthly_claim_cap').notNull(),
    validFrom: timestamp('valid_from', { withTimezone: true, mode: 'date' }).notNull(),
    validUntil: timestamp('valid_until', { withTimezone: true, mode: 'date' }).notNull(),
    summary: text('summary').notNull(),
    recordedByActorId: text('recorded_by_actor_id').notNull(),
    recordedByDisplay: text('recorded_by_display').notNull(),
    recordedAt: timestamp('recorded_at', { withTimezone: true, mode: 'date' }).notNull().defaultNow(),
    confirmedByActorId: text('confirmed_by_actor_id'),
    confirmedByDisplay: text('confirmed_by_display'),
    confirmedAt: timestamp('confirmed_at', { withTimezone: true, mode: 'date' }),
    withdrawnAt: timestamp('withdrawn_at', { withTimezone: true, mode: 'date' }),
    withdrawReason: text('withdraw_reason').$type<DisasterWindowWithdrawReason>(),
    withdrawnByActorId: text('withdrawn_by_actor_id'),
    withdrawnByDisplay: text('withdrawn_by_display'),
    revokedAt: timestamp('revoked_at', { withTimezone: true, mode: 'date' }),
    revokedByActorId: text('revoked_by_actor_id'),
    revokedByDisplay: text('revoked_by_display'),
    revokeReason: text('revoke_reason'),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' }).notNull().defaultNow(),
  },
  (t) => [
    unique('pariwar_disaster_decisions_decision_pariwar_uq').on(t.decisionId, t.pariwarId),
    // While NOT withdrawn: a withdrawn or stale-closed decision never took effect, so its reference can be recorded again.
    uniqueIndex('pariwar_disaster_decisions_ref_uq').on(t.pariwarId, t.decisionRef).where(sql`${t.withdrawnAt} IS NULL`),
    index('pariwar_disaster_decisions_pariwar_recorded_idx').on(t.pariwarId, t.recordedAt),
  ],
);

export type PariwarDisasterDecisionRow = typeof pariwarDisasterDecisions.$inferSelect;

/**
 * `pariwar_disaster_window_end_proposals` — the two-account END (DL7 A): one `pariwar_admin` account proposes with the reason, a
 * DIFFERENT one confirms (CHECK `…_confirmer_differs_ck`); one OPEN proposal per window; set-once lifecycle. The confirm marks the
 * proposal THEN closes the window `ended_early` — an AFTER trigger on the windows refuses an app-role early end without it.
 */
export const pariwarDisasterWindowEndProposals = pgTable(
  'pariwar_disaster_window_end_proposals',
  {
    proposalId: uuid('proposal_id').defaultRandom().primaryKey().$type<DisasterEndProposalId>(),
    // Composite FK (window_id, pariwar_id) → the window, declared in 0240.
    windowId: uuid('window_id').notNull().$type<DisasterWindowId>(),
    pariwarId: uuid('pariwar_id').notNull().$type<PariwarId>(),
    proposedByActorId: text('proposed_by_actor_id').notNull(),
    proposedByDisplay: text('proposed_by_display').notNull(),
    reason: text('reason').notNull(),
    proposedAt: timestamp('proposed_at', { withTimezone: true, mode: 'date' }).notNull().defaultNow(),
    confirmedByActorId: text('confirmed_by_actor_id'),
    confirmedByDisplay: text('confirmed_by_display'),
    confirmedAt: timestamp('confirmed_at', { withTimezone: true, mode: 'date' }),
    withdrawnAt: timestamp('withdrawn_at', { withTimezone: true, mode: 'date' }),
    withdrawReason: text('withdraw_reason').$type<DisasterWindowWithdrawReason>(),
    withdrawnByActorId: text('withdrawn_by_actor_id'),
    withdrawnByDisplay: text('withdrawn_by_display'),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex('pariwar_disaster_window_end_proposals_one_open_uq')
      .on(t.windowId)
      .where(sql`${t.confirmedAt} IS NULL AND ${t.withdrawnAt} IS NULL`),
    index('pariwar_disaster_window_end_proposals_pariwar_window_idx').on(t.pariwarId, t.windowId),
  ],
);

export type PariwarDisasterWindowEndProposalRow = typeof pariwarDisasterWindowEndProposals.$inferSelect;

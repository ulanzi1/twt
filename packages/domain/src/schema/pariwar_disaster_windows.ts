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

import { sql } from 'drizzle-orm';
import { index, integer, pgTable, text, timestamp, unique, uniqueIndex, uuid } from 'drizzle-orm/pg-core';

import type { DisasterWindowId, PariwarId } from '../ids/index.js';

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

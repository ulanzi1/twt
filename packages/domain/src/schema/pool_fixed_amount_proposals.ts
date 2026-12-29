// `pool_fixed_amount_proposals` table — Story 7.21 (migration 0269; Trustee-ratified `2026-12-27-673`; `2026-12-29-707`).
//
// One row per change to the contribution amount that a trustee ENTERED. ⛔ It sets nothing: the amount is a row of
// `pool_fixed_amount_schedule`, written when a DIFFERENT trustee approves this one, and naming it (`proposal_id`).
//
// ⚠ "Neither approved nor closed" does ⛔ not mean "still waiting": a change that is too old, or was overtaken by another amount, keeps an
// open row until the next one is entered. The one definition is `fixedAmountProposalStatus` in pool/fixed-amount-proposals.ts.
//
// The CHECKs and the guard trigger are declared in SQL only (0269); this file mirrors the columns and the unique indexes. The app role may
// UPDATE only the approval and the closing columns.

import { sql } from 'drizzle-orm';
import { index, integer, pgTable, text, timestamp, unique, uniqueIndex, uuid } from 'drizzle-orm/pg-core';

import type { FixedAmountProposalId, PariwarId } from '../ids/index.js';

/** `first`: nothing is in force. `standard`: 90 days' notice from the approval. `emergency`: no notice.
 *  ⚠ A `first` amount is stored in the schedule as `change_type = 'standard'` (Story 7.20). */
export const FIXED_AMOUNT_PROPOSAL_KINDS = ['first', 'standard', 'emergency'] as const;
export type FixedAmountProposalKind = (typeof FIXED_AMOUNT_PROPOSAL_KINDS)[number];

export const FIXED_AMOUNT_PROPOSAL_CLOSE_REASONS = ['withdrawn', 'expired', 'overtaken'] as const;
export type FixedAmountProposalCloseReason = (typeof FIXED_AMOUNT_PROPOSAL_CLOSE_REASONS)[number];

export const poolFixedAmountProposals = pgTable(
  'pool_fixed_amount_proposals',
  {
    proposalId: uuid('proposal_id').defaultRandom().primaryKey().$type<FixedAmountProposalId>(),
    pariwarId: uuid('pariwar_id').notNull().$type<PariwarId>(),
    kind: text('kind').notNull().$type<FixedAmountProposalKind>(),
    fixedAmount: integer('fixed_amount').notNull(),
    // NULL = as soon as it is allowed.
    requestedFrom: timestamp('requested_from', { withTimezone: true, mode: 'date' }),
    // Policy / operational ONLY, never about a member; the other trustee reads it.
    reason: text('reason').notNull(),
    // The NEWEST version when it was entered (`2026-12-26-668`), and the version IN FORCE then (NULL for a first amount).
    baseVersion: integer('base_version'),
    inForceVersion: integer('in_force_version'),
    enteredByActorId: text('entered_by_actor_id').notNull(),
    enteredByDisplay: text('entered_by_display').notNull(),
    enteredAt: timestamp('entered_at', { withTimezone: true, mode: 'date' }).notNull(),
    approvedByActorId: text('approved_by_actor_id'),
    approvedByDisplay: text('approved_by_display'),
    approvedAt: timestamp('approved_at', { withTimezone: true, mode: 'date' }),
    closedAt: timestamp('closed_at', { withTimezone: true, mode: 'date' }),
    closeReason: text('close_reason').$type<FixedAmountProposalCloseReason>(),
    closedByActorId: text('closed_by_actor_id'),
    closedByDisplay: text('closed_by_display'),
  },
  (t) => [
    unique('pool_fixed_amount_proposals_proposal_pariwar_uq').on(t.proposalId, t.pariwarId),
    uniqueIndex('pool_fixed_amount_proposals_one_open_uq')
      .on(t.pariwarId)
      .where(sql`${t.approvedAt} IS NULL AND ${t.closedAt} IS NULL`),
    index('pool_fixed_amount_proposals_pariwar_entered_idx').on(t.pariwarId, t.enteredAt),
  ],
);

export type PoolFixedAmountProposalRow = typeof poolFixedAmountProposals.$inferSelect;

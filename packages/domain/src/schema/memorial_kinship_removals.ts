// `memorial_kinship_removals` — a named relative's own name removed from the memorial's family list through the helpline (Story
// 11b.5b, migration 0236; `#decision-2026-10-31-428` PQ2 B, `-431` KL14, `-574` KR1, `-575` Q2 A).
//
// A MARKER per (submission, entry position) — ⛔ never a splice of the stored list (Story 11b.5a RD2): the list is ONE write-once
// Tier-1 ciphertext, so a position is stable. Every reader of the version shown passes the markers of THAT submission to the grouping
// helper's left-out input. The removal holds for the version it was made on only (`-575` Q2 A — ⛔ no carried marker).
//
// APPEND-ONLY (⛔ no UPDATE, ⛔ no DELETE grant; ⛔ no undo — KR10 (a)). ⛔ No family data: ids, an index, a timestamp — and the
// operator's display NAME snapshot (a staff name kept as governance history, as 0187's are; ⛔ never scrubbed) — ⛔ no relative's
// name, ⛔ no relation, ⛔ no caller detail. TENANT-ISOLATED; RLS in policies/memorial-rls.ts.

import { sql } from 'drizzle-orm';
import { check, foreignKey, index, integer, pgTable, text, timestamp, unique, uuid } from 'drizzle-orm/pg-core';

import type { PariwarId, PoolId, UserId } from '../ids/index.js';
import { memorialSubmissions } from './memorial_submissions.js';

export const memorialKinshipRemovals = pgTable(
  'memorial_kinship_removals',
  {
    removalId: uuid('removal_id').defaultRandom().primaryKey(),
    pariwarId: uuid('pariwar_id').notNull().$type<PariwarId>(),
    poolId: uuid('pool_id').notNull().$type<PoolId>(),
    submissionId: uuid('submission_id').notNull(),
    entryIndex: integer('entry_index').notNull(),
    removedAt: timestamp('removed_at', { withTimezone: true, mode: 'date' }).notNull().default(sql`clock_timestamp()`),
    actorId: uuid('actor_id').notNull().$type<UserId>(),
    actorDisplay: text('actor_display').notNull(),
  },
  (t) => [
    unique('memorial_kinship_removals_submission_entry_uq').on(t.submissionId, t.entryIndex),
    foreignKey({
      name: 'memorial_kinship_removals_submission_fk',
      columns: [t.pariwarId, t.submissionId],
      foreignColumns: [memorialSubmissions.pariwarId, memorialSubmissions.submissionId],
    }),
    foreignKey({
      name: 'memorial_kinship_removals_pool_submission_fk',
      columns: [t.poolId, t.submissionId],
      foreignColumns: [memorialSubmissions.poolId, memorialSubmissions.submissionId],
    }),
    // 20 = `MEMORIAL_KINSHIP_MAX_ENTRIES` (contracts) — ⛔ no cross-package constant in the SQL.
    check('memorial_kinship_removals_entry_index_check', sql`${t.entryIndex} >= 0 AND ${t.entryIndex} < 20`),
    check('memorial_kinship_removals_actor_display_check', sql`length(btrim(${t.actorDisplay})) > 0`),
    index('memorial_kinship_removals_pool_idx').on(t.pariwarId, t.poolId),
  ],
);

export type MemorialKinshipRemovalRow = typeof memorialKinshipRemovals.$inferSelect;
export type MemorialKinshipRemovalInsert = typeof memorialKinshipRemovals.$inferInsert;

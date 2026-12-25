// `claim_nominee_findings` — the INVESTIGATION FINDINGS Story 6.20 consumes as INPUT (Story 6.20,
// Task 1; AC2's release route, D17(c)'s disqualified primary).
//
// ⭐ THE MEMBER FINDINGS' PRODUCER IS STORY 6.22 (`2026-11-01-438`): the District Admin's finding on a
// flagged claim (`claim/fraud-investigation-persist.ts` `recordFraudFinding`, through the writers in
// `claim/nominee-lock.ts`). The DISQUALIFICATION's producer is Story 6.22c (`claim/nominee-investigation-persist.ts`):
//   · `member_found_innocent` — `-238` cl.1: a claim filed against a LIVING member, the investigation
//     finds the member innocent ⇒ every death lock that claim created is RELEASED (6.20 AC2, 6.38).
//   · `member_found_guilty` — `-238` cl.4 (Story 6.22, migration 0196): the member took part. It
//     releases ⛔ lock (the leaf reads the innocent kind only — a DECLARED narrowing pending the
//     Panel's Q1, `-438` item 6). Termination and the ban are row `6-22d`'s.
//   · `nominee_disqualified` — `-240` cl.4: one of two nominees is involved in a fraud ⇒ the other is
//     paid the whole amount. The effective accessor removes the found PERSON (⛔ the rank — Story 6.22c DL3) and
//     RE-RANKS the survivor to rank 1 at 100% (D17(c)). ⛔ Never a District Admin determination mark.
//     It names a declaration version, its correction root and the root of the nominee standing beside it.
// At most ONE member finding per claim, of EITHER kind (0196 — `MEMBER_FINDING_UNIQUE_PREDICATE`).
//
// ⛔ No PII: ids, a bounded kind, a rank, a snapshotted STAFF display name. Append-only (SELECT +
// INSERT); a finding is ⛔ never edited.

import { sql } from 'drizzle-orm';
import { index, pgTable, smallint, text, timestamp, unique, uniqueIndex, uuid } from 'drizzle-orm/pg-core';

import type { ClaimId, ClaimNomineeFindingId, NomineeVersionId, PariwarId } from '../ids/index.js';
import { claims } from './claims.js';
import { memberNomineeVersions } from './member_nominee_versions.js';

export const CLAIM_NOMINEE_FINDING_KINDS = ['member_found_innocent', 'member_found_guilty', 'nominee_disqualified'] as const;
export type ClaimNomineeFindingKind = (typeof CLAIM_NOMINEE_FINDING_KINDS)[number];

/**
 * The partial unique index's predicate — ONE member finding per claim, innocent OR guilty (0196; N2). Raw and
 * UNQUALIFIED so Postgres infers the index from a writer's `onConflictDoNothing({ target, where })`; spelled byte for
 * byte as the migration's `WHERE`. ⛔ Restate it elsewhere — the member-finding writers import this.
 */
export const MEMBER_FINDING_UNIQUE_PREDICATE = sql`kind IN ('member_found_innocent', 'member_found_guilty')`;

/**
 * The member finding's KIND for each investigation OUTCOME — the one place a kind is spelled for the steps table's generated
 * `finding_kind` column (migration 0198). It lives HERE, with the other kind spellings, because the source fence (TR2) names
 * the files allowed to spell a finding kind and `claim_fraud_investigation_steps.ts` is ⛔ one of them: it builds its column
 * expression from this map. ⛔ Not a release rule — which kinds release is the leaf's and its copies' (`death-report.ts`).
 */
export const MEMBER_FINDING_KIND_BY_OUTCOME = {
  innocent: 'member_found_innocent',
  guilty: 'member_found_guilty',
} as const satisfies Record<string, ClaimNomineeFindingKind>;

export const claimNomineeFindings = pgTable(
  'claim_nominee_findings',
  {
    // Supplied by the finding's producer (6-22) — ⛔ no default.
    findingId: uuid('finding_id').primaryKey().$type<ClaimNomineeFindingId>(),
    claimCaseId: uuid('claim_case_id')
      .notNull()
      .$type<ClaimId>()
      .references(() => claims.claimCaseId, { onDelete: 'cascade' }),
    pariwarId: uuid('pariwar_id').notNull().$type<PariwarId>(),
    kind: text('kind').notNull().$type<ClaimNomineeFindingKind>(),
    // Set iff kind = 'nominee_disqualified' (the 0196 CHECK keeps `IS NOT NULL` on that arm).
    // ⚠ The rank the nominee was DECLARED at then — ⛔ what the accessor matches by (Story 6.22c DL3).
    rank: smallint('rank'),
    // ⭐ Story 6.22c (migration 0253) — set iff `nominee_disqualified`: the version the finding was recorded on, and the ROOT of its
    // correction chain, which is how the accessor recognises the person after a correction or a redetermination.
    nomineeVersionId: uuid('nominee_version_id')
      .$type<NomineeVersionId>()
      .references(() => memberNomineeVersions.versionId),
    nomineeRootVersionId: uuid('nominee_root_version_id')
      .$type<NomineeVersionId>()
      .references(() => memberNomineeVersions.versionId),
    // The root of the OTHER nominee standing then, or NULL: ⛔ "same person?" question is ever asked about them.
    besideRootVersionId: uuid('beside_root_version_id')
      .$type<NomineeVersionId>()
      .references(() => memberNomineeVersions.versionId),
    recordedByActorId: text('recorded_by_actor_id').notNull(),
    recordedByDisplay: text('recorded_by_display').notNull(),
    recordedAt: timestamp('recorded_at', { withTimezone: true, mode: 'date' }).notNull().defaultNow(),
  },
  (t) => [
    index('claim_nominee_findings_pariwar_id_idx').on(t.pariwarId),
    index('claim_nominee_findings_claim_case_id_idx').on(t.claimCaseId),
    uniqueIndex('claim_nominee_findings_one_member_finding_per_claim_uq')
      .on(t.claimCaseId)
      .where(MEMBER_FINDING_UNIQUE_PREDICATE),
    // ⛔ A per-rank (or per-person) unique index: a second finding after a review set the first aside is legal (`-649` Q1 (c) A); the
    // writer refuses one for a person who already has a LIVE finding, under the claim lock.
    index('claim_nominee_findings_nominee_root_idx')
      .on(t.pariwarId, t.nomineeRootVersionId)
      .where(sql`kind = 'nominee_disqualified'`),
    // The composite FK's target (migration 0198): a fraud-investigation step points at its own claim's finding of its own kind.
    unique('claim_nominee_findings_finding_claim_kind_uq').on(t.findingId, t.claimCaseId, t.kind),
  ],
);

export type ClaimNomineeFindingRow = typeof claimNomineeFindings.$inferSelect;

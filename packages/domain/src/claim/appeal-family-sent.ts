// What a family sent with its review: WHO REFUSED the claim, and WHEN the family last sent something (Story 6.43, Tasks 2.2, 2.4a and 2.7; AC5, AC6; F5, F6, F6a).
//
// ⭐ "Refused the claim before the review" is ONE SQL definition, used by the reading rule, by who may take a paper in, and by the mark on every list
// (Trustee-ratified `2026-12-30-737` Q1 A). ⛔ `isOriginalDecider`, which is wider: it also counts people who approved, routed or returned the claim, and after a
// won review it counts the NEW voter too.
//
// ⚠ A LEAF: drizzle, the `Db` type, ids, the actor-id rule and the standing-denial walk only.

import { type SQL, sql } from 'drizzle-orm';

import type { Db } from '../db.js';
import type { ClaimId, PariwarId } from '../ids/index.js';
import { normalizeActorId, normalizedActorIdSql } from './approver-own-visit.js';

/** One set-based read's slice — a page is never longer. */
const MARKS_CAP = 200;

/**
 * "Before the review was asked for", as an instant: when the review was opened, or — where that is later — when the refusal it is about was written. The two can
 * cross: both columns hold the START of their transaction, and an appeal that waited for the claim row while the refusal was being written started first.
 * `a` is the caller's alias of `claim_appeals`. ⛔ `updated_at` (Trap 5): it moves with every step.
 */
export function reviewAskedAtSql(a: SQL): SQL {
  return sql`GREATEST(${a}.created_at, (
    SELECT ra_e.occurred_at FROM events_log ra_e
     WHERE ra_e.pariwar_id = ${a}.pariwar_id AND ra_e.stream_id = ${a}.claim_case_id AND ra_e.event_version = ${a}.denial_event_version))`;
}

/**
 * ⭐ Did this person REFUSE the claim before its review was asked for (AC5)? At the district, on an escalation, at the final vote or for the closure (their row says
 * `denied`, superseded or not: Trap 4), or as an R9 member whose LAST vote in a session that ended `denied` was a no. A changed vote leaves its first version behind
 * (F6a), and a cancelled session refused nothing. Only the LAST vote counts, so a row another vote names in `supersedes_vote_id` is ⛔ one.
 * FALSE where no review was ever asked for. The arguments are the caller's own columns or parameters.
 */
export function refusedBeforeSql(pariwarId: SQL, claimCaseId: SQL, actorId: SQL): SQL<boolean> {
  const same = (column: SQL) => sql`${normalizedActorIdSql(column)} = ${normalizedActorIdSql(actorId)}`;
  return sql<boolean>`EXISTS (
    SELECT 1 FROM claim_appeals rb_a, LATERAL (SELECT ${reviewAskedAtSql(sql`rb_a`)} AS asked_at) rb_b
     WHERE rb_a.pariwar_id = ${pariwarId} AND rb_a.claim_case_id = ${claimCaseId}
       AND (EXISTS (SELECT 1 FROM claim_verifier_decisions rb_v
                     WHERE rb_v.pariwar_id = rb_a.pariwar_id AND rb_v.claim_case_id = rb_a.claim_case_id AND rb_v.outcome = 'denied'
                       AND rb_v.decided_at <= rb_b.asked_at AND ${same(sql`rb_v.actor_id`)})
         OR EXISTS (SELECT 1 FROM claim_state_trustee_decisions rb_t
                     WHERE rb_t.pariwar_id = rb_a.pariwar_id AND rb_t.claim_case_id = rb_a.claim_case_id AND rb_t.outcome = 'denied'
                       AND rb_t.phase <> 'r9_outcome'
                       AND rb_t.decided_at <= rb_b.asked_at AND ${same(sql`rb_t.actor_id`)})
         OR EXISTS (SELECT 1 FROM claim_r9_voting_sessions rb_s
                      JOIN claim_r9_votes rb_r ON rb_r.pariwar_id = rb_s.pariwar_id AND rb_r.session_id = rb_s.session_id
                     WHERE rb_s.pariwar_id = rb_a.pariwar_id AND rb_s.claim_case_id = rb_a.claim_case_id AND rb_s.outcome = 'denied'
                       AND rb_s.finalized_at <= rb_b.asked_at AND rb_r.vote = 'deny' AND ${same(sql`rb_r.voter_actor_id`)}
                       AND NOT EXISTS (SELECT 1 FROM claim_r9_votes rb_n WHERE rb_n.pariwar_id = rb_r.pariwar_id AND rb_n.supersedes_vote_id = rb_r.vote_id))))`;
}

/** {@link refusedBeforeSql} for one person and one claim. */
export async function hasRefusedBefore(db: Db, pariwarId: PariwarId, claimCaseId: ClaimId, actorId: string): Promise<boolean> {
  const { rows } = await db.execute<{ refused: boolean }>(
    sql`SELECT ${refusedBeforeSql(sql`${pariwarId}::uuid`, sql`${claimCaseId}::uuid`, sql`${normalizeActorId(actorId)}::text`)} AS refused`,
  );
  return rows[0]?.refused === true;
}

export interface FamilyMark {
  /** The claim's review was WON: whoever votes on it now sees both sides (DL22). */
  readonly afterWonAppeal: boolean;
  /** When the family last sent something, by any way; `null` — nothing, or the reader refused the claim: ⛔ told which (AC6). */
  readonly familySentAt: Date | null;
}
const NO_MARK: FamilyMark = { afterWonAppeal: false, familySentAt: null };

/**
 * ⭐ DL18 — the mark on the staff pages, for a page of claims and ONE reader. ONE statement. A claim with ⛔ review is not in the answer: read it through
 * {@link familyMarkOf}. ⛔ A count, a word, a paper.
 */
export async function readFamilyMarks(db: Db, pariwarId: PariwarId, claimCaseIds: readonly string[], actorId: string): Promise<ReadonlyMap<string, FamilyMark>> {
  const marks = new Map<string, FamilyMark>();
  for (let from = 0; from < claimCaseIds.length; from += MARKS_CAP) {
    const slice = claimCaseIds.slice(from, from + MARKS_CAP);
    const { rows } = await db.execute<{ claim_case_id: string; won: boolean; sent_at: Date | string | null }>(sql`
      SELECT fm_a.claim_case_id, (fm_a.status = 'reversed') AS won,
             CASE WHEN ${refusedBeforeSql(sql`fm_a.pariwar_id`, sql`fm_a.claim_case_id`, sql`${normalizeActorId(actorId)}::text`)} THEN NULL
                  ELSE GREATEST((SELECT max(fm_s.recorded_at) FROM claim_appeal_statements fm_s WHERE fm_s.pariwar_id = fm_a.pariwar_id AND fm_s.appeal_id = fm_a.appeal_id),
                                (SELECT max(fm_p.uploaded_at) FROM claim_appeal_papers fm_p WHERE fm_p.pariwar_id = fm_a.pariwar_id AND fm_p.appeal_id = fm_a.appeal_id)) END AS sent_at
        FROM claim_appeals fm_a
       WHERE fm_a.pariwar_id = ${pariwarId}::uuid
         AND fm_a.claim_case_id IN (${sql.join(slice.map((c) => sql`${c}::uuid`), sql`, `)})`);
    for (const row of rows) marks.set(row.claim_case_id.toLowerCase(), { afterWonAppeal: row.won, familySentAt: row.sent_at === null ? null : new Date(row.sent_at) });
  }
  return marks;
}

export const familyMarkOf = (marks: ReadonlyMap<string, FamilyMark>, claimCaseId: string): FamilyMark => marks.get(claimCaseId.toLowerCase()) ?? NO_MARK;

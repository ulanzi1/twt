// "Is this number a member's?" — Story 13.3d (Task 1.3; `2026-12-07-559` (ii) / (iv), Trustee-ratified; the extent ruled `2026-12-09-571`
// Q1 A: ANY membership, ever, any Pariwar).
//
// A YES / NO keyed by the MEMBER blind index (class `member_mobile`, the fixed member namespace — `encryption.mobileBlindIndex`). ANY
// `member_identities` row counts, in ANY member state (withdrawn and erased included — the erasure keeps the blind index) and in ANY
// Pariwar: sign-in's reading of "a membership" (`2026-12-07-561` item 1). ⛔ `resolveMembersByMobile`, which names Pariwars and states:
// an officer learns only that the number belongs to a member — no Pariwar, no state, no id (I4).
//
// ONE predicate, two consumers in two apps (F21): the API's officer routes (registration, undo, allowed appeal) and the jobs
// number-overlap check (`apps/jobs` cannot import `@twt/api`). Nothing else duplicates this SQL.
//
// The pool is the cross-Pariwar SERVICE login (BYPASSRLS in production; `member_identities` is FORCE-RLS per Pariwar, so an RLS-bound
// connection would read nothing and answer "no"). The production `twt_service` grant for this read is roster Row 26's open gap.
// ⭐ DELIBERATE (code review 2026-12-09; checklist family 9) — this read bypasses the per-Pariwar tenant check on purpose: an officer's
// registration, undo or allowed appeal in ONE Pariwar learns a yes / no about a number held in ANY Pariwar. Why: `2026-12-09-571` Q1 A
// (Trustee-ratified) rules "a member's number" as ANY membership, ever, in any Pariwar, and "one number, one role" cannot be kept by
// reading one Pariwar; the Panel accepted the cost that an officer learns the number belongs or belonged to a member. The answer is a
// boolean (I4): no name, no Pariwar, no state, no id. ⛔ Re-examine when: Row 26 settles the service login's posture (a login that has
// the grants but is not BYPASSRLS answers "no" SILENTLY here — the overlap report CLI refuses such a login, this API path has no such
// guard); a consumer needs more than a yes / no (today both consumers — the API's officer routes and the jobs overlap report — ask only that);
// or the Panel narrows `-571` Q1 A.
// ⛔ A mobile, a hash or a result in any log line.

import type pg from 'pg';

/** The most member blind indexes one `memberNumbersHeld` statement binds. */
export const MEMBER_NUMBERS_HELD_BATCH = 500;

/** True iff ANY membership (any state, any Pariwar) holds this member blind index. */
export async function memberNumberHeld(pool: pg.Pool, memberBlindIndex: string): Promise<boolean> {
  const res = await pool.query('SELECT 1 FROM member_identities WHERE mobile_blind_index = $1 LIMIT 1', [memberBlindIndex]);
  return (res.rowCount ?? 0) > 0;
}

/**
 * The subset of `memberBlindIndexes` that ANY membership holds (the batch form of `memberNumberHeld` — the same rule), read in bounded
 * statements of `MEMBER_NUMBERS_HELD_BATCH`. An empty input reads nothing.
 */
export async function memberNumbersHeld(pool: pg.Pool, memberBlindIndexes: readonly string[]): Promise<Set<string>> {
  const held = new Set<string>();
  const unique = [...new Set(memberBlindIndexes)];
  for (let i = 0; i < unique.length; i += MEMBER_NUMBERS_HELD_BATCH) {
    const batch = unique.slice(i, i + MEMBER_NUMBERS_HELD_BATCH);
    const res = await pool.query<{ mobile_blind_index: string }>(
      'SELECT DISTINCT mobile_blind_index FROM member_identities WHERE mobile_blind_index = ANY($1::text[])',
      [batch],
    );
    for (const r of res.rows) held.add(r.mobile_blind_index);
  }
  return held;
}

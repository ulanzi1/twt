// The disaster window's monthly budget and priority order — Story 14.1 (Decision `2026-12-15-594` items 2, 3; AC4, DL2, DL3,
// N5, TR5, TR18, TR19).
//
// ⛔ Money: the budget counts CLAIM IDS already committed this month — ⛔ amount, contribution, pool or payment is read (N7).
// The IST month is computed IN SQL from the commit's one instant `at` (⛔ an import of `pool/spawn.js` — the gate's leg (iv));
// a test pins it to `deriveFreezeMonth`.

import { type SQL, sql } from 'drizzle-orm';

import type { Db } from '../db.js';
import type { PariwarId } from '../ids/index.js';
import { claims } from '../schema/claims.js';
import type { PariwarDisasterWindowRow } from '../schema/pariwar_disaster_windows.js';

/** One committable candidate as the priority order sees it. */
export interface DisasterBudgetCandidate {
  readonly claimCaseId: string;
  /** `claims.created_at` — the FILING instant. */
  readonly createdAt: Date;
}

/**
 * ⭐ The ONE place that decides WHICH waiting family goes first under a disaster window (DL3).
 *
 * ⭐ RATIFIED (2026-12-16, Decision `-595` item 2 — Trustee Panel, PQ1 option B; first built as an interim): the order of held families is
 * "first filed, first served" (`trustee-panel-routing-note-2026-12-15-14-1-held-family-order.md`): earliest `claims.created_at` first, ties by `claim_case_id`. Its stated cost: a claim filed EARLIER but approved
 * AFTER a hold began goes ahead of families already waiting ("first filed", ⛔ "first held"), and a family that filed late
 * waits longer. Were the Panel ever to rule otherwise, TWO adjacent definitions in THIS file would move TOGETHER: this function (the order the
 * survivors are committed in and the held list is recorded in) and `disasterPriorityOrderBy` (the SQL order of the commit's AND the
 * preview's candidate SELECT — it decides WHICH 500 claims are considered at all). Both the commit and the pending preview call
 * that one helper, and the filing instant is truncated to the MILLISECOND in SQL, exactly as the `Date` this function sorts on
 * carries it, so a tie falls to `claim_case_id` in BOTH places (a parity leg in `throttle.spec.ts` pins it).
 *
 * Pure; returns a NEW array (the input is not mutated). Lock order is ⛔ this order (TR4 — the commit still locks in UUID order).
 */
export function orderClaimsForDisasterBudget<T extends DisasterBudgetCandidate>(candidates: readonly T[]): T[] {
  return [...candidates].sort((a, b) => {
    const d = a.createdAt.getTime() - b.createdAt.getTime();
    if (d !== 0) return d;
    return a.claimCaseId < b.claimCaseId ? -1 : a.claimCaseId > b.claimCaseId ? 1 : 0;
  });
}

/**
 * ⭐ The SQL half of PQ1 B's order (ratified, `-595`; see `orderClaimsForDisasterBudget`): `ORDER BY` terms for the candidate SELECT of the
 * disaster-window commit AND of the pending preview — ONE definition so they cannot drift. The filing instant is truncated to the
 * millisecond (a JS `Date` cannot carry more), then `claim_case_id`.
 */
export function disasterPriorityOrderBy(): [SQL, typeof claims.claimCaseId] {
  return [sql`date_trunc('milliseconds', ${claims.createdAt})`, claims.claimCaseId];
}

/** The IST calendar month containing `at`, as [start, end) instants — computed by Postgres (the one clock). */
export async function istMonthBounds(db: Db, at: Date): Promise<{ start: Date; end: Date }> {
  const [row] = (
    await db.execute<{ start: Date | string; end: Date | string }>(sql`
      SELECT (date_trunc('month', ${at}::timestamptz AT TIME ZONE 'Asia/Kolkata') AT TIME ZONE 'Asia/Kolkata') AS start,
             ((date_trunc('month', ${at}::timestamptz AT TIME ZONE 'Asia/Kolkata') + interval '1 month') AT TIME ZONE 'Asia/Kolkata') AS "end"`)
  ).rows;
  if (!row) throw new Error('[disaster-window] istMonthBounds returned no row');
  const d = (v: Date | string) => (v instanceof Date ? v : new Date(v));
  return { start: d(row.start), end: d(row.end) };
}

export interface DisasterBudget {
  readonly monthlyClaimCap: number;
  /** Claims committed into this Pariwar's cycles this IST month since the window (or its `superseded` chain) began. */
  readonly committedThisMonth: number;
  /** `max(0, cap − committedThisMonth)` — floored: a supersede to a LOWER cap gives 0, ⛔ a negative. */
  readonly remaining: number;
}

/**
 * DL2 — the month's remaining budget for `window` at instant `at`. Counts `cardinality(committed_claim_ids)` over this Pariwar's
 * commits with `committed_at` in `at`'s IST month AND `committed_at ≥ max(activated_at, effective_from)` of the window OR of any
 * window it SUPERSEDED in an unbroken chain (`end_reason = 'superseded'` links only — an `expired` or `ended_early`
 * predecessor breaks it): a superseding window INHERITS the month's usage. A declaration never penalises commits made before
 * it existed. Binds `pariwar_id` explicitly.
 *
 * ⚠ The caller holds the Pariwar `disaster.commit:` lock and calls this BEFORE any per-claim lock (TR19).
 */
export async function computeDisasterBudget(
  db: Db,
  pariwarId: PariwarId,
  window: PariwarDisasterWindowRow,
  at: Date,
): Promise<DisasterBudget> {
  const { start, end } = await istMonthBounds(db, at);
  const [row] = (
    await db.execute<{ used: number | string | null }>(sql`
      WITH RECURSIVE chain AS (
        SELECT w.window_id, greatest(w.activated_at, w.effective_from) AS began
          FROM pariwar_disaster_windows w
         WHERE w.pariwar_id = ${pariwarId} AND w.window_id = ${window.windowId}
        UNION
        SELECT p.window_id, greatest(p.activated_at, p.effective_from)
          FROM pariwar_disaster_windows p
          JOIN chain c ON p.superseded_by_window_id = c.window_id
         WHERE p.pariwar_id = ${pariwarId} AND p.end_reason = 'superseded'
      )
      SELECT coalesce(sum(cardinality(f.committed_claim_ids)), 0) AS used
        FROM cycle_freeze_commits f
       WHERE f.pariwar_id = ${pariwarId}
         AND f.committed_at >= ${start}::timestamptz
         AND f.committed_at < ${end}::timestamptz
         AND f.committed_at >= (SELECT min(began) FROM chain)`)
  ).rows;
  const used = Number(row?.used ?? 0);
  return {
    monthlyClaimCap: window.monthlyClaimCap,
    committedThisMonth: used,
    remaining: Math.max(0, window.monthlyClaimCap - used),
  };
}

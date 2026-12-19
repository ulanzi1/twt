// The PER-PARIWAR SAHYOG TOTALS read — Story 11b.7 (Task 3; AC1–AC4; DL1 / DL2 / DL8).
// Decision `2026-12-19-614` (author-commit, admin-first producer).
//
// ⭐ C-3's PRODUCER, owned at Pariwar scope for the ADMIN consumer only. ⛔ No public or member surface
// reads this module; a public placement needs a trustee-attested entry (the public-vs-private matrix
// rule) and re-opens DL8's freshness answer.
//
// ── The four figures (DL2) ──────────────────────────────────────────────────────────────────────
//   · drives       — every `pools` row of the Pariwar, ALL lifecycle states, read-time.
//   · liveDrives   — `pools.current_state = 'live'`, read-time (the projector-written state cache —
//                    the same read every pool list makes; ⛔ no stream replay).
//   · contributions — ONLY when the confirmation ledger's coverage watermark covers `asOf`:
//       membersWithConfirmed — DISTINCT `member_id` over the LIVE SET (people, ⛔ not confirmations).
//       confirmedAmountInr   — Σ over pools of `poolDeliveredTotalInr(n_pool, fixed_amount)`.
//     Otherwise `{ kind: 'unavailable' }` — ⛔ NEVER `0` ("Unknown projection state must never
//     fabricate a clean member", 2026-08-05).
//
// The LIVE SET = ledger rows of the Pariwar live at `asOf` (the exported `liveAtInstant` — ⛔ never
// re-spelled), inner-joined to `pools` on `pool_id` + `pariwar_id`. ⭐ Both contribution figures come
// from ONE statement over that one set: under READ COMMITTED, two statements could each see a
// different set of committed confirmations.
//
// ── Three statements, one `asOf` (DL8) ──────────────────────────────────────────────────────────
// `asOf` is the CALLER's — the admin handler reads it ONCE from the database clock (`readDbNow`),
// because confirmations are stamped by DB `now()` and an app clock lagging it would drop a
// just-committed confirmation. ⛔ No cache, ⛔ no projection table.
//
// ⚠ An unscoped or mis-scoped call FABRICATES ZEROS: `pools`, the ledger and the coverage table are
// all RLS'd for `twt_app`, so a read outside the right scope sees nothing. Every statement here ALSO
// filters `pariwar_id` explicitly — RLS is a second fence, ⛔ not the only one.
//
// Transport-free, audit-free, decrypt-free: it reads ⛔ no personal data (the ledger carries a member
// UUID only). ⛔ It decides a RENDER, never a BENEFIT. Erased members still count (DL2 — the
// author's choice, so the member count and the amount describe the same confirmations).

import { eq, sql } from 'drizzle-orm';

import { liveAtInstant, readContributionProjectionContext } from '../contribution/facts.js';
import type { Db } from '../db.js';
import type { PariwarId } from '../ids/index.js';
import { memberContributionLedger } from '../schema/member_contribution_ledger.js';
import { pools } from '../schema/pools.js';
import { poolDeliveredTotalInr } from './delivered-total.js';

/** The two contribution figures, or the honest "we cannot tell yet". */
export type PariwarSahyogContributionTotals =
  | {
      readonly kind: 'counted';
      /** Distinct members with ≥1 live confirmation at `asOf` — PEOPLE, ⛔ not confirmations. */
      readonly membersWithConfirmed: number;
      /** Σ over pools of `poolDeliveredTotalInr(live confirmations, fixed_amount)`, whole rupees. */
      readonly confirmedAmountInr: number;
    }
  | {
      /** No coverage row, or `asOf` before `covered_from` — ⛔ never rendered as `0`. */
      readonly kind: 'unavailable';
    };

export interface PariwarSahyogTotals {
  /** The instant the contribution figures were read at (echoed from the caller). */
  readonly asOf: Date;
  /** Every pool of the Pariwar, all lifecycle states. */
  readonly drives: number;
  /** Pools whose state cache reads `live`. */
  readonly liveDrives: number;
  readonly contributions: PariwarSahyogContributionTotals;
}

/** The driver may surface `execute` results as `{rows}` or as a bare array; both are handled. */
function resultRows<T>(result: unknown): T[] {
  if (Array.isArray(result)) return result as T[];
  const rows = (result as { rows?: unknown }).rows;
  return Array.isArray(rows) ? (rows as T[]) : [];
}

/** Every count is cast `::int` in SQL; this asserts the driver honoured it (never a bigint string). */
function safeCount(label: string, v: unknown): number {
  if (typeof v !== 'number' || !Number.isSafeInteger(v) || v < 0) {
    throw new Error(`readPariwarSahyogTotals: ${label} is not a non-negative safe integer (${String(v)})`);
  }
  return v;
}

/** One pool's share of the live set: its live confirmations and the fixed amount they multiply. */
export interface PariwarSahyogLiveSetPool {
  readonly poolId: string;
  readonly fixedAmount: number;
  /** Live (confirmed, un-reversed at `asOf`) confirmations naming this pool. */
  readonly liveConfirmations: number;
}

/** The live set at `asOf`, reduced: distinct members, and per-pool confirmation counts. */
export interface PariwarSahyogLiveSet {
  readonly membersWithConfirmed: number;
  /** ⚠ A pool with ⛔ no live confirmation is ABSENT here (read it as `0`). */
  readonly byPool: readonly PariwarSahyogLiveSetPool[];
}

/**
 * The LIVE SET in ONE statement: ledger rows of the Pariwar live at `asOf` (`liveAtInstant`), inner-
 * joined to `pools` on `pool_id` + `pariwar_id`, reduced to the distinct-member count and the per-pool
 * confirmation counts. ⚠ Coverage-BLIND — it answers "what the ledger holds", ⛔ not "is that
 * complete"; {@link readPariwarSahyogTotals} is the gated entry point. Exported for the parity suite
 * (AC4), which pins the per-pool counts to `CONFIRMED_CONTRIBUTION_COUNT`.
 */
export async function readPariwarSahyogLiveSet(
  db: Db,
  pariwarId: PariwarId,
  asOf: Date,
): Promise<PariwarSahyogLiveSet> {
  // ⚠ Neither table is ALIASED: `liveAtInstant` renders `"member_contribution_ledger"."confirmed_at"`,
  // and Postgres rejects a base-table reference once the table is aliased. The outer columns are the
  // CTE's own output names.
  const result = await db.execute(sql`
    WITH live AS (
      SELECT ${memberContributionLedger.memberId} AS member_id,
             ${memberContributionLedger.poolId} AS pool_id,
             ${pools.fixedAmount} AS fixed_amount
        FROM ${memberContributionLedger}
        JOIN ${pools}
          ON ${pools.poolId} = ${memberContributionLedger.poolId}
         AND ${pools.pariwarId} = ${memberContributionLedger.pariwarId}
       WHERE ${memberContributionLedger.pariwarId} = ${pariwarId}
         AND ${liveAtInstant(asOf)}
    )
    SELECT (SELECT count(DISTINCT live.member_id)::int FROM live) AS members,
           live.pool_id AS pool_id,
           live.fixed_amount AS fixed_amount,
           count(*)::int AS n
      FROM live
     GROUP BY live.pool_id, live.fixed_amount`);
  const rows = resultRows<{ members: unknown; pool_id: string; fixed_amount: unknown; n: unknown }>(
    result,
  );

  // A Pariwar with ⛔ no live rows returns ⛔ no row — zero members.
  const membersWithConfirmed = rows.length === 0 ? 0 : safeCount('members', rows[0]!.members);
  const byPool = rows.map((r) => {
    const fixedAmount = r.fixed_amount;
    if (typeof fixedAmount !== 'number' || !Number.isSafeInteger(fixedAmount)) {
      throw new Error(`readPariwarSahyogTotals: fixed_amount is not an integer (${String(fixedAmount)})`);
    }
    return { poolId: r.pool_id, fixedAmount, liveConfirmations: safeCount('n', r.n) };
  });
  return { membersWithConfirmed, byPool };
}

/**
 * Read a Pariwar's Sahyog totals as of `asOf` (DL1 / DL2 / DL8). Three statements: the coverage
 * context, the pool counts, and — only when covered — ONE statement over the live set.
 */
export async function readPariwarSahyogTotals(
  db: Db,
  pariwarId: PariwarId,
  asOf: Date,
): Promise<PariwarSahyogTotals> {
  // (1) Coverage — reused, ⛔ never a second `SELECT … FROM contribution_projection_coverage`.
  // Covered iff a row exists AND `asOf >= covered_from` (existence AND a lower bound; `0094`).
  const { coveredFrom } = await readContributionProjectionContext(db, pariwarId, asOf);
  const covered = coveredFrom !== null && asOf.getTime() >= coveredFrom.getTime();

  // (2) The pool counts — every state, and `live`. Coverage-independent.
  const [poolRow] = await db
    .select({
      drives: sql<number>`count(*)::int`,
      liveDrives: sql<number>`(count(*) FILTER (WHERE ${pools.currentState} = 'live'))::int`,
    })
    .from(pools)
    .where(eq(pools.pariwarId, pariwarId));
  const drives = safeCount('drives', poolRow?.drives ?? 0);
  const liveDrives = safeCount('liveDrives', poolRow?.liveDrives ?? 0);

  if (!covered) {
    return { asOf, drives, liveDrives, contributions: { kind: 'unavailable' } };
  }

  // (3) ONE statement over the live set (both contribution figures from the same snapshot).
  const live = await readPariwarSahyogLiveSet(db, pariwarId, asOf);
  let confirmedAmountInr = 0;
  for (const p of live.byPool) {
    confirmedAmountInr += poolDeliveredTotalInr(p.liveConfirmations, p.fixedAmount);
  }
  safeCount('confirmedAmountInr', confirmedAmountInr);
  const membersWithConfirmed = live.membersWithConfirmed;

  return {
    asOf,
    drives,
    liveDrives,
    contributions: { kind: 'counted', membersWithConfirmed, confirmedAmountInr },
  };
}

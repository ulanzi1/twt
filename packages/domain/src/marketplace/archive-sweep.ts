// The archive sweep's DOMAIN half — Story 12.6 (Decision `2026-12-04-552` QE3, QE4, QE11; 12.1 carried items C2 (a), (c),
// (d) and RVD5's archive leg; 12.5b KB-5).
//
// An offer ENDS when its end date passes (`valid_until_reached`) or its last place goes (`slot_capacity_exhausted`); a
// 5-minute pg-boss cron (`apps/jobs/src/scheduler/module-archive.ts`) records it through 12.1's `archiveModule`, actor
// `system`. This file holds ONLY the pieces the job needs from the domain: the due SCAN, the outcome CLASSIFIER and the one
// list of PENDING send statuses both the scan and the job's recheck read (`PENDING_SEND_STATUSES`) —
// the activation sweep's twin (`activation-sweep.ts`). ⛔ `withCompensatingAudit` here (I3 / `-427` QE15): the audit
// pairing — and the per-candidate `withPariwarScope` transaction that calls `archiveModule` — are the job's.
//
// The member never depended on this: the shelf's own rule (`shelf.ts` `OFFERABLE_MODULE_SQL`) already hides an offer
// outside its window or out of places, and stays the member-facing gate (QE10, I1). The sweep makes the RECORD agree.
//
// ── The scan ──────────────────────────────────────────────────────────────────────────────────────
// ONE statement, a `UNION ALL` of two arms, UNSCOPED and CROSS-TENANT on the SERVICE pool (`twt_service` SELECT + UPDATE on
// `marketplace_modules`, 0195), judged against DB `now()` (⛔ an app clock):
//   • arm 1 `valid_until_reached` — `current_state <> 'archived' AND valid_until <= now()`: a draft, scheduled OR active
//     offer past its end (C2 (c) — 12.2's activation scan never touches a scheduled offer whose window passed). Index
//     `marketplace_modules_unarchived_valid_until_idx` (0230).
//   • arm 2 `slot_capacity_exhausted` — `current_state = 'active' AND slots_remaining = 0 AND valid_until > now()`. Index
//     `marketplace_modules_active_no_places_idx` (0230). The `valid_until > now()` makes the arms DISJOINT: an offer in
//     BOTH conditions is selected ONCE, as `valid_until_reached` — the precedence rule (QE3: the admin's own declared end,
//     legal from every non-archived state; both reasons have the same lead outcome, `-483` QE22 — delivered).
//   • QE11 (B) — on BOTH arms: ⛔ an offer while any of its sends is pending (`marketplace_lead_handoffs.status IN ('due',
//     'attempting')`, index `marketplace_lead_handoffs_pariwar_module_idx`). An archived offer can no longer be withdrawn,
//     and a withdraw is the Trust's only stop of a pending send (`module_withdrawn`), so the archive waits until there is
//     nothing left to stop — at most ≈ 33 h after the last lead (retries + hold). Recorded cost: the admin console reads
//     "Live" until then; members are unaffected (the shelf hides it).
//   • `partner_form` offers (KB-5): `slot_capacity` NULL ⇒ `slots_remaining` NULL ⇒ never in arm 2, and no handoff row ever
//     exists for them, so arm 1 archives them at their end without waiting.
//   • Oldest end first (`valid_until, module_id`), at most 500 per tick; the rest are picked up by the next tick.
// ⚠ Under an RLS-bound (⛔ BYPASSRLS) jobs login this scan returns ZERO rows with NO error — the job checks
// `smsDelivery.canReadAcrossPariwars` FIRST (roster Row 26 `jobs-db-role`; story TR2).

import type pg from 'pg';

import { moduleId as toModuleId, pariwarId as toPariwarId, type ModuleId, type PariwarId } from '../ids/index.js';
import { clampLimit } from '../pagination.js';
import type { LeadHandoffStatus } from '../schema/marketplace_lead_handoffs.js';
import { ModuleIllegalTransitionError } from './errors.js';

/**
 * The handoff statuses that make a send PENDING (QE11 (B)) — one the Trust can still stop by withdrawing the offer. The
 * other three (`delivered`, `failed_delivery`, `cancelled`) are settled — ⚠ `failed_delivery` is "finally failed" by
 * `-552` item 4, yet staff `requeueLeadHandoff` can re-drive it to `due` (no production caller yet; carried to K-3). ONE
 * list for BOTH readers of the rule: the scan
 * below and the job's recheck under the module lock (`apps/jobs/src/scheduler/module-archive.ts`) — a status added to one
 * copy only would make the two disagree, and nothing would say so (12.6 review R12.6-8).
 */
export const PENDING_SEND_STATUSES = ['due', 'attempting'] as const satisfies readonly LeadHandoffStatus[];
/** The same list as an SQL `IN (…)` body. Built from the constant above — ⛔ any input — so it is safe to interpolate. */
export const PENDING_SEND_STATUS_SQL_LIST = PENDING_SEND_STATUSES.map((s) => `'${s}'`).join(', ');

/** A pool (the job) or a client (a spec's rolled-back transaction that PLANTED the rows — story TR3). */
type Queryable = Pick<pg.Pool, 'query'> | Pick<pg.PoolClient, 'query'>;

/** At most this many due modules per tick (default AND cap). */
export const MODULE_ARCHIVE_SCAN_LIMIT = { default: 500, cap: 500 } as const;

/** The two reasons the SYSTEM records (⛔ `trustee_archived` — a person's decision; refused under `system` twice, G1). */
export type AutomaticArchiveReason = 'valid_until_reached' | 'slot_capacity_exhausted';

/** One due module: what the job needs to open the right Pariwar's scope and archive it with the right reason. */
export interface DueArchiveModule {
  readonly pariwarId: PariwarId;
  readonly moduleId: ModuleId;
  readonly reason: AutomaticArchiveReason;
}

/**
 * The modules due to be archived at DB `now()` — see the header for the two arms, the precedence rule and the pending-send
 * wait. `asOf` is a TEST-ONLY override that replaces `now()`; ⚠ it serves only "⛔ selected" legs — an `asOf` LATER than
 * real time selects a module whose real end is still ahead, which `archiveModule` (real DB `now()`) then refuses.
 */
export async function selectDueArchiveModules(
  q: Queryable,
  opts: { asOf?: Date; limit?: number } = {},
): Promise<DueArchiveModule[]> {
  const limit = clampLimit(opts.limit, MODULE_ARCHIVE_SCAN_LIMIT);
  const at = opts.asOf === undefined ? 'now()' : '$2::timestamptz';
  const params: unknown[] = opts.asOf === undefined ? [limit] : [limit, opts.asOf.toISOString()];
  // Each arm is ordered and limited on its own (served by its index), then the union is; the top N of a union is the top N
  // of its arms' top Ns.
  const noPendingSend = `NOT EXISTS (
            SELECT 1 FROM marketplace_lead_handoffs h
             WHERE h.pariwar_id = m.pariwar_id AND h.module_id = m.module_id AND h.status IN (${PENDING_SEND_STATUS_SQL_LIST}))`;
  const res = await q.query<{ pariwar_id: string; module_id: string; reason: AutomaticArchiveReason }>(
    `SELECT pariwar_id, module_id, reason FROM (
       (SELECT m.pariwar_id, m.module_id, m.valid_until, 'valid_until_reached'::text AS reason
          FROM marketplace_modules m
         WHERE m.current_state <> 'archived' AND m.valid_until <= ${at}
           AND ${noPendingSend}
         ORDER BY m.valid_until, m.module_id
         LIMIT $1)
       UNION ALL
       (SELECT m.pariwar_id, m.module_id, m.valid_until, 'slot_capacity_exhausted'::text AS reason
          FROM marketplace_modules m
         WHERE m.current_state = 'active' AND m.slots_remaining = 0 AND m.valid_until > ${at}
           AND ${noPendingSend}
         ORDER BY m.valid_until, m.module_id
         LIMIT $1)
     ) due
     ORDER BY valid_until, module_id
     LIMIT $1`,
    params,
  );
  return res.rows.map((r) => ({
    pariwarId: toPariwarId(r.pariwar_id),
    moduleId: toModuleId(r.module_id),
    reason: r.reason,
  }));
}

/**
 * PURE. How the job counts a failed archive (QE4 — RVD5's archive leg; the commands gain ⛔ replay arm):
 *   - `ModuleIllegalTransitionError` — the LOCKED row is already `archived` (a racing withdraw, or an earlier tick): every
 *     non-archived state may legally archive, so this is the ONLY illegal case ⇒ `'skipped'`. The row is never re-selected.
 *   - ANYTHING else ⇒ `'failed'` (logged; the next tick retries). ⚠ `ModuleArchiveReasonNotSatisfiedError` included: in
 *     production it is unreachable (time only moves forward, `valid_until` is immutable, places never rise), so seeing it
 *     means a bug — ⛔ swallow it (story TR7). Cache / stream drift (`ModuleStreamConcurrencyError`, 12.1 RVD2 — no repair
 *     path yet) is `failed` on every tick, as in the activation sweep (deferred RD1).
 */
export function classifyArchiveOutcome(err: unknown): 'skipped' | 'failed' {
  return err instanceof ModuleIllegalTransitionError ? 'skipped' : 'failed';
}

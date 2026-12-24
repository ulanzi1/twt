// The PATTERN DETECTION reads — Story 13.6 (Task 2.2; AC1; I1, I2, I4, I7; decision `2026-12-24-628` QE1 A, QE2 A, QE11 A, QE12 A).
//
// ONE read, READ-ONLY, for the hourly sweep (`apps/jobs/src/scheduler/field-worker-signal-sweep.ts` — the one reviewed `ALLOWED` entry
// the reach fence names for this module, QE11 A; the API reads patterns from `field_worker_signals`, ⛔ from here). The sweep's Pariwar
// SOURCE, `findSignalPariwars`, lives in `field-worker/signals.ts`: it reads `field_workers` only, across tenants on a POOL — and every
// export of THIS module refuses a pool (the transaction-bound handle rule, AT8 v2 i; `handle.spec.ts`).
//   · `findSignalCandidates` — inside ONE Pariwar's scoped transaction (`assertTxBoundScope` first — I4), the (worker, kind) pairs whose
//     numbers have crossed a threshold: `many_signups` (captures of the worker's code in the last `manySignupsWindowHours` reach
//     `manySignupsCount`) and `few_identity_checked` (of the people who used the code between `fewCheckedLookbackDays` and
//     `fewCheckedAgeDays` ago, at least `fewCheckedMin`, and fewer than `fewCheckedPercent` % of them identity-checked).
//
// ⭐ What a candidate is built from (one definition each — TR3, ⛔ copy-paste):
//   · the swept workers (QE12 A): `active`, and `suspended` with reason `under_review` (the code is still accepted and its credit held —
//     `-493` A, `-454` Q6 C); ⛔ `pending_kyc`, ⛔ another suspension, ⛔ `terminated`;
//   · the worker's code joined by HOLDER-AT-CAPTURE (`fwac.allocated_at <= ma.captured_at`, as `judgedCtes` / `resolveAttribution` do — a
//     worker holds at most one code, never reassigned, F4);
//   · 13.3b's line filter (`lineFilterSql` — a member erased BEFORE Submit leaves; one erased after joining stays) on EVERY line;
//   · "identity checked" = `IDENTITY_CHECKED_SQL` over `stepsFromSql`'s KYC row `k` (LOCKSTEP-pinned to `isKycIdentityVerified`);
//   · ⛔ a fee ratio (TR4 — the joining fee is optional; "fee not paid" would flag every worker of a fee-optional Pariwar).
// ⭐ I7 — no re-flag loop, no audit noise: a (worker, kind) with an OPEN pattern is ⛔ a candidate (so a still-open pattern writes nothing
//   each hour); after a REVIEWED one, only captures AFTER its `reviewed_at` count (the floor), and the window starts there.
// ⭐ TR11 — every window is an INSTANT on the DATABASE clock (`now()` — the transaction start) inside the SQL; ⛔ a `now` argument, ⛔ IST dates.
// ⭐ I4 — `pariwar_id = $1` in EVERY relation the statements read (the jobs login is BYPASSRLS: RLS does ⛔ separate the sweep's Pariwars).
// ⭐ The plan (Task 2.4): `member_attribution` is reached per CODE through a LATERAL, so `member_attribution_pariwar_source_idx`
//   `(pariwar_id, attribution_source, captured_at DESC, attribution_id DESC)` seeks on all three columns — ⛔ a Pariwar-wide scan.
// ⛔ Read here: a member's name, mobile or id leaving the statement (the counts are aggregates), a receipt, a contribution, a payment.
// ⛔ Written here: anything (I1) — the sweep opens patterns through `field-worker/signals.ts`.

import type pg from 'pg';

import { JOINING_EVENT_TYPES } from '../claim/membership-check-read.js';
import type { FieldWorkerId, PariwarId } from '../ids/index.js';
import { IDENTITY_CHECKED_SQL, lineFilterSql, stepsFromSql } from '../member-attribution/read.js';
import { clampLimit } from '../pagination.js';
import type { FieldWorkerSignalKind } from '../schema/field_worker_signals.js';
import { assertTxBoundScope } from './tx-guard.js';

/** The thresholds in force (QE2 A — parsed ONCE from env in `apps/jobs/src/boot.ts`; snapshotted on each opened row). */
export interface FieldWorkerSignalThresholds {
  /** `many_signups`: captures within the window that open a pattern (> 0). */
  readonly manySignupsCount: number;
  /** `many_signups`: the window, in hours (> 0). */
  readonly manySignupsWindowHours: number;
  /** `few_identity_checked`: the fewest people counted before a percentage means anything (> 0). */
  readonly fewCheckedMin: number;
  /** `few_identity_checked`: the oldest capture counted, in days ago (> `fewCheckedAgeDays`). */
  readonly fewCheckedLookbackDays: number;
  /** `few_identity_checked`: the newest capture counted, in days ago — a person is given this long to be checked (> 0). */
  readonly fewCheckedAgeDays: number;
  /** `few_identity_checked`: opened when FEWER than this percent are identity-checked (1–99). */
  readonly fewCheckedPercent: number;
}

/** One (worker, kind) whose numbers crossed a threshold — what `openSignals` writes, with the thresholds snapshotted. */
export interface FieldWorkerSignalCandidate {
  readonly fieldWorkerId: FieldWorkerId;
  readonly kind: FieldWorkerSignalKind;
  readonly windowFrom: Date;
  readonly windowTo: Date;
  /** `many_signups`: captures in the window; `few_identity_checked`: the people counted. */
  readonly observed: number;
  /** `few_identity_checked` only: how many of them were identity-checked; `null` for `many_signups`. */
  readonly checked: number | null;
}

/** The most candidates one Pariwar yields per kind — a bound, ⛔ a tuning knob. */
export const SIGNAL_CANDIDATES_MAX = 500;

/** The swept workers (QE12 A) — ⭐ the SQL twin of the rule: `active`, or `suspended` for `under_review`. */
const SWEPT_WORKER_SQL = `(fw.current_state = 'active' OR (fw.current_state = 'suspended' AND fw.state_reason_code = 'under_review'))`;

/** The swept workers of `$1` and their code — the head every statement below shares. */
const WORKERS_CTE = `workers AS MATERIALIZED (
    SELECT fw.field_worker_id, fwac.code, fwac.allocated_at
      FROM field_workers fw
      JOIN field_worker_attribution_codes fwac ON fwac.pariwar_id = fw.pariwar_id AND fwac.field_worker_id = fw.field_worker_id
     WHERE fw.pariwar_id = $1 AND ${SWEPT_WORKER_SQL}
  )`;

/** The I7 floor and open-exclusion for the worker aliased `w` and the literal kind `kind` (a closed value, ⛔ user input). */
function floorLateral(kind: FieldWorkerSignalKind): string {
  return `LEFT JOIN LATERAL (
      SELECT max(s.reviewed_at) AS floor FROM field_worker_signals s
       WHERE s.pariwar_id = $1 AND s.field_worker_id = w.field_worker_id AND s.kind = '${kind}' AND s.status = 'reviewed'
    ) f ON true`;
}
function noOpenSql(kind: FieldWorkerSignalKind): string {
  return `NOT EXISTS (
      SELECT 1 FROM field_worker_signals o
       WHERE o.pariwar_id = $1 AND o.field_worker_id = w.field_worker_id AND o.kind = '${kind}' AND o.status = 'open')`;
}

/**
 * `many_signups` — `$1` Pariwar, `$2` joining types, `$3` window hours, `$4` count, `$5` limit. The window starts at the later of
 * `now() - window` and the last review (I7) and ENDS at `now()` (the row's `window_to`): ⚠ a review (or a capture) that COMMITS after this
 * transaction began carries an instant later than its `now()`, so without the upper bound `window_from` could be >= `window_to` and the
 * insert would fail `field_worker_signals_window_check` (23514) on every tick until the clock passed the floor (13.6 review). Hence
 * `captured_at <= now()`, and `window_from < now()` as the belt for the CHECK (`window_from < window_to`).
 */
export const MANY_SIGNUPS_CANDIDATES_SQL = `WITH ${WORKERS_CTE}
SELECT w.field_worker_id, g.window_from, now() AS window_to, c.observed
  FROM workers w
  ${floorLateral('many_signups')}
  CROSS JOIN LATERAL (SELECT greatest(now() - make_interval(hours => $3::int), f.floor) AS window_from) g
  CROSS JOIN LATERAL (
    SELECT count(*)::int AS observed
      FROM member_attribution ma
     WHERE ma.pariwar_id = $1 AND ma.attribution_source = w.code
       AND ma.captured_at >= g.window_from AND (f.floor IS NULL OR ma.captured_at > f.floor)
       AND ma.captured_at <= now()
       AND ma.captured_at >= w.allocated_at
       AND ${lineFilterSql('ma', '$2')}
  ) c
 WHERE ${noOpenSql('many_signups')} AND g.window_from < now() AND c.observed >= $4::int
 ORDER BY w.field_worker_id
 LIMIT $5`;

/**
 * `few_identity_checked` — `$1` Pariwar, `$2` joining types, `$3` lookback days, `$4` age days, `$5` min people, `$6` percent, `$7` limit.
 * The people counted are the lines captured between `now() - lookback` (or after the last review — I7) and `now() - age`.
 * ⚠ The denominator is EVERYONE who typed the code in that band, incl. people who gave up before the check — so a worker whose prospects
 * often give up looks like a ring; that is why it is only a pattern (the cost is stated in `docs/field-worker-anti-fraud.md`).
 */
export const FEW_CHECKED_CANDIDATES_SQL = `WITH ${WORKERS_CTE},
  lines AS MATERIALIZED (
    SELECT w.field_worker_id, g.window_from, ma.attribution_id, ma.member_id, ma.captured_at
      FROM workers w
      ${floorLateral('few_identity_checked')}
      CROSS JOIN LATERAL (SELECT greatest(now() - make_interval(days => $3::int), f.floor) AS window_from) g
      JOIN LATERAL (
        SELECT ma.attribution_id, ma.member_id, ma.captured_at
          FROM member_attribution ma
         WHERE ma.pariwar_id = $1 AND ma.attribution_source = w.code
           AND ma.captured_at >= g.window_from AND ma.captured_at < now() - make_interval(days => $4::int)
           AND (f.floor IS NULL OR ma.captured_at > f.floor)
           AND ma.captured_at >= w.allocated_at
           AND ${lineFilterSql('ma', '$2')}
      ) ma ON true
     WHERE ${noOpenSql('few_identity_checked')}
  )
SELECT l.field_worker_id, min(l.window_from) AS window_from, now() - make_interval(days => $4::int) AS window_to,
       count(*)::int AS observed, count(*) FILTER (WHERE ${IDENTITY_CHECKED_SQL})::int AS checked
  FROM ${stepsFromSql({ lines: 'lines', l: 'l', pariwar: '$1', joiningTypes: '$2' })}
 GROUP BY l.field_worker_id
HAVING count(*) >= $5::int AND count(*) FILTER (WHERE ${IDENTITY_CHECKED_SQL}) * 100 < $6::int * count(*)
 ORDER BY l.field_worker_id
 LIMIT $7`;

/**
 * The (worker, kind) pairs of ONE Pariwar whose numbers crossed a threshold (AC1). `client` MUST be one connection inside a transaction
 * scoped to `pariwarId` (`assertTxBoundScope` — I4); every statement binds `pariwarId`. READ-ONLY (I1). ⛔ A pair with an open pattern
 * (I7). At most `SIGNAL_CANDIDATES_MAX` per kind; ordered by worker id.
 */
export async function findSignalCandidates(
  client: pg.PoolClient,
  input: { pariwarId: PariwarId; thresholds: FieldWorkerSignalThresholds; limit?: number },
): Promise<FieldWorkerSignalCandidate[]> {
  await assertTxBoundScope(client, input.pariwarId);
  const t = input.thresholds;
  const limit = clampLimit(input.limit, { default: SIGNAL_CANDIDATES_MAX, cap: SIGNAL_CANDIDATES_MAX });
  const joining = [...JOINING_EVENT_TYPES];
  const many = await client.query<{ field_worker_id: string; window_from: Date; window_to: Date; observed: number }>(MANY_SIGNUPS_CANDIDATES_SQL, [
    input.pariwarId,
    joining,
    t.manySignupsWindowHours,
    t.manySignupsCount,
    limit,
  ]);
  const few = await client.query<{ field_worker_id: string; window_from: Date; window_to: Date; observed: number; checked: number }>(
    FEW_CHECKED_CANDIDATES_SQL,
    [input.pariwarId, joining, t.fewCheckedLookbackDays, t.fewCheckedAgeDays, t.fewCheckedMin, t.fewCheckedPercent, limit],
  );
  return [
    ...many.rows.map((r) => ({
      fieldWorkerId: r.field_worker_id as FieldWorkerId,
      kind: 'many_signups' as const,
      windowFrom: r.window_from,
      windowTo: r.window_to,
      observed: r.observed,
      checked: null,
    })),
    ...few.rows.map((r) => ({
      fieldWorkerId: r.field_worker_id as FieldWorkerId,
      kind: 'few_identity_checked' as const,
      windowFrom: r.window_from,
      windowTo: r.window_to,
      observed: r.observed,
      checked: r.checked,
    })),
  ];
}

// "Members brought in" — Story 13.4 (Task 5; AC1, AC2, AC4, AC7, AC11; I4; decisions `2026-12-10-576` RP1–RP4, `2026-11-27-522` F3 A,
// `2026-12-10-577` Q2 A / Q4 A, `2026-12-10-578` Q1 A / Q2 C).
//
// Pure Zod, snake_case wire, EVERY object `.strict()` — the nested ones too (Zod's `.strict()` is shallow). ⛔ `@twt/domain` import.
//   · `GET …/p/:pariwarId/field-workers/brought-in`                   → `FieldWorkerBroughtInSummary` (`field_worker.read_brought_in_counts`)
//   · `GET …/p/:pariwarId/field-workers/:fieldWorkerId/brought-in`    → `FieldWorkerBroughtInMembersPage` (`field_worker.read_brought_in`)
//   · `GET …/p/:pariwarId/field-workers/brought-in/allocation-flags`  → `FieldWorkerAllocationFlagsPage` (`field_worker.read_brought_in`)
// ⭐ I4 — a member line carries ONLY F3 A's fields: ⛔ phone, member id, ID number, document, nominee, health answer, UTR, amount,
//   receipt id, member state, the contribution's DATE. The worker's CODE appears ONLY in the members page header (`-577` Q4 A) — ⛔ on
//   the counts page (`-517`: the code read is ratified for an active worker).
// ⭐ "meets_all" is the build's name for "meets both" (`-578` Q1 A: identity checked ∧ the joining fee within 30 days of Submit) — a
//   COUNT, ⛔ money (I7). Rates are derived by the client, ⛔ sent.

import { z } from 'zod';

import { Cursor } from '../_common/pagination.js';
import { Iso8601Datetime, UuidString } from '../_common/primitives.js';
import { FieldWorkerState } from './enums.js';

/** The NUL character — a Postgres text parameter cannot carry it (22021 ⇒ a 500); built, ⛔ written as an escape. */
const NUL = String.fromCharCode(0);

/** Both pages: 25 a page at most (a bulk-PII guard; the drill-down's audit locator is at its 1,024-character edge at 25). */
export const FIELD_WORKER_BROUGHT_IN_MAX_LIMIT = 25;
/** Each query's OWN default — ⛔ the worker list's 20. */
export const FIELD_WORKER_BROUGHT_IN_DEFAULT_LIMIT = 25;
/** The flags section shows the newest 200 at most — the domain's clamp (more cannot be detected; `at_limit` says exactly 200 came). */
export const FIELD_WORKER_ALLOCATION_FLAGS_SHOWN_MAX = 200;

/** The three standings of a joined line (I3) — the build's names; the screen labels are the admin module's. */
export const FIELD_WORKER_BROUGHT_IN_STANDINGS = ['meets_all', 'can_still_meet', 'can_no_longer_meet'] as const;
export const FieldWorkerBroughtInStanding = z.enum(FIELD_WORKER_BROUGHT_IN_STANDINGS);
export type FieldWorkerBroughtInStanding = z.output<typeof FieldWorkerBroughtInStanding>;

const IsoDay = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const Count = z.number().int().min(0);

/** The counts of a set of lines — `used_code` over every line; the rest over the JOINED lines only. */
const COUNTS_SHAPE = {
  used_code: Count,
  joined: Count,
  joined_identity_checked: Count,
  fee_within_30_days: Count,
  joined_first_contribution: Count,
  meets_all: Count,
  can_still_meet: Count,
  can_no_longer_meet: Count,
} as const;

export const FieldWorkerBroughtInCounts = z.object(COUNTS_SHAPE).strict();
export type FieldWorkerBroughtInCounts = z.output<typeof FieldWorkerBroughtInCounts>;

export const FieldWorkerBroughtInDistrictRow = z.object({ district: z.string(), ...COUNTS_SHAPE }).strict();
export type FieldWorkerBroughtInDistrictRow = z.output<typeof FieldWorkerBroughtInDistrictRow>;

/** One worker on the counts page — ⛔ `code` (`-517`). `state` is the WORKER's. */
export const FieldWorkerBroughtInWorkerRow = z
  .object({ field_worker_id: UuidString, name: z.string(), district: z.string(), state: FieldWorkerState, ...COUNTS_SHAPE })
  .strict();
export type FieldWorkerBroughtInWorkerRow = z.output<typeof FieldWorkerBroughtInWorkerRow>;

/**
 * The counts page's query. `district` selects the DISTRICT VIEW (RP3) and is the gate's target at the district dimension (RP2) —
 * `FieldWorkerListQuery`'s rule copied (that schema REQUIRES `state`): 1–200 characters, ⛔ a NUL, matched VERBATIM (⛔ trimmed). A
 * Zod failure is 400 `request.validation`, BEFORE the hooks.
 */
export const FieldWorkerBroughtInSummaryQuery = z
  .object({
    district: z
      .string()
      .min(1)
      .max(200)
      .refine((d) => !d.includes(NUL), 'district must not contain NUL')
      .optional(),
    cursor: Cursor.optional(),
    limit: z.coerce.number().int().min(1).max(FIELD_WORKER_BROUGHT_IN_MAX_LIMIT).default(FIELD_WORKER_BROUGHT_IN_DEFAULT_LIMIT),
  })
  .strict();
export type FieldWorkerBroughtInSummaryQuery = z.output<typeof FieldWorkerBroughtInSummaryQuery>;

/**
 * The counts page (AC1). First page (no `cursor`): the whole-Pariwar view fills `pariwar`, every `districts` row and
 * `code_not_matched`; the district view has `pariwar: null`, `code_not_matched: null` and its own `districts` row only. Later pages:
 * all three `null`. `opens_member_lines` — does the caller hold `field_worker.read_brought_in` here (RP4)?
 */
export const FieldWorkerBroughtInSummary = z
  .object({
    pariwar: FieldWorkerBroughtInCounts.nullable(),
    districts: z.array(FieldWorkerBroughtInDistrictRow).nullable(),
    code_not_matched: Count.nullable(),
    items: z.array(FieldWorkerBroughtInWorkerRow).max(FIELD_WORKER_BROUGHT_IN_MAX_LIMIT),
    next_cursor: z.string().nullable(),
    opens_member_lines: z.boolean(),
  })
  .strict();
export type FieldWorkerBroughtInSummary = z.output<typeof FieldWorkerBroughtInSummary>;

/** The drill-down's path. */
export const FieldWorkerBroughtInMembersParams = z.object({ pariwarId: UuidString, fieldWorkerId: UuidString }).strict();
export type FieldWorkerBroughtInMembersParams = z.output<typeof FieldWorkerBroughtInMembersParams>;

/** The drill-down's query — `status` filters by the ONE standing (I3); a cursor is tied to its status and worker (AC2). */
export const FieldWorkerBroughtInMembersQuery = z
  .object({
    status: z.enum(['all', ...FIELD_WORKER_BROUGHT_IN_STANDINGS]).default('all'),
    cursor: Cursor.optional(),
    limit: z.coerce.number().int().min(1).max(FIELD_WORKER_BROUGHT_IN_MAX_LIMIT).default(FIELD_WORKER_BROUGHT_IN_DEFAULT_LIMIT),
  })
  .strict();
export type FieldWorkerBroughtInMembersQuery = z.output<typeof FieldWorkerBroughtInMembersQuery>;

/**
 * One member a worker brought in (F3 A, I4). `name: null` — no KYC name, or erased after joining (`-577` Q2 A). `fee_paid_on` — the
 * IST day of the earliest payment. `first_contribution` — information only (`-578` Q2 C), ⛔ its date. `standing` is computed by the
 * server on the DB clock — the client ⛔ recomputes it.
 */
export const FieldWorkerBroughtInMemberLine = z
  .object({
    attribution_id: UuidString,
    name: z.string().nullable(),
    district: z.string().nullable(),
    joined_on: IsoDay,
    fee_paid: z.boolean(),
    fee_paid_on: IsoDay.nullable(),
    fee_within_30_days: z.boolean(),
    identity_checked: z.boolean(),
    first_contribution: z.boolean(),
    standing: FieldWorkerBroughtInStanding,
  })
  .strict();
export type FieldWorkerBroughtInMemberLine = z.output<typeof FieldWorkerBroughtInMemberLine>;

/** The drill-down page (AC2): the worker's name and code (any state; `null` — never held one) and the Pariwar's name, once. */
export const FieldWorkerBroughtInMembersPage = z
  .object({
    field_worker_name: z.string(),
    field_worker_code: z.string().regex(/^[0-9]{6}$/).nullable(),
    pariwar_name: z.string(),
    items: z.array(FieldWorkerBroughtInMemberLine).max(FIELD_WORKER_BROUGHT_IN_MAX_LIMIT),
    next_cursor: z.string().nullable(),
  })
  .strict();
export type FieldWorkerBroughtInMembersPage = z.output<typeof FieldWorkerBroughtInMembersPage>;

/** One code-allocation flag (13.2 C3 / this story's C9): the admin's display snapshot — ⛔ `actor_id`, ⛔ `pariwar_id`. */
export const FieldWorkerAllocationFlag = z
  .object({ flag_id: UuidString, attempts: z.number().int().min(1), actor_display: z.string(), flagged_at: Iso8601Datetime })
  .strict();
export type FieldWorkerAllocationFlag = z.output<typeof FieldWorkerAllocationFlag>;

/**
 * The flags section (AC7). A NAMED array (`flags`), ⛔ `items`, and ⛔ a `limit` param: the list is bounded by the domain's clamp at
 * 200 (the forced-pagination gate examines only `items` / top-level arrays). `at_limit` — exactly 200 came back (more cannot be told).
 */
export const FieldWorkerAllocationFlagsPage = z
  .object({ flags: z.array(FieldWorkerAllocationFlag).max(FIELD_WORKER_ALLOCATION_FLAGS_SHOWN_MAX), at_limit: z.boolean() })
  .strict();
export type FieldWorkerAllocationFlagsPage = z.output<typeof FieldWorkerAllocationFlagsPage>;

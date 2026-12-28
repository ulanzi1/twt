// packages/contracts/src/pools/fixed-amount.ts
//
// Fixed-amount schedule transport DTOs — Story 7.5 (FR-15). The request/response wire shapes for
// the admin surfaces that fill + read the per-Pariwar effective-dated fixed-amount schedule:
//   · GET  …/admin/pool-fixed-amount                                    → the amount in force, the schedule, and the change that waits
//   · POST …/admin/pool-fixed-amount/proposals/{first,standard,emergency} → a trustee ENTERS a change; it sets nothing
//   · POST …/admin/pool-fixed-amount/proposals/:proposalId/approve        → a DIFFERENT trustee approves it (`…/approve-emergency`: with a code)
//   · POST …/admin/pool-fixed-amount/proposals/:proposalId/withdraw       → any trustee of the Pariwar withdraws it
//   · GET  /api/v1/admin/pool-fixed-amount/missing                       → the line on every console page (Stories 7.20, 7.21)
//
// Two trustees decide every amount (Story 7.21; Trustee-ratified `2026-12-27-673`; `2026-12-29-707`).
//
// ── Contracts discipline (the r9-voting.ts / cycle-freeze.ts precedent) ──────────────────────
// A contracts SOURCE file MUST NOT import `@twt/domain` (the browser-bundle rule). So the
// change-type wire enum is RE-DECLARED here, value-aligned with the domain
// `pool_fixed_amount_change_type` pgEnum; a cross-package LOCKSTEP test pins them. ALL objects
// `.strict()`. ⛔ The page calculates neither the 90 nor the 7 days: the server sends the start, the end of the wait, and why this
// reader cannot approve.

import { z } from 'zod';

// ── change-type wire mirror (value-aligned with @twt/domain) ─────────────────────────────────

/** The write-path discriminator (value-aligned with the domain `pool_fixed_amount_change_type`). */
export const PoolFixedAmountChangeType = z.enum(['standard', 'emergency']);
export type PoolFixedAmountChangeType = z.output<typeof PoolFixedAmountChangeType>;

/** Longest reason of a change — policy/operational justification, never about a member. Value-aligned with @twt/domain's
 *  FIXED_AMOUNT_REASON_MAX_CHARS. */
export const POOL_FIXED_AMOUNT_REASON_MAX_CHARS = 1000;

/** What a trustee can enter (value-aligned with @twt/domain's FIXED_AMOUNT_PROPOSAL_KINDS). A `first` amount is stored as `standard`. */
export const PoolFixedAmountProposalKind = z.enum(['first', 'standard', 'emergency']);
export type PoolFixedAmountProposalKind = z.output<typeof PoolFixedAmountProposalKind>;

/** Guard-rail ceiling on `fixed_amount` (1 crore INR) — value-aligned with @twt/domain's
 *  MAX_POOL_FIXED_AMOUNT_INR. Re-declared here (contracts cannot import @twt/domain). */
export const POOL_FIXED_AMOUNT_MAX_INR = 10_000_000;

// ── read models (the GET view) ───────────────────────────────────────────────────────────────

/** One person named by an Emergency Adjustment Record (server-resolved R5 display). Since Story 7.21: the two trustees who acted. */
export const PoolFixedAmountPanelMember = z
  .object({
    actor_id: z.string(),
    actor_display: z.string(),
  })
  .strict();
export type PoolFixedAmountPanelMember = z.output<typeof PoolFixedAmountPanelMember>;

/** The immutable Emergency Adjustment Record (read shape). */
export const PoolFixedAmountEmergencyRecord = z
  .object({
    schedule_version: z.number().int().positive(),
    fixed_amount: z.number().int().positive(),
    panel: z.array(PoolFixedAmountPanelMember),
    attested_by_actor: z.string(),
    attested_display: z.string(),
    documented_reason: z.string(),
    attested_at: z.string().datetime(),
  })
  .strict();
export type PoolFixedAmountEmergencyRecord = z.output<typeof PoolFixedAmountEmergencyRecord>;

/** One schedule entry (read shape). `emergency_record` is present iff change_type='emergency'. */
export const PoolFixedAmountScheduleEntry = z
  .object({
    version: z.number().int().positive(),
    fixed_amount: z.number().int().positive(),
    effective_from: z.string().datetime(),
    effective_until: z.string().datetime().nullable(),
    change_type: PoolFixedAmountChangeType,
    created_by_actor: z.string(),
    created_at: z.string().datetime(),
    emergency_record: PoolFixedAmountEmergencyRecord.nullable(),
    /** The two trustees behind this amount. `null` on one written before Story 7.21: one person set those. */
    decided_by: z.object({ entered_by: z.string(), approved_by: z.string() }).strict().nullable(),
  })
  .strict();
export type PoolFixedAmountScheduleEntry = z.output<typeof PoolFixedAmountScheduleEntry>;

/**
 * ⭐ Story 10.13 (AC4) — the NEXT scheduled change that has NOT YET taken effect.
 *
 * Deliberately its OWN minimal shape rather than a {@link PoolFixedAmountScheduleEntry}: this is a
 * forward-looking read ("what is coming"), not a history row, and it carries no `effective_until`
 * (an entry not yet in force has no meaningful close) and no `emergency_record` (the attestation is
 * history's concern; a trustee looking at what is scheduled needs the amount and the date).
 *
 * ⚠ `epics.md` required the setter to show "current + SCHEDULED values" from the start. The resolver
 * has existed since Story 7.5 and its ONLY consumer was the MEMBER card — the trustee's own setter
 * never saw it. That is the one literal epic clause Story 7.5 left unsatisfied.
 */
export const PoolFixedAmountUpcomingChange = z
  .object({
    version: z.number().int().positive(),
    fixed_amount: z.number().int().positive(),
    /** ISO-8601; strictly in the FUTURE relative to the DB-authoritative read instant. */
    effective_from: z.string().datetime(),
    change_type: PoolFixedAmountChangeType,
  })
  .strict();
export type PoolFixedAmountUpcomingChange = z.output<typeof PoolFixedAmountUpcomingChange>;

/** How the start of a change is decided: at the approval, on the date asked for, or 90 days after the approval. */
export const PoolFixedAmountStartRule = z.enum(['at_approval', 'on_date', 'notice']);
export type PoolFixedAmountStartRule = z.output<typeof PoolFixedAmountStartRule>;

/** The change that waits for a second trustee. The old amount is the view's `effective_amount`, read at the same instant. */
export const PoolFixedAmountWaitingChange = z
  .object({
    proposal_id: z.string().uuid(),
    kind: PoolFixedAmountProposalKind,
    fixed_amount: z.number().int().positive(),
    reason: z.string(),
    entered_by_display: z.string(),
    entered_at: z.string().datetime(),
    /** From this instant it can no longer be approved. */
    expires_at: z.string().datetime(),
    start_rule: PoolFixedAmountStartRule,
    /** When it would start if it were approved at the instant of this read. */
    starts_at: z.string().datetime(),
    /** The planned changes that the approval would cancel, earliest first (`2026-12-29-707` DL6 A). */
    cancels: z.array(z.object({ fixed_amount: z.number().int().positive(), effective_from: z.string().datetime() }).strict()),
    /** Why THIS reader cannot approve it; `null` when they can. ⚠ Meaningful only with `can_act`. */
    approve_block: z.enum(['entered_by_you', 'first_trustee_left']).nullable(),
  })
  .strict();
export type PoolFixedAmountWaitingChange = z.output<typeof PoolFixedAmountWaitingChange>;

/** The last change entered, when it came to nothing. */
export const PoolFixedAmountLastClosedChange = z
  .object({
    proposal_id: z.string().uuid(),
    fixed_amount: z.number().int().positive(),
    outcome: z.enum(['withdrawn', 'expired', 'overtaken']),
    entered_by_display: z.string(),
    /** Who withdrew it; `null` for the other two outcomes. */
    withdrawn_by_display: z.string().nullable(),
  })
  .strict();
export type PoolFixedAmountLastClosedChange = z.output<typeof PoolFixedAmountLastClosedChange>;

/** GET …/admin/pool-fixed-amount — the current schedule + the amount effective NOW + the change that waits. */
export const PoolFixedAmountView = z
  .object({
    pariwar_id: z.string().uuid(),
    /** The amount effective at server `now()` (null when the Pariwar has no effective entry). */
    effective_amount: z.number().int().positive().nullable(),
    /** The version of the entry effective NOW (null when none). */
    effective_version: z.number().int().positive().nullable(),
    /**
     * ⭐ Story 10.13 (AC4) — the next change not yet in force, or `null` when none is scheduled.
     * ADDITIVE and nullable; `.strict()` is preserved. ⚠ Resolved against the DB-authoritative instant
     * (§1.11), never a JS clock — a trustee-controllable app clock must not decide what counts as
     * "upcoming".
     */
    upcoming: PoolFixedAmountUpcomingChange.nullable(),
    /** The schedule page, newest `version` first (capped — see `schedule_has_more`). */
    schedule: z.array(PoolFixedAmountScheduleEntry),
    /** `true` iff older schedule entries exist beyond the returned page. */
    schedule_has_more: z.boolean(),
    /** The reader is a trustee of this Pariwar: they may enter, approve and withdraw. ⚠ It decides what is SHOWN; the server refuses anyway. */
    can_act: z.boolean(),
    waiting: PoolFixedAmountWaitingChange.nullable(),
    /** ⚠ Only while it is the NEWEST change entered. */
    last_closed: PoolFixedAmountLastClosedChange.nullable(),
  })
  .strict();
export type PoolFixedAmountView = z.output<typeof PoolFixedAmountView>;

// ── entering, approving, withdrawing (Story 7.21) ─────────────────────────────────────────────

const enteredChange = {
  /** The NEWEST version in `schedule` (its first entry), or `null` when there is none (Story 11b.24; `2026-12-26-668`).
   *  ⚠ ⛔ Not `effective_version`: a change scheduled ahead is newer than the amount in force. ⛔ Not `.optional()`: leaving it out
   *  is a 400. A mismatch is a 409 `pool.fixed_amount_version_conflict`. */
  expected_version: z.number().int().positive().nullable(),
  fixed_amount: z.number().int().positive().max(POOL_FIXED_AMOUNT_MAX_INR),
  /** Policy/operational justification ONLY, never about a member. The other trustee reads it. */
  reason: z.string().trim().min(1).max(POOL_FIXED_AMOUNT_REASON_MAX_CHARS),
};
/** The date asked for, or `null` for "as soon as allowed". A date that is too early is ⛔ not refused: it moves (`2026-12-29-707` DL1 A). */
const requestedFrom = z.string().datetime().nullable();

/** POST …/proposals/first. ⛔ No date: it starts at the approval, and a date sent anyway is a 400. */
export const PoolFixedAmountFirstProposalRequest = z.object(enteredChange).strict();
export type PoolFixedAmountFirstProposalRequest = z.output<typeof PoolFixedAmountFirstProposalRequest>;

/** POST …/proposals/standard. It starts 90 days after the APPROVAL, or on a later date asked for. */
export const PoolFixedAmountStandardProposalRequest = z.object({ ...enteredChange, requested_from: requestedFrom }).strict();
export type PoolFixedAmountStandardProposalRequest = z.output<typeof PoolFixedAmountStandardProposalRequest>;

/** POST …/proposals/emergency. It starts at the approval, or on a later date asked for; never earlier. */
export const PoolFixedAmountEmergencyProposalRequest = z.object({ ...enteredChange, requested_from: requestedFrom }).strict();
export type PoolFixedAmountEmergencyProposalRequest = z.output<typeof PoolFixedAmountEmergencyProposalRequest>;

/** Answer to entering or withdrawing a change. */
export const PoolFixedAmountProposalResponse = z
  .object({
    proposal_id: z.string().uuid(),
    fixed_amount: z.number().int().positive(),
  })
  .strict();
export type PoolFixedAmountProposalResponse = z.output<typeof PoolFixedAmountProposalResponse>;

/** Answer to an approval: the amount it set (with its Emergency Adjustment Record, for an emergency). */
export const PoolFixedAmountApprovalResponse = z
  .object({
    proposal_id: z.string().uuid(),
    entry: PoolFixedAmountScheduleEntry,
  })
  .strict();
export type PoolFixedAmountApprovalResponse = z.output<typeof PoolFixedAmountApprovalResponse>;

// ── the Pariwars with no amount in force (Story 7.20, `2026-12-28-696` DL3) ──────────────────

/** Most Pariwars one answer names — value-aligned with @twt/domain's PARIWARS_WITHOUT_FIXED_AMOUNT_LIMIT_CAP. */
export const POOL_FIXED_AMOUNT_MISSING_MAX = 500;

/** GET /api/v1/admin/pool-fixed-amount/missing — the line on every console page. */
export const PoolFixedAmountMissingQuery = z
  .object({ limit: z.coerce.number().int().min(1).max(POOL_FIXED_AMOUNT_MISSING_MAX).optional() })
  .strict();
export type PoolFixedAmountMissingQuery = z.output<typeof PoolFixedAmountMissingQuery>;

export const PoolFixedAmountMissingItem = z
  .object({
    pariwar_id: z.string().uuid(),
    /** The Pariwar's English name (the console is English). */
    display_name: z.string(),
    /** The reader is a trustee of this Pariwar and can set it (Story 7.21). ⚠ It decides what is SHOWN; the page's own checks are the boundary. */
    can_set: z.boolean(),
  })
  .strict();
export type PoolFixedAmountMissingItem = z.output<typeof PoolFixedAmountMissingItem>;

/** A change that waits for THIS reader's approval: they are a trustee of that Pariwar and did not enter it (Story 7.21). */
export const PoolFixedAmountWaitingItem = z
  .object({
    pariwar_id: z.string().uuid(),
    display_name: z.string(),
    proposal_id: z.string().uuid(),
    fixed_amount: z.number().int().positive(),
    expires_at: z.string().datetime(),
  })
  .strict();
export type PoolFixedAmountWaitingItem = z.output<typeof PoolFixedAmountWaitingItem>;

/** Only Pariwars where the reader holds `pool.fixed_amount_set` or `cycle.freeze`; anyone else gets an empty list, ⛔ a 403. */
export const PoolFixedAmountMissingListResponse = z
  .object({
    items: z.array(PoolFixedAmountMissingItem),
    limit: z.number().int().positive(),
    /** `true` when more Pariwars have none than `limit`: the rest are not in `items`. */
    truncated: z.boolean(),
    /** ⛔ Not cut by `limit`: at most one per Pariwar the reader serves as a trustee. */
    waiting: z.array(PoolFixedAmountWaitingItem),
  })
  .strict();
export type PoolFixedAmountMissingListResponse = z.output<typeof PoolFixedAmountMissingListResponse>;

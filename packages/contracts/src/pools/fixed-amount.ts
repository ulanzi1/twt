// packages/contracts/src/pools/fixed-amount.ts
//
// Fixed-amount schedule transport DTOs — Story 7.5 (FR-15). The request/response wire shapes for
// the admin surfaces that fill + read the per-Pariwar effective-dated fixed-amount schedule:
//   · GET  …/admin/pool-fixed-amount            → the current schedule + effective amount (+ emergency records)
//   · POST …/admin/pool-fixed-amount/first      → the FIRST amount of a Pariwar, in force at once (Story 7.20)
//   · POST …/admin/pool-fixed-amount/schedule   → a STANDARD (90-day-notice) change
//   · POST …/admin/pool-fixed-amount/emergency  → an EMERGENCY adjustment override (step-up-gated)
//   · GET  /api/v1/admin/pool-fixed-amount/missing → the Pariwars with no amount in force (Story 7.20: the line on every console page)
//
// ── Contracts discipline (the r9-voting.ts / cycle-freeze.ts precedent) ──────────────────────
// A contracts SOURCE file MUST NOT import `@twt/domain` (the browser-bundle rule). So the
// change-type wire enum is RE-DECLARED here, value-aligned with the domain
// `pool_fixed_amount_change_type` pgEnum; a cross-package LOCKSTEP test pins them. ALL objects
// `.strict()`. The emergency panel is submitted as actor IDS ONLY — the server resolves + snapshots
// each R5 display (never the client; a smuggled display is a 400).

import { z } from 'zod';

// ── change-type wire mirror (value-aligned with @twt/domain) ─────────────────────────────────

/** The write-path discriminator (value-aligned with the domain `pool_fixed_amount_change_type`). */
export const PoolFixedAmountChangeType = z.enum(['standard', 'emergency']);
export type PoolFixedAmountChangeType = z.output<typeof PoolFixedAmountChangeType>;

/** Max `documented_reason` length — policy/operational justification (never member-specific). */
export const POOL_FIXED_AMOUNT_REASON_MAX_CHARS = 1000;

/** Min attesting-panel size (review hardening) — a lone actor is not a "panel"; it lets a single
 *  admin be their own sole attester. Value-aligned with @twt/domain's POOL_FIXED_AMOUNT_MIN_PANEL_SIZE. */
export const POOL_FIXED_AMOUNT_PANEL_MIN = 2;

/** Max attesting-panel size (an attesting trustee-panel roster; the R9 panel-cap posture). */
export const POOL_FIXED_AMOUNT_PANEL_MAX = 20;

/** Guard-rail ceiling on `fixed_amount` (1 crore INR) — value-aligned with @twt/domain's
 *  MAX_POOL_FIXED_AMOUNT_INR. Re-declared here (contracts cannot import @twt/domain). */
export const POOL_FIXED_AMOUNT_MAX_INR = 10_000_000;

// ── read models (the GET view) ───────────────────────────────────────────────────────────────

/** One resolved attesting-panel member (server-resolved R5 display). */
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

/** GET …/admin/pool-fixed-amount — the current schedule + the amount effective NOW. */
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
  })
  .strict();
export type PoolFixedAmountView = z.output<typeof PoolFixedAmountView>;

/**
 * ⭐ Story 10.13 (AC2) — one eligible emergency attestor, as offered to the trustee's picker.
 *
 * Decision `2026-08-16-123` clause 2 (Q2.1 option (a), key-as-credential): eligibility is "holds
 * `pool.fixed_amount_emergency` at this Pariwar". The picker shows `display_name` and submits
 * `actor_id` — the same split the write path already uses, where the client sends IDS ONLY and the
 * server resolves + snapshots each R5 display.
 *
 * ⚠ An actor with a NULL/whitespace display name is ABSENT from this list even when they hold the
 * key, because the write path resolves displays fail-closed: offering them would be offering a choice
 * guaranteed to 409.
 * ⚠ THE PICKER IS CONVENIENCE, NEVER THE BOUNDARY. The server re-checks eligibility on every
 * emergency submit whether or not the client used this list.
 */
export const PoolFixedAmountEligibleAttestor = z
  .object({
    actor_id: z.string().uuid(),
    display_name: z.string().min(1),
  })
  .strict();
export type PoolFixedAmountEligibleAttestor = z.output<typeof PoolFixedAmountEligibleAttestor>;

/**
 * GET …/admin/pool-fixed-amount/eligible-attestors — the eligible-attestor directory (AC2).
 *
 * ⚠ A SIBLING ROUTE, not a field on {@link PoolFixedAmountView}, and the reason is authorization, not
 * taste: the view is gated on `pool.fixed_amount_set` and this directory must be gated on
 * `pool.fixed_amount_emergency`. A response field cannot carry a different permission gate from the
 * response it rides on, so folding it in would have silently widened who can enumerate the Pariwar's
 * emergency trustees.
 */
export const PoolFixedAmountEligibleAttestorsResponse = z
  .object({
    pariwar_id: z.string().uuid(),
    /** Ordered deterministically by `actor_id`. Bounded server-side; MAY be empty. */
    attestors: z.array(PoolFixedAmountEligibleAttestor),
  })
  .strict();
export type PoolFixedAmountEligibleAttestorsResponse = z.output<
  typeof PoolFixedAmountEligibleAttestorsResponse
>;

// ── write requests ────────────────────────────────────────────────────────────────────────────

/** POST …/admin/pool-fixed-amount/schedule — a STANDARD change (server enforces the +90d floor). */
export const PoolFixedAmountScheduleRequest = z
  .object({
    /** The NEWEST version in `schedule` (its first entry), or `null` when there is none (Story 11b.24; `2026-12-26-668`).
     *  ⚠ ⛔ Not `effective_version`: a change scheduled ahead is newer than the amount in force. ⛔ Not `.optional()`: leaving it out
     *  is a 400. A mismatch is a 409 `pool.fixed_amount_version_conflict`. */
    expected_version: z.number().int().positive().nullable(),
    fixed_amount: z.number().int().positive().max(POOL_FIXED_AMOUNT_MAX_INR),
    /** ISO-8601 datetime the change comes into force. The SERVER re-checks >= now()+90d (DB-authoritative). */
    effective_from: z.string().datetime(),
  })
  .strict();
export type PoolFixedAmountScheduleRequest = z.output<typeof PoolFixedAmountScheduleRequest>;

/**
 * POST …/admin/pool-fixed-amount/first — a Pariwar's FIRST amount (Story 7.20; `2026-12-26-670` item 3). ⛔ No date: it starts at once, on
 * the database's clock (`2026-12-28-696` DL1), and a date sent anyway is a 400. With an amount already in force it is a 409
 * `pool.fixed_amount_version_conflict`. Answered by {@link PoolFixedAmountScheduleResponse}.
 */
export const PoolFixedAmountFirstRequest = z
  .object({
    /** The NEWEST version in `schedule`, or `null` when there is none: the same rule as the two requests around this one. ⚠ It is not
     *  always `null`: a change scheduled ahead on a Pariwar with no amount already has a version. */
    expected_version: z.number().int().positive().nullable(),
    fixed_amount: z.number().int().positive().max(POOL_FIXED_AMOUNT_MAX_INR),
  })
  .strict();
export type PoolFixedAmountFirstRequest = z.output<typeof PoolFixedAmountFirstRequest>;

/** POST …/admin/pool-fixed-amount/emergency — an EMERGENCY override (no notice floor; attestation required). */
export const PoolFixedAmountEmergencyRequest = z
  .object({
    /** The NEWEST version in `schedule` (its first entry), or `null` when there is none (Story 11b.24; `2026-12-26-668`).
     *  ⚠ ⛔ Not `effective_version`: a change scheduled ahead is newer than the amount in force. ⛔ Not `.optional()`: leaving it out
     *  is a 400. A mismatch is a 409 `pool.fixed_amount_version_conflict`. */
    expected_version: z.number().int().positive().nullable(),
    fixed_amount: z.number().int().positive().max(POOL_FIXED_AMOUNT_MAX_INR),
    /** ISO-8601; MAY be <= now() (the 90-day notice floor does NOT apply to emergency).
     *  ⛔ BOUNDED BELOW by the effective_from of the amount currently IN FORCE (NOT the open-ended
     *  head — those diverge when a standard change is already scheduled ahead) — the server rejects
     *  an earlier instant with `pool.fixed_amount_emergency_backdated_before_head` (Decision
     *  `2026-08-16-124` clause 6, as clarified by `2026-08-16-125`). A backdating bound, not a notice
     *  floor. */
    effective_from: z.string().datetime(),
    /** Policy/operational justification ONLY — NEVER member-specific information (D3). */
    documented_reason: z.string().trim().min(1).max(POOL_FIXED_AMOUNT_REASON_MAX_CHARS),
    /** The attesting trustee panel roster — actor IDs only, no duplicates; the server resolves
     *  each R5 display. `.min(POOL_FIXED_AMOUNT_PANEL_MIN)` — a lone actor is not a "panel". */
    panel_actor_ids: z
      .array(z.string().uuid())
      .min(POOL_FIXED_AMOUNT_PANEL_MIN)
      .max(POOL_FIXED_AMOUNT_PANEL_MAX)
      .refine((ids) => new Set(ids).size === ids.length, {
        message: 'panel_actor_ids must not contain duplicate actor ids',
      }),
  })
  .strict();
export type PoolFixedAmountEmergencyRequest = z.output<typeof PoolFixedAmountEmergencyRequest>;

// ── write responses ─────────────────────────────────────────────────────────────────────────

/** The written schedule entry (standard response = this alone; emergency = this + the record). */
export const PoolFixedAmountScheduleResponse = z
  .object({
    entry: PoolFixedAmountScheduleEntry,
  })
  .strict();
export type PoolFixedAmountScheduleResponse = z.output<typeof PoolFixedAmountScheduleResponse>;

/** The emergency write: the schedule entry + its immutable Emergency Adjustment Record. */
export const PoolFixedAmountEmergencyResponse = z
  .object({
    entry: PoolFixedAmountScheduleEntry,
    emergency_record: PoolFixedAmountEmergencyRecord,
  })
  .strict();
export type PoolFixedAmountEmergencyResponse = z.output<typeof PoolFixedAmountEmergencyResponse>;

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
    /** Whether the reader can open this Pariwar's amount page (`2026-12-28-697`). ⚠ It decides what is SHOWN; the page's own checks are the boundary. */
    can_open: z.boolean(),
  })
  .strict();
export type PoolFixedAmountMissingItem = z.output<typeof PoolFixedAmountMissingItem>;

/** Only Pariwars where the reader holds `pool.fixed_amount_set` or `cycle.freeze`; anyone else gets an empty list, ⛔ a 403. */
export const PoolFixedAmountMissingListResponse = z
  .object({
    items: z.array(PoolFixedAmountMissingItem),
    limit: z.number().int().positive(),
    /** `true` when more Pariwars have none than `limit`: the rest are not in `items`. */
    truncated: z.boolean(),
  })
  .strict();
export type PoolFixedAmountMissingListResponse = z.output<typeof PoolFixedAmountMissingListResponse>;

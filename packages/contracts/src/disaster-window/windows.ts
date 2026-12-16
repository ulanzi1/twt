// Disaster-window DTOs — Story 14.1 (Decision `2026-12-15-594`; AC2, DL4, DL6, DL10). `.strict()`, snake_case.
//
// ⚠ The RANGE rules (cap 1–500, duration 1–12 months, label 3–120, reason 10–2000, effective_from within −5 min … +30 days)
// are enforced by the HANDLER through the domain's `validateDisasterWindowProposal` — ⛔ here: a Zod body failure is a 400
// raised BEFORE the permission and step-up hooks, so a range rule here would answer an unauthorised caller with a 400
// (footgun #67 (g)). The bounds below are exported ONLY for the admin form's input hints; contracts never import the domain
// (TR10), so they are DUPLICATED and held equal by `apps/api/tests/unit/disaster-window-bounds-lockstep.test.ts`.

import { z } from 'zod';

import { Iso8601Datetime } from '../_common/primitives.js';

// ⚠ THE UNIT of the two text bounds is CODE POINTS (`Array.from(s).length` — what Postgres `char_length` and the domain validator
// count), ⛔ UTF-16 units (`String.length`, an HTML `maxLength`): two emoji are 2 here and 4 there. A form that applies these
// with `.length` must count code points, or it will refuse text the server accepts and accept none the server refuses less.
export const DISASTER_WINDOW_FORM_CAP_MIN = 1;
export const DISASTER_WINDOW_FORM_CAP_MAX = 500;
export const DISASTER_WINDOW_FORM_DURATION_MONTHS_MIN = 1;
export const DISASTER_WINDOW_FORM_DURATION_MONTHS_MAX = 12;
export const DISASTER_WINDOW_FORM_LABEL_MIN = 3;
export const DISASTER_WINDOW_FORM_LABEL_MAX = 120;
export const DISASTER_WINDOW_FORM_REASON_MIN = 10;
export const DISASTER_WINDOW_FORM_REASON_MAX = 2000;
// `effective_from` may be at most this far in the PAST (clock skew) and this far in the FUTURE — the domain's
// `DISASTER_WINDOW_BACKDATE_TOLERANCE_MS` / `DISASTER_WINDOW_MAX_LEAD_MS`, held equal by the API's lockstep test. The admin form checks
// them BEFORE the step-up round trip (a refused start would otherwise spend an OTP).
export const DISASTER_WINDOW_FORM_START_BACKDATE_MINUTES = 5;
export const DISASTER_WINDOW_FORM_START_LEAD_DAYS = 30;
// The two list endpoints' page caps — the `.max()` of the queries below, the domain's `DISASTER_WINDOW_HISTORY_LIMIT_CAP` /
// `DISASTER_WINDOW_ACTIVE_LIMIT_CAP` (lockstep-tested), and what the admin client ASKS for (a page smaller than the cap could push a
// live window out of the history the page derives "in force" from).
export const DISASTER_WINDOW_HISTORY_MAX = 100;
export const DISASTER_WINDOW_ACTIVE_MAX = 500;

/** POST …/disaster-windows — propose (the FIRST of two signatures). Types only; ranges are the handler's. */
export const DisasterWindowProposeRequest = z
  .object({
    disaster_label: z.string(),
    /** Optional — defaults to now. */
    effective_from: Iso8601Datetime.optional(),
    expected_duration_months: z.number().int(),
    monthly_claim_cap: z.number().int(),
    reason: z.string(),
  })
  .strict();
export type DisasterWindowProposeRequest = z.output<typeof DisasterWindowProposeRequest>;

/** POST …/:windowId/end — one holder ends an active window early, with a reason (the build — PQ4 B, `-595`, makes it two accounts; roster Row 70). */
export const DisasterWindowEndRequest = z.object({ reason: z.string() }).strict();
export type DisasterWindowEndRequest = z.output<typeof DisasterWindowEndRequest>;

/** The window's status as read now (computed — ⛔ stored). `scheduled` = activated, starts later. */
export const DisasterWindowStatus = z.enum(['pending', 'stale', 'withdrawn', 'scheduled', 'active', 'ended']);
export type DisasterWindowStatus = z.output<typeof DisasterWindowStatus>;

export const DisasterWindowSignature = z
  .object({
    role: z.enum(['proposer', 'confirmer']),
    signer_actor_id: z.string(),
    signer_display: z.string(),
    signed_at: Iso8601Datetime,
  })
  .strict();
export type DisasterWindowSignature = z.output<typeof DisasterWindowSignature>;

export const DisasterWindowResponse = z
  .object({
    window_id: z.string().uuid(),
    pariwar_id: z.string().uuid(),
    status: DisasterWindowStatus,
    disaster_label: z.string(),
    effective_from: Iso8601Datetime,
    expected_duration_months: z.number().int(),
    expires_at: Iso8601Datetime,
    monthly_claim_cap: z.number().int(),
    reason: z.string(),
    proposed_at: Iso8601Datetime,
    activated_at: Iso8601Datetime.nullable(),
    withdrawn_at: Iso8601Datetime.nullable(),
    withdraw_reason: z.enum(['withdrawn', 'proposal_stale']).nullable(),
    ended_at: Iso8601Datetime.nullable(),
    end_reason: z.enum(['ended_early', 'superseded', 'expired']).nullable(),
    end_note: z.string().nullable(),
    superseded_by_window_id: z.string().uuid().nullable(),
    signatures: z.array(DisasterWindowSignature),
  })
  .strict();
export type DisasterWindowResponse = z.output<typeof DisasterWindowResponse>;

/** GET …/disaster-windows?limit= — the Pariwar's windows, newest proposal first (bounded — forced pagination). */
export const DisasterWindowListQuery = z
  .object({ limit: z.coerce.number().int().min(1).max(DISASTER_WINDOW_HISTORY_MAX).optional() })
  .strict();
export type DisasterWindowListQuery = z.output<typeof DisasterWindowListQuery>;

export const DisasterWindowListResponse = z.object({ items: z.array(DisasterWindowResponse), limit: z.number().int() }).strict();
export type DisasterWindowListResponse = z.output<typeof DisasterWindowListResponse>;

/** One active window in the admin chrome banner (GET /api/v1/admin/disaster-windows/active, actor-scoped). */
export const DisasterWindowActiveItem = z
  .object({
    window_id: z.string().uuid(),
    pariwar_id: z.string().uuid(),
    disaster_label: z.string(),
    monthly_claim_cap: z.number().int(),
    effective_from: Iso8601Datetime,
    expires_at: Iso8601Datetime,
    /** Set when a successor or an end is already scheduled; else null. */
    ended_at: Iso8601Datetime.nullable(),
  })
  .strict();
export type DisasterWindowActiveItem = z.output<typeof DisasterWindowActiveItem>;

/** GET /api/v1/admin/disaster-windows/active?limit= — bounded (forced pagination; one active window per Pariwar). */
export const DisasterWindowActiveQuery = z
  .object({ limit: z.coerce.number().int().min(1).max(DISASTER_WINDOW_ACTIVE_MAX).optional() })
  .strict();
export type DisasterWindowActiveQuery = z.output<typeof DisasterWindowActiveQuery>;

/**
 * Bounded (one active window per Pariwar; the read caps at 500) — `limit` echoes the bound, and `truncated` is TRUE when more
 * windows were in force than `limit` rows (the rest — the highest `pariwar_id`s — are NOT in `items`; a banner must say so).
 */
export const DisasterWindowActiveListResponse = z
  .object({ items: z.array(DisasterWindowActiveItem), limit: z.number().int(), truncated: z.boolean() })
  .strict();
export type DisasterWindowActiveListResponse = z.output<typeof DisasterWindowActiveListResponse>;

// Disaster-window domain events — Story 14.1 (Decision `2026-12-15-594` item 8; AC3, DL8).
//
// Stream = `window_id`. `disaster.declared` (v1, on activation — the confirm tx) and `disaster.ended` (on every close:
// `ended_early`, `superseded`, `expired`). Proposals and withdrawals are AUDIT-only (chain lines, ⛔ events) — and so (Story 14.1a,
// DL9 A) are a recorded decision's record / confirm / withdraw / revoke and an end proposal's propose / withdraw.
//
// ⚠ Event ARRIVAL ⛔ the instant: a `superseded` end is emitted at the successor's confirm while the old window may run on to
// its `ended_at`; an `expired` end is emitted at the next confirm / end on the Pariwar (possibly much later, or never). So
// the payload carries `ended_at`, and consumers (Story 14.2) decide "active?" from `getActiveDisasterWindow(at)`, ⛔ from
// this stream. A row re-closed by a later, earlier-dated supersession gets a further `disaster.ended` carrying its NEW
// `ended_at` (the stream's last `disaster.ended` is the one in force).
//
// The domain writes `events_log` directly (the `alert/project.ts` precedent) — ⛔ import of `@twt/events`; the registry
// imports these schemas through the `disasterWindow` barrel namespace.

import { z } from 'zod';

import { DISASTER_WINDOW_END_REASONS } from '../schema/pariwar_disaster_windows.js';

export const DISASTER_DECLARED = 'disaster.declared' as const;
export const DISASTER_ENDED = 'disaster.ended' as const;
/** Every `disaster.*` event this module mints — the registry coverage test asserts SET EQUALITY against it. */
export const DISASTER_WINDOW_EVENT_TYPES = [DISASTER_DECLARED, DISASTER_ENDED] as const;
export type DisasterWindowEventType = (typeof DISASTER_WINDOW_EVENT_TYPES)[number];

const iso = z.string().datetime({ offset: true });

/** `disaster.declared` — a window became ACTIVE (the second distinct signature landed). */
export const DisasterDeclaredPayloadSchema = z
  .object({
    window_id: z.string().uuid(),
    pariwar_id: z.string().uuid(),
    disaster_label: z.string().min(1),
    effective_from: iso,
    expires_at: iso,
    monthly_claim_cap: z.number().int().min(1).max(500),
    proposer_actor_id: z.string().min(1),
    confirmer_actor_id: z.string().min(1),
    /** The windows this confirm closed as `superseded` (empty when none was running). */
    supersedes: z.array(z.string().uuid()),
    /**
     * Story 14.1a (DL9 A, additive) — the recorded Trustee Panel decision the window rests on. Absent ONLY on 14.1-era rows; the
     * producer always writes it (the `.optional()` precedent — `claim/events.ts` `photo_count`).
     */
    decision_id: z.string().uuid().optional(),
  })
  .strict();
export type DisasterDeclaredPayload = z.infer<typeof DisasterDeclaredPayloadSchema>;

/**
 * `disaster.ended` — a window's end was set (or moved earlier). `ended_by` is NULL for `expired` / `superseded`; for `ended_early` it
 * is the account that CONFIRMED the end (Story 14.1a — the closing act's actor), and `end_proposed_by` the account that PROPOSED it
 * (two different accounts — N4). `end_proposed_by` is additive (absent only on 14.1-era rows; NULL for `superseded` / `expired`).
 */
export const DisasterEndedPayloadSchema = z
  .object({
    window_id: z.string().uuid(),
    pariwar_id: z.string().uuid(),
    end_reason: z.enum(DISASTER_WINDOW_END_REASONS),
    ended_at: iso,
    ended_by: z.string().min(1).nullable(),
    end_proposed_by: z.string().min(1).nullable().optional(),
    superseded_by_window_id: z.string().uuid().nullable(),
  })
  .strict();
export type DisasterEndedPayload = z.infer<typeof DisasterEndedPayloadSchema>;

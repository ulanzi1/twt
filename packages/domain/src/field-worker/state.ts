// Field-worker lifecycle state machine + pure reducer — Story 13.1 (QE5; AC4).
//
// THE source of truth for a field worker's state. `field_workers.current_state` (+ `state_event_version`, `kyc_status`,
// `state_reason_code`, `district`, `ended_on`) is a projection of replaying this reducer over the worker's `events_log`
// stream (stream_id = field_worker_id). The reducer is the runtime authority; the `transitions` table is documentation
// only — and a unit test asserts the two agree on EVERY (state × event type) pair. Twin of marketplace/state.ts — the
// SEVENTH primitive.
//
// ── PURE + DETERMINISTIC + TOTAL ──────────────────────────────────────────────────────────────────
// `reduce(state, event)` reads no clock, no randomness, no I/O. It never throws on a well-formed event: an event that does
// not apply returns the state unchanged (identity). Whether a transition SHOULD be emitted — the KYC guard, the reason,
// the district, the IST bounds of `ended_on` — is the COMMAND's concern (commands.ts), never the reducer's.
//
// ── ⚠ TWO SAME-STATE LEGAL EVENTS (TR1) ───────────────────────────────────────────────────────────
// `field_worker.kyc_completed` is `pending_kyc → pending_kyc`, and `field_worker.posted` keeps whatever state it finds
// (`pending_kyc` / `active` / `suspended`). So "is this transition legal?" is `nextFieldWorkerState(from, type) !== null`,
// ⛔ `to !== from` — the member "NON-TRANSITION MARKER" (`member.posting_updated`) is the precedent.
//
// ── Pre-genesis initial `pending_kyc` (the alert / module precedent) ────────────────────────────────
// A stream's fold starts at `pending_kyc`; `field_worker.registered` is identity from there (its `from` is the conceptual
// "(none)"). Genesis legality is "the stream is empty", checked by `projectFieldWorkerGenesis` — `registered` is NEVER
// legal through `projectFieldWorkerTransition`, so it has ⛔ table row.
//
// ── `terminated` is left ONLY by an undo (Story 13.1f AD2, AD3; the Panel's `-454` Q1 A) ──────────
// No TABLE arm leaves it — `posted` included. The one way out is `field_worker.ending_undone`, whose target is DATA (the state the ending
// left), so it is a PAYLOAD-DEPENDENT arm answered BEFORE the table lookup — a recorded variance (AD3). Its three rows are documentation
// in `FIELD_WORKER_UNDO_TRANSITIONS`, ⛔ in `FIELD_WORKER_TRANSITIONS` (there every two-argument call would answer the FIRST row's
// target, never `null` — G17 (a)). A worker who LEAVES and comes back is still a NEW registration (a new id, a new code — Q2 B).

import { z } from 'zod';

import { defineStateMachine, type StateMachine } from '../state-machine.js';
import type { eventsLog } from '../schema/events_log.js';
import type { FieldWorkerKycStatus, FieldWorkerReasonCode, FieldWorkerState } from '../schema/field_workers.js';
import {
  fieldWorkerDistrictSchema,
  fieldWorkerEndedOnSchema,
  fieldWorkerSuspendReasonSchema,
  fieldWorkerTerminateReasonSchema,
  type FieldWorkerEventType,
} from './events.js';

/**
 * What the FOLD reads from each payload — ONLY the fields it projects (review R4-10). ⛔ The full write schemas: since R3-16 they pin the
 * `trigger` audit note to today's exact text, so a stored event written under another trigger text (a later rename) would fail them and
 * fold its district / reason / last day to null — silently, while the row keeps the real value (an I4 divergence with no signal). The
 * WRITE path (the projector) still parses the full strict schema (I8). Unknown keys are ignored here, never refused.
 */
const FoldRegisteredSchema = z.object({ district: fieldWorkerDistrictSchema });
const FoldTerminatedSchema = z.object({ reason_code: fieldWorkerTerminateReasonSchema, ended_on: fieldWorkerEndedOnSchema });
const FoldPostedSchema = z.object({ to_district: fieldWorkerDistrictSchema });
/** Story 13.1f (AD3) — the undo's FOLD-ONLY shape: the target and the restored suspension reason; unknown keys ignored, ⛔ the write
 *  schema (its pinned trigger, cause / key refinements). A malformed one is not applied (`nextFieldWorkerState` answers `null`). */
const FoldEndingUndoneSchema = z.object({
  to_state: z.enum(['pending_kyc', 'active', 'suspended']),
  reason_code: fieldWorkerSuspendReasonSchema.nullable(),
});

export {
  FIELD_WORKER_KYC_STATUSES,
  FIELD_WORKER_REASON_CODES,
  FIELD_WORKER_STATES,
  type FieldWorkerKycStatus,
  type FieldWorkerReasonCode,
  type FieldWorkerState,
} from '../schema/field_workers.js';

/** The live-DB event row shape (Drizzle camelCase), derived locally — domain cannot import @twt/events. */
type EventRow = typeof eventsLog.$inferSelect;

/** The reducer's event input (`StateMachineConfig` requires `{ type: string }`). */
export interface FieldWorkerEventInput {
  readonly type: string;
  readonly payload: unknown;
}

/** A replayable event: the reducer input plus its stream version (what `foldFieldWorkerProjection` reads). */
export interface FieldWorkerReplayEvent extends FieldWorkerEventInput {
  readonly eventVersion: number;
}

/** The legal arms (QE5). ONE table feeds both the documentation matrix and the runtime lookup. */
const FIELD_WORKER_TRANSITIONS = [
  { from: 'pending_kyc', event: 'field_worker.kyc_completed', to: 'pending_kyc' },
  { from: 'pending_kyc', event: 'field_worker.activated', to: 'active' },
  { from: 'active', event: 'field_worker.suspended', to: 'suspended' },
  { from: 'suspended', event: 'field_worker.reactivated', to: 'active' },
  { from: 'pending_kyc', event: 'field_worker.posted', to: 'pending_kyc' },
  { from: 'active', event: 'field_worker.posted', to: 'active' },
  { from: 'suspended', event: 'field_worker.posted', to: 'suspended' },
  { from: 'pending_kyc', event: 'field_worker.terminated', to: 'terminated' },
  { from: 'active', event: 'field_worker.terminated', to: 'terminated' },
  { from: 'suspended', event: 'field_worker.terminated', to: 'terminated' },
] as const satisfies ReadonlyArray<{
  from: FieldWorkerState;
  event: Exclude<FieldWorkerEventType, 'field_worker.registered'>;
  to: FieldWorkerState;
}>;

/**
 * Story 13.1f (AD3) — the undo's three arms, DOCUMENTATION ONLY: the target comes from the payload, so they are ⛔ in
 * `FIELD_WORKER_TRANSITIONS` (the runtime lookup) and the agreement test treats `field_worker.ending_undone` as payload-dependent.
 */
export const FIELD_WORKER_UNDO_TRANSITIONS: ReadonlyArray<{
  readonly from: FieldWorkerState;
  readonly event: FieldWorkerEventType;
  readonly to: FieldWorkerState;
}> = [
  { from: 'terminated', event: 'field_worker.ending_undone', to: 'pending_kyc' },
  { from: 'terminated', event: 'field_worker.ending_undone', to: 'active' },
  { from: 'terminated', event: 'field_worker.ending_undone', to: 'suspended' },
];

/** The documentation matrix, exported for the table / reducer agreement test (AC4). */
export const FIELD_WORKER_TRANSITION_TABLE: ReadonlyArray<{
  readonly from: FieldWorkerState;
  readonly event: FieldWorkerEventType;
  readonly to: FieldWorkerState;
}> = FIELD_WORKER_TRANSITIONS;

/**
 * The target state of `eventType` applied to `state`, or `null` when the pair is not a legal transition (PURE; reads no
 * payload except `field_worker.ending_undone`'s target — Story 13.1f AD3). The transition projector's legality check is `!== null`
 * (TR1). The undo arm runs BEFORE the table lookup: from `terminated`, with a payload whose `to_state` is one of the three targets, it
 * answers that target; without a payload, or with a bad one, or from any other state, `null` — so every two-argument caller is
 * unchanged and gets `null` for the undo (TR1).
 */
export function nextFieldWorkerState(state: FieldWorkerState, eventType: string, payload?: unknown): FieldWorkerState | null {
  if (eventType === 'field_worker.ending_undone') {
    if (state !== 'terminated') return null;
    const parsed = FoldEndingUndoneSchema.safeParse(payload);
    return parsed.success ? parsed.data.to_state : null;
  }
  const arm = FIELD_WORKER_TRANSITIONS.find((t) => t.from === state && t.event === eventType);
  return arm ? arm.to : null;
}

function reduce(state: FieldWorkerState, event: FieldWorkerEventInput): FieldWorkerState {
  return nextFieldWorkerState(state, event.type, event.payload) ?? state;
}

/** The field-worker lifecycle state machine (`initial: 'pending_kyc'`, the pre-genesis precedent). */
export const fieldWorkerStateMachine: StateMachine<FieldWorkerState, FieldWorkerEventInput> = defineStateMachine<
  FieldWorkerState,
  FieldWorkerEventInput
>({
  initial: 'pending_kyc',
  reduce,
  // Documentation-only matrix (`field_worker.registered` omitted — its `from` is "(none)"). Runtime authority: `reduce`.
  transitions: FIELD_WORKER_TRANSITIONS,
});

/** Map a live-DB event row to a replayable event (the mandatory `eventType` → `type` bridge). */
export function toFieldWorkerEvent(row: Pick<EventRow, 'eventType' | 'payload' | 'eventVersion'>): FieldWorkerReplayEvent {
  return { type: row.eventType, payload: row.payload, eventVersion: row.eventVersion };
}

/** What a worker's row projects to — the six replay-derived values I4 compares. */
export interface FieldWorkerProjection {
  readonly state: FieldWorkerState;
  /** The last event's `event_version` (0 for an empty stream). */
  readonly version: number;
  readonly kycStatus: FieldWorkerKycStatus;
  /** Non-null iff suspended or terminated; a `posted` event never changes it. */
  readonly reasonCode: FieldWorkerReasonCode | null;
  /** The genesis district, then the last APPLIED `posted` event's `to_district`; null if the genesis is unreadable. */
  readonly district: string | null;
  /** The terminated event's `ended_on` (`YYYY-MM-DD`), else null. */
  readonly endedOn: string | null;
}

/**
 * Fold an ordered (by `event_version`) stream to the full projection (I4). PURE and NEVER throws: every payload field is
 * read through `safeParse` (a malformed field yields `null`, never an exception). Only events the reducer actually APPLIES
 * count — an inapplicable event in a corrupt stream changes nothing.
 */
export function foldFieldWorkerProjection(rows: readonly FieldWorkerReplayEvent[]): FieldWorkerProjection {
  let state: FieldWorkerState = fieldWorkerStateMachine.initial;
  let kycStatus: FieldWorkerKycStatus = 'pending';
  let reasonCode: FieldWorkerReasonCode | null = null;
  let district: string | null = null;
  let endedOn: string | null = null;

  for (const row of rows) {
    if (row.type === 'field_worker.registered') {
      const parsed = FoldRegisteredSchema.safeParse(row.payload);
      district = parsed.success ? parsed.data.district : null;
      continue;
    }
    // The fold's OWN legality call passes the payload (Story 13.1f G17 (g) — without it every undo is skipped here).
    const next = nextFieldWorkerState(state, row.type, row.payload);
    if (next === null) continue;
    switch (row.type) {
      case 'field_worker.kyc_completed':
        kycStatus = 'completed';
        break;
      case 'field_worker.suspended': {
        const raw = typeof row.payload === 'object' && row.payload !== null ? (row.payload as { reason_code?: unknown }).reason_code : undefined;
        const parsed = fieldWorkerSuspendReasonSchema.safeParse(raw);
        reasonCode = parsed.success ? parsed.data : null;
        break;
      }
      case 'field_worker.reactivated':
        reasonCode = null;
        break;
      case 'field_worker.terminated': {
        const parsed = FoldTerminatedSchema.safeParse(row.payload);
        reasonCode = parsed.success ? parsed.data.reason_code : null;
        endedOn = parsed.success ? parsed.data.ended_on : null;
        break;
      }
      case 'field_worker.posted': {
        // The reason of a posting lives in the EVENT only — a suspended worker who is moved keeps their suspension reason.
        const parsed = FoldPostedSchema.safeParse(row.payload);
        if (parsed.success) district = parsed.data.to_district;
        break;
      }
      case 'field_worker.ending_undone': {
        // Story 13.1f (AD2, AD3) — the worker as they were: the target (`next`), the restored suspension reason, no last day.
        // `kyc_status` and the district are unchanged (an ending never changed them).
        const parsed = FoldEndingUndoneSchema.safeParse(row.payload);
        reasonCode = parsed.success ? parsed.data.reason_code : null;
        endedOn = null;
        break;
      }
      default:
        break;
    }
    state = next;
  }

  const last = rows[rows.length - 1];
  return { state, version: last ? last.eventVersion : 0, kycStatus, reasonCode, district, endedOn };
}

/** Replay an ordered (by `event_version`) stream to the worker's lifecycle state. */
export function replayFieldWorkerState(rows: readonly EventRow[]): FieldWorkerState {
  return fieldWorkerStateMachine.fold(rows.map(toFieldWorkerEvent));
}

/**
 * ⭐ THE FR-85 CONTRACT for callers (QE11) — "is this field worker currently allowed to be credited with new members?"
 * `active` ONLY — settled by BigDev (2026-11-03: *"the implementation rule is active only"*) and CONFIRMED by the Panel
 * (`2026-11-03-441` Question 2 A). One predicate, so Story 13.8 and 13.5's backfill cannot each re-derive "deactivated".
 * Crediting ONLY: it revokes no access and gates no dispatch (C8). Existing attributions are never revisited (FR-85).
 */
export function acceptsNewAttributions(state: FieldWorkerState): boolean {
  return state === 'active';
}

/**
 * ⭐ Story 13.3a (`2026-12-06-554`; I2, I5) — "may this field worker use their OWN app right now?" (sign in, refresh, read their own
 * screen). `active` ONLY. A suspended or ended worker who is signed in is refused on the next request with the Panel's neutral line
 * (`2026-12-06-555` Q2 A — no state, no reason). ⛔ An alias of `acceptsNewAttributions`: that one is the FR-85 CREDITING predicate
 * and answers a different question; the two agree today and may part later (each has its own test). Story 13.3c's own
 * `mayPlanVisits` is BUILT (below).
 */
export function mayUseWorkerApp(state: FieldWorkerState): boolean {
  return state === 'active';
}

/**
 * ⭐ Story 13.3c (`2026-12-06-554` item 11, parent QE13; I5) — "may this field worker plan, change, complete or cancel their OWN visits
 * right now?" `active` ONLY. In the worker's terms: while you are an active field worker you can plan your own visits; while you are
 * suspended or your work has ended, nothing can be planned. Re-checked INSIDE each visit write's transaction, under the worker-row lock
 * (C5, I3) — the guard's own check ran in a transaction that has committed by then. ⛔ An alias of `mayUseWorkerApp` (sign-in) or
 * `acceptsNewAttributions` (FR-85 crediting): each answers its own question and has its own test; the three agree today and may part.
 */
export function mayPlanVisits(state: FieldWorkerState): boolean {
  return state === 'active';
}

/**
 * ⭐ Story 13.9 (AC2, AC15) — "may this field worker start a registration for a person, or change one they started, right now?" `active` ONLY.
 * In the person's words: a field worker who is not currently active cannot start a registration for you. Re-checked inside each write's
 * transaction, under the worker-row lock. A draft already started stays the person's to finish or refuse whatever happens to the worker
 * (`2026-12-26-661` QE9 A). ⛔ An alias of the three predicates above: each answers its own question.
 */
export function mayStartRegistrations(state: FieldWorkerState): boolean {
  return state === 'active';
}

/**
 * ⭐ Story 13.3d (`2026-12-07-559` (i)-(iv), Trustee-ratified; I3) — the states in which a worker HOLDS their mobile number against
 * membership: waiting for approval, working, or suspended. In the person's words: while you are a field worker (waiting, working or
 * suspended, in any Pariwar) your number cannot be used to join as a member; once your work has ended it can. An EXPLICIT set, ⛔ derived
 * as "not terminated": a fifth state must be placed here on purpose (F14).
 * SQL TWINS — change them together: `numberHeldByCurrentWorker` (`apps/api/src/modules/auth/field-worker/field-worker-auth.repo.ts`,
 * `current_state IN (…)`) and — the same set TODAY, by a different spelling — the partial
 * unique index `field_workers_pariwar_mobile_live_uq`'s `<> 'terminated'` and `findLiveFieldWorkerByMobileIndex`'s `<> 'terminated'` (each
 * pinned equal to this set by a test). The jobs number-overlap report binds this constant as a PARAMETER — it has no SQL twin.
 * ⛔ An alias of `mayUseWorkerApp` (sign-in): that one is `active` only.
 */
export const CURRENT_WORKER_STATES: ReadonlyArray<FieldWorkerState> = Object.freeze(['pending_kyc', 'active', 'suspended'] as const);

/** Story 13.3d — "does a worker in this state hold their number against membership?" (`CURRENT_WORKER_STATES`). */
export function holdsWorkerNumber(state: FieldWorkerState): boolean {
  return CURRENT_WORKER_STATES.includes(state);
}

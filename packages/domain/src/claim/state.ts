// Claim lifecycle state machine + pure reducer — Story 6.1 (Task 3; AC2/AC3).
//
// THE source of truth for a claim's state. The persisted `claims.current_state`
// column is a projection of replaying this reducer over the claim's `events_log`
// stream (architecture §1.9 aggregate + §1.14 line 1231-1236). The reducer is the
// runtime authority; the `transitions` table is documentation only. Twin of
// member/state.ts.
//
// ── PURE + DETERMINISTIC + IDEMPOTENT (AC3 — load-bearing) ────────────────────
// `reduce(state, event)` MUST be pure: no Date.now(), no randomness, no I/O, no
// reads of mutable module state. Replaying a stream from event 1..N produces the
// SAME final state every time, on every machine — that is what makes Epic 7's
// pool-binding + Epic 9's reconciliation audit-reproducibility free for the
// ₹50L/decision flow. A non-pure reducer silently breaks it.
//
// ── Total reducer: illegal/inapplicable transitions are IDENTITY (no-op) ──────
// The reducer never throws on a well-formed event. An event that does not apply to
// the current state returns the state unchanged. This keeps replay robust and
// forward-compatible (an event type a LATER story adds replays as identity here).
// Whether a transition SHOULD be emitted is the EMITTER's concern (Stories 6.2–6.16),
// not the reducer's. The ANNOTATION events that don't advance the primary state
// (ground_inspection_scheduled, the stage-2/3 appeal-filing markers, denied_no_appeal)
// are identity by design (see the transition notes below + events.ts).
//
// ── The `decision` disambiguator (the ONE payload-content branch) ─────────────
// Every transition but three derives the next state from `(current_state, event.type)`
// alone. The three `appeal_stageN_reviewed` events each map to MORE THAN ONE target
// from the same source (advance | reversed | upheld) via a SINGLE event type — so the
// reducer ALSO reads `payload.decision` for these. `.safeParse` keeps it total: a
// malformed/absent decision returns identity rather than throwing (Story 3.1 review
// finding — never throw ZodError from the reducer).

import { z } from 'zod';

import { defineStateMachine, type StateMachine } from '../state-machine.js';
import { eventsLog } from '../schema/events_log.js';
import { CLAIM_LIFECYCLE_STATES, type ClaimLifecycleState } from '../schema/claims.js';
import { appealReviewDecisionSchema } from './events.js';

export { CLAIM_LIFECYCLE_STATES, type ClaimLifecycleState } from '../schema/claims.js';

/** The live-DB event row shape (Drizzle camelCase). Derived locally so the reducer
 * has no `@twt/events` dependency (domain↔events would cycle). */
type EventRow = typeof eventsLog.$inferSelect;

/**
 * The reducer's event input. `StateMachineConfig<S, E>` requires `E extends { type:
 * string }`, but `EventRow` carries `eventType` (Drizzle camelCase of `event_type`),
 * NOT `type` — so `machine.fold(rows)` would fail type-check. `toClaimEvent` is the
 * mandatory bridge. Unit tests construct `ClaimEventInput` objects directly (DB-free).
 */
export interface ClaimEventInput {
  readonly type: string;
  readonly payload: unknown;
}

/** Minimal extractor for the ONE payload field the reducer branches on (the three
 * appeal-review events). The FULL strict payload is validated at append time (the
 * projector's payloadSchema); the reducer reads only `decision` so it stays robust
 * and easy to unit-test. `advance` is NOT accepted for a stage-3 review (guarded at
 * the branch site, not here). Imports the ONE canonical decision vocabulary from
 * `events.ts` rather than re-declaring it (Story 6.1 review finding — a second
 * hand-maintained copy could silently drift from the payload schema's). */
const decisionSchema = z.object({ decision: appealReviewDecisionSchema });

/** Minimal extractor for the ONE payload field the `claim.r9_outcome` branch reads (Story 6.14, D-A).
 * The FULL strict payload (with the tally + rule snapshot) is validated at append time; the reducer reads
 * only `outcome` so it stays robust + easy to unit-test. `.safeParse` keeps it total (identity on malformed). */
const r9OutcomeSchema = z.object({ outcome: z.enum(['approved', 'denied']) });

/**
 * The six states 6.13's `routeToR9` permits routing from (`state-trustee-decision-persist.ts`
 * `TRUSTEE_ROUTABLE_STATES`) — the `from` set for the `claim.r9_outcome` edges (D-A). Inlined here (NOT
 * imported) to avoid a `state.ts → state-trustee-decision-persist → project → state` import cycle; a
 * lockstep unit test pins this tuple against the canonical `TRUSTEE_ROUTABLE_STATES`. A claim legally routed
 * to R9 from any of these must resolve at finalize (a narrower `from` set would silently no-op → identity).
 */
export const R9_OUTCOME_FROM_STATES = [
  'verification_in_progress',
  'verifier_review',
  'verifier_approved',
  'reversed',
  'state_trustee_freeze',
  'state_trustee_approved',
] as const satisfies readonly ClaimLifecycleState[];

/** Resolve an appeal-review outcome from the payload's `decision`, given the state
 * reached when `decision === 'advance'`. Returns identity (`from`) when the payload
 * is malformed OR when `advance` is illegal at this stage (`advanceTo === null`). */
function resolveAppealReview(
  from: ClaimLifecycleState,
  payload: unknown,
  advanceTo: ClaimLifecycleState | null,
): ClaimLifecycleState {
  const parsed = decisionSchema.safeParse(payload);
  if (!parsed.success) return from;
  switch (parsed.data.decision) {
    case 'advance':
      return advanceTo ?? from; // stage 3 has no advance → identity
    case 'reversed':
      return 'reversed';
    case 'upheld':
      return 'denied';
  }
}

/**
 * The canonical claim-lifecycle reducer. Encodes the authoritative transition graph
 * (Story 6.1 Dev Notes "Transition table"). Branch order mirrors the documented table.
 */
function reduce(state: ClaimLifecycleState, event: ClaimEventInput): ClaimLifecycleState {
  switch (event.type) {
    // Creation: only legal as the FIRST event of a stream. The machine starts at
    // `intake_pending` (= initial), so this is a no-op from initial. From any other
    // state it returns state unchanged (IDENTITY contract — a corrupt replay must not
    // regress a live claim back to intake_pending).
    case 'claim.intake_initiated':
      return state;

    // ICP dedup picked the canonical claim (Story 6.4).
    case 'claim.intake_converged':
      if (state === 'intake_pending') return 'intake_converged';
      return state;

    // Death cert / documents received (Story 6.5).
    case 'claim.documents_received':
      if (state === 'intake_converged') return 'documents_pending';
      return state;

    // Peer-mesh verification pinged → verification begins (Story 6.6).
    case 'claim.peer_mesh_pinged':
      if (state === 'documents_pending') return 'verification_in_progress';
      return state;

    // ⭐ Story 6.36 (SW25) — nobody could be asked → verification begins anyway (the ground inspection carries the
    // claim). The SAME edge as `peer_mesh_pinged`; from any other state, identity (a `closed` claim stays `closed`).
    case 'claim.peer_mesh_none_to_ask':
      if (state === 'documents_pending') return 'verification_in_progress';
      return state;

    // ANNOTATION: peer-mesh response recorded (Story 6.6) — peer-mesh AND ground-inspection
    // signals BOTH gather during verification (PRD §4.6 "both, not either"), so a response
    // does NOT advance the primary state. Identity, exactly like ground_inspection_scheduled.
    case 'claim.peer_mesh_responded':
      return state;

    // ANNOTATION: ground inspection scheduled — both signals required (PRD §4.6
    // "both, not either"), so this does NOT advance the primary state. Identity.
    // Story 6.26 GI3: written anywhere in the inspection write window (the review window +
    // `state_trustee_approved` while R9-routed), carrying the claim's actual state — still identity.
    case 'claim.ground_inspection_scheduled':
      return state;

    // ANNOTATION: ground inspection completed (Story 6.7 — the 22nd event). A material
    // evidentiary fact, but gathers DURING verification (like peer_mesh_responded /
    // ground_inspection_scheduled) → does NOT advance the primary state. Identity.
    // The reducer STAYS total (never throws — a historical annotation event must replay as
    // identity from any state; the replay-robustness contract). Correctness lives in the
    // WRITE-PATH guard (ground-inspection-persist.ts: GroundInspectionClaimNotInVerificationError),
    // NOT here — an unconditional identity append onto a resolved claim is the exact 6.6 hazard.
    // Story 6.26 GI3: that guard's window is now the review window + `state_trustee_approved` while
    // R9-routed (the approval gate waits for a completed inspection), the event carrying the actual state.
    case 'claim.ground_inspection_completed':
      return state;

    // ANNOTATION: nominee bank details recorded (Story 6.8 — the 23rd event). Claim-time capture
    // of the two disbursement accounts (Epic 7/9 pay them out); it does NOT advance the primary
    // state (an editable, pre-adjudication annotation, like ground_inspection_scheduled). Identity.
    // The reducer STAYS total (never throws); correctness lives in the WRITE-PATH guard
    // (nominee-bank-persist.ts: NomineeBankClaimNotCollectableError), not here.
    case 'claim.nominee_bank_recorded':
      return state;

    // ANNOTATION: the District Admin recorded the nominee NAME CHECK (Story 6.18 — the 32nd event).
    // A RECORDED JUDGEMENT, NOT an adjudication: `2026-09-19-226` cl.5 rules the system NEVER acts
    // on a name mismatch, so this has NO edge to `denied`, NO edge to anything, and adds no state.
    // Identity from any state — "the system never acts" is STRUCTURAL here, not merely unimplemented:
    // there is no transition for a future reader to reach for. The reducer STAYS total; the allowed
    // window lives in the WRITE-PATH guard (nominee-name-check-persist.ts), and the effect of a
    // verdict lives in the AC4 approval gates, which READ this event. Never here.
    case 'claim.nominee_name_checked':
      return state;

    // ANNOTATION: the District Admin recorded the NOMINEE DETERMINATION (Story 6.20 — the 33rd event).
    // A RECORD of which declaration versions stand, ⛔ not a verdict: invariant 1 — the system never
    // denies on it. Identity from any state; the write-path guard owns the window and the AC5 approval
    // gates READ the row. ⛔ No edge to `denied` — the `-239` refusal is a separate verifier denial.
    case 'claim.nominee_determination_recorded':
      return state;

    // ANNOTATION: the nominee-declaration LOCK this claim created was RELEASED on an innocence finding
    // (Story 6.20 — the 34th event; `2026-09-21-238` cl.1). An OUTCOME, ⛔ never a lifecycle state (AC10).
    case 'claim.nominee_lock_released':
      return state;

    // ANNOTATION: the helpline operator FLAGGED the claim for a fraud investigation (Story 6.22 — the 38th event;
    // `2026-09-21-238` cl. 3). Identity from any state: the claim WAITS at approval while the flag is open (Story 6.22f, `-477`
    // Q7 A) — the approval gate reads the STEP rows; ⛔ never here.
    case 'claim.fraud_flagged':
      return state;

    // ANNOTATION: the flag was CLOSED as "the death is real" (Story 6.22f — the 42nd event; `2026-11-21-480` F1 A). ⛔ A finding, ⛔ a
    // lifecycle state: the claim stays where it is and its approvals no longer wait on the flag. Identity.
    case 'claim.fraud_flag_closed':
      return state;

    // ANNOTATION: a doubt so closed was OPENED AGAIN, once, before approval (Story 6.22f — the 43rd event; `2026-12-25-639`): the
    // approvals wait again. ⛔ Never a lifecycle state. Identity.
    case 'claim.fraud_flag_reopened':
      return state;

    // ANNOTATION: the District Admin found the member GUILTY (Story 6.22 — the 39th event; `-238` cl. 4). ⛔ Never a
    // lifecycle state: the claim is closed by a SEPARATE `claim.closed` (`fraud_finding_guilty`) when closable. The
    // account overlay's STICKY freeze reads this type (`member/overlay.ts`). Identity.
    case 'claim.member_found_guilty':
      return state;

    // ⭐ Story 6.22c DL5 (`2026-12-25-649` Q2 (a) A) — THE ONE EDGE BACKWARDS: a nominee found to have taken part, a "same person" answer, or
    // a succession authorisation taken back, on a claim past the final vote and ⛔ yet committed, sends it back to be approved again
    // (`nominee-vote-undo.ts` supersedes what approved it, in the same transaction). Identity from every other state: a claim still in review
    // simply has a new declaration, and `approved` / `settled` are ⛔ ever moved (Q5 A).
    case 'claim.nominee_disqualified':
    case 'claim.nominee_same_person_recorded':
    case 'claim.succession_authorisation_withdrawn':
      if (state === 'state_trustee_approved') return 'verifier_approved';
      return state;

    // ANNOTATION: the District Admin ACCEPTED or REJECTED the current death certificate (Story 6.21a —
    // the 35th event; `2026-09-20-235` Y, `2026-09-20-236` BB). ⛔ A rejection is ⛔ NOT a denial: the
    // family is asked for another certificate and the claim WAITS (invariant 2). So there is ⛔ no edge to
    // `denied`, ⛔ no edge to anything — identity from any state. The write-path guard owns the review
    // window; the approval gates READ the review ROW (`assertClaimApprovable`). Never here.
    case 'claim.death_certificate_reviewed':
      return state;

    // ANNOTATION: the District Admin RECORDED the membership check before any drive (Story 6.39 — the 40th event;
    // `2026-10-31-424` Q1 (a) C, `2026-10-31-430` Q1 B). ⛔ A failing check is ⛔ NOT a denial (N5): the claim WAITS —
    // ⛔ no edge to `denied`, ⛔ no edge to anything — identity from any state. The write-path guard owns the review
    // window; the approval gates READ the check ROW (`assertClaimApprovable`). Never here.
    case 'claim.membership_checked':
      return state;

    // ANNOTATION: the finance officer RECORDED the bank's date for the joining fee (Story 6.39a — the 41st event;
    // `2026-11-21-473` Q2 B). ⛔ It decides nothing (N2) — identity from any state; the gate READS the record ROW.
    case 'claim.fee_bank_date_recorded':
      return state;

    // ANNOTATION: a trustee DECIDED about a lapsed membership (Story 6.39c, DL8). It moves nothing itself: the appeal's own review does, in the same
    // transaction, and a decision after a spent appeal moves no state at all. Identity.
    case 'claim.lapse_exception_decided':
      return state;

    // ANNOTATION: claim-time DPDPA consent recorded (Story 6.9 — the 24th event). Claim-time capture
    // of the granular DPDPA consents via the Story 2.7 registry; it does NOT advance the primary state
    // (an annotation captured across the pre-adjudication window, like nominee_bank_recorded). Identity.
    // The reducer STAYS total (never throws); correctness lives in the WRITE-PATH guard
    // (claims.dpdpa-consent.handlers.ts pre-adjudication window), not here.
    case 'claim.dpdpa_consent_recorded':
      return state;

    // ANNOTATION: claim-time DPDPA consent revoked (Story 6.9 code review — the 25th event). Mirrors
    // dpdpa_consent_recorded so the claim's evidentiary timeline stays symmetric. Revocation is
    // allowed at ANY state (AC3 — a post-settlement takedown is the whole point), so this identity
    // case has no state precondition, unlike the record-side guard. Identity — reducer stays total.
    case 'claim.dpdpa_consent_revoked':
      return state;

    // Verifier console opens review (Story 6.10/6.11).
    case 'claim.verifier_reviewing':
      if (state === 'verification_in_progress') return 'verifier_review';
      return state;

    // Verifier verdict (Story 6.11).
    case 'claim.verifier_approved':
      if (state === 'verifier_review') return 'verifier_approved';
      return state;
    case 'claim.verifier_denied':
      if (state === 'verifier_review') return 'denied';
      return state;

    // ANNOTATION: verifier escalated to the State Trustee (Story 6.11, D-D). Escalation is a
    // ROUTING/reassignment concern — there is NO `escalated` lifecycle state and this adds none.
    // Identity from any state (reducer stays total); the write-path guard (verifier-decision-persist.ts:
    // ClaimNotEscalatableError) restricts EMISSION to the pre-verdict window, and it must NOT auto-emit
    // verifier_reviewing (contrast approve/deny). The actionable State-level queue stays 6.12/6.13.
    case 'claim.verifier_escalated':
      return state;

    // ANNOTATION: verifier revised a prior SAME-outcome decision (Story 6.11, D-E). A dedicated identity
    // annotation — NOT a re-emit of verifier_approved/denied; claim state is unchanged (cross-outcome
    // reversal stays Story 6.16). Identity from any state (reducer stays total); the write path guards the
    // post-verdict pre-freeze window + atomic supersession (verifier-decision-persist.ts). Correctness
    // lives in the write path, never here.
    case 'claim.verifier_decision_revised':
      return state;

    // ANNOTATION: verifier recorded/revised a concealment-linkage assessment (Story 6.15, D-E/D-D). The
    // assessment is a review ANNOTATION, NOT an adjudication: it flags/routes but NEVER denies — the State
    // Trustee (6.13) alone decides the claim (D-B). There is NO concealment lifecycle state and this adds
    // none. Identity from any state (reducer stays total) — "changes no lifecycle state" (D-D) is
    // structural here: the flag has NO edge to `denied`, so no auto-deny is possible. The write path
    // (concealment-assessment-persist.ts) owns supersession + same-tx event/row atomicity; never here.
    case 'claim.concealment_assessed':
      return state;

    // ANNOTATION: human shepherd assigned to the claim (Story 6.12). Assignment is a ROUTING/attribution
    // concern — there is NO shepherd lifecycle state and this adds none (a District Admin becomes the
    // family's named contact; being shepherd grants no claim.approve — AC6). Identity from any state
    // (reducer stays total); a reassignment (fallback/manual) re-emits this SAME event with a
    // previous_shepherd_actor_id + supersedes_assignment_id back-reference (the ground_inspection reschedule
    // precedent — no separate shepherd_reassigned event). The write path owns all correctness, never here.
    case 'claim.shepherd_assigned':
      return state;

    // Cycle-freeze window opens for this claim (Story 6.13). Enters from a fresh
    // verifier approval OR when an appeal reversed a prior denial (re-enters approval).
    case 'claim.state_trustee_frozen':
      if (state === 'verifier_approved' || state === 'reversed') return 'state_trustee_freeze';
      return state;

    // Per-claim trustee vote during the open freeze (approved-in-principle, reversible).
    case 'claim.state_trustee_approved':
      if (state === 'state_trustee_freeze') return 'state_trustee_approved';
      return state;

    // State Trustee denial during freeze (Story 6.13).
    case 'claim.state_trustee_denied':
      if (state === 'state_trustee_freeze') return 'denied';
      return state;

    // Cycle-freeze bulk-approval commit — the clean milestone Epic 7/9 key off. A
    // DISTINCT step from state_trustee_approved (per-claim vote), NOT a roll-up.
    case 'claim.approved':
      if (state === 'state_trustee_approved') return 'approved';
      return state;

    // R9 special-case panel outcome finalized (Story 6.14, D-A — the 29th event). LIFECYCLE-ADVANCING:
    // branches on payload.outcome (the appeal-review payload.decision precedent; .safeParse keeps it total —
    // a malformed payload returns identity, never throws). Legal from any of the six TRUSTEE_ROUTABLE_STATES
    // 6.13's routeToR9 could have parked the claim in: approved → state_trustee_approved (identity if already
    // there, so the claim rejoins the ordinary 6.13 commit), denied → denied. From any OTHER state → identity
    // (the reducer stays total). The write-path guard (r9-voting-persist.ts) owns "is this finalizable".
    case 'claim.r9_outcome': {
      if (!(R9_OUTCOME_FROM_STATES as readonly string[]).includes(state)) return state;
      const parsed = r9OutcomeSchema.safeParse(event.payload);
      if (!parsed.success) return state;
      return parsed.data.outcome === 'approved' ? 'state_trustee_approved' : 'denied';
    }

    // Pool spawn + disbursement complete → terminal. Also clears the account-frozen
    // overlay (member/overlay.ts consumes this event type by name).
    case 'claim.settled':
      if (state === 'approved') return 'settled';
      return state;

    // ── Internal appeal (3-stage; Story 6.16) ────────────────────────────────
    // The appeal SUBGRAPH is entered ONCE from `denied` (stage1_initiated). Movement
    // between stages is via the reviewed(advance) decisions (Dev Notes "Appeal-review
    // branching"). The stage-2/3 `_initiated` events are formal-filing ANNOTATION
    // markers (the panel convened; the state was already entered by the prior stage's
    // advance) → identity, mirroring ground_inspection_scheduled.
    case 'claim.appeal_stage1_initiated':
      if (state === 'denied') return 'appeal_stage_1';
      return state;
    case 'claim.appeal_stage2_initiated':
    case 'claim.appeal_stage3_initiated':
      return state; // annotation markers — state entered via the prior stage's advance

    case 'claim.appeal_stage1_reviewed':
      if (state === 'appeal_stage_1') return resolveAppealReview(state, event.payload, 'appeal_stage_2');
      return state;
    case 'claim.appeal_stage2_reviewed':
      if (state === 'appeal_stage_2') return resolveAppealReview(state, event.payload, 'appeal_stage_3');
      return state;
    case 'claim.appeal_stage3_reviewed':
      // Stage 3 is Trustee discretion — final. No `advance` (advanceTo = null).
      if (state === 'appeal_stage_3') return resolveAppealReview(state, event.payload, null);
      return state;

    // ANNOTATION: appeal reversal → Sahyog Vivran publish hook (Story 6.16, D-A — the 31st event). The
    // reducer already reached `reversed` via `appeal_stageN_reviewed(reversed)` in the SAME tx; THIS is the
    // Epic 11b subscription annotation, IDENTITY from any state (in practice appended only at `reversed`,
    // a requireIdentityTransition). It advances NOTHING — deliberately NOT in the transitions table below —
    // and is deliberately ABSENT from member/overlay.ts ACCOUNT_UNFREEZE_EVENT_TYPES (a reversed claim
    // re-enters approval, so the deceased member's freeze persists until `settled`/`denied_no_appeal`).
    // 2026-12-26 — Story 6.39c (AC13; `2026-12-26-656` item 11): no public page reads it any more; it is a record.
    case 'claim.reversed':
      return state;

    // ANNOTATION: appeal window closed/exhausted — claim STAYS `denied` (terminal).
    // Sole current consumer is the account-frozen overlay UNFREEZE. Identity.
    case 'claim.denied_no_appeal':
      return state;

    // ⭐ Story 6.24a (`2026-10-07-292` RF4) — another claim of the death won its suspicion appeal ⇒ CLOSED, from every
    // CLOSABLE state (incl. `denied`, `appeal_stage_1..3` and `reversed`); ⭐ Story 6.28 (`2026-10-11-319` OP13, Q4 A —
    // supersedes RF4 in part) — a claim past the final vote but ⛔ not yet paid (`state_trustee_approved`) is closable
    // too, and Story 6.28 OP4 closes the other open claims of a death whose payment is committed. A claim whose payment
    // is committed (`approved`), paid (`settled`) or closed is ⛔ never moved — identity. ⛔ Nothing leaves `closed`.
    case 'claim.closed':
      if (isClaimClosable(state)) return 'closed';
      return state;

    // Any unknown/forward-compat event type → identity.
    default:
      return state;
  }
}

/**
 * ⭐ Story 6.24a (`2026-10-07-292` RF4, v1.1) — the states `claim.closed` does ⛔ NOT move. ⭐ Story 6.28 (`2026-10-11-319`
 * OP13, Q4 A — supersedes RF4 in part, ⛔ never a re-reading): a claim whose PAYMENT is committed (`approved`), paid
 * (`settled`), or closed. `state_trustee_approved` — *"approved-in-principle, reversible"* — is now CLOSABLE: an allowed
 * suspicion appeal closes another claim of the death that passed the final vote but is ⛔ not yet paid (FQ5 A). Every
 * other state is CLOSABLE — `denied`, the three appeal stages and `reversed` included (FQ5: *"the new claim is closed"*).
 * ⛔ Never widen it to `approved` / `settled` (Trap 16 — closing a committed claim would strand a spawned pool).
 */
export const CLAIM_NOT_CLOSABLE_STATES = ['settled', 'approved', 'closed'] as const satisfies readonly ClaimLifecycleState[];

/** True iff `claim.closed` moves a claim in `state` (RF4). */
export function isClaimClosable(state: ClaimLifecycleState | string): boolean {
  return !(CLAIM_NOT_CLOSABLE_STATES as readonly string[]).includes(state);
}

/**
 * The claim lifecycle state machine. `initial` is `intake_pending`: a claim only
 * exists once `claim.intake_initiated` is appended, and that event projects to
 * `intake_pending`, so a real stream's fold begins effectively at `intake_pending`.
 * The transition table's conceptual `(none)` pre-state is not a persisted enum label.
 */
export const claimStateMachine: StateMachine<ClaimLifecycleState, ClaimEventInput> =
  defineStateMachine<ClaimLifecycleState, ClaimEventInput>({
    initial: 'intake_pending',
    reduce,
    // Documentation-only transition matrix (Dev Notes "Transition table"). Creation
    // (intake_initiated → intake_pending) is omitted: its `from` is the conceptual
    // `(none)`, which is not a valid persisted state. The three appeal-review rows
    // fan out via `decision` — the runtime authority is `reduce`.
    transitions: [
      { from: 'intake_pending', event: 'claim.intake_converged', to: 'intake_converged' },
      { from: 'intake_converged', event: 'claim.documents_received', to: 'documents_pending' },
      { from: 'documents_pending', event: 'claim.peer_mesh_pinged', to: 'verification_in_progress' },
      { from: 'documents_pending', event: 'claim.peer_mesh_none_to_ask', to: 'verification_in_progress' },
      { from: 'verification_in_progress', event: 'claim.verifier_reviewing', to: 'verifier_review' },
      { from: 'verifier_review', event: 'claim.verifier_approved', to: 'verifier_approved' },
      { from: 'verifier_review', event: 'claim.verifier_denied', to: 'denied' },
      { from: 'verifier_approved', event: 'claim.state_trustee_frozen', to: 'state_trustee_freeze' },
      { from: 'reversed', event: 'claim.state_trustee_frozen', to: 'state_trustee_freeze' },
      { from: 'state_trustee_freeze', event: 'claim.state_trustee_approved', to: 'state_trustee_approved' },
      { from: 'state_trustee_freeze', event: 'claim.state_trustee_denied', to: 'denied' },
      { from: 'state_trustee_approved', event: 'claim.approved', to: 'approved' },
      // Story 6.22c DL5 — the one edge backwards, for three events.
      { from: 'state_trustee_approved', event: 'claim.nominee_disqualified', to: 'verifier_approved' },
      { from: 'state_trustee_approved', event: 'claim.nominee_same_person_recorded', to: 'verifier_approved' },
      { from: 'state_trustee_approved', event: 'claim.succession_authorisation_withdrawn', to: 'verifier_approved' },
      // R9 panel outcome (Story 6.14, D-A) — two edges from EACH of the six TRUSTEE_ROUTABLE_STATES 6.13's
      // routeToR9 permits: approved → state_trustee_approved (identity when already there), denied → denied.
      // The runtime authority is `reduce` (it branches on payload.outcome); these rows are documentation only.
      { from: 'verification_in_progress', event: 'claim.r9_outcome', to: 'state_trustee_approved' },
      { from: 'verification_in_progress', event: 'claim.r9_outcome', to: 'denied' },
      { from: 'verifier_review', event: 'claim.r9_outcome', to: 'state_trustee_approved' },
      { from: 'verifier_review', event: 'claim.r9_outcome', to: 'denied' },
      { from: 'verifier_approved', event: 'claim.r9_outcome', to: 'state_trustee_approved' },
      { from: 'verifier_approved', event: 'claim.r9_outcome', to: 'denied' },
      { from: 'reversed', event: 'claim.r9_outcome', to: 'state_trustee_approved' },
      { from: 'reversed', event: 'claim.r9_outcome', to: 'denied' },
      { from: 'state_trustee_freeze', event: 'claim.r9_outcome', to: 'state_trustee_approved' },
      { from: 'state_trustee_freeze', event: 'claim.r9_outcome', to: 'denied' },
      { from: 'state_trustee_approved', event: 'claim.r9_outcome', to: 'state_trustee_approved' },
      { from: 'state_trustee_approved', event: 'claim.r9_outcome', to: 'denied' },
      { from: 'approved', event: 'claim.settled', to: 'settled' },
      { from: 'denied', event: 'claim.appeal_stage1_initiated', to: 'appeal_stage_1' },
      { from: 'appeal_stage_1', event: 'claim.appeal_stage1_reviewed', to: 'appeal_stage_2' },
      { from: 'appeal_stage_1', event: 'claim.appeal_stage1_reviewed', to: 'reversed' },
      { from: 'appeal_stage_1', event: 'claim.appeal_stage1_reviewed', to: 'denied' },
      { from: 'appeal_stage_2', event: 'claim.appeal_stage2_reviewed', to: 'appeal_stage_3' },
      { from: 'appeal_stage_2', event: 'claim.appeal_stage2_reviewed', to: 'reversed' },
      { from: 'appeal_stage_2', event: 'claim.appeal_stage2_reviewed', to: 'denied' },
      { from: 'appeal_stage_3', event: 'claim.appeal_stage3_reviewed', to: 'reversed' },
      { from: 'appeal_stage_3', event: 'claim.appeal_stage3_reviewed', to: 'denied' },
      // Story 6.24a (RF4) — `claim.closed` from every CLOSABLE state (`isClaimClosable`).
      ...CLAIM_LIFECYCLE_STATES.filter(isClaimClosable).map((from) => ({
        from,
        event: 'claim.closed',
        to: 'closed' as const,
      })),
    ],
  });

/** Map a live-DB `EventRow` to the reducer's `ClaimEventInput` (the mandatory bridge
 * — `eventType` → `type`). */
function toClaimEvent(row: EventRow): ClaimEventInput {
  return { type: row.eventType, payload: row.payload };
}

/**
 * Replay an ordered event stream to the claim's current lifecycle state. Callers load
 * the rows (PK-ordered by `event_version`) and fold them through the machine.
 * Deterministic + idempotent (AC3): replaying 1..N twice yields the same state.
 */
export function replayClaimState(rows: readonly EventRow[]): ClaimLifecycleState {
  return claimStateMachine.fold(rows.map(toClaimEvent));
}

// Claim lifecycle typed domain errors — Story 6.1 (Tasks 4 + 6; AC3). Twin of
// member/errors.ts.
//
// `ClaimStateDirectWriteError` is the application-layer counterpart to the DB
// write-rejection trigger (migration). The trigger RAISEs `ERRCODE = 'P0001'` with
// the message prefix `claims.current_state direct write rejected` when any code path
// other than the projector tries to change `claims.current_state`. A `BEFORE UPDATE`
// trigger that RAISEs aborts its own transaction, so it CANNOT durably write the P0
// architectural-violation audit line — that is the job of the application boundary
// that CATCHES the trigger error (mirror how @twt/events appendEvent catches `23505`
// → ConcurrencyError).
//
// Surfaced at the @twt/domain top-level barrel (../index.ts) so the apps/api
// error-mapping middleware imports the class AND the code constant directly — it
// matches on the code constant, not the class instance. Story 6.1 has no route; it
// provides the typed error + the SQLSTATE/message detector so the future boundary
// (Story 6.2 intake) maps the trigger rejection → this error, emits the P0 audit line,
// and returns the right HTTP code. Match by PREFIX with `.startsWith()` (NOT
// `.includes()` — a Story 3.1 review defect carried forward as a fix, not a bug).

import type { ErrorResponseShape } from '../errors.js';
import type { ClaimIntakeRefusalReason } from './intake-door.js';

/** Namespaced error code for a rejected direct write to `claims.current_state`. */
export const CLAIM_STATE_DIRECT_WRITE_CODE = 'claim.state_direct_write_rejected';

/**
 * The trigger's RAISE message prefix. The detector matches on this because the
 * trigger uses the default `RAISE EXCEPTION` SQLSTATE `P0001` (`raise_exception`),
 * which — unlike `23505` (concurrency) or `23xxx` (integrity) — is generic, so the
 * message prefix is the discriminator. Keep IN SYNC with the trigger DDL in the
 * claims migration.
 */
export const CLAIM_STATE_DIRECT_WRITE_MESSAGE_PREFIX = 'claims.current_state direct write rejected';

/** The SQLSTATE the trigger RAISEs with (default `RAISE EXCEPTION` class). */
export const CLAIM_STATE_DIRECT_WRITE_SQLSTATE = 'P0001';

/**
 * Thrown by the application boundary when a write to `claims.current_state` is
 * rejected by the DB trigger — i.e. a code path OTHER than the projector attempted to
 * mutate the replay-derived state cache (an architectural violation, AC3). The
 * boundary emits a P0 audit line alongside throwing this.
 */
export class ClaimStateDirectWriteError extends Error {
  public readonly name = 'ClaimStateDirectWriteError';
  public readonly code = CLAIM_STATE_DIRECT_WRITE_CODE;

  public constructor(public readonly detail: string) {
    super(`${CLAIM_STATE_DIRECT_WRITE_MESSAGE_PREFIX}: ${detail}`);
  }

  public toErrorResponse(requestId: string): ErrorResponseShape {
    return {
      error: {
        code: this.code,
        message: this.message,
        details: {},
        request_id: requestId,
      },
    };
  }
}

interface PgErrorLike {
  code?: string;
  message: string;
}

/**
 * Unwrap drizzle-orm's wrapped pg error (it nests the original on `.cause`) and read
 * the SQLSTATE `.code` + `.message`. Mirrors `extractPgError` in member/errors.ts
 * (kept local — domain cannot import @twt/events).
 */
function extractPgError(err: unknown): PgErrorLike | null {
  if (!(err instanceof Error)) return null;
  const causeRaw = (err as { cause?: unknown }).cause;
  const candidate = causeRaw !== undefined && causeRaw !== null ? causeRaw : err;
  if (typeof candidate !== 'object' || candidate === null) return null;
  const obj = candidate as { code?: unknown; message?: unknown };
  if (typeof obj.message !== 'string') return null;
  return {
    code: typeof obj.code === 'string' ? obj.code : undefined,
    message: obj.message,
  };
}

/**
 * True iff `err` is the `claims.current_state` write-rejection raised by the DB
 * trigger (SQLSTATE `P0001` + the message prefix). The catching boundary uses this to
 * map a raw DB rejection → `ClaimStateDirectWriteError`. Prefix match via
 * `.startsWith()` (Story 3.1 review finding — NOT `.includes()`).
 */
export function isClaimStateDirectWriteError(err: unknown): boolean {
  const pgErr = extractPgError(err);
  return (
    pgErr !== null &&
    pgErr.code === CLAIM_STATE_DIRECT_WRITE_SQLSTATE &&
    pgErr.message.startsWith(CLAIM_STATE_DIRECT_WRITE_MESSAGE_PREFIX)
  );
}

// ── Optimistic-concurrency on the claim's event stream (projector) ────────────
// The projector appends the next event at `head_version + 1`; the events_log unique
// index `(stream_id, event_version)` is the backstop. A concurrent projector landing
// the same version raises `23505` → this typed error (mirror @twt/events
// ConcurrencyError, which domain cannot import). An EXPECTED failure — the caller
// re-reads and retries; NOT surfaced at the top-level barrel (claim namespace only).

/** The events_log unique-index name for `(stream_id, event_version)`. Keep IN SYNC
 * with schema/events_log.ts. */
const STREAM_VERSION_CONSTRAINT = 'events_log_stream_id_event_version_uq';

export class ClaimStreamConcurrencyError extends Error {
  public readonly name = 'ClaimStreamConcurrencyError';
  public constructor(
    public readonly claimCaseId: string,
    public readonly attemptedVersion: number,
  ) {
    super(
      `claim stream ${claimCaseId} concurrency conflict appending event_version ${attemptedVersion}`,
    );
  }
}

// ── Ground-inspection write-path guards (Story 6.7) ───────────────────────────
// These mirror the 6.6 lesson: an identity annotation event (ground_inspection_scheduled/
// _completed) is semantically identity ONLY from `verification_in_progress`; the reducer
// stays total (never throws — replay-robustness), so the WRITE PATH must guard against
// appending a `scheduled`/`completed` event onto a resolved or pre-verification claim (a
// false evidentiary trail). NOTE the 6.6 precedent class `PeerMeshClaimNotInVerificationError`
// lives in peer-mesh-persist.ts, NOT here — these three NEW ground-inspection errors are
// consolidated here alongside `ClaimStreamConcurrencyError`. NOT surfaced at the top-level
// barrel (claim namespace only); the route maps them to stable 4xx codes.

/** Thrown by a ground-inspection writer when the claim is OUTSIDE the inspection write window
 *  (guards a false `scheduled`/`completed` audit fact on a resolved/pre-verification claim).
 *  Story 6.26 GI3 (`2026-10-06-282`, amended by `-283` A1 / A5): the window is the claim REVIEW WINDOW
 *  (`CLAIM_REVIEW_WINDOW_STATES`) plus `state_trustee_approved` while the claim is R9-routed — every state in
 *  which the approval gate's ground-inspection conjunct can refuse, so "waits" always has a way out. The class
 *  name and its wire code (`ground_inspection.not_allowed`) are KEPT — the code literal is a contract. */
export class GroundInspectionClaimNotInVerificationError extends Error {
  public readonly name = 'GroundInspectionClaimNotInVerificationError';
  public constructor(
    public readonly claimCaseId: string,
    public readonly currentState: string,
  ) {
    super(
      `[ground-inspection] claim ${claimCaseId} is '${currentState}', outside the review window — rejected`,
    );
  }
}

/** Thrown by `completeGroundInspection` when the active assignment has ZERO persisted photos
 *  (D6/AC4 — ≥1 photo is MANDATORY completion evidence; the no-photo case is the refusal
 *  disposition, not a completion). Verified transactionally under the assignment row lock. */
export class GroundInspectionPhotoRequiredError extends Error {
  public readonly name = 'GroundInspectionPhotoRequiredError';
  public constructor(public readonly groundInspectionId: string) {
    super(
      `[ground-inspection] assignment ${groundInspectionId} cannot be completed without ≥ 1 persisted photo`,
    );
  }
}

/** Thrown when a mutating verb (reschedule/findings/complete/refusal/photo) targets an
 *  assignment that is no longer `scheduled` — a terminal assignment (`completed`/`superseded`/
 *  `photo_refused`/`evidence_unavailable`) is IMMUTABLE (the assignment state-transition matrix,
 *  enforced under the row lock). */
export class GroundInspectionNotActiveError extends Error {
  public readonly name = 'GroundInspectionNotActiveError';
  public constructor(
    public readonly groundInspectionId: string,
    public readonly status: string,
  ) {
    super(
      `[ground-inspection] assignment ${groundInspectionId} is '${status}', not 'scheduled' — mutation rejected`,
    );
  }
}

/** ⭐ Story 6.27e (AC11; `2026-11-29-530` VB6 (A)) — the briefing update is the visit's SCHEDULER's alone: the acting actor
 *  is ⛔ the row's `scheduled_by_actor` (or that column is NULL — fail CLOSED). Checked under the row lock. → 403
 *  `ground_inspection.briefing_not_scheduler`. */
export class GroundInspectionBriefingNotSchedulerError extends Error {
  public readonly name = 'GroundInspectionBriefingNotSchedulerError';
  public readonly code = 'ground_inspection.briefing_not_scheduler' as const;
  public constructor(public readonly groundInspectionId: string) {
    super(`[ground-inspection] assignment ${groundInspectionId}: only its scheduler may update the briefing`);
  }
}

/** ⭐ Story 6.27e (AC11; `-530` VB6 (A)) — the visit's current note is ⛔ the briefing (a findings / completion note wrote
 *  over it), and the update never overwrites it. Checked under the row lock. → 409 `ground_inspection.briefing_not_editable`. */
export class GroundInspectionBriefingNotEditableError extends Error {
  public readonly name = 'GroundInspectionBriefingNotEditableError';
  public readonly code = 'ground_inspection.briefing_not_editable' as const;
  public constructor(public readonly groundInspectionId: string) {
    super(`[ground-inspection] assignment ${groundInspectionId}: the current note is not the briefing — update refused`);
  }
}

// ── Story 6.26a — the inspector's original-certificate record and the dates (`2026-10-06-282` GI4 / GI5) ──

/** GI4 (`-263` FQ11 A) — a completion is missing part of the original-certificate record: ≥1 photo of kind
 *  `original_certificate`, the verdict, or the upload the inspector compared against. → 409
 *  `ground_inspection.original_certificate_required` `{ missing }`. */
export class GroundInspectionOriginalCertificateRequiredError extends Error {
  public readonly name = 'GroundInspectionOriginalCertificateRequiredError';
  public constructor(
    public readonly groundInspectionId: string,
    public readonly missing: 'photo' | 'verdict' | 'compared_certificate',
  ) {
    super(
      `[ground-inspection] assignment ${groundInspectionId} cannot be completed without the original certificate's ${missing}`,
    );
  }
}

/** GI4 — the upload the inspector compared against is ⛔ no longer the claim's CURRENT certificate (re-asserted
 *  under the claim-row lock). → 409 `ground_inspection.certificate_changed`. */
export class GroundInspectionCertificateChangedError extends Error {
  public readonly name = 'GroundInspectionCertificateChangedError';
  public constructor(
    public readonly groundInspectionId: string,
    public readonly comparedUploadId: string,
  ) {
    super(
      `[ground-inspection] assignment ${groundInspectionId} compared upload ${comparedUploadId}, which is no longer the claim's current certificate`,
    );
  }
}

/** GI4 — the claim has ⛔ no current death-certificate upload at all, so there is nothing to compare the original
 *  against (both the completion and the certificate read). → 409 `ground_inspection.no_current_certificate`. */
export class GroundInspectionNoCurrentCertificateError extends Error {
  public readonly name = 'GroundInspectionNoCurrentCertificateError';
  public constructor(public readonly claimCaseId: string) {
    super(`[ground-inspection] claim ${claimCaseId} has no current death certificate upload`);
  }
}

/** GI5 — a completion is missing its date of death (the family's on a full visit, the printed one on a
 *  certificate check). → 409 `ground_inspection.death_date_required`. */
export class GroundInspectionDeathDateRequiredError extends Error {
  public readonly name = 'GroundInspectionDeathDateRequiredError';
  public constructor(public readonly groundInspectionId: string) {
    super(`[ground-inspection] assignment ${groundInspectionId} cannot be completed without a date of death`);
  }
}

/** GI5 (6.21a D4's rule) — the date of death is after the day of completion (India time). → 409
 *  `ground_inspection.death_date_in_future`. */
export class GroundInspectionDeathDateInFutureError extends Error {
  public readonly name = 'GroundInspectionDeathDateInFutureError';
  public constructor(public readonly groundInspectionId: string) {
    super(`[ground-inspection] assignment ${groundInspectionId}: the date of death is after the day of completion`);
  }
}

/** GI5 — a malformed completion input the route's schema should have refused: an unreal calendar date, a time
 *  ⛔ not `HH:MM` 24h, a time on a certificate check, or a date source that does not follow the stage. → 400. */
export class GroundInspectionDeathFactsInvalidError extends Error {
  public readonly name = 'GroundInspectionDeathFactsInvalidError';
  public constructor(
    public readonly groundInspectionId: string,
    public readonly detail: 'invalid_date' | 'invalid_time' | 'time_not_allowed' | 'source_mismatch',
  ) {
    super(`[ground-inspection] assignment ${groundInspectionId}: invalid death facts (${detail})`);
  }
}

/** Story 6.27d (AC6 step 4) — a note on a question the inspector was ⛔ not shown as a difference (the showing does ⛔ not
 *  carry the key). → 409 `ground_inspection.discrepancy_not_shown`. */
export class InspectionDiscrepancyNotShownError extends Error {
  public readonly name = 'InspectionDiscrepancyNotShownError';
  public constructor(
    public readonly groundInspectionId: string,
    public readonly questionKey: string,
  ) {
    super(`[ground-inspection] assignment ${groundInspectionId}: no difference was shown on ${questionKey}`);
  }
}

/** Story 6.27d (AC6 step 5) — ONE note per (assignment, question): the box is already filled (the pre-check under the
 *  claim lock, or the UNIQUE 23505 backstop). → 409 `ground_inspection.discrepancy_note_exists`. */
export class InspectionDiscrepancyNoteExistsError extends Error {
  public readonly name = 'InspectionDiscrepancyNoteExistsError';
  public constructor(
    public readonly groundInspectionId: string,
    public readonly questionKey: string,
  ) {
    super(`[ground-inspection] assignment ${groundInspectionId}: a note on ${questionKey} is already recorded`);
  }
}

/** Story 6.26a GI1 (`-263` FQ9 A) — the approval WAITS: the claim's ground inspection is ⛔ not complete
 *  (`groundInspectionApprovalState`). ⛔ Never a refusal of the claim — every approval handler maps it to 409
 *  `<prefix>.ground_inspection_required` `{ reason }`. */
export class GroundInspectionRequiredError extends Error {
  public readonly name = 'GroundInspectionRequiredError';
  public constructor(
    public readonly claimCaseId: string,
    public readonly reason: 'no_completed_inspection' | 'certificate_check_required',
  ) {
    super(
      reason === 'no_completed_inspection'
        ? `[ground-inspection] claim ${claimCaseId} cannot be approved yet — its ground inspection is not complete`
        : `[ground-inspection] claim ${claimCaseId} cannot be approved yet — an inspector must see the original of the current death certificate`,
    );
  }
}

// ── Nominee-bank write-path guard (Story 6.8, D3 — three-tier edit governance) ─
// Claim-time nominee bank collection is an editable annotation (D2). The edit rights are
// role-and-state-differentiated (governance decision, BigDev 2026-07-11):
//   1. NOMINEE (member-app Ravi-mode + helpline-as-proxy) — freely record/edit BOTH accounts
//      any time BEFORE the verifier approves (through `verifier_review`); permanently read-only
//      for the nominee once the claim reaches `verifier_approved`.
//   2. AUTHORIZED ADMIN CORRECTION — after `verifier_approved` but BEFORE the claim/cycle freeze
//      (`state_trustee_freeze`), an authorized admin (helpline) may make an audited, REASON-required,
//      step-up-protected correction. NOT open to the nominee.
//   3. EVERYTHING ELSE (pre-converged; frozen/published `state_trustee_freeze` onward; AND the
//      `reversed` / `appeal_stage_*` states) — CLOSED to both nominee edits and routine admin
//      corrections in v1. Any bank-detail change there requires the separately governed EMERGENCY
//      or APPEAL-REMEDIATION workflow (OUT OF SCOPE — the writer simply rejects). Reopening a
//      correction window on those states is a FUTURE story that must first define re-verification,
//      approval invalidation, downstream-readiness invalidation, audit, and notification semantics
//      (BigDev, 2026-07-11) — do NOT widen `NOMINEE_BANK_ADMIN_CORRECTION_STATES` without them.
// The reducer stays total (identity from any state); the WRITE PATH re-reads the claim's state
// INSIDE the scope-tx and enforces the tier for the caller's authority. NOT surfaced at the
// top-level barrel (claim namespace only); the route maps these to stable 4xx codes.

/** Tier-1 (nominee) window: the filer may record/edit both accounts before verifier approval. */
export const NOMINEE_BANK_COLLECTABLE_STATES = [
  'intake_converged',
  'documents_pending',
  'verification_in_progress',
  'verifier_review',
] as const;

/** Tier-2 (admin correction) window: after verifier approval, before the claim/cycle freeze — an
 *  authorized admin may make an audited, reason-required correction. NOT open to the nominee.
 *  DELIBERATELY `verifier_approved` ONLY — `reversed`/`appeal_stage_*` are v1-closed (tier-3), NOT
 *  correction windows; widening this set is a future story with re-verification/invalidation/audit/
 *  notification semantics (BigDev, 2026-07-11). */
export const NOMINEE_BANK_ADMIN_CORRECTION_STATES = ['verifier_approved'] as const;

/** Thrown when bank details are not editable for the claim in its current state under the caller's
 *  authority (a pre-converged claim; a post-approval claim for a NON-admin caller; or a frozen/
 *  published claim, whose changes require the separately governed emergency correction workflow). */
export class NomineeBankClaimNotCollectableError extends Error {
  public readonly name = 'NomineeBankClaimNotCollectableError';
  public constructor(
    public readonly claimCaseId: string,
    public readonly currentState: string,
  ) {
    super(
      `[nominee-bank] claim ${claimCaseId} is '${currentState}' — bank details are not editable in this state`,
    );
  }
}

/** Thrown when an authorized-admin correction (the post-approval window) is attempted WITHOUT the
 *  mandatory reason — corrections are audited + reason-required (governance decision). */
export class NomineeBankCorrectionReasonRequiredError extends Error {
  public readonly name = 'NomineeBankCorrectionReasonRequiredError';
  public constructor(public readonly claimCaseId: string) {
    super(`[nominee-bank] a correction after verifier approval requires a reason`);
  }
}

// ── Claim-time DPDPA consent write-path guard (Story 6.9, AC5) ─────────────────
// Consent RECORDING happens inside the intake wizard (the (claim)/consent step sits between
// relationship and document), so the claim is in an early PRE-ADJUDICATION state. The write path
// re-reads the claim's state INSIDE the scope-tx (under the row lock) and rejects recording onto an
// adjudicated / terminal claim (the 6.8 write-path-guard discipline). REVOCATION, by contrast, is
// allowed at ANY later state — the whole point of AC3 is a post-settlement takedown — so this window
// gates RECORD only, never revoke. `verifier_approved` onward (adjudication complete), the trustee
// freeze/approval/settled terminals, and the denied/appeal/reversed states are all CLOSED to
// recording: consent captured after adjudication would be evidentially meaningless for the claim it
// was supposed to gate. (Note: the literal `under_verification` / `intake_initiated` are NOT states —
// the real initial state is `intake_pending`; `claim.intake_initiated` is the EVENT type. 6.8 D2 note.)

/** The pre-adjudication states in which claim-time DPDPA consent may be RECORDED (AC5). Mirrors the
 *  shape of NOMINEE_BANK_COLLECTABLE_STATES but includes `intake_pending` — the consent wizard step
 *  runs immediately post-intake, before ICP convergence may have advanced the claim. */
export const DPDPA_CONSENT_RECORDABLE_STATES = [
  'intake_pending',
  'intake_converged',
  'documents_pending',
  'verification_in_progress',
  'verifier_review',
] as const;

/** True iff `err` is the events_log `(stream_id, event_version)` unique-violation. */
export function isClaimStreamVersionConflict(err: unknown): boolean {
  const pgErr = extractPgError(err);
  if (pgErr === null || pgErr.code !== '23505') return false;
  const constraint = (() => {
    if (!(err instanceof Error)) return undefined;
    const cause = (err as { cause?: unknown }).cause;
    const candidate = cause !== undefined && cause !== null ? cause : err;
    if (typeof candidate !== 'object' || candidate === null) return undefined;
    const c = (candidate as { constraint?: unknown }).constraint;
    return typeof c === 'string' ? c : undefined;
  })();
  return constraint === STREAM_VERSION_CONSTRAINT;
}

// ── Nominee name-check write-path + approval-gate guards (Story 6.18, AC3/AC4/AC6) ─────────────
// `2026-09-19-226` cl.3 makes the District Admin the checker and cl.5 forbids the SYSTEM acting on a
// name mismatch. These guards are therefore all about PROCESS, never about names: was the claim in a
// state where a check means anything; was the check made about the data that is live now; does the
// claim have the two accounts cl.7 makes mandatory.
//
// ⛔⛔ NONE of these is ever raised BECAUSE two names differ. A `does_not_match` verdict is a
// perfectly valid recorded check — it simply does not PASS the AC4 gate, so the claim waits and is
// sent back for correction (cl.6). ⛔ A claim is NEVER denied for a name.

/** Thrown when a check is recorded onto a claim whose state is outside the AC3 window. */
export class NomineeNameCheckNotRecordableError extends Error {
  public readonly name = 'NomineeNameCheckNotRecordableError';
  public constructor(
    public readonly claimCaseId: string,
    public readonly currentState: string,
  ) {
    super(
      `[nominee-name-check] claim ${claimCaseId} is '${currentState}' — a name check cannot be recorded in this state`,
    );
  }
}

/** Thrown when the submitted tokens no longer match the live accounts/declaration — the District
 *  Admin judged data that has since changed, so the judgement cannot be accepted (D1, D5). */
export class NomineeNameCheckStaleError extends Error {
  public readonly name = 'NomineeNameCheckStaleError';
  public constructor(
    public readonly claimCaseId: string,
    public readonly detail: string,
  ) {
    super(`[nominee-name-check] claim ${claimCaseId} — ${detail}`);
  }
}

/**
 * Thrown when a submitted name check is MALFORMED — an incoherent verdict/reason pair, duplicate
 * account ranks, or a missing actor display name (code review 2026-09-20 → 400, ⛔ not 409).
 *
 * ⛔ IT IS A BOUNDARY FAULT, NOT A CONFLICT, and keeping it distinct from
 * `NomineeNameCheckStaleError` matters to the person on the other end: "check again" tells a
 * District Admin the data moved under them and asks them to re-read two names; this says the
 * submission itself was never well-formed. Conflating them sent people to re-do work for a client
 * bug.
 *
 * ⭐ WHY THE DOMAIN RAISES IT AT ALL when the route's zod schema already refuses these shapes:
 * `-226` cl.5 (*"District Admin cannot proceed unless reason for name mismatch is selected"*) is the
 * one control this story calls load-bearing, and it held only while the route was the only caller.
 * A JSONB payload carries no CHECK constraint, so the domain function is the last place it can live.
 */
export class NomineeNameCheckInvalidError extends Error {
  public readonly name = 'NomineeNameCheckInvalidError';
  public constructor(
    public readonly claimCaseId: string,
    public readonly detail: string,
  ) {
    super(`[nominee-name-check] claim ${claimCaseId} — ${detail}`);
  }
}

/** Thrown when a claim does not carry its two live bank accounts (`-226` cl.7). ⛔ NOT a denial —
 *  the claim WAITS until they are added. Raised by the check write AND by the AC4 approval gates. */
export class NomineeBankAccountsRequiredError extends Error {
  public readonly name = 'NomineeBankAccountsRequiredError';
  public constructor(
    public readonly claimCaseId: string,
    public readonly liveAccountCount: number,
  ) {
    super(
      `[nominee-name-check] claim ${claimCaseId} has ${liveAccountCount} live bank account(s) — two are required before it can be decided`,
    );
  }
}

/** Thrown by the AC4 approval gates when a claim has no CURRENT, PASSING name check. Covers three
 *  distinct situations on purpose — never checked, checked-then-stale, or checked with a
 *  `does_not_match` — because all three mean the same thing to an approver: the District Admin must
 *  look (again). `reason` distinguishes them for the operator-facing message only. */
export class NomineeNameCheckRequiredError extends Error {
  public readonly name = 'NomineeNameCheckRequiredError';
  public constructor(
    public readonly claimCaseId: string,
    /** `required_after_finding` — ⭐ Story 6.22c (DL15; `2026-12-25-649` Q2 (b) A): the `-251` approve, after a nominee was found to have taken part,
     *  needs a check made SINCE, on today's accounts, in which the District Admin says neither account is that person's. */
    public readonly reason: 'never_checked' | 'stale' | 'does_not_match' | 'required_after_finding',
  ) {
    super(
      `[nominee-name-check] claim ${claimCaseId} cannot be approved — the nominee name check is '${reason}'`,
    );
  }
}

// ── Story 6.20 — the nominee declaration history, the lock, the determination, the correction ─────

/** AC2 / D3 — the member's nominee declaration is LOCKED: a claim was filed for them as the deceased
 *  (and ⛔ no innocence finding has released it). Keyed to the DURABLE fact of a claim row — ⛔ never the
 *  `account-frozen` overlay, ⛔ never `getClaimByDeceasedMember` (invariant 3). → 409
 *  `nominee.locked_claim_filed`. */
export class NomineeDeclarationLockedError extends Error {
  public readonly name = 'NomineeDeclarationLockedError';
  public constructor(public readonly memberId: string) {
    super(`[nominee-lock] member ${memberId}'s nominee declaration is locked — a claim was filed`);
  }
}

/** AC5 / D5 / D15 — a claim cannot be APPROVED until the District Admin has recorded a live nominee
 *  determination whose effective declaration is non-empty and coherent. ⛔ Never a denial: the claim
 *  WAITS for a human (invariant 1). → 409 `nominee_determination_required`.
 *   · `never_determined`  — no live determination (a correction may have superseded it — D7);
 *   · `empty_declaration` — every rank is discarded or vacated; nobody stands;
 *   · `unversioned`       — a `member_nominees` row has ⛔ no version (D1 fails closed; ⛔ no backfill);
 *   · `incoherent`        — the standing ranks are not `{1}` or `{1,2}` (D17);
 *   · `person_unconfirmed` — ⭐ Story 6.22c (DL3): a finding exists and somebody stands whom ⛔ human has told apart from the person found;
 *   · `no_honest_nominee` — ⭐ Story 6.22c (AC10): a FINDING left nobody to pay. The helpline can record a person who proves succession.
 *     While the person found may still ask for a review, `review` says so (DL14), so staff are ⛔ sent there too early. */
export const NOMINEE_DETERMINATION_REQUIRED_REASONS = [
  'never_determined',
  'empty_declaration',
  'unversioned',
  'incoherent',
  'person_unconfirmed',
  'no_honest_nominee',
] as const;
export type NomineeDeterminationRequiredReason = (typeof NOMINEE_DETERMINATION_REQUIRED_REASONS)[number];

export class NomineeDeterminationRequiredError extends Error {
  public readonly name = 'NomineeDeterminationRequiredError';
  public constructor(
    public readonly claimCaseId: string,
    public readonly reason: NomineeDeterminationRequiredReason,
    /** `no_honest_nominee` only: the review the person found may still have, or `null` (Story 6.22c DL14). */
    public readonly review: NomineeFindingWait | null = null,
  ) {
    super(`[nominee-determination] claim ${claimCaseId} cannot be approved — the nominee determination is '${reason}'`);
  }
}

// ── Story 6.22c — a nominee who may have taken part in a fraud ─────────────────────────────────────────────────────

/** Why an approval waits for a nominee's investigation (DL14), in the order the gate answers them. ⛔ None is a denial. */
export const NOMINEE_FINDING_WAIT_REASONS = [
  'nominee_investigation_open',
  'nominee_person_unconfirmed',
  'nominee_review_period',
  'nominee_review_undecided',
  // A trustee agreed to pay a person who proved succession, and a SECOND person has come forward since (`-649` Q4 (c) A).
  'relatives_disagree',
] as const;
export type NomineeFindingWaitReason = (typeof NOMINEE_FINDING_WAIT_REASONS)[number];

export interface NomineeFindingWait {
  readonly reason: NomineeFindingWaitReason;
  /** `nominee_review_period`: the last IST day a review may be asked for; `null` ⇒ the person has ⛔ been told yet. Else `null`. */
  readonly endsOn: string | null;
  /** The first two reasons: who can end the wait. Else `null`. */
  readonly waitsOn: 'district_admin' | 'super_admin' | null;
}

/** DL14 (`2026-12-25-649` Q2 (a) A, Q3 (a) A) — the claim WAITS. Every approval handler maps it to 409 `<prefix>.<reason>`. */
export class NomineeFindingWaitError extends Error {
  public readonly name = 'NomineeFindingWaitError';
  public constructor(
    public readonly claimCaseId: string,
    public readonly wait: NomineeFindingWait,
  ) {
    super(`[nominee-finding] claim ${claimCaseId} cannot be approved yet — '${wait.reason}'`);
  }
}

/**
 * Why an act of a nominee's investigation was refused (AC3, AC5; DL2, DL3, DL13). Each is its own API code `nominee_investigation.<reason>`.
 * ⚠ The first group is answered BEFORE any fact about the claim's status (AC15): authority, then the actor exclusions.
 */
export const NOMINEE_INVESTIGATION_REFUSAL_REASONS = [
  'claim_not_found',
  'investigation_not_found',
  'missing_note',
  'missing_told_reason',
  'missing_display',
  'not_trustee',
  'finder_is_raiser',
  'answerer_is_raiser',
  'reviewer_had_a_part',
  // The replay key: an id used for something else, or for something that has been overtaken since.
  'step_conflict',
  'step_superseded',
  // The claim.
  'claim_committed',
  'claim_not_open',
  'claim_not_in_window',
  'not_determined',
  // The person.
  'not_a_standing_nominee',
  'person_unconfirmed',
  'already_raised',
  'already_found',
  'nominee_already_raised_twice',
  // The investigation.
  'already_decided',
  'not_found_took_part',
  'nothing_to_answer',
  'already_told',
  'failed_calls_invalid',
  'not_told_yet',
  'review_days_over',
  'review_already_asked',
  'review_not_asked',
  'review_already_decided',
] as const;
export type NomineeInvestigationRefusalReason = (typeof NOMINEE_INVESTIGATION_REFUSAL_REASONS)[number];

export class NomineeInvestigationRefusedError extends Error {
  public readonly name = 'NomineeInvestigationRefusedError';
  public constructor(
    public readonly claimCaseId: string,
    public readonly reason: NomineeInvestigationRefusalReason,
    detail: string,
  ) {
    super(`[nominee-investigation] claim ${claimCaseId}: ${reason} — ${detail}`);
  }
}

/** Why an act on a succession payment was refused (AC11; DL8). Each is its own API code `succession.<reason>`. Authority is answered first (AC15). */
export const SUCCESSION_REFUSAL_REASONS = [
  'claim_not_found',
  'person_not_found',
  'missing_display',
  'missing_note',
  'missing_told_missing',
  'not_confirmed',
  'not_trustee',
  'trustee_had_a_part',
  'id_conflict',
  // The claim.
  'claim_committed',
  'claim_not_in_window',
  // The declaration.
  'not_determined',
  'person_unconfirmed',
  'honest_nominee_stands',
  'no_finding',
  'investigation_open',
  'review_running',
  'review_undecided',
  // The people.
  'relatives_disagree',
  'no_proof',
  'already_authorised',
  'another_authorised',
  'already_declined',
  'already_withdrawn',
  'authorisation_void',
  'not_authorised',
  'not_waiting',
  'already_gave_way',
] as const;
export type SuccessionRefusalReason = (typeof SUCCESSION_REFUSAL_REASONS)[number];

export class SuccessionRefusedError extends Error {
  public readonly name = 'SuccessionRefusedError';
  public constructor(
    public readonly claimCaseId: string,
    public readonly reason: SuccessionRefusalReason,
    detail: string,
    /** `review_running` only: the last IST day a review may be asked for, or `null` (⛔ told yet). */
    public readonly reviewEndsOn: string | null = null,
  ) {
    super(`[succession] claim ${claimCaseId}: ${reason} — ${detail}`);
  }
}

/** Story 6.43 — why something a family sends with its review, or an act on it, is refused. The API gives each its own code. */
export const APPEAL_FAMILY_REFUSAL_REASONS = [
  'claim_not_found',
  // ⛔ Review was ever asked for on the claim.
  'no_appeal',
  // …or it has ended: nothing can be added (AC2).
  'review_finished',
  // Ten of these from this channel already (DL3).
  'full',
  // The page's id was used for something else.
  'id_conflict',
  // DL7 — who takes a paper in: the person refused the claim, or is ⛔ on the list.
  'paper_receiver_refused',
  'not_a_paper_receiver',
  // DL14 — the stored file is ⛔ the one the person drew on; or the last one darkened is ⛔ deleted yet.
  'paper_not_found',
  'paper_changed',
  'original_waiting',
  // DL12 — a final no waits.
  'unread',
] as const;
export type AppealFamilyRefusalReason = (typeof APPEAL_FAMILY_REFUSAL_REASONS)[number];

export class AppealFamilyRefusedError extends Error {
  public readonly name = 'AppealFamilyRefusedError';
  public constructor(
    public readonly claimCaseId: string,
    public readonly reason: AppealFamilyRefusalReason,
    detail: string,
  ) {
    super(`[appeal-family] claim ${claimCaseId}: ${reason} — ${detail}`);
  }
}

/** D4 / D6 / D17 — the District Admin's determination is refused. A GUARD, ⛔ never a default: the
 *  writer never fixes a mark, it refuses the whole submission (invariant 1). → 409. */
export class NomineeDeterminationRefusedError extends Error {
  public readonly name = 'NomineeDeterminationRefusedError';
  public constructor(
    public readonly claimCaseId: string,
    public readonly reason:
      | 'not_found'
      | 'not_recordable'
      | 'invalid_certificate_date'
      | 'missing_note'
      | 'missing_display'
      | 'unknown_version'
      | 'duplicate_mark'
      | 'too_many_versions'
      | 'missing_item'
      | 'inconsistent_mark'
      | 'stale_watermark'
      | 'stale_supersession'
      | 'incoherent_rank_set'
      | 'unversioned'
      // Story 6.21a D8 — the cutoff must come from the CURRENT, ACCEPTED death certificate. The writer
      // re-asserts the review id under the lock (`certificate_not_accepted`); the HANDLER compares the
      // decrypted dates (⛔ no decrypt in the domain, T5) and the WRITER refuses on its verdict, at its own
      // guard point (`2026-09-26-245` §4): `certificate_date_mismatch`, or `certificate_date_unreadable`
      // when the accepted date could not be read (a decrypt failure), or `certificate_date_anonymized` when it
      // was ERASED (the RTBF sentinel — permanent, `2026-09-26-246` §2).
      | 'certificate_not_accepted'
      | 'certificate_date_mismatch'
      | 'certificate_date_unreadable'
      | 'certificate_date_anonymized',
    detail: string,
  ) {
    super(`[nominee-determination] claim ${claimCaseId}: ${reason} — ${detail}`);
  }
}

/** D7 — a nominee correction is refused at raise or at a step. → 409 (404 for `not_found`). */
export class NomineeCorrectionRefusedError extends Error {
  public readonly name = 'NomineeCorrectionRefusedError';
  public constructor(
    public readonly subjectId: string,
    public readonly reason:
      | 'not_found'
      | 'claim_not_found'
      | 'outside_state_window'
      | 'relationship_other'
      | 'target_not_standing'
      | 'no_standing_version'
      | 'open_correction_exists'
      | 'same_approver'
      | 'raiser_cannot_approve'
      | 'version_conflict'
      | 'step_conflict'
      | 'missing_note'
      | 'missing_display',
    detail: string,
  ) {
    super(`[nominee-correction] ${subjectId}: ${reason} — ${detail}`);
  }
}

/** AC2 / D17(c) — a Story-6-22 finding cannot be recorded against this claim. → 409. ⭐ Story 6.22c (AC1) — the NOMINEE finding's reasons:
 *   · `duplicate`              — the person already has a live finding (a MEMBER finding: the claim already carries one);
 *   · `finding_conflict`       — the finding id is already used by another finding, claim, person or actor;
 *   · `not_a_standing_nominee` — the version's chain does ⛔ stand on this claim;
 *   · `person_unconfirmed`     — ⛔ human has said yet whether they are the person already found;
 *   · `not_determined`         — ⛔ live determination: who the nominees are is ⛔ settled;
 *   · `claim_committed`        — the claim is `approved` / `settled` (`2026-12-25-649` Q5 A);
 *   · `claim_not_open`         — it is refused or closed, and ⛔ other claim of the death is open. (The "same person?" answer, which is ⛔ a
 *                                finding, is also taken from a refused claim: Story 6.45, `nomineePersonAnswerStateRefusal`.) */
export class ClaimNomineeFindingRefusedError extends Error {
  public readonly name = 'ClaimNomineeFindingRefusedError';
  public constructor(
    public readonly claimCaseId: string,
    public readonly reason:
      | 'claim_not_found'
      | 'duplicate'
      | 'missing_display'
      | 'finding_conflict'
      | 'not_a_standing_nominee'
      | 'person_unconfirmed'
      | 'not_determined'
      | 'claim_committed'
      | 'claim_not_open',
    detail: string,
  ) {
    super(`[nominee-finding] claim ${claimCaseId}: ${reason} — ${detail}`);
  }
}

// ── Story 6.21a — the death certificate's clear-date rule ───────────────────────────────────────────

/** D7 — a claim cannot be APPROVED without a CURRENT, ACCEPTED death certificate whose review the live
 *  nominee determination was made against (`2026-09-20-235` Y). ⛔ NEVER a denial (`2026-09-20-236` BB):
 *  the claim WAITS for another certificate or a (re-)determination. → 409
 *  `…death_certificate_acceptance_required`, `details.reason`:
 *   · `no_certificate`      — no `death_certificate` row at all;
 *   · `not_reviewed`        — the current certificate has no live current review (uploaded, not yet judged —
 *                             or a replacement arrived after the last review);
 *   · `rejected`            — the current review is a rejection: the family is asked for another;
 *   · `determination_stale` — the live determination was made against a DIFFERENT review (a re-review or a
 *                             replacement since), or against none at all (a 0119-era NULL link). */
export class DeathCertificateAcceptanceRequiredError extends Error {
  public readonly name = 'DeathCertificateAcceptanceRequiredError';
  public constructor(
    public readonly claimCaseId: string,
    public readonly reason: 'no_certificate' | 'not_reviewed' | 'rejected' | 'determination_stale',
  ) {
    super(`[death-certificate] claim ${claimCaseId} cannot be approved — the death certificate is '${reason}'`);
  }
}

/** D1 / D3 / D4 — the District Admin's accept / reject review is refused. A GUARD, ⛔ never a default: the
 *  writer never turns an accept into a reject (D4). → 409 `death_certificate_review.<reason>` (404 for
 *  `not_found`). */
export class DeathCertificateReviewRefusedError extends Error {
  public readonly name = 'DeathCertificateReviewRefusedError';
  public constructor(
    public readonly claimCaseId: string,
    public readonly reason:
      | 'not_found'
      | 'not_reviewable'
      | 'no_certificate'
      | 'stale_certificate'
      | 'stale_supersession'
      | 'missing_display'
      | 'missing_note'
      | 'invalid_date'
      | 'accept_future_date'
      | 'reason_on_accept'
      | 'missing_reason'
      | 'date_on_reject'
      // Story 6.26b GI8 — the government death-register check: required on an accept, refused on a reject.
      | 'register_check_required'
      | 'register_check_not_allowed',
    detail: string,
  ) {
    super(`[death-certificate-review] claim ${claimCaseId}: ${reason} — ${detail}`);
  }
}

// ── Story 6.39 — the staff membership check before any drive ───────────────────────────────────────

/** The reasons an approval WAITS on the membership check, in PRECEDENCE order (DL5): when several apply, the FIRST is
 *  reported. ⚠ LOCKSTEP with `@twt/contracts`' `MEMBERSHIP_CHECK_WAIT_REASONS` (pinned by its lockstep test). */
export const MEMBERSHIP_CHECK_WAIT_REASONS = [
  'not_checked',
  'stale',
  'bank_date_recorded',
  'fee_after_death',
  // ⭐ Story 6.39b (DL6) — the joining-wait half: a check recorded before it was built (or carrying an unknown value — fail
  // closed), then a death within the member's joining wait. AFTER the fee (N5): a death on or before the joining day answers
  // `fee_after_death`, whatever the wait column says; BEFORE the identity: it cannot go ahead whoever died.
  'wait_not_checked',
  'within_joining_wait',
  // ⭐ Story 6.39c (DL4) — the lapse half, the wait's own shape: a check recorded before it was built (or an unknown value), then a membership that
  // had lapsed before the death. AFTER the fee and the wait (someone who never became a member did not lapse), BEFORE the identity.
  'lapse_not_checked',
  'lapsed_before_death',
  'identity_not_confirmed',
] as const;
export type MembershipCheckWaitReason = (typeof MEMBERSHIP_CHECK_WAIT_REASONS)[number];

/** DL5 (`2026-10-31-424` Q1 (a) C, `-430` Q1 B) — a claim cannot be APPROVED without a CURRENT, PASSING membership
 *  check. ⛔ NEVER a denial (N5): the claim WAITS. Every approval handler maps it to 409
 *  `<prefix>.membership_check_required`, `details.reason`:
 *   · `not_checked`            — no live check on the claim;
 *   · `stale`                  — the live check was computed against a certificate review that is no longer the
 *                                current accepted one (N4), or it recorded `not_required` for an identity that
 *                                today's KYC record says nobody has checked (N2);
 *   · `bank_date_recorded`     — Story 6.39a (DL7, N4): the finance officer recorded the bank's date for the joining fee
 *                                after this check was computed (the check names ⛔ the claim's live bank-date record):
 *                                the District Admin checks again. ⛔ `stale` (its words say the CERTIFICATE changed);
 *   · `fee_after_death`        — the joining fee was ⛔ paid before the date of death (after it, or ON it — `-473` Q1 B):
 *                                it can never pass (N6);
 *   · `wait_not_checked`       — ⭐ Story 6.39b (DL6, N4): the live check was recorded before the joining wait was checked
 *                                (its `joining_wait_outcome` is NULL — or anything but the two known values): check again;
 *   · `within_joining_wait`    — ⭐ Story 6.39b (`2026-11-28-527` Q1 A): the member died within the joining wait — it can
 *                                never pass; a person refuses the claim with `died_within_joining_wait` (N7);
 *   · `lapse_not_checked`      — ⭐ Story 6.39c (DL4): the live check was recorded before lapses were checked (its
 *                                `lapse_outcome` is NULL — or anything but the three known values): check again;
 *   · `lapsed_before_death`    — ⭐ Story 6.39c (`2026-12-25-644` F1 A): the membership had lapsed before the death, and no
 *                                trustee's exception stands for that lapse. A person refuses the claim with
 *                                `lapsed_before_death`; the family's appeal goes to one trustee;
 *   · `identity_not_confirmed` — staff could not yet confirm the person who died is the member. */
export class MembershipCheckRequiredError extends Error {
  public readonly name = 'MembershipCheckRequiredError';
  public constructor(
    public readonly claimCaseId: string,
    public readonly reason: MembershipCheckWaitReason,
  ) {
    super(`[membership-check] claim ${claimCaseId} cannot be approved yet — the membership check is '${reason}'`);
  }
}

/** DL2 / DL3 / DL10 — recording a membership check is refused. → 409 `membership_check.<reason>` (404 for
 *  `not_found`; 400 for `invalid_outcome`):
 *   · `window_closed`            — the claim is outside the review window;
 *   · `certificate_not_accepted` — the claim has no CURRENT accepted death certificate to compare against;
 *   · `stale`                    — the accepted review, or the joining receipt, is no longer the one the check was
 *                                  computed against (or the live check was superseded concurrently);
 *   · `certificate_date_unreadable` — the accepted certificate's date could not be read, or was erased: there is
 *                                  nothing to compare the fee date with (raised by the API handler, which opens it);
 *   · `no_fee_receipt`           — the member's joining act cannot be identified: no joining record, both kinds recorded, or
 *                                  a paid joining event whose receipt cannot be matched — no receipt row, or no UTR on the event
 *                                  (fail closed — DL3; Story 3.17);
 *   · `check_changed`            — the claim's live check is ⛔ the one the staff member saw (another check was recorded
 *                                  since the preview, or one appeared) — a re-check never supersedes a check unseen
 *                                  (code review 2026-11-21);
 *   · `invalid_outcome`          — the identity outcome does not fit the record (`not_required` for an unchecked
 *                                  identity, a judgment for a checked one, `not_confirmed` without a reason or note);
 *   · `bank_date_changed`        — Story 6.39a (DL6, TR7): the bank-date record the check was computed against is ⛔ the
 *                                  claim's live one naming the joining payment (the finance officer recorded or corrected
 *                                  it since the preview) — its own code, as `check_changed` is its own;
 *   · `same_person`              — Story 6.39a (DL6, N7): the actor recorded the live bank date this check considers —
 *                                  whatever roles they hold, a Super Admin included; another person records the check;
 *   · `joining_wait_unreadable`  — ⭐ Story 6.39b (DL7, N4): the member's joining wait cannot be read — ⛔ readable
 *                                  `member.lock_in_entered` after the joining event (fail closed; the staff line says
 *                                  "Please tell the Super Admin."). A different length or lock-in event under the lock is
 *                                  `stale` (a defence: `enterLockIn` writes both events in one transaction);
 *   · `lapse_unreadable`         — ⭐ Story 6.39c (AC1): the member's record cannot say whether the membership had lapsed on the
 *                                  day of death (withdrawn or erased by then). Fail closed; the staff line says the same. */
export class MembershipCheckRefusedError extends Error {
  public readonly name = 'MembershipCheckRefusedError';
  public constructor(
    public readonly claimCaseId: string,
    public readonly reason:
      | 'not_found'
      | 'window_closed'
      | 'certificate_not_accepted'
      | 'stale'
      | 'certificate_date_unreadable'
      | 'no_fee_receipt'
      | 'check_changed'
      | 'invalid_outcome'
      | 'missing_display'
      | 'bank_date_changed'
      | 'same_person'
      | 'joining_wait_unreadable'
      | 'lapse_unreadable',
    detail: string,
  ) {
    super(`[membership-check] claim ${claimCaseId}: ${reason} — ${detail}`);
  }
}

/** ⭐ Story 6.39c (DL6) — the deny reason `lapsed_before_death` was used on a claim whose membership check gate does ⛔ answer `lapsed_before_death`.
 *  → 409 `<prefix>.lapsed_before_death_not_shown`. A GUARD on the REASON, ⛔ on the denial. */
export class LapsedBeforeDeathNotShownError extends Error {
  public readonly name = 'LapsedBeforeDeathNotShownError';
  public constructor(public readonly claimCaseId: string) {
    super(
      `[membership-check] claim ${claimCaseId}: the reason 'lapsed_before_death' needs a current membership check that found the membership had lapsed before the death`,
    );
  }
}

/** ⭐ Story 6.39c (DL6; S14, S15) — a GENERAL deny reason (`other`, `standing_not_met`) was used while the gate answers `lapsed_before_death`: the lapse has its
 *  own reason, and only that one takes the family's appeal to a trustee. → 409 `<prefix>.lapse_reason_required`. */
export class LapseReasonRequiredError extends Error {
  public readonly name = 'LapseReasonRequiredError';
  public constructor(public readonly claimCaseId: string) {
    super(`[membership-check] claim ${claimCaseId}: the membership had lapsed before the death — a general reason may not stand in for it`);
  }
}

/** ⭐ Story 6.39c (DL6; S18) — a District Admin's refusal cannot be revised ONTO `lapsed_before_death` once the claim has an appeal: the appeal was judged,
 *  or is being judged, on the reason it was made against. → 409 `verifier_decision.lapse_reason_after_appeal`. */
export class LapseReasonAfterAppealError extends Error {
  public readonly name = 'LapseReasonAfterAppealError';
  public constructor(public readonly claimCaseId: string) {
    super(`[membership-check] claim ${claimCaseId}: the reason cannot be changed to 'lapsed_before_death' after an appeal`);
  }
}

/** ⭐ Story 6.39c (DL8a; S17) — a trustee sent the live membership check back ("the dates look wrong"): until a new one is recorded, the final vote may not
 *  refuse the claim for the lapse. → 409 `cycle_freeze.lapse_recheck_pending`. */
export class LapseRecheckPendingError extends Error {
  public readonly name = 'LapseRecheckPendingError';
  public constructor(public readonly claimCaseId: string) {
    super(`[lapse-exception] claim ${claimCaseId}: a trustee asked for a new membership check — it must be recorded first`);
  }
}

/** ⭐ Story 6.39c (`2026-12-26-665`) — a refusal that would not say whether the membership had lapsed, while the claim's membership check can be recorded and is not
 *  current: it is recorded first. → 409 `<prefix>.membership_check_needed_to_refuse`. */
export class RefusalNeedsMembershipCheckError extends Error {
  public readonly name = 'RefusalNeedsMembershipCheckError';
  public constructor(public readonly claimCaseId: string) {
    super(`[lapse-exception] claim ${claimCaseId}: the membership check must be recorded before this refusal`);
  }
}

/** ⭐ Story 6.39c (DL9, DL9a; S9) — the family's one appeal is spent, the membership had lapsed within 90 days of the death, and no trustee has decided: nobody
 *  ends the claim for it ahead of them. → 409 `<prefix>.lapse_exception_undecided` (`cycle_freeze.` / `r9_voting.` / `closure.`). */
export class LapseExceptionUndecidedError extends Error {
  public readonly name = 'LapseExceptionUndecidedError';
  public constructor(public readonly claimCaseId: string) {
    super(`[lapse-exception] claim ${claimCaseId}: a trustee must first decide whether to make an exception for the lapse`);
  }
}

/** ⭐ Story 6.39c (AC6) — why a trustee's decision about a lapse is refused. → 409 `lapse_exception.<reason>` (404 `not_found`; 400 `invalid_decision`; 403 `not_trustee`):
 *   · `not_waiting`      — nothing about this claim waits for a trustee now (the appeal ended, it is about something else, or a decision exists);
 *   · `check_changed`    — the live membership check is ⛔ the one the trustee read;
 *   · `over_90_days`     — an exception, but the member died more than 90 days after the lapse (the Panel's limit 4);
 *   · `refused_before`   — an exception, but a trustee already refused one for this lapse, on this claim or another (`-656` Q3 (b) A);
 *   · `allowed_before`   — a "no", but a trustee already allowed an exception for this lapse (Q3 (c) A);
 *   · `family_not_asked` — a final answer before the family was asked, or "could not reach" with an exception or with no number to try;
 *   · `not_trustee`      — the actor holds ⛔ Trustee Panel role at this Pariwar (a Super Admin holds the key, and is refused here);
 *   · `had_a_part`       — the actor decided the claim, recorded its live membership check, or filed the appeal;
 *   · `id_conflict`      — the id was used for another decision, or by another trustee;
 *   · `missing_display`  — the trustee's account has no display name. */
export type LapseExceptionRefusal =
  | 'not_found'
  | 'not_waiting'
  | 'check_changed'
  | 'over_90_days'
  | 'refused_before'
  | 'allowed_before'
  | 'family_not_asked'
  | 'not_trustee'
  | 'had_a_part'
  | 'id_conflict'
  | 'invalid_decision'
  | 'missing_display';

export class LapseExceptionRefusedError extends Error {
  public readonly name = 'LapseExceptionRefusedError';
  public constructor(
    public readonly claimCaseId: string,
    public readonly reason: LapseExceptionRefusal,
    detail: string,
  ) {
    super(`[lapse-exception] claim ${claimCaseId}: ${reason} — ${detail}`);
  }
}

/** ⭐ Story 6.39b (DL8) — the deny reason `died_within_joining_wait` was used on a claim whose membership check gate does ⛔
 *  answer `within_joining_wait` (the twin of `FeePaidAfterDeathNotShownError`). → 409
 *  `<prefix>.died_within_joining_wait_not_shown`. A GUARD on the REASON, ⛔ on the denial. */
export class WithinJoiningWaitNotShownError extends Error {
  public readonly name = 'WithinJoiningWaitNotShownError';
  public constructor(public readonly claimCaseId: string) {
    super(
      `[membership-check] claim ${claimCaseId}: the reason 'died_within_joining_wait' needs a current membership check that found the member died within the joining wait`,
    );
  }
}

/** DL9 — the deny reason `fee_paid_after_death` was used on a claim whose live, current membership check does ⛔
 *  not say the fee was paid after the death. → 409 `<prefix>.fee_paid_after_death_not_shown`. A GUARD on the
 *  REASON, ⛔ on the denial: the same denial with another reason is never gated (N5). */
export class FeePaidAfterDeathNotShownError extends Error {
  public readonly name = 'FeePaidAfterDeathNotShownError';
  public constructor(public readonly claimCaseId: string) {
    super(
      // Story 3.17 (DL11 item 6; `-524` item 9, amending `-476`) — the domain's detail, in step with the two staff lines.
      `[membership-check] claim ${claimCaseId}: the reason 'fee_paid_after_death' needs a current membership check that found the fee was not paid before the date of death, or — for a member judged by the day of Submit — that Submit was on or after the date of death`,
    );
  }
}

// ── Story 6.39a — the finance officer's bank date for a joining fee recorded after the death ──────────────────────

/**
 * DL5 / DL10 — the reasons recording a bank date is refused (route codes `fee_bank_date.<reason>` — 404 `not_found`,
 * 400 `invalid_reason`, else 409). ⚠ LOCKSTEP with `@twt/contracts`' `FEE_BANK_DATE_REFUSAL_REASONS`:
 *   · `not_found`          — no such claim in this Pariwar;
 *   · `window_closed`      — the claim is outside the review window (a denied claim; or past `state_trustee_approved` —
 *                            corrections stop there, DL5);
 *   · `not_held`           — the claim is ⛔ held on a fee: ⛔ live check, or a live check whose fee and lapse halves pass with ⛔
 *                            live record (DL5 (b) — the District Admin records the check FIRST);
 *   · `no_fee_receipt`     — the joining payment cannot be identified, or is ⛔ the one the live check names (fail closed);
 *   · `reference_mismatch` — the typed statement reference is ⛔ the joining payment's stored one (N3 — PQ2 A), or, for a lapse, ⛔ that of any
 *                            payment entered after it (Story 6.39d DL6);
 *   · `same_person`        — ⭐ Story 6.39d (DL9): the actor is the staff member who entered this payment reference;
 *   · `in_future`          — the bank date is after IST today;
 *   · `before_joining`     — the bank date is before the member joined (IST) (G10);
 *   · `invalid_reason`     — the writer's DEFENCE for a malformed field the contract already refuses (an unknown
 *                            reason, an unreal date, a blank note) — through the route the contract answers 400 first;
 *   · `stale`              — the live check or the live record is ⛔ the one the finance officer saw;
 *   · `missing_display`    — the actor has ⛔ display name.
 * ⛔ A refusal message or detail ever carries the typed reference, the bank date or the note (N6, TR5).
 */
export const FEE_BANK_DATE_REFUSAL_REASONS = [
  'not_found',
  'window_closed',
  'not_held',
  'no_fee_receipt',
  'reference_mismatch',
  'same_person',
  'in_future',
  'before_joining',
  'invalid_reason',
  'stale',
  'missing_display',
] as const;
export type FeeBankDateRefusalReason = (typeof FEE_BANK_DATE_REFUSAL_REASONS)[number];

/** Recording a bank date is refused (see `FEE_BANK_DATE_REFUSAL_REASONS`). ⛔ Never a denial or an approval (N5). */
export class FeeBankDateRefusedError extends Error {
  public readonly name = 'FeeBankDateRefusedError';
  public constructor(
    public readonly claimCaseId: string,
    public readonly reason: FeeBankDateRefusalReason,
    detail: string,
  ) {
    super(`[fee-bank-date] claim ${claimCaseId}: ${reason} — ${detail}`);
  }
}

// ── Story 6.39d — staff enter the payment reference the family gives (DL7 A, DL9; AC5) ─────────────────────────────────

/**
 * Why a payment reference is refused — `renewal_reference.<reason>`. ⚠ LOCKSTEP with `@twt/contracts`' `RENEWAL_REFERENCE_REFUSAL_REASONS`:
 *   · `not_held` — the claim is ⛔ held on a lapse now, is in a state where nobody may enter one, or the member's record takes no payment;
 *   · `check_changed` — the live check is ⛔ the one the page showed;
 *   · `not_trustee` / `had_a_part` / `appeal_not_live` — while the family's appeal waits, a trustee with no part in the refusal, on a live appeal flow;
 *   · `id_conflict` — the same request id was used for another claim or another reference;
 *   · `already_counted` — this member's own reference, entered BEFORE the lapse (`enteredOn` says when): the finance officer could never find it on the list;
 *   · `used_by_another_member` — the reference is on record for somebody else;
 *   · `concurrent` — the member's record kept moving.
 */
export const RENEWAL_REFERENCE_REFUSAL_REASONS = [
  'not_found',
  'not_held',
  'check_changed',
  'not_trustee',
  'had_a_part',
  'appeal_not_live',
  'id_conflict',
  'already_counted',
  'used_by_another_member',
  'concurrent',
] as const;
export type RenewalReferenceRefusalReason = (typeof RENEWAL_REFERENCE_REFUSAL_REASONS)[number];

/** ⛔ The reference and ⛔ a date in the message; `enteredOn` is a field, for the one refusal that tells staff the day. */
export class RenewalReferenceRefusedError extends Error {
  public readonly name = 'RenewalReferenceRefusedError';
  public constructor(
    public readonly claimCaseId: string,
    public readonly reason: RenewalReferenceRefusalReason,
    detail: string,
    public readonly enteredOn: string | null = null,
  ) {
    super(`[renewal-reference] claim ${claimCaseId}: ${reason} — ${detail}`);
  }
}

/** A failed write, stripped of its PARAMETERS (Drizzle's message carries them, and the reference is one): the SQLSTATE and constraint only. */
export class RenewalReferenceWriteError extends Error {
  public readonly name = 'RenewalReferenceWriteError';
  public constructor(claimCaseId: string, code: string | undefined, constraint: string | undefined) {
    super(`[renewal-reference] claim ${claimCaseId}: the write failed (sqlstate ${code ?? 'unknown'}${constraint ? `, ${constraint}` : ''})`);
  }
}

// ── Story 6.19a — the claim CONTACT RECORD (D5, D14; W1–W10) ─────────────────────────────────────────

/** D14 — the reasons a claim cannot be APPROVED for want of its contact record, in PRECEDENCE order: when
 *  several apply, the FIRST is reported (6.19a AC1). */
export const CLAIM_CONTACT_REQUIRED_REASONS = [
  'no_record',
  'agreement_withdrawn',
  'nominee_address_missing',
  'claimant_details_missing',
] as const;
export type ClaimContactRequiredReason = (typeof CLAIM_CONTACT_REQUIRED_REASONS)[number];

/** D14 — a claim cannot be APPROVED until the family has given a postal address for each nominee in force
 *  at the death (and the claimant's details when the claimant is none of them) and agreed to be contacted.
 *  ⛔ NEVER a denial: the claim WAITS, and the helpline can supply what is missing in every state from which
 *  an approval can still 409 on it (W3). → 409 `<route>.claim_contact_required`, `details.reason` — ⛔ never
 *  a name or any value. */
export class ClaimContactRequiredError extends Error {
  public readonly name = 'ClaimContactRequiredError';
  public constructor(
    public readonly claimCaseId: string,
    public readonly reason: ClaimContactRequiredReason,
  ) {
    super(`[claim-contact] claim ${claimCaseId} cannot be approved — the contact record is '${reason}'`);
  }
}

/** W1–W8 — a contact-record WRITE is refused. The API maps `status` + `code` verbatim
 *  (`claim_contact.<code>`); ⛔ nothing is written when this is thrown (the writer validates before writing).
 *   · 400 — the request against the declaration, or what a creating write requires: `nominee_set_mismatch`,
 *           `agreement_required`, `claimant_required`, `address_required`;
 *   · 404 — `not_found` (no such claim here, or ⛔ not the member's own — ⛔ never a 403 oracle);
 *   · 409 — the claim's state or a conflict with the stored row: `not_writable`, `add_only`,
 *           `awaiting_determination`. */
export type ClaimContactWriteRefusal =
  | 'not_found'
  | 'not_writable'
  | 'nominee_set_mismatch'
  | 'agreement_required'
  | 'claimant_required'
  | 'address_required'
  | 'add_only'
  | 'awaiting_determination';

const CLAIM_CONTACT_REFUSAL_STATUS: Record<ClaimContactWriteRefusal, 400 | 404 | 409> = {
  not_found: 404,
  not_writable: 409,
  nominee_set_mismatch: 400,
  agreement_required: 400,
  claimant_required: 400,
  address_required: 400,
  add_only: 409,
  awaiting_determination: 409,
};

export class ClaimContactWriteRefusedError extends Error {
  public readonly name = 'ClaimContactWriteRefusedError';
  public readonly status: 400 | 404 | 409;
  public constructor(
    public readonly claimCaseId: string,
    public readonly code: ClaimContactWriteRefusal,
    detail: string,
    /** Non-PII details for the error body (a state name, a count) — ⛔ never a value the filer typed. */
    public readonly details: Readonly<Record<string, unknown>> = {},
  ) {
    super(`[claim-contact] claim ${claimCaseId}: ${code} — ${detail}`);
    this.status = CLAIM_CONTACT_REFUSAL_STATUS[code];
  }
}

// ── Story 6.23a — the nominee-change warnings, the warning reason and the reason list ──────────────

/** NW6 (`-262` FQ2, `-264` FQ12) — approving while a warning shows needs a WARNING REASON from the Pariwar's
 *  list (`missing: 'reason'`) and a note (`missing: 'note'`). ⛔ NEVER a denial: the claim is ⛔ not refused —
 *  the approver chooses a reason and writes a note, or does not approve. → 409
 *  `verifier_decision.warning_reason_required`, `details: { kinds, missing }`. */
export class ApprovalWarningReasonRequiredError extends Error {
  public readonly name = 'ApprovalWarningReasonRequiredError';
  public constructor(
    public readonly claimCaseId: string,
    public readonly kinds: readonly string[],
    public readonly missing: 'reason' | 'note',
  ) {
    super(`[approval-warnings] claim ${claimCaseId} shows ${kinds.join(', ')} — an approval needs a warning reason and a note (${missing} missing)`);
  }
}

/** NW6 (1) — a warning reason was sent for a claim that shows ⛔ no warning: a reason over nothing would put a
 *  false record on the claim. → 409 `verifier_decision.warning_reason_ungrounded`. */
export class WarningReasonUngroundedError extends Error {
  public readonly name = 'WarningReasonUngroundedError';
  public constructor(public readonly claimCaseId: string) {
    super(`[approval-warnings] claim ${claimCaseId} shows no warning — a warning reason has nothing to answer`);
  }
}

/** Trap 16 — the chosen reason is ⛔ not on the Pariwar's ACTIVE list (replaced since the page loaded, or
 *  unknown). ⛔ Never silently mapped to its replacement: the approver chose the words. → 409
 *  `…warning_reason_unavailable`. */
export class WarningReasonUnavailableError extends Error {
  public readonly name = 'WarningReasonUnavailableError';
  public constructor(public readonly warningReasonCode: string) {
    super(`[approval-warnings] warning reason '${warningReasonCode}' is not on the active list — choose again`);
  }
}

/**
 * Story 6.23b EA2 (`-277` Q3 B; `-279` A1) — THE WAIT: a final approval is held because a warning that appeared AFTER
 * the District Admin's approval has ⛔ no District Admin reason yet. ⛔ NOT a refusal and ⛔ NOT a denial — the claim
 * waits until the District Admin (any `claim.approve` holder ⛔ approving it themselves) records one (6.23a NW14).
 * `ownReasonExcluded`: a key is uncovered ONLY because a late reason the approver recorded themselves does ⛔ not count
 * for their own approval. → 409 `<prefix>.late_warning_reason_required`. ⚠ ⛔ Not `LateWarningReasonRefusedError`
 * (NW14 — why a late reason cannot be RECORDED): one word apart, never mapped for each other.
 */
export class LateWarningReasonRequiredError extends Error {
  public readonly name = 'LateWarningReasonRequiredError';
  public constructor(
    public readonly claimCaseId: string,
    public readonly kinds: readonly string[],
    public readonly uncoveredCount: number,
    public readonly ownReasonExcluded: boolean,
  ) {
    super(
      `[approval-warnings] claim ${claimCaseId} waits for the District Admin's reason for ${uncoveredCount} late warning(s) (${kinds.join(', ')})${ownReasonExcluded ? ' — the approver\'s own late reason does not count' : ''}`,
    );
  }
}

/**
 * ⭐ Story 6.27b BD4 (`2026-10-13-327` decision 2; unconditional) — an actor the neighbours' section is HIDDEN from (an
 * UN-completed ground visit assigned to them and ⛔ no completed FULL visit — 6.27a's ONE predicate) cannot APPROVE the
 * claim at any step, WHATEVER the neighbours said. Checked BEFORE the approval gate and before any warnings read ⇒ it
 * carries ⛔ no kind and ⛔ no key (a hidden actor must ⛔ never learn a neighbour's answer warns). ⛔ NOT a refusal of the
 * claim: anyone else entitled to approve still can. → ONE 409 `<prefix>.own_ground_visit_pending`, ⛔ `details`.
 * ⭐ Story 6.27d (AC2, AC6 step 3) — ALSO thrown by the inspector's discrepancy NOTE writer
 * (`recordInspectionDiscrepancyNote`) for a writer the section is hidden from, BEFORE any showing / exists check, so the
 * refusal never varies with what the neighbours said → 409 `ground_inspection.own_ground_visit_pending`, ⛔ `details`.
 */
export class OwnGroundVisitPendingError extends Error {
  public readonly name = 'OwnGroundVisitPendingError';
  public constructor(public readonly claimCaseId: string) {
    super(`[approver-own-visit] claim ${claimCaseId}: the acting approver's own ground visit is not finished`);
  }
}

/**
 * Story 6.23b EA5 (`-279` A2) — an R9 finalize to `approved` is held: ⛔ every LIVE approve vote's own `r9_vote` record
 * row covers EVERY current warning key (a vote cast before a warning appeared, or before a determination added a
 * post-death key). The voters revise. ⛔ NOT a refusal. → 409 `r9_voting.approve_votes_need_warning_reason`.
 */
export class R9ApproveVotesNeedWarningReasonError extends Error {
  public readonly name = 'R9ApproveVotesNeedWarningReasonError';
  public constructor(
    public readonly claimCaseId: string,
    public readonly voteIds: readonly string[],
    public readonly uncoveredCount: number,
  ) {
    super(
      `[approval-warnings] claim ${claimCaseId}: ${voteIds.length} approve vote(s) do not answer every current warning (${uncoveredCount} key(s)) — the voters revise`,
    );
  }
}

/** NW14 — why a late-warning reason cannot be recorded. Each → 409 (`not_found` → 404). */
export type LateWarningReasonRefusal =
  | 'not_found'
  | 'no_district_admin_approval'
  | 'not_recordable_state'
  | 'determination_required'
  | 'nothing_uncovered'
  | 'missing_display';

/** NW14 — the District Admin's (any `claim.approve` holder's) reason for a warning that appeared AFTER the
 *  approval is refused. A record, ⛔ never a decision: ⛔ no claim is refused by it. */
export class LateWarningReasonRefusedError extends Error {
  public readonly name = 'LateWarningReasonRefusedError';
  public constructor(
    public readonly claimCaseId: string,
    public readonly reason: LateWarningReasonRefusal,
    detail: string,
  ) {
    super(`[approval-warnings] claim ${claimCaseId}: late warning reason refused (${reason}) — ${detail}`);
  }
}

/** NW17 — why the Super Admin's add / replace of a reason is refused. `not_found` → 404, `invalid_text` →
 *  400, the rest → 409. ⛔ There is no refusal for "edit" or "delete": ⛔ no such write exists. */
export const APPROVAL_WARNING_REASON_WRITE_REFUSALS = ['not_found', 'already_replaced', 'invalid_text', 'missing_display', 'code_exhausted'] as const;
export type ApprovalWarningReasonWriteRefusal = (typeof APPROVAL_WARNING_REASON_WRITE_REFUSALS)[number];

const APPROVAL_WARNING_REASON_REFUSAL_STATUS: Record<ApprovalWarningReasonWriteRefusal, 400 | 404 | 409> = {
  not_found: 404,
  already_replaced: 409,
  invalid_text: 400,
  missing_display: 409,
  code_exhausted: 409,
};

export class ApprovalWarningReasonWriteRefusedError extends Error {
  public readonly name = 'ApprovalWarningReasonWriteRefusedError';
  public readonly status: 400 | 404 | 409;
  public constructor(
    public readonly code: ApprovalWarningReasonWriteRefusal,
    detail: string,
    /** Non-PII details (a field name, a term) — ⛔ never the text the Super Admin typed. */
    public readonly details: Readonly<Record<string, unknown>> = {},
  ) {
    super(`[approval-warning-reasons] ${code} — ${detail}`);
    this.status = APPROVAL_WARNING_REASON_REFUSAL_STATUS[code];
  }
}

// ── Story 6.24a — the refile after a suspicion refusal (`2026-10-07-292` RF5, RF13) ────────────────────────────────

/** The two reasons a FINAL approval waits on another claim of the death (`-262` FQ5 A, `-291` Q1 A). */
export const SUSPICION_APPEAL_PENDING_REASONS = ['appeal_not_filed', 'appeal_open'] as const;
export type SuspicionAppealPendingReason = (typeof SUSPICION_APPEAL_PENDING_REASONS)[number];

/**
 * Story 6.24a RF5 (`-262` FQ5 A) — the FINAL approval WAITS: another claim of the same death was refused on suspicion of a
 * post-death nominee change and that refusal can still be appealed (`appeal_not_filed` — within its 90 days, `-291` Q1 A)
 * or is under appeal (`appeal_open`). ⛔ NOT a refusal and ⛔ NOT a denial — every final-approval handler maps it to 409
 * `<prefix>.suspicion_appeal_pending` `{ reason }`. The District Admin's approval (P1) is ⛔ never held by it.
 * `heldByClaimCaseId` is the other claim's reference (staff surfaces only — ⛔ never a name).
 */
export class SuspicionAppealPendingError extends Error {
  public readonly name = 'SuspicionAppealPendingError';
  public constructor(
    public readonly claimCaseId: string,
    public readonly reason: SuspicionAppealPendingReason,
    public readonly heldByClaimCaseId: string,
  ) {
    super(
      reason === 'appeal_open'
        ? `[suspicion-refusal] claim ${claimCaseId} cannot be finally approved yet — an earlier claim for this death is under appeal`
        : `[suspicion-refusal] claim ${claimCaseId} cannot be finally approved yet — an earlier claim for this death can still be appealed`,
    );
  }
}

// ── Story 6.28 — one payment per death (`2026-10-11-318` Q1 A, `2026-10-11-319` OP2) ────────────────────────────────

/**
 * Story 6.28 OP2 — the FINAL approval is STOPPED: another claim of the same death has already passed the final vote
 * (`state_trustee_approved`), or its payment is committed (`approved` / `settled`). ⛔ NOT a refusal and ⛔ NOT a denial —
 * the claim stays as it is (and is closed once that payment is committed, OP4). Every final-approval handler maps it to
 * 409 `<prefix>.death_already_finally_approved` with `details: {}` — ⛔ `approvedClaimCaseId` never leaves the server.
 * The District Admin's approval (P1) is ⛔ never stopped by it.
 */
export class DeathAlreadyFinallyApprovedError extends Error {
  public readonly name = 'DeathAlreadyFinallyApprovedError';
  public constructor(
    public readonly claimCaseId: string,
    public readonly approvedClaimCaseId: string,
  ) {
    super(`[one-payment-per-death] claim ${claimCaseId} cannot be finally approved — another claim for this death already has been`);
  }
}

/**
 * Story 6.24a RF13 (`2026-10-07-293` item 2 A) — `reviseDecision` refuses to move a live decision's reason OFF
 * `post_death_nominee_change` while ANY other claim of the same death is in any state but `closed` (else one death could be
 * paid twice). A note-only revision that keeps the reason is ⛔ not refused. → 409 `verifier_decision.suspicion_reason_locked`.
 */
export class SuspicionReasonLockedError extends Error {
  public readonly name = 'SuspicionReasonLockedError';
  public constructor(
    public readonly claimCaseId: string,
    public readonly heldClaimCaseId: string,
  ) {
    super(
      `[suspicion-refusal] claim ${claimCaseId}'s refusal reason cannot be changed while another claim for this death (${heldClaimCaseId}) is not closed`,
    );
  }
}

// ── Story 6.38 — the claim door (`2026-10-30-423` Q3 B; `2026-10-31-424` Q1 (b) B, Q3 B) ─────────────────────────────

/** N4 / N6 / DL8 — a claim cannot be filed: at the first report the person was ⛔ a member (one of five reasons). Thrown
 *  by `tryConverge` BEFORE any write (⛔ claim, ⛔ attempt, ⛔ event — N5). → 409 `claim.intake_refused`; ONLY the helpline
 *  route carries `details.reason` (the app hides the reason, so its wire must too — N7). */
export class ClaimIntakeRefusedError extends Error {
  public readonly name = 'ClaimIntakeRefusedError';
  public constructor(
    public readonly deceasedMemberId: string,
    public readonly reason: ClaimIntakeRefusalReason,
  ) {
    super(`[claim-door] a claim cannot be filed for member ${deceasedMemberId} (${reason})`);
  }
}

// ── Story 6.22 — the fraud register's investigation (the flag and the finding) ─────────────────────────

/** Why a fraud-investigation step was refused (Story 6.22 DL3 / DL4; Story 6.22f DL3, DL10–DL12). Each is its own API code
 *  `fraud_investigation.<reason>`; ⛔ one of them is a denial of the claim. */
export type FraudInvestigationRefusalReason =
  /** ⛔ such claim in this Pariwar. → 404. */
  | 'claim_not_found'
  /** The claim already carries a flag under a DIFFERENT step id (DL4). → 409. */
  | 'already_flagged'
  /** A finding needs a flag first (N1). → 409. */
  | 'not_flagged'
  /** The claim already carries a finding — one investigation per claim, ever (N1, N2). → 409. */
  | 'already_found'
  /** The finder is the person who flagged it — the ruled chain is TWO people (`-238` cl. 3; DL3 step 2). → 409. */
  | 'finder_is_flagger'
  /** The step id was already used for a DIFFERENT step on this claim, or for a step of ANOTHER claim or Pariwar (a replay must repeat the request). → 409. */
  | 'step_conflict'
  /** A step needs its note (N1). → 400. */
  | 'missing_note'
  /** A finding needs HOW the member was confirmed alive (N1; the Panel's Q9). → 400. */
  | 'missing_alive_confirmation'
  /** A step is attributed to a named human ([[project_admin_display_name_attribution]]). → 409. */
  | 'missing_display'
  // ── ⭐ Story 6.22f — the close as "the death is real", the finding after it, and the one-time re-open. All → 409. ──
  /** The flag is already closed as "the death is real" (DL3). */
  | 'already_closed'
  /** The claim's death certificate is ⛔ accepted (`-480` F1 A; the ONE status definition). */
  | 'certificate_not_accepted'
  /** The claim's ground inspection is ⛔ complete (`-480` F1 A; the ONE "complete" definition). */
  | 'inspection_not_complete'
  /** The closer is the person who flagged the claim (`-637` Q2: *"a different person must close it"*). */
  | 'closer_is_flagger'
  /** The closer is the person who opened the doubt again (`-639` rule 2). */
  | 'closer_is_reopener'
  /** A Pariwar Admin may close ONLY where the district's ONLY District Admin flagged or re-opened it (`-637` Q2, `-639` rule 6, DL10). */
  | 'district_admin_available'
  /**
   * A Pariwar Admin's close on a claim that WAS theirs (DL10 holds) whose doubt someone else has since ended — ONE answer, whether it
   * ended in a confirmation or a finding: their read of that claim is refused too (follow-up `6.22f-CR3-W1`).
   */
  | 'no_longer_yours'
  /** The finder is a person who closed the flag as "the death is real" (`-637` Q4 B). */
  | 'finder_is_closer'
  /** A re-open needs a flag that is closed as "the death is real" (DL12). */
  | 'not_closed_as_real'
  /** The doubt was already opened again once (`-639` rule 1) — also after the second close. */
  | 'already_reopened'
  /** The re-opener is the person who closed the flag (`-639` rule 2). */
  | 'reopener_is_closer'
  /** The claim is `approved`, `settled`, `denied` or `closed` — ⛔ awaiting approval (`-639` rule 3). */
  | 'claim_not_awaiting_approval';

/**
 * Why an approval waits for the fraud flag (Story 6.22f DL1). The flag is OPEN in both; the second says WHO can end the wait
 * (review round 2, CR2-D1): `flag_open_no_district_admin` — the district's only District Admin raised the doubt or opened it again, so
 * the confirming falls to the Pariwar Admin or the Super Admin (DL10; `2026-12-25-637` Q2, `-639` rule 6);
 * `flag_open_super_admin_only` — the district has ⛔ active District Admin at all, so only the Super Admin can act (`6.22f-D5`).
 */
export const FRAUD_FLAG_WAIT_REASONS = ['flag_open', 'flag_open_no_district_admin', 'flag_open_super_admin_only'] as const;
export type FraudFlagWaitReason = (typeof FRAUD_FLAG_WAIT_REASONS)[number];

/** Story 6.22f DL1 (`2026-11-21-477` Q7 A, `-480` F1 A, `2026-12-25-637`, `-639`) — a claim whose fraud flag is OPEN cannot be APPROVED.
 *  ⛔ NEVER a denial: the claim WAITS until a District Admin records a finding or the death is confirmed. Every approval handler maps it
 *  to 409 `<prefix>.fraud_flag_closure_required` `{ reason: 'flag_open' }`. */
export class FraudFlagOpenError extends Error {
  public readonly name = 'FraudFlagOpenError';
  public constructor(
    public readonly claimCaseId: string,
    public readonly reason: FraudFlagWaitReason,
    /** When the doubt was opened again (`-639`), or `null` — the words a screen shows for the wait differ after a re-open. */
    public readonly reopenedAt: Date | null = null,
  ) {
    super(`[fraud-flag] claim ${claimCaseId} cannot be approved yet — its fraud flag is open ('${reason}')`);
  }
}

/** Story 6.22 — a flag, a finding, a close or a re-open cannot be recorded on this claim. The API maps `reason` to its status and code. */
export class FraudInvestigationRefusedError extends Error {
  public readonly name = 'FraudInvestigationRefusedError';
  public constructor(
    public readonly claimCaseId: string,
    public readonly reason: FraudInvestigationRefusalReason,
    detail: string,
  ) {
    super(`[fraud-investigation] claim ${claimCaseId}: ${reason} — ${detail}`);
  }
}

/** Story 6.22 DL9 (b) — the convergence OVERRIDE's against-claim is `closed` (a finding found the member alive, or another
 *  closure): ⛔ separate claim is minted beside a closed one through the override. → 409 `convergence.against_claim_closed`. */
export class IntakeOverrideAgainstClosedClaimError extends Error {
  public readonly name = 'IntakeOverrideAgainstClosedClaimError';
  public constructor(public readonly againstClaimCaseId: string) {
    super(`[convergence] the override's against-claim ${againstClaimCaseId} is closed`);
  }
}

/** Story 6.22 DL9 (e) — under the intake lock, the merge's canonical claim is ⛔ longer a convergence candidate (a finding
 *  closed it after the handler's unlocked read): the channel is ⛔ merged into it. → 409 `convergence.invalid_candidate`. */
export class IntakeMergeTargetNotCandidateError extends Error {
  public readonly name = 'IntakeMergeTargetNotCandidateError';
  public constructor(public readonly canonicalClaimCaseId: string) {
    super(`[convergence] claim ${canonicalClaimCaseId} is no longer a convergence candidate`);
  }
}

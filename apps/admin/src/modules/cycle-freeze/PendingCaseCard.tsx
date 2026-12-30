// One pending-case card — Story 6.13 (Task 7, AC1). The per-case provenance row + its decision controls.
//
// Follows the claim-verification module patterns (VerificationDecisionStrip / ReasonCodeDropdown). A
// [SURFACE] demoable — minimal, no gold-plating. Three shapes by bucket:
//   · ready_to_freeze      → Approve / Deny / Route-to-R9 (the frozen vote + the durable R9 exclusion).
//   · escalated            → Resolve → Approve / Resolve → Deny (the AC4b escalation resolution).
//   · voted_pending_commit → Route-to-R9 only (the claim already carries a live vote; `approve`/`deny` are
//     no longer legal from `state_trustee_approved` — routing is the one remaining pre-commit action).
// Deny + Route-to-R9 require a trustee reason code (+ a rationale on Deny / "other"), enforced client-side
// AND server-side (the contract superRefine + the domain write-path — defense in depth). The reason-code
// select is shared across Deny/Route (one input, two possible targets), so submission validates the
// selected code against the SPECIFIC action being submitted rather than relying on the merged option list
// alone — a code picked for one action but left selected when a different button is clicked is caught here
// instead of round-tripping to a confusing 400.

import { CYCLE_FREEZE_RETURNABLE_STATES, TRUSTEE_REASON_CODE_OUTCOME_COMPAT } from '@twt/contracts';
import type {
  ApprovalWarningReasonOption,
  CycleFreezeDecisionRequest,
  CycleFreezePendingResponse,
  StateTrusteeDecisionOutcome,
} from '@twt/contracts';
import type { ReactElement } from 'react';
import { useState } from 'react';

import { NomineeNameCheckDisclosure } from '../claim-verification/NomineeNameCheckDisclosure.js';
import { NeighboursAnswersPanel } from '../claim-verification/NeighboursAnswersPanel.js';
import { WithheldNote } from '../claim-verification/WithheldNote.js';
import {
  LaterApprovalWarnings,
  approvalBlockedReason,
  approvalNeedsWarningReason,
  resolvedWarningReasonCode,
} from '../claim-verification/LaterApprovalWarnings.js';
import { nameDifferenceReasonLabel, verifierConsoleEn, verifierReasonCodeLabel } from '../claim-verification/i18n-en.js';
import { ApprovalNameHighlightBadge } from '../correction-closure/ApprovalNameHighlightBadge.js';
import { FraudFlagLine, fraudFlagBlockedReason, fraudFlagLineId } from '../claim-verification/FraudFlagLine.js';
import { AfterWonAppeal, FamilySentMark, FamilyWords } from '../appeal-family/index.js';
import { NomineeFindingLine } from '../nominee-finding/NomineeFindingLine.js';
import { FinallyApprovedElsewhereBanner } from './FinallyApprovedElsewhereBanner.js';

type PendingCase = CycleFreezePendingResponse['ready_to_freeze'][number];
type Bucket = 'ready_to_freeze' | 'escalated' | 'voted_pending_commit';

export interface PendingCaseCardProps {
  case_: PendingCase;
  bucket: Bucket;
  /** Needed for the on-demand names disclosure (D3) — the read is per-claim and tenant-scoped. */
  pariwarId: string;
  /**
   * Submit a decision. ⭐ `opts.onSuccess` is called only once the SERVER accepted it — the card clears its inputs
   * there and nowhere else, so a failed Return/Deny keeps the typed note (Story 6.19b review: the inputs were wiped
   * before the server answered).
   */
  onDecision: (body: CycleFreezeDecisionRequest, opts?: { readonly onSuccess?: () => void }) => void;
  pending: boolean;
  error?: string | undefined;
  /** ⭐ Story 6.23b (EA7) — the Pariwar's ACTIVE warning reasons (the response's `reason_options`, read once). */
  reasonOptions: readonly ApprovalWarningReasonOption[];
}

const tw = verifierConsoleEn.approvalWarnings;

/**
 * A trustee reason code as shown in the list. ⭐ Story 6.39 (DL9, DL12): "Fee paid after the death" reads in its approved
 * words (the SAME label the District Admin's dropdown shows); every other code renders as it did before.
 */
function trusteeReasonCodeLabel(code: string): string {
  // ⭐ Story 6.39b (DL10 item 5) — "Died within the joining wait" likewise (⛔ the raw code).
  // ⭐ Story 6.39c (S7) — "Membership lapsed before the death" likewise.
  if (code === 'fee_paid_after_death' || code === 'died_within_joining_wait' || code === 'lapsed_before_death') return verifierConsoleEn.reasonCodes[code];
  return code;
}

/** The reason codes valid for an outcome (drives the dropdown; from the contract compat map). */
function reasonCodesFor(outcome: 'denied' | 'routed_to_r9' | 'returned_for_correction'): string[] {
  return Object.entries(TRUSTEE_REASON_CODE_OUTCOME_COMPAT)
    .filter(([, outcomes]) => (outcomes as readonly string[]).includes(outcome))
    .map(([code]) => code);
}

/**
 * How each outcome is NAMED in a validation message — the words the Pariwar Admin reads.
 * ⚠ A `Partial` on purpose: an unlisted outcome falls back to its own code rather than being
 * mislabelled as a different action.
 */
const ACTION_LABEL: Partial<Record<StateTrusteeDecisionOutcome, string>> = {
  denied: 'Deny',
  routed_to_r9: 'Route to R9',
  returned_for_correction: 'Return to District Admin',
};

/** Is the currently-selected reason code valid for `outcome`? An absent selection defers to the server's
 *  required-per-outcome check (deny/route require one; that 400 is expected + surfaced via `error`). */
function reasonCodeValidFor(reasonCode: string, outcome: StateTrusteeDecisionOutcome): boolean {
  if (reasonCode === '') return true;
  const compat = TRUSTEE_REASON_CODE_OUTCOME_COMPAT[reasonCode as keyof typeof TRUSTEE_REASON_CODE_OUTCOME_COMPAT] as
    | readonly string[]
    | undefined;
  return compat?.includes(outcome) ?? false;
}

export function PendingCaseCard({
  case_,
  bucket,
  pariwarId,
  onDecision,
  pending,
  error,
  reasonOptions,
}: PendingCaseCardProps): ReactElement {
  const [reasonCode, setReasonCode] = useState<string>('');
  const [rationale, setRationale] = useState<string>('');
  // ⭐ Story 6.23b (EA3, EA4) — the WARNING REASON, its OWN field (⛔ never the trustee `reason_code` — Trap 2). ⛔ No
  // default. A pick that has left the list (the list refetched) reads as ⛔ none (6.23a round 4).
  const [warningPick, setWarningPick] = useState<string>('');
  const warningReasonCode = resolvedWarningReasonCode(reasonOptions, warningPick);
  const warnings = case_.approval_warnings;
  const hasApprove = bucket === 'ready_to_freeze' || bucket === 'escalated';
  const warned = approvalNeedsWarningReason(warnings);
  // The WAIT or a failed read — Approve / Resolve → Approve disabled WITH these words; every other action untouched.
  const approveBlocked = approvalBlockedReason(warnings);
  // ⭐ Story 6.22f (DL4) — the claim's fraud flag is open, or could not be read ⇒ the final approve waits; ⛔ Deny, ⛔ Route, ⛔ Return.
  const flagBlocked = fraudFlagBlockedReason(case_.fraud_flag);
  // ⭐ Story 6.28 (OP14 (b)) — another claim of this death passed the final vote / is paid ⇒ the FINAL approve (this
  // card's Approve vote and the escalated bucket's Resolve → Approve) is disabled with the banner's words. Decision
  // support — OP2's 409 is the control.
  const elsewhere = case_.finally_approved_elsewhere;
  const pickerPrefix = `cf-${case_.claim_case_id}`;
  // Code review round 3 (checklist 13(d)) — a final approve disabled by ANY reason says why to a screen reader: the
  // approval-blocked text and/or the finally-approved banner (both can hold at once — joined).
  const approveDescribedBy =
    [approveBlocked !== null ? `${pickerPrefix}-approval-blocked` : null, elsewhere !== null ? `finally-approved-elsewhere-${case_.claim_case_id}` : null, flagBlocked !== null ? fraudFlagLineId(case_.claim_case_id) : null]
      .filter((id): id is string => id !== null)
      .join(' ') || undefined;
  // ⭐ Story 6.19b (AC16; `2026-09-27-258`, D25) — WHO MUST ACT on a return. ⛔ No default: the Pariwar Admin
  // chooses, because the choice decides whether the FAMILY is reminded (and can later be closed "for no
  // response") or STAFF are chased — a pre-selected value would be the system deciding for them.
  const [mustAct, setMustAct] = useState<'' | 'family' | 'staff'>('');
  const [validationError, setValidationError] = useState<string | undefined>(undefined);

  // ⭐ Story 6.39 (DL9 (b)) — "Fee paid after the death" is the FINAL VOTE's reason: offered on the freeze-ready card only
  // (an escalation's denial is ⛔ the final vote — the server refuses the reason there, so it is ⛔ offered).
  // ⭐ Story 6.39b (DL8) — "Died within the joining wait" likewise (the final vote's; ⛔ an escalation's).
  const denyOptions = reasonCodesFor('denied').filter(
    // ⭐ Story 6.39c (DL6) — "Membership lapsed before the death" likewise (S15 says the way round on an escalation).
    (code) => (code !== 'fee_paid_after_death' && code !== 'died_within_joining_wait' && code !== 'lapsed_before_death') || bucket === 'ready_to_freeze',
  );
  const routeOptions = reasonCodesFor('routed_to_r9');
  // ⭐ Story 6.16a (DL19) — the R9 panel has already approved this claim: the server refuses another referral, so none is offered. On a voted card the
  // referral is the ONLY act, so its reason and rationale boxes go with it.
  const canRouteToR9 = !case_.r9_approved;
  const hasActions = bucket !== 'voted_pending_commit' || canRouteToR9;
  // Story 6.18 (AC11) — a RETURN takes exactly one code, `other`, because `-227` cl.10 asks for a
  // NOTE explaining the discrepancy rather than a category. Selecting `other` makes the rationale
  // mandatory at the contract boundary, which is how the note is actually enforced.
  const returnOptions = reasonCodesFor('returned_for_correction');

  const resetInputs = (): void => {
    setReasonCode('');
    setRationale('');
    setMustAct('');
    setWarningPick('');
  };

  const submit = (
    partial: Pick<CycleFreezeDecisionRequest, 'action' | 'escalation_outcome'>,
    outcome: StateTrusteeDecisionOutcome,
  ): void => {
    setValidationError(undefined);

    if (outcome === 'approved') {
      if (approveBlocked !== null) {
        setValidationError(approveBlocked);
        return;
      }
      if (flagBlocked !== null) {
        setValidationError(flagBlocked);
        return;
      }
      if (warned) {
        // ⭐ Story 6.23b (EA3, EA4) — while a warning shows: a warning reason AND a note, SAID before the round trip
        // (⛔ a silently disabled button). The body is `{ claim_case_id, action, [escalation_outcome],
        // warning_reason_code, rationale }` — still ⛔ no `reason_code` (Trap 2).
        if (warningReasonCode === '') {
          setValidationError(tw.reasonRequiredError);
          return;
        }
        if (rationale.trim() === '') {
          setValidationError(tw.noteRequiredError);
          return;
        }
        onDecision(
          { claim_case_id: case_.claim_case_id, ...partial, warning_reason_code: warningReasonCode, rationale: rationale.trim() },
          { onSuccess: resetInputs },
        );
        return;
      }
      // Approve takes no reason code/rationale — the body is built WITHOUT them, so a leftover selection from a
      // different action can never leak into an approve decision; the inputs clear once the server accepts it.
      // ⭐ Byte-identical to before Story 6.23b on a claim with ⛔ no warning.
      onDecision({ claim_case_id: case_.claim_case_id, ...partial }, { onSuccess: resetInputs });
      return;
    }

    // ⭐⭐ A RETURN NEEDS A CODE **AND** A NOTE, CHECKED HERE (code review 2026-09-20).
    // `reasonCodeValidFor('')` returns `true` — an absent selection deliberately defers to the
    // server — so a bare click on "Return to District Admin" posted with NO code and NO note and
    // relied on a 400 coming back. `-227` cl.10's note is the ONLY thing that tells the District
    // Admin what to get corrected, and with ⛔ no event minted for a return, that note plus the
    // audit line IS the trail. Asking for it before the round trip is the least we can do.
    if (outcome === 'returned_for_correction') {
      if (reasonCode === '') {
        setValidationError(
          'Choose the reason code "other" and write a note saying what needs correcting — the District Admin has nothing else to go on.',
        );
        return;
      }
      if (rationale.trim() === '') {
        setValidationError(
          'Write a note saying what needs correcting. It is the only thing the District Admin will see — the claim is not denied, it goes back to be fixed.',
        );
        return;
      }
      if (mustAct === '') {
        setValidationError(
          'Choose who must put it right — the family, or staff. Only a family case reminds the family; a staff mistake is chased with staff, never the family.',
        );
        return;
      }
    }

    if (!reasonCodeValidFor(reasonCode, outcome)) {
      // ⚠ NAME THE ACTUAL ACTION. This was a two-way ternary that called a RETURN a "Route to R9".
      setValidationError(
        `"${reasonCode}" isn't a valid reason code for ${ACTION_LABEL[outcome] ?? outcome} — choose a matching code, or clear the selection.`,
      );
      return;
    }

    const body: CycleFreezeDecisionRequest = {
      claim_case_id: case_.claim_case_id,
      ...partial,
      ...(reasonCode !== '' ? { reason_code: reasonCode as CycleFreezeDecisionRequest['reason_code'] } : {}),
      ...(rationale.trim() !== '' ? { rationale: rationale.trim() } : {}),
      ...(outcome === 'returned_for_correction' && mustAct !== '' ? { must_act: mustAct } : {}),
    };
    // ⭐ Reset ONLY on the server's success — a failed Return/Deny keeps the code, the note and who-must-act.
    onDecision(body, { onSuccess: resetInputs });
  };

  return (
    <li className="rounded border p-3 flex flex-col gap-2">
      <FinallyApprovedElsewhereBanner elsewhere={elsewhere} pariwarId={pariwarId} claimCaseId={case_.claim_case_id} canClose />
      <FraudFlagLine flag={case_.fraud_flag} claimCaseId={case_.claim_case_id} />
      {/* ⭐ Story 6.22c (AC9) — who is paid after a finding against a nominee. */}
      <NomineeFindingLine line={case_.nominee_finding} claimCaseId={case_.claim_case_id} />
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 text-sm">
        <code className="font-mono text-xs opacity-80">{case_.claim_case_id}</code>
        <span className="rounded bg-black/5 px-1.5 py-0.5 text-xs">{case_.current_state}</span>
        {case_.routed_to_r9 && (
          <span className="rounded bg-status-warn-bg px-1.5 py-0.5 text-xs text-status-warn-fg">routed to R9</span>
        )}
        {/* Story 6.18 (AC5/AC11) — the claim is UNDER CORRECTION, from EITHER half: a Pariwar Admin
            returned it and it has not been resubmitted, OR the District Admin's current check says
            `does_not_match` with no return at all. ⛔ NOT a denial — the wording must never read as
            one. ⚠ "sent back", ⛔ not "returned" (code review 2026-09-23b): the second half involves
            no return, and "returned" told the Pariwar Admin someone had returned a claim nobody had. */}
        {case_.under_correction && (
          <span
            data-testid="under-correction-badge"
            className="rounded bg-status-warn-bg px-1.5 py-0.5 text-xs text-status-warn-fg"
          >
            sent back for correction
          </span>
        )}
        {/* Story 6.18 (AC8) — `-226` cl.5's highlight. It comes from the District Admin's RECORDED
            judgement, ⛔ never a computer comparison, and shows the reason CODE, ⛔ never a name. */}
        {case_.name_difference_reasons.length > 0 && (
          <span
            data-testid="name-difference-badge"
            className="rounded bg-status-warn-bg px-1.5 py-0.5 text-xs text-status-warn-fg"
          >
            {/* ⚠ LABELS, ⛔ NOT RAW CODES. This printed `bank_shortened_name` at a Pariwar Admin,
                while the District Admin's own panel printed "The bank's shortened name" for the
                same fact — two surfaces disagreeing about one ruling's vocabulary. */}
            {/* ⭐ The SHARED table (code review 2026-09-23) — a hand-copied one here had already
                drifted from the District Admin's and R9's in case. */}
            {verifierConsoleEn.nameCheck.approvedWithDifference}:{' '}
            {case_.name_difference_reasons.map(nameDifferenceReasonLabel).join(', ')}
          </span>
        )}
        {/* ⭐ Story 6.19c (`-273` §7) — a Super Admin approval made WITHOUT a current passing name check, from the
            approval record and the check's RECORDED state (⛔ a comparison, ⛔ a name). */}
        <ApprovalNameHighlightBadge highlight={case_.approval_name_highlight} />
        {case_.concealment_flags.map((f) => (
          <span key={f} className="rounded bg-status-warn-bg px-1.5 py-0.5 text-xs text-status-warn-fg">
            {f}
          </span>
        ))}
      </div>
      {/* ⭐ Story 6.43 (S28, S24; DL22) — a won review: both sides, and what the family sent, before the vote. */}
      <FamilySentMark at={case_.family_sent_at} testId="family-sent-mark" />
      {case_.after_won_appeal ? (
        <>
          <AfterWonAppeal pariwarId={pariwarId} claimCaseId={case_.claim_case_id} />
          <FamilyWords key={case_.claim_case_id} pariwarId={pariwarId} claimCaseId={case_.claim_case_id} />
        </>
      ) : null}

      <dl className="grid grid-cols-[auto,1fr] gap-x-3 gap-y-0.5 text-xs opacity-80">
        <dt>Deceased</dt>
        <dd className="font-mono">{case_.deceased_member_id}</dd>
        <dt>Verifier</dt>
        <dd data-testid="pending-case-verifier">
          {case_.verifier_actor_display ?? '—'}
          {/* ⭐ Story 6.23b (AC11) — the verifier's reason AS WORDS (the District Admin's own table), ⛔ a raw code. */}
          {case_.verifier_reason_code ? ` · ${verifierReasonCodeLabel(case_.verifier_reason_code)}` : ''}
        </dd>
        <dt>Verifier rationale</dt>
        {/* Story 6.27b code review round 2 (X2) — a WITHHELD rationale is said in words (⛔ never the dash of "none"). */}
        <dd data-testid="pending-case-verifier-rationale">
          {case_.verifier_rationale_withheld != null ? (
            <WithheldNote reason={case_.verifier_rationale_withheld} />
          ) : case_.verifier_rationale ? (
            case_.verifier_rationale
          ) : (
            '—'
          )}
        </dd>
        <dt>Signals</dt>
        <dd>{case_.signals_summary}</dd>
      </dl>

      {/* Shared reason-code + rationale inputs — every bucket has at least one action that requires them
          (Deny/Route here; Route is also the sole action left once a claim reaches voted_pending_commit, unless R9 approved it). */}
      {hasActions && <div className="flex flex-col gap-2 sm:flex-row">
        <label className="flex flex-col text-xs">
          <span className="opacity-70">Reason code (required for deny / route / return)</span>
          <select
            className="rounded border px-2 py-1 text-sm"
            value={reasonCode}
            onChange={(e) => {
              setReasonCode(e.target.value);
              setValidationError(undefined);
            }}
          >
            <option value="">— none —</option>
            {[...new Set([...denyOptions, ...routeOptions, ...returnOptions])].map((code) => (
              <option key={code} value={code}>
                {trusteeReasonCodeLabel(code)}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-1 flex-col text-xs">
          <span className="opacity-70">
            {warned && hasApprove
              ? 'Rationale (required on deny / “other”, and as your note when approving over a warning)'
              : 'Rationale (required on deny / “other”)'}
          </span>
          <input
            className="rounded border px-2 py-1 text-sm"
            value={rationale}
            maxLength={500}
            onChange={(e) => setRationale(e.target.value)}
          />
        </label>
      </div>}

      {/* ⭐ Story 6.23b (EA7) — the nominee-change warnings BEFORE the approve control: the lines on every bucket, the
          picker only where the card can approve; the WAIT and a failed read in their own words. */}
      <LaterApprovalWarnings
        summary={warnings}
        options={reasonOptions}
        value={warningReasonCode}
        onChange={(code) => {
          setWarningPick(code);
          setValidationError(undefined);
        }}
        error={validationError === tw.reasonRequiredError ? validationError : null}
        disabled={pending}
        idPrefix={pickerPrefix}
        showPicker={hasApprove}
        // Code review round 2: a `voted_pending_commit` card offers Route-to-R9 ONLY — ⛔ never the WAIT's "approval is
        // unavailable until they do" on a card with ⛔ no approve control (the lines, and a failed read, still show).
        waitBlocksHere={hasApprove}
      />

      <div className="flex flex-wrap gap-2">
        {bucket === 'ready_to_freeze' && (
          <>
            <button
              type="button"
              data-testid="cycle-freeze-approve"
              className="rounded bg-status-ok-bg px-3 py-1 text-sm text-status-ok-fg disabled:opacity-50"
              disabled={pending || approveBlocked !== null || flagBlocked !== null || elsewhere !== null}
              aria-describedby={approveDescribedBy}
              onClick={() => submit({ action: 'approve' }, 'approved')}
            >
              Approve
            </button>
            <button
              type="button"
              className="rounded bg-status-fail-bg px-3 py-1 text-sm text-status-fail-fg disabled:opacity-50"
              disabled={pending}
              onClick={() => submit({ action: 'deny' }, 'denied')}
            >
              Deny
            </button>
            {canRouteToR9 && (
              <button
                type="button"
                className="rounded border px-3 py-1 text-sm disabled:opacity-50"
                disabled={pending}
                onClick={() => submit({ action: 'route_to_r9' }, 'routed_to_r9')}
              >
                Route to R9
              </button>
            )}
          </>
        )}
        {bucket === 'escalated' && (
          <>
            <button
              type="button"
              data-testid="cycle-freeze-resolve-approve"
              className="rounded bg-status-ok-bg px-3 py-1 text-sm text-status-ok-fg disabled:opacity-50"
              // Code review round 3 — "Resolve → Approve" is a FINAL approval too: disabled under the banner like Approve.
              disabled={pending || approveBlocked !== null || flagBlocked !== null || elsewhere !== null}
              aria-describedby={approveDescribedBy}
              onClick={() => submit({ action: 'resolve_escalation', escalation_outcome: 'approved' }, 'approved')}
            >
              Resolve → Approve
            </button>
            <button
              type="button"
              className="rounded bg-status-fail-bg px-3 py-1 text-sm text-status-fail-fg disabled:opacity-50"
              disabled={pending}
              onClick={() => submit({ action: 'resolve_escalation', escalation_outcome: 'denied' }, 'denied')}
            >
              Resolve → Deny
            </button>
            {canRouteToR9 && (
              <button
                type="button"
                className="rounded border px-3 py-1 text-sm disabled:opacity-50"
                disabled={pending}
                onClick={() => submit({ action: 'route_to_r9' }, 'routed_to_r9')}
              >
                Route to R9
              </button>
            )}
          </>
        )}
        {bucket === 'voted_pending_commit' && canRouteToR9 && (
          <button
            type="button"
            className="rounded border px-3 py-1 text-sm disabled:opacity-50"
            disabled={pending}
            onClick={() => submit({ action: 'route_to_r9' }, 'routed_to_r9')}
          >
            Route to R9
          </button>
        )}
        {/* Story 6.18 (AC11), `-227` cl.10 — send the claim BACK to the District Admin with a note.
            ⛔ NOT a denial: the claim keeps its state, no appeal flow starts, and the label says
            "return", never "reject".
            ⚠⚠ ⛔ NOT OFFERED IN `voted_pending_commit`, AND THE STORY REVERSED ITSELF TO GET HERE
            (code review 2026-09-20, D1 = option A). The pre-commit window looked like one the
            Pariwar Admin could still act in — but a return written at `state_trustee_approved` could
            never be CLEARED: the only code that supersedes a return row is inside
            `voteOnFrozenClaim`, which refuses that state, and the District Admin cannot record the
            fresh check there either. The claim would be stuck forever. `TRUSTEE_RETURNABLE_STATES`
            now excludes it, so offering the button here would be offering a guaranteed 409.
            ⚠ AND THE SAME 409 WAS STILL OFFERED ELSEWHERE (code review 2026-09-23b): on every
            `escalated` card (`verifier_review`/`verification_in_progress` — outside the window) and
            on a `routed_to_r9` card (the routing exclusion). The gate is now the server's own window,
            mirrored in `CYCLE_FREEZE_RETURNABLE_STATES`, rather than a list of buckets to exclude. */}
        {(CYCLE_FREEZE_RETURNABLE_STATES as readonly string[]).includes(case_.current_state) &&
          !case_.routed_to_r9 &&
          !case_.under_correction && (
          <>
            {/* ⭐ Story 6.19b (AC16) — the REQUIRED choice of who must put it right (`-258`). ⛔ No default. */}
            <fieldset data-testid="return-must-act" className="flex flex-wrap items-center gap-3 text-xs">
              <legend className="opacity-70">If you return it, who must put it right?</legend>
              <label className="flex items-center gap-1">
                <input
                  type="radio"
                  name={`must-act-${case_.claim_case_id}`}
                  value="family"
                  checked={mustAct === 'family'}
                  onChange={() => {
                    setMustAct('family');
                    setValidationError(undefined);
                  }}
                />
                The family must act
              </label>
              <label className="flex items-center gap-1">
                <input
                  type="radio"
                  name={`must-act-${case_.claim_case_id}`}
                  value="staff"
                  checked={mustAct === 'staff'}
                  onChange={() => {
                    setMustAct('staff');
                    setValidationError(undefined);
                  }}
                />
                Staff must put it right
              </label>
            </fieldset>
            <button
              type="button"
              data-testid="return-to-district-admin"
              className="rounded border px-3 py-1 text-sm disabled:opacity-50"
              disabled={pending}
              onClick={() => submit({ action: 'return_to_district_admin' }, 'returned_for_correction')}
            >
              Return to District Admin
            </button>
          </>
        )}
      </div>

      {/* ⭐⭐ D3 — THE PARIWAR ADMIN SEES THE TWO NAMES (code review 2026-09-20). This card had only
          badges: the surface that casts the FINAL approval, and the one that decides whether to
          RETURN a claim over a name, could not see the names it was deciding about. D3 says in as
          many words *"The Pariwar Admin sees both names, the DA's reason and the filer's note, then
          approves or returns"* — and the component that does exactly that already existed, used by
          the District Admin's console and the R9 panel but not here.
          ⛔ ON DEMAND: the read decrypts a living nominee's Tier-1 name and writes an audit line, so
          it fires only when somebody presses the button. ⛔ `canCheck` is false — recording the
          verdict is the District Admin's, `-226` cl.3. */}
      <NomineeNameCheckDisclosure
        pariwarId={pariwarId}
        claimCaseId={case_.claim_case_id}
        testId={`pending-case-name-check-${case_.claim_case_id}`}
      />
      {/* ⭐ Story 6.27b (PM24) — the neighbours' answers, ON DEMAND (each open is ONE audited read — ⛔ a fetch per card
          on render). ⛔ On the `voted_pending_commit` bucket: an un-routed claim there always 404s, and an R9-routed one is
          read on `R9CasePanel`. Keyed by claim id (the 6.23b `EscalationDetail` keying lesson). */}
      {bucket !== 'voted_pending_commit' && (
        <NeighboursAnswersPanel
          key={case_.claim_case_id}
          pariwarId={pariwarId}
          claimCaseId={case_.claim_case_id}
          approvalWarnings={warnings}
          testId={`pending-case-neighbours-${case_.claim_case_id}`}
        />
      )}

      {/* The picker carries its own "choose a reason" alert — ⛔ said twice. */}
      {validationError && validationError !== tw.reasonRequiredError && (
        <p role="alert" className="text-xs text-status-fail-fg" data-testid="pending-case-validation">
          {validationError}
        </p>
      )}
      {error && (
        <p role="alert" className="text-xs text-status-fail-fg">
          {error}
        </p>
      )}
    </li>
  );
}

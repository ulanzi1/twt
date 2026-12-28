// State-Trustee cycle-freeze page — Story 6.13 (Task 7; AC1/AC5). The [SURFACE] demoable.
//
// The bulk-approval shell: the two-bucket pending list (ready-to-freeze + escalated) with per-case
// provenance rows + decision controls, and the single step-up-gated COMMIT action (AC5). `pariwarId` is a
// prop (from the route) so the page is testable without a router (the DegradedModePage precedent). NO
// client-side grant gate — cycle.freeze is a per-Pariwar grant, so the REAL boundary is the server's
// requirePermissionHook + requireStepUp (a non-holder / un-elevated actor sees the API 403 surfaced here).

import type { ReactElement } from 'react';
import { useState } from 'react';

import { nomineeFindingApprovalMessage } from '../nominee-finding/wait-words.js';
import { ApiError } from '../../api/client.js';
import {
  claimContactRequiredMessage,
  deathAlreadyFinallyApprovedMessage,
  diedWithinJoiningWaitNotShownMessage,
  feePaidAfterDeathNotShownMessage,
  laterApprovalWarningErrorMessage,
  fraudFlagClosureRequiredMessage,
  lapseGuardMessage,
  membershipCheckRequiredMessage,
  suspicionAppealPendingMessage,
  trusteeDeathCertificateAcceptanceRequiredMessage,
  trusteeDeterminationRequiredMessage,
  trusteeGroundInspectionRequiredMessage,
} from '../claim-verification/nominee-errors.js';
import {
  CONTRIBUTION_AMOUNT_NOT_SET,
  useCommitCycleFreeze,
  useCycleFreezePending,
  usePostCycleFreezeDecision,
  useRequestStepUp,
  useVerifyStepUp,
} from '../../api/hooks.js';
import { PendingCaseCard } from './PendingCaseCard.js';

export interface CycleFreezePageProps {
  pariwarId: string;
}

/** The step-up action context the commit route is gated on (must match the server's requireStepUp arg). */
const COMMIT_STEP_UP_CONTEXT = 'cycle_freeze_commit';

/**
 * The decision route's refusals that say "the claim moved under you" — as staff read them, ⛔ a raw
 * `cycle_freeze.*` code on screen (Story 6.19b, fifth-pass review 2026-10-01). Any code not here keeps the
 * `code: message` line below.
 */
const DECISION_REFUSAL_COPY: Readonly<Record<string, string>> = {
  'cycle_freeze.stream_conflict': 'Someone else updated this claim at the same moment. Reload the page and decide again.',
  'cycle_freeze.decision_conflict': 'A decision on this claim is already recorded. Reload the page to see it.',
  'cycle_freeze.escalation_conflict': 'Someone else resolved this escalation. Reload the page to see it.',
  'cycle_freeze.not_votable': 'This claim cannot be voted on in its current state. Reload the page to see where it stands.',
  'cycle_freeze.not_routable': 'This claim cannot be routed to R9 in its current state. Reload the page to see where it stands.',
  'cycle_freeze.not_returnable':
    'This claim cannot be sent back to the District Admin in its current state. Reload the page to see where it stands.',
  'cycle_freeze.already_routed': 'This claim is routed to R9, so it cannot be voted on here.',
  // ⭐ Story 6.16a (S35, `2026-12-27-680` item 6, word for word).
  'cycle_freeze.r9_already_approved': 'The R9 panel has already approved this claim, so it cannot be sent to R9 again.',
};

function errorMessage(error: unknown): string | undefined {
  if (!error) return undefined;
  // ⭐ Story 6.22c (DL14, DL15) — the claim WAITS while a nominee is looked into; first, because two of these ride older codes.
  const nomineeWords = error instanceof ApiError ? nomineeFindingApprovalMessage(error) : undefined;
  if (nomineeWords !== undefined) return nomineeWords;
  // Story 6.20 (AC5) — a correction can supersede the determination after the verifier approved, so the
  // freeze meets the approval gate's 409 again. Say WHO must act, ⛔ not a raw code.
  // Story 6.21a (D7) — the approval waits for an ACCEPTED death certificate; worded for the trustee (⛔ never a refusal).
  if (error instanceof ApiError && error.code.endsWith('.death_certificate_acceptance_required')) {
    return trusteeDeathCertificateAcceptanceRequiredMessage(error);
  }
  if (error instanceof ApiError && error.code.endsWith('.nominee_determination_required')) {
    return trusteeDeterminationRequiredMessage(error);
  }
  // ⭐ Story 6.26a (GI11) — the approval waits for the claim's ground inspection (`-263` FQ9 A, `-285`): worded for the
  // trustee — the inspector acts, the claim waits, ⛔ never a refusal.
  if (error instanceof ApiError && error.code.endsWith('.ground_inspection_required')) {
    return trusteeGroundInspectionRequiredMessage(error);
  }
  // ⭐ Story 6.39 (DL5, DL12) — the approval waits for the membership check (`-424` Q1 (a) C, `-430` Q1 B): worded by its
  // reason for the FINAL VOTE — for a fee paid after the death, the words say to refuse it in the final vote with the
  // reason "Fee paid after the death". ⛔ Never a raw code.
  if (error instanceof ApiError && error.code.endsWith('.membership_check_required')) {
    return membershipCheckRequiredMessage(error, 'final_vote');
  }
  // ⭐ Story 6.22f (DL4) — the approval waits for the claim's fraud flag (⛔ never a refusal, ⛔ a raw code).
  if (error instanceof ApiError && error.code.endsWith('.fraud_flag_closure_required')) {
    return fraudFlagClosureRequiredMessage(error);
  }
  // ⭐ Story 6.39 (DL9) — the deny reason "Fee paid after the death" needs a membership check that found it.
  if (error instanceof ApiError && error.code.endsWith('.fee_paid_after_death_not_shown')) {
    return feePaidAfterDeathNotShownMessage();
  }
  // ⭐ Story 6.39b (DL8) — the deny reason "Died within the joining wait" needs the gate to show the wait.
  if (error instanceof ApiError && error.code.endsWith('.died_within_joining_wait_not_shown')) {
    return diedWithinJoiningWaitNotShownMessage();
  }
  // ⭐ Story 6.39c (S8, S9, S14, S15, S17) — the lapse's guards on the final vote and the escalation.
  const lapseWords = error instanceof ApiError ? lapseGuardMessage(error) : undefined;
  if (lapseWords !== undefined) return lapseWords;
  // ⭐ Story 6.24a (RF5) — the FINAL approval waits for another claim's suspicion appeal (⛔ never a refusal).
  if (error instanceof ApiError && error.code.endsWith('.suspicion_appeal_pending')) {
    return suspicionAppealPendingMessage(error);
  }
  // ⭐ Story 6.28 (OP2) — another claim for this death already passed the final vote: STOPPED (⛔ never a refusal).
  if (error instanceof ApiError && error.code.endsWith('.death_already_finally_approved')) {
    return deathAlreadyFinallyApprovedMessage();
  }
  // Story 6.19a (D14) — the claim waits for the family's contact details; the helpline can add them.
  if (error instanceof ApiError && error.code.endsWith('.claim_contact_required')) {
    return claimContactRequiredMessage(error);
  }
  // ⭐ Story 6.23b (EA3, EA4, EA2) — the warning reason refusals and the WAIT, each in its own words (one `endsWith` arm
  // per suffix inside the shared helper). ⛔ Never a raw code, ⛔ never "try again".
  const warningWords = laterApprovalWarningErrorMessage(error);
  if (warningWords !== undefined) return warningWords;
  // ⭐ Story 14.1 (DL8, AC9) — a disaster window's monthly budget is used: the server's own plain words (they name the cap and
  // say the waiting claims stay approved and are left for a later commit) — ⛔ a raw code.
  if (error instanceof ApiError && error.code === 'cycle_freeze.disaster_budget_used') return error.message;
  // ⭐ Story 7.20 (W1) — no contribution amount is set: the server's own plain words, ⛔ a raw code.
  if (error instanceof ApiError && error.code === CONTRIBUTION_AMOUNT_NOT_SET) return error.message;
  if (error instanceof ApiError) return DECISION_REFUSAL_COPY[error.code] ?? `${error.code}: ${error.message}`;
  return error instanceof Error ? error.message : 'Something went wrong.';
}

export function CycleFreezePage({ pariwarId }: CycleFreezePageProps): ReactElement {
  const pending = useCycleFreezePending(pariwarId);
  const decision = usePostCycleFreezeDecision(pariwarId);
  const commit = useCommitCycleFreeze(pariwarId);
  const requestStepUp = useRequestStepUp();
  const verifyStepUp = useVerifyStepUp();

  const [stepUpRequired, setStepUpRequired] = useState(false);
  const [otp, setOtp] = useState('');
  // A stable client-generated commit_id per commit attempt — the AC5 idempotency key that survives a
  // step-up round-trip + a network retry (regenerated only after a clean commit).
  const [commitId, setCommitId] = useState(() => crypto.randomUUID());

  const runCommit = (): void => {
    commit.mutate(
      { commit_id: commitId },
      {
        onSuccess: (data) => {
          setStepUpRequired(false);
          setOtp('');
          requestStepUp.reset();
          // Only mint a fresh key once the trigger has actually been delivered — if it hasn't, the SAME
          // commit_id must survive so the next "Commit" click retries delivery instead of silently
          // abandoning a stuck trigger (the redelivery mechanism depends on resubmitting this exact id).
          if (data.trigger_delivered) setCommitId(crypto.randomUUID());
        },
        onError: (err) => {
          // A step-up-required 403 is the SIGNAL to elevate — not a hard error (AC5). The SAME commit_id
          // is retried after elevation (idempotency-safe).
          if (err instanceof ApiError && err.code === 'auth.step_up_required') setStepUpRequired(true);
          // The month's allowance is used up: the preview ("N left / would hold M") is stale — refetch it (as `decide` does on a 409).
          if (err instanceof ApiError && err.code === 'cycle_freeze.disaster_budget_used') void pending.refetch();
        },
      },
    );
  };

  const verify = (): void => {
    const code = otp.trim();
    if (code === '') return;
    verifyStepUp.mutate(code, {
      onSuccess: () => {
        setStepUpRequired(false);
        setOtp('');
        requestStepUp.reset();
        runCommit(); // re-submit the commit with the SAME commit_id now that the session is elevated
      },
    });
  };

  // ⭐ Story 6.23b — a 409 means the claim (or the reason list) moved under the card: refetch, so the screen shows the
  // warnings, the WAIT and the reasons as they now stand (6.23a round 4: "a 409 refetches").
  // Code review round 2 (6.23b): the ONE page-level decision's error is shown ONLY on the card that acted — 6.23b's words
  // are claim-specific ("waits for the District Admin"), and on every card they sat as an alert on claims with ⛔ no warning.
  const errorOn = (claimCaseId: string): string | undefined =>
    decision.variables?.claim_case_id === claimCaseId ? errorMessage(decision.error) : undefined;
  const decide = (
    body: Parameters<typeof decision.mutate>[0],
    opts?: { readonly onSuccess?: () => void },
  ): void => {
    decision.mutate(body, {
      ...(opts?.onSuccess ? { onSuccess: opts.onSuccess } : {}),
      onError: (err) => {
        if (err instanceof ApiError && err.status === 409) void pending.refetch();
      },
    });
  };

  const data = pending.data;
  // Code review round 3: when the refetch after a 409 removes the acting claim from EVERY bucket (it was resolved, frozen
  // or returned by someone else), its card is gone — the words are said ONCE at the page instead of nowhere.
  const actingId = decision.variables?.claim_case_id;
  const actingListed =
    data !== undefined &&
    [...data.ready_to_freeze, ...data.escalated, ...data.voted_pending_commit].some((c) => c.claim_case_id === actingId);
  const unlistedError = decision.isError && !actingListed ? errorMessage(decision.error) : undefined;
  const readyCount = data?.ready_to_freeze.length ?? 0;
  const escalatedCount = data?.escalated.length ?? 0;
  const votedCount = data?.voted_pending_commit.length ?? 0;

  return (
    <div className="flex flex-col gap-6">
      <header>
        <h1 className="text-lg font-semibold">Cycle freeze — State-Trustee bulk approval</h1>
        <p className="text-sm opacity-70">
          Review the verifier-approved and escalated claims pending the upcoming cycle, vote per claim, then
          commit the freeze — a single step-up-attested action that advances every approved claim and triggers
          the Epic-7 pool spawn.
        </p>
      </header>

      {pending.isLoading ? (
        <p role="status">Loading pending claims…</p>
      ) : pending.isError ? (
        <p role="alert" className="text-status-fail-fg">
          {errorMessage(pending.error)}
        </p>
      ) : (
        <>
          {unlistedError !== undefined ? (
            <p role="alert" className="text-sm text-status-fail-fg" data-testid="cycle-freeze-decision-error">
              {unlistedError}
            </p>
          ) : null}
          <section aria-label="Ready to freeze" className="rounded border p-4">
            <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide opacity-70">
              Ready to freeze ({readyCount})
            </h2>
            {readyCount === 0 ? (
              <p className="text-sm opacity-60">No verifier-approved claims pending.</p>
            ) : (
              <ul className="flex flex-col gap-2">
                {data!.ready_to_freeze.map((c) => (
                  <PendingCaseCard
                    pariwarId={pariwarId}
                    key={c.claim_case_id}
                    case_={c}
                    bucket="ready_to_freeze"
                    onDecision={decide}
                    pending={decision.isPending}
                    error={errorOn(c.claim_case_id)}
                    reasonOptions={data!.reason_options}
                  />
                ))}
              </ul>
            )}
          </section>

          <section aria-label="Escalated" className="rounded border p-4">
            <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide opacity-70">
              Escalated — awaiting resolution ({escalatedCount})
            </h2>
            {escalatedCount === 0 ? (
              <p className="text-sm opacity-60">No escalated claims awaiting resolution.</p>
            ) : (
              <ul className="flex flex-col gap-2">
                {data!.escalated.map((c) => (
                  <PendingCaseCard
                    pariwarId={pariwarId}
                    key={c.claim_case_id}
                    case_={c}
                    bucket="escalated"
                    onDecision={decide}
                    pending={decision.isPending}
                    error={errorOn(c.claim_case_id)}
                    reasonOptions={data!.reason_options}
                  />
                ))}
              </ul>
            )}
          </section>

          <section aria-label="Voted, pending commit" className="rounded border p-4">
            <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide opacity-70">
              Voted — pending commit ({votedCount})
            </h2>
            <p className="mb-2 text-xs opacity-60">
              Already voted “approved” and will be advanced to <code>approved</code> by the next Commit — review
              before committing.
            </p>
            {votedCount === 0 ? (
              <p className="text-sm opacity-60">No claims voted and awaiting commit.</p>
            ) : (
              <ul className="flex flex-col gap-2">
                {data!.voted_pending_commit.map((c) => (
                  <PendingCaseCard
                    pariwarId={pariwarId}
                    key={c.claim_case_id}
                    case_={c}
                    bucket="voted_pending_commit"
                    onDecision={decide}
                    pending={decision.isPending}
                    error={errorOn(c.claim_case_id)}
                    reasonOptions={data!.reason_options}
                  />
                ))}
              </ul>
            )}
          </section>

          <section aria-label="Commit cycle freeze" className="rounded border p-4">
            <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide opacity-70">Commit</h2>
            <p className="mb-2 text-sm opacity-70">
              Commits every claim voted “approved” (excluding any routed to R9) — a step-up-attested action.
            </p>
            {/* Story 14.1 (AC6, DL10 (iii)) — the disaster window's pacing, as a PREVIEW (the commit decides). */}
            {data?.disaster_throttle && (
              <div role="status" className="mb-3 rounded border border-dashed p-3 text-sm" data-testid="cycle-freeze-disaster-throttle">
                <p>
                  A disaster window is in force: at most {data.disaster_throttle.monthly_claim_cap} approved claim(s) are committed
                  each month. This month: {data.disaster_throttle.committed_this_month} committed,{' '}
                  {data.disaster_throttle.remaining} left.
                </p>
                <p className="mt-1 text-xs opacity-70" data-testid="cycle-freeze-would-hold">
                  {data.disaster_throttle.remaining === 0 && data.disaster_throttle.would_hold_claim_ids.length > 0
                    ? `Preview: this month's allowance is used up, so the next commit would be refused. The ${data.disaster_throttle.would_hold_claim_ids.length} approved claim(s) waiting stay approved. The commit itself decides.`
                    : data.disaster_throttle.would_hold_claim_ids.length === 0
                      ? 'Preview: the next commit would not hold any approved claim back. The commit itself decides.'
                      : `Preview: the next commit would hold ${data.disaster_throttle.would_hold_claim_ids.length} approved claim(s) and leave them for a later commit. They stay approved. The commit itself decides.`}
                </p>
              </div>
            )}
            <button
              type="button"
              className="rounded bg-black px-4 py-2 text-sm text-white disabled:opacity-50"
              disabled={commit.isPending}
              onClick={runCommit}
            >
              Commit cycle freeze
            </button>

            {stepUpRequired && (
              <div className="mt-3 flex flex-col gap-2 rounded border border-dashed p-3">
                <p className="text-sm">This action requires step-up verification.</p>
                <button
                  type="button"
                  className="w-fit rounded border px-3 py-1 text-sm disabled:opacity-50"
                  disabled={requestStepUp.isPending}
                  onClick={() => requestStepUp.mutate(COMMIT_STEP_UP_CONTEXT)}
                >
                  Send verification code
                </button>
                {requestStepUp.isSuccess && (
                  <div className="flex items-end gap-2">
                    <label className="flex flex-col text-xs">
                      <span className="opacity-70">Enter code</span>
                      <input
                        className="rounded border px-2 py-1 text-sm"
                        value={otp}
                        onChange={(e) => setOtp(e.target.value)}
                      />
                    </label>
                    <button
                      type="button"
                      className="rounded bg-black px-3 py-1 text-sm text-white disabled:opacity-50"
                      disabled={verifyStepUp.isPending || otp.trim() === ''}
                      onClick={verify}
                    >
                      Verify &amp; commit
                    </button>
                  </div>
                )}
                {errorMessage(verifyStepUp.error) && (
                  <p role="alert" className="text-xs text-status-fail-fg">
                    {errorMessage(verifyStepUp.error)}
                  </p>
                )}
              </div>
            )}

            {commit.isSuccess && commit.data && (
              <p role="status" className="mt-2 text-sm text-status-ok-fg">
                Committed {commit.data.committed_claim_ids.length} claim(s)
                {commit.data.trigger_delivered ? ' · pool-spawn trigger delivered' : ''}
                {commit.data.idempotent_replay ? ' · (idempotent replay)' : ''}.
              </p>
            )}
            {commit.isSuccess && commit.data && commit.data.held_count > 0 && (
              <p role="status" className="mt-1 text-sm" data-testid="cycle-freeze-held-count">
                The disaster window held {commit.data.held_count} approved claim(s) back and left them for a later commit. They stay approved.
              </p>
            )}
            {commit.isSuccess && commit.data && !commit.data.trigger_delivered && (
              <p role="status" className="mt-1 text-xs text-status-warn-fg">
                The freeze is committed and durable, but the pool-spawn trigger hasn’t delivered yet — click
                “Commit cycle freeze” again to retry delivery (safe: it will not re-approve any claim).
              </p>
            )}
            {commit.isError && !(commit.error instanceof ApiError && commit.error.code === 'auth.step_up_required') && (
              <p role="alert" className="mt-2 text-sm text-status-fail-fg">
                {errorMessage(commit.error)}
              </p>
            )}
          </section>
        </>
      )}
    </div>
  );
}

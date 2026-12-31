// `<HelplineClaimPage>` — the helpline-console container (Story 6.3, Task 5; AC1–AC5).
//
// Wires the hooks + state around the pure `<HelplineConsoleShell>`. Orchestration (UX §11):
//   search → select (single match auto-advances) → identity read-back (THE gate) →
//   nominee-summary read-back (advisory) → submit intake → post-intake actions.
//
// The member lookup REUSES the shipped Story 4.7 `<MemberLookupForm>` + `<MemberSearchResults>`
// (exact-match only — no search fork). The search dimension the operator used (`by`) is captured
// as `lookupMethod` and carried on the intake request → recorded as NON-PII audit metadata.
//
// Step-up (§2.2): the freeze-firing intake route requires the operator's OWN fresh admin
// step-up. The console does NOT pre-elevate; instead a StepUpRequiredError (403) from the intake
// POST is the signal to surface the step-up panel (request code → verify → the operator resubmits).

import type {
  ClaimantRelationship,
  HelplineLookupMethod,
  MemberSearchRequest,
  MemberSearchResultItem,
} from '@twt/contracts';
import { CLAIM_INTAKE_REFUSED_CODE, REFILE_HOLD_REASON_STAFF, isClaimIntakeRefusalReason } from '@twt/contracts';
import type { ReactElement } from 'react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { ApiError } from '../../api/client.js';
import {
  useHelplineClaimIntake,
  useNomineeBankStatusHelpline,
  useNomineeNameCheck,
  useRecordHelplineNomineeBank,
  useHelplineOperatorEvent,
  useMemberSearch,
  useRefreshHelplinePeerRequests,
  useRequestStepUp,
  useVerifyStepUp,
} from '../../api/hooks.js';
import { MemberLookupForm } from '../member-status/MemberLookupForm.js';
import { MemberSearchResults } from '../member-status/MemberSearchResults.js';
import { BankDetailsCard } from './BankDetailsCard.js';
import { HelplineCertificateReplacement } from './HelplineCertificateReplacement.js';
import { HelplineAnswer } from './HelplineAnswer.js';
import { HelplineAppeal } from './HelplineAppeal.js';
import { HelplineFraudFlag } from './HelplineFraudFlag.js';
import { HelplineNomineeFinding } from '../nominee-finding/HelplineNomineeFinding.js';
import { HelplineClaimContact } from './HelplineClaimContact.js';
import { HelplineConsoleShell, type HelplineIntakeResult } from './HelplineConsoleShell.js';
import { HelplineNomineeCorrection } from './HelplineNomineeCorrection.js';
import { HelplinePeerRequests } from './HelplinePeerRequests.js';
import { HelplinePrefileCheck } from './HelplinePrefileCheck.js';
import { readBackScript, resolveEn } from './i18n-en.js';
import { RefileConfirmationCard, RefileHeldCard } from '../correction-closure/RefileConfirmationCard.js';

function messageOf(err: unknown): string | undefined {
  if (err instanceof ApiError) return err.message;
  if (err instanceof Error) return err.message;
  return undefined;
}

/**
 * Story 6.38 (DL9; `2026-10-30-423` reading 3) — a claim-door 409 → the copy key of its reason's line, else `null` (the
 * caller keeps `messageOf`). The code AND the reasons are the contracts package's RUNTIME values (⛔ local literals) — the
 * guard is the contracts package's own `isClaimIntakeRefusalReason`. A reason OUTSIDE that tuple falls back, so it never
 * renders as a raw code; a reason ADDED to the tuple needs its line in `i18n-en.ts` — `helpline-claim-page.test.tsx` iterates
 * the tuple and fails there, ⛔ on the operator's console as a raw key.
 */
function intakeRefusalKey(err: unknown): string | null {
  if (!(err instanceof ApiError) || err.code !== CLAIM_INTAKE_REFUSED_CODE) return null;
  const reason = (err.details as { reason?: unknown } | undefined)?.reason;
  if (!isClaimIntakeRefusalReason(reason)) return null;
  return `helpline.intake.refused.${reason}`;
}

/** The intake alert's text: a door refusal's reason line + the general line to tell the caller; else the server's words. */
function intakeErrorText(err: unknown): string | undefined {
  const key = intakeRefusalKey(err);
  return key !== null ? `${resolveEn(key)} ${resolveEn('helpline.intake.refused.tellCaller')}` : messageOf(err);
}

const STEP_UP_CONTEXT = 'claim_file';
/** Story 6.19c — the intake's 409 when the death's last claim was closed for no response (D19). */
const REFILE_REQUIRES_CONFIRMATION_CODE = 'claim.refile_requires_confirmation';
const NAME_FALLBACK = 'the member';

export interface HelplineClaimPageProps {
  pariwarId: string;
}

export function HelplineClaimPage({ pariwarId }: HelplineClaimPageProps): ReactElement {
  const search = useMemberSearch(pariwarId);
  const intake = useHelplineClaimIntake(pariwarId);
  const requestStepUp = useRequestStepUp();
  const verifyStepUp = useVerifyStepUp();
  const refreshPeerRequests = useRefreshHelplinePeerRequests();
  const operatorEvent = useHelplineOperatorEvent(pariwarId);

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [lookupMethod, setLookupMethod] = useState<HelplineLookupMethod>('mobile');
  const [relationship, setRelationship] = useState<ClaimantRelationship | null>(null);
  const [identityConfirmed, setIdentityConfirmed] = useState(false);
  const peerRequestsBusy = useRef(false);
  const [peerRequestWarning, setPeerRequestWarning] = useState(false);
  const reportPeerRequestsBusy = useCallback((busy: boolean) => {
    peerRequestsBusy.current = busy;
    if (!busy) setPeerRequestWarning(false);
  }, []);
  // Story 6.38 code review round 3 — a change of caller held while a filing is in flight is SAID, ⛔ silently ignored (below).
  const [intakeChangeHeld, setIntakeChangeHeld] = useState(false);
  useEffect(() => {
    if (!intake.isPending) setIntakeChangeHeld(false);
  }, [intake.isPending]);
  const canChangeCaller = (): boolean => {
    // ⭐ Story 6.38 code review round 2 — ⛔ while the intake is IN FLIGHT. `resetDownstreamState` calls `intake.reset()` (DL9),
    // which detaches the in-flight mutation so its per-call `onSuccess` never runs: the claim would be minted and the account
    // frozen on the server while the console showed nothing — no result, no case id for the caller. The change is HELD, and
    // (round 3) a polite `role="status"` line says so — a click that does nothing and says nothing is unspoken to a screen reader.
    // ⚠ A request that never settles holds the console until a reload: `apiFetch` has no transport timeout (`deferred-work.md` D6).
    if (intake.isPending) {
      setIntakeChangeHeld(true);
      return false;
    }
    if (!peerRequestsBusy.current) return true;
    setPeerRequestWarning(true);
    return false;
  };
  const [nomineeConfirmed, setNomineeConfirmed] = useState(false);
  const [identityCorrections, setIdentityCorrections] = useState<readonly string[]>([]);
  const [nomineeCorrections, setNomineeCorrections] = useState<readonly string[]>([]);
  const [result, setResult] = useState<HelplineIntakeResult | null>(null);
  const [stepUpRequired, setStepUpRequired] = useState(false);
  const [otp, setOtp] = useState('');
  const [escalated, setEscalated] = useState(false);
  // ⭐ Story 6.19c (AC15, D19) — the death's last claim was closed for no response: the intake 409s with the CLOSED
  // claim's id, and the re-file confirmation card records against it.
  // ⭐ Story 6.22f (H8) — or the member was found ALIVE on that claim (`details.reason`): a District Admin's act, so the card is text only.
  const [refile, setRefile] = useState<{ claimId: string; foundAlive: boolean } | null>(null);

  const results: readonly MemberSearchResultItem[] = useMemo(
    () => search.data?.results ?? [],
    [search.data],
  );
  const selected = results.find((m) => m.memberId === selectedId) ?? null;

  /** Reset ALL downstream read-back/intake/step-up/escalation state (Review Finding — this must
   * run on EVERY change of the selected member, not just a fresh search, or a confirmed/held
   * state from a PRIOR member can silently carry over onto a newly-selected one — bypassing the
   * AC2 identity gate when the operator switches between disambiguation results). */
  const resetDownstreamState = (): void => {
    setIdentityConfirmed(false);
    setNomineeConfirmed(false);
    setIdentityCorrections([]);
    setNomineeCorrections([]);
    setResult(null);
    setStepUpRequired(false);
    setOtp('');
    setEscalated(false);
    setRefile(null);
    requestStepUp.reset();
    verifyStepUp.reset();
    // Story 6.38 (DL9): a failed submit's error must ⛔ outlive a change of member — a refusal for member A shown beside
    // member B would undo the very re-check the operator's reason line is for.
    intake.reset();
  };

  const selectMember = (id: string | null): void => {
    if (!canChangeCaller()) return;
    setSelectedId(id);
    resetDownstreamState();
  };

  // AC1 — a single match auto-advances to the read-back step.
  useEffect(() => {
    if (results.length === 1 && selectedId === null) {
      setSelectedId(results[0]!.memberId);
    }
  }, [results, selectedId]);

  const onSearch = (payload: MemberSearchRequest): void => {
    if (!canChangeCaller()) return;
    // Reset the downstream read-back/intake state on a fresh search.
    setSelectedId(null);
    resetDownstreamState();
    setLookupMethod(payload.by);
    search.mutate(payload);
  };

  const confirmIdentity = (confirmed: boolean): void => {
    if (!confirmed && !canChangeCaller()) return;
    setIdentityConfirmed(confirmed);
    // Best-effort, non-blocking audit line (Review Finding — AC4's literal "read-back-confirm"
    // requirement). Only fired on the false→true transition, and only once a member is
    // selected (the event is scoped to a specific lookup result).
    if (confirmed && selected) {
      operatorEvent.mutate({ deceasedMemberId: selected.memberId, event: 'readback_confirmed', lookupMethod });
    }
  };

  const escalate = (): void => {
    setEscalated(true);
    // Best-effort, non-blocking audit line (Review Finding — AC4/AC5). A no-match escalation
    // (no member ever selected) has nothing to attribute the line to and is skipped — the local
    // "held" state still applies (AC5's "or not yet minted, for a no-match").
    if (selected) {
      operatorEvent.mutate({ deceasedMemberId: selected.memberId, event: 'escalated', lookupMethod });
    }
  };

  const submitIntake = (): void => {
    if (!selected || !identityConfirmed || relationship === null) return;
    intake.mutate(
      {
        deceasedMemberId: selected.memberId,
        relationship,
        // Derived from the actual confirmed state (Review Finding), not a hardcoded literal —
        // the guard above is the belt, this is the suspenders.
        identityReadBackConfirmed: identityConfirmed,
        lookupMethod,
      },
      {
        onSuccess: (data) => {
          setResult(data);
          setStepUpRequired(false);
          // The claim went through: "cannot be filed yet" is no longer true. ⛔ Cleared earlier (review round 3 withdrew round 2's
          // CR2-P14): an attempt that fails for another reason does not say whether the claim is still held, and the card carries the
          // claim id the operator must pass on.
          setRefile((prev) => (prev?.foundAlive === true ? null : prev));
        },
        onError: (err) => {
          // A step-up-required 403 is the SIGNAL to elevate — not a hard error (AC4).
          if (err instanceof ApiError && err.code === 'auth.step_up_required') {
            setStepUpRequired(true);
          }
          if (err instanceof ApiError && err.code === REFILE_REQUIRES_CONFIRMATION_CODE) {
            const details = err.details as { closed_claim_case_id?: unknown; reason?: unknown } | undefined;
            const claimId = details?.closed_claim_case_id;
            if (typeof claimId === 'string') setRefile({ claimId, foundAlive: details?.reason === REFILE_HOLD_REASON_STAFF });
          }
        },
      },
    );
  };

  const verify = (): void => {
    const code = otp.trim();
    if (code === '') return;
    verifyStepUp.mutate(code, {
      onSuccess: () => {
        // Elevation gained — clear the panel; the operator resubmits whichever write asked for it
        // (⭐ the INTAKE or, since Story 6.18, the BANK SAVE — this one path serves both). Also
        // reset the request mutation so a LATER re-elevation need starts from a fresh "send code"
        // state rather than stale isSuccess (Review Finding).
        setStepUpRequired(false);
        setOtp('');
        requestStepUp.reset();
        // ⭐ Story 6.27a second-pass review S34 — a "Requests to confirm a death" panel refused for want of a step-up
        // re-reads now (its query never retries on its own), ⛔ looping on "Confirm with a code".
        refreshPeerRequests();
      },
    });
  };

  const name = selected?.name ?? NAME_FALLBACK;
  const nomineeCount = selected?.nomineeSummary.length ?? 0;
  const identityScript = readBackScript('identity', { name });
  const nomineeScript = readBackScript('nominee', { name, count: nomineeCount });

  // Step-up panel content (only rendered inside the shell when stepUpRequired).
  const stepUpSlot = (
    <div className="flex flex-col gap-2">
      <button
        type="button"
        onClick={() => requestStepUp.mutate(STEP_UP_CONTEXT)}
        disabled={requestStepUp.isPending}
        data-testid="helpline-stepup-request"
        className="self-start rounded border px-3 py-1 text-sm"
      >
        {resolveEn('helpline.stepup.request')}
      </button>
      {requestStepUp.isSuccess && (
        <>
          <label htmlFor="stepup-otp" className="text-sm font-medium">
            {resolveEn('helpline.stepup.otpLabel')}
          </label>
          <div className="flex gap-2">
            <input
              id="stepup-otp"
              className="rounded border px-2 py-1 text-sm"
              value={otp}
              onChange={(e) => setOtp(e.target.value)}
              data-testid="helpline-stepup-otp"
            />
            <button
              type="button"
              onClick={verify}
              disabled={verifyStepUp.isPending}
              data-testid="helpline-stepup-verify"
              className="rounded border px-3 py-1 text-sm"
            >
              {resolveEn('helpline.stepup.verify')}
            </button>
          </div>
        </>
      )}
      {verifyStepUp.isError && (
        <p role="alert" className="text-sm text-status-fail-fg">
          {messageOf(verifyStepUp.error)}
        </p>
      )}
      {requestStepUp.isError && (
        <p role="alert" className="text-sm text-status-fail-fg">
          {messageOf(requestStepUp.error)}
        </p>
      )}
    </div>
  );

  const lookupSlot = (
    <div className="flex flex-col gap-4">
      <MemberLookupForm onSubmit={onSearch} pending={search.isPending} submitError={messageOf(search.error)} />
      {search.data && (
        <MemberSearchResults items={results} selectedId={selectedId} onSelect={selectMember} />
      )}
    </div>
  );

  const filedClaimCaseId = result?.claimCaseId ?? null;
  // ⭐ Tracks the CURRENT claim so `submitBank`'s async continuation (below) can tell whether the
  // operator has since switched to a different claim (Review Finding, code review 2026-09-22) — a
  // plain closed-over variable would read the value from the render that ISSUED the request, not
  // the one live when it resolves.
  const filedClaimCaseIdRef = useRef(filedClaimCaseId);
  useEffect(() => {
    filedClaimCaseIdRef.current = filedClaimCaseId;
  }, [filedClaimCaseId]);
  const recordBank = useRecordHelplineNomineeBank(pariwarId, filedClaimCaseId ?? '');
  /**
   * ⭐⭐ `recorded` IS A SERVER FACT, ⛔ NOT "did I just submit?" (code review 2026-09-20).
   *
   * It used to be a page-level boolean set once after a successful POST and never reset. Three
   * things fell out of that, all of them silent:
   *   · file claim A, save its accounts, then select member B and file B — B rendered *"Both
   *     accounts are saved"*, hid the form and the `helpline-bank-required` hint, and fired the
   *     AUDITED Tier-1 names read against a claim with no accounts at all. `-226` cl.7's duty was
   *     skipped for B, and A's holder names and account numbers sat in the card's state;
   *   · a reload lost it entirely;
   *   · a claim this operator did not file in THIS session could never show as recorded, so a
   *     legacy claim filed before cl.7 could not be completed.
   */
  const bankStatus = useNomineeBankStatusHelpline(pariwarId, filedClaimCaseId);
  const bankRecorded = (bankStatus.data?.accounts.length ?? 0) === 2;
  // ⚠⚠ `bankRecorded` IS ONLY AN ANSWER ONCE THE STATUS READ HAS SUCCEEDED (code review 2026-09-23b).
  // While it loads, or after it fails, `data` is undefined and `bankRecorded` reads `false` — which the
  // card and the shell took as "nothing on file": the first-entry form with ⛔ no correction-reason
  // field, the "needs both bank accounts" hint, a hidden correction banner, and ⛔ no error. On a
  // claim that already held accounts, Save then 409'd `correction_reason_required` with no field to
  // supply it (or, in the ordinary window, silently replaced accounts the operator never saw).
  // ⚠⚠ KNOWN ⇔ DATA HAS BEEN READ AT LEAST ONCE, ⛔ not `isSuccess` (code review 2026-09-23c). With
  // `retry: false`, `staleTime: 0` and window-focus refetch ON, ONE failed background refetch (alt-tab
  // to the softphone, or the post-save invalidation) sets `status: 'error'` while keeping `data` — and
  // `isSuccess` unmounted the card mid-call, taking every typed account number with it.
  const bankStatusKnown = bankStatus.data !== undefined;
  const retryBankStatus = (): void => {
    void bankStatus.refetch();
  };
  // ⭐ The names read is fetched ONLY once the accounts exist — before that there is nothing to
  // check, and the read decrypts a living nominee's name + writes an audit line, so it must not
  // fire speculatively.
  const bankNames = useNomineeNameCheck(pariwarId, filedClaimCaseId, bankRecorded);
  const submitBank = async (body: Parameters<typeof recordBank.mutateAsync>[0]): Promise<void> => {
    // ⚠⚠ THE STEP-UP SIGNAL HAS TO BE HANDLED HERE TOO (code review 2026-09-22). This route is
    // `preHandler: […, canManageNomineeBank, stepUp]`, exactly like the intake — but ⛔ only the
    // intake's `onError` ever set `stepUpRequired`. So an `auth.step_up_required` 403 on the bank
    // save fell through to the card's generic error line as a raw message, with ⛔ no way for the
    // operator to elevate. ⚠ It is ⛔ not a rare path: `STEP_UP_ELEVATED_MS` is 5 minutes and
    // typing two account numbers, two IFSCs and a difference note on a bereavement call is slow.
    // ⭐ Treated exactly as the intake treats it — a SIGNAL to elevate, ⛔ never a hard error.
    //
    // ⚠⚠ STALE-CLAIM GUARD (code review 2026-09-22). `submitBank` closes over the claim id at the
    // moment it was ISSUED; if the operator switches to a different claim before this promise
    // settles, `filedClaimCaseIdRef` (always current) will have moved on. `stepUpRequired` lives on
    // this page, not per-claim, so an unguarded `setStepUpRequired` here would flip the flag for
    // whichever claim happens to be showing when the stale response arrives — not the one that
    // asked for it.
    const claimCaseIdAtSubmit = filedClaimCaseId;
    try {
      await recordBank.mutateAsync(body);
      if (filedClaimCaseIdRef.current === claimCaseIdAtSubmit) setStepUpRequired(false);
    } catch (err) {
      if (
        filedClaimCaseIdRef.current === claimCaseIdAtSubmit &&
        err instanceof ApiError &&
        err.code === 'auth.step_up_required'
      ) {
        setStepUpRequired(true);
      }
      // ⭐ Re-thrown either way: the card's own `catch` owns the pending/error UI, and swallowing
      // here would leave it reporting success for a write that ⛔ never landed.
      throw err;
    }
    // ⛔ Nothing else to set: the mutation invalidates the presence view, and `recorded` re-derives.
  };

  return (
    <>
      {refile === null ? null : refile.foundAlive ? (
        <RefileHeldCard foundClaimCaseId={refile.claimId} />
      ) : (
        <RefileConfirmationCard pariwarId={pariwarId} closedClaimCaseId={refile.claimId} />
      )}
      <HelplineConsoleShell
        lookupSlot={lookupSlot}
        selected={selected}
        identityScript={identityScript}
        nomineeScript={nomineeScript}
        identityConfirmed={identityConfirmed}
        onIdentityConfirmedChange={confirmIdentity}
        nomineeConfirmed={nomineeConfirmed}
        onNomineeConfirmedChange={setNomineeConfirmed}
        identityCorrections={identityCorrections}
        onAddIdentityCorrection={(n) => setIdentityCorrections((prev) => [...prev, n])}
        nomineeCorrections={nomineeCorrections}
        onAddNomineeCorrection={(n) => setNomineeCorrections((prev) => [...prev, n])}
        relationship={relationship}
        onRelationshipChange={setRelationship}
        // Story 6.41 — mounted only for a member whose read-back is confirmed, and fresh for each: a change of member, a new search or an unconfirmed
        // read-back takes everything typed, sent and told with it. ⛔ `NAME_FALLBACK`: with no name on record only the general line is read (AC7).
        prefileSlot={
          selected !== null && identityConfirmed ? (
            <HelplinePrefileCheck key={selected.memberId} pariwarId={pariwarId} memberId={selected.memberId} memberName={selected.name?.trim() || null} />
          ) : null
        }
        onSubmit={submitIntake}
        submitPending={intake.isPending}
        submitError={
          // A step-up-required error is handled via the panel, not surfaced as a hard error.
          // Story 6.38 (DL9, TR7): a claim-door refusal is derived HERE (⛔ new state in `onError`).
          intake.isError && !(intake.error instanceof ApiError && intake.error.code === 'auth.step_up_required')
            ? intakeErrorText(intake.error)
            : undefined
        }
        result={result}
        stepUpRequired={stepUpRequired}
        stepUpSlot={stepUpSlot}
        escalated={escalated}
        onEscalate={escalate}
        // Story 6.18 (AC6/AC7) — cl.1 makes the match the operator's duty and cl.7 makes both
        // accounts mandatory; the card is where both are discharged.
        // ⭐ Unknown ≠ missing: while the status read is unresolved the shell shows ⛔ no "needs both
        // accounts" hint, because that would be a claim about data we have not read.
        bankRecorded={bankStatusKnown ? bankRecorded : true}
        bankSlot={
          filedClaimCaseId !== null && !bankStatusKnown ? (
            bankStatus.isError ? (
              <div role="alert" data-testid="helpline-bank-status-error" className="text-sm text-status-fail-fg">
                <p>{resolveEn('helpline.bank.statusError')}</p>
                {/* ⭐ Retry IN PLACE, ⛔ never "Reload" — a reload drops the page's filed-claim result. */}
                <button type="button" data-testid="helpline-bank-status-retry" className="mt-1 rounded border px-2 py-0.5" onClick={retryBankStatus}>
                  {resolveEn('helpline.bank.retry')}
                </button>
              </div>
            ) : (
              <p role="status" data-testid="helpline-bank-status-loading" className="text-sm opacity-80">
                {resolveEn('helpline.bank.statusLoading')}
              </p>
            )
          ) : (
          <>
          {/* A failed REFRESH of a status already read: the card STAYS, with the failure beside it. */}
          {bankStatus.isError ? (
            <div role="alert" data-testid="helpline-bank-status-refresh-error" className="text-sm text-status-fail-fg">
              <p>{resolveEn('helpline.bank.statusRefreshError')}</p>
              <button type="button" data-testid="helpline-bank-status-retry" className="mt-1 rounded border px-2 py-0.5" onClick={retryBankStatus}>
                {resolveEn('helpline.bank.retry')}
              </button>
            </div>
          ) : null}
          <BankDetailsCard
            // ⭐ `key` on the claim — a belt-and-braces reset of every field the card holds, so a
            // change of claim can never carry another family's typed account numbers across even if a
            // future edit forgets an effect.
            key={filedClaimCaseId ?? 'none'}
            claimCaseId={filedClaimCaseId}
            recorded={bankRecorded}
            onSubmit={submitBank}
            pending={recordBank.isPending}
            // ⭐ Save is also blocked while `stepUpRequired` (code review 2026-09-22) — `pending` alone
            // goes back to `false` the instant the mutation settles, so an operator who is shown the
            // step-up panel could immediately click Save again before elevating, firing a second
            // concurrent write that can race the elevation itself (see the stale-claim guard above).
            // ⚠ Save ONLY (code review 2026-09-23) — folding it into `pending` locked every input and
            // Cancel-correction too, for as long as the OTP took.
            submitBlocked={stepUpRequired}
            // ⭐ A step-up-required error is handled via the PANEL, ⛔ not surfaced as a hard error —
            // the same treatment `submitError` gives the intake, and for the same reason: a raw
            // *"step up required"* string is a dead end, the panel is the way out.
            error={
              recordBank.isError &&
              !(recordBank.error instanceof ApiError && recordBank.error.code === 'auth.step_up_required')
                ? messageOf(recordBank.error)
                : null
            }
            names={bankNames.data}
            namesLoading={bankNames.isLoading}
            namesError={bankNames.isError ? resolveEn('helpline.bank.namesError') : null}
            // AC5 — `-227` cl.11 makes THIS operator the one who types the corrected details.
            correctionNeeded={bankStatus.data?.correctionNeeded === true}
          />
          </>
          )
        }
      />
      {/* Story 6.20 (AC7, CC2) — the operator's NOMINEE-correction raise (⛔ not bank details). */}
      <HelplineNomineeCorrection
        pariwarId={pariwarId}
        memberId={selected?.memberId ?? null}
        identityConfirmed={identityConfirmed}
      />
      {/* Story 6.21b (D5) — the operator's death-certificate REPLACEMENT send. */}
      <HelplineCertificateReplacement
        pariwarId={pariwarId}
        memberId={selected?.memberId ?? null}
        identityConfirmed={identityConfirmed}
      />
      {/* ⭐ Story 6.46 — approved, a won review, a closed request: the short line for any caller, the answer after the claimant's code. A fresh mount per member.
          ⛔ `NAME_FALLBACK`: with no name on record the operator is told so (DL7). */}
      <HelplineAnswer
        key={`answer-${selected?.memberId ?? 'none'}`}
        pariwarId={pariwarId}
        memberId={selected?.memberId ?? null}
        memberName={selected?.name?.trim() || null}
        identityConfirmed={identityConfirmed}
      />
      {/* ⭐ Story 6.24a (RF14 (b)) — the operator files an APPEAL for the family; a refusal on suspicion of a post-death
          nominee change shows its 90-day date, read to the family in English and Hindi. */}
      <HelplineAppeal pariwarId={pariwarId} memberId={selected?.memberId ?? null} identityConfirmed={identityConfirmed} />
      {/* Story 6.22 (DL5) — someone says the member named in a claim is ALIVE: the operator flags that claim. */}
      <HelplineFraudFlag pariwarId={pariwarId} memberId={selected?.memberId ?? null} identityConfirmed={identityConfirmed} />
      {/* ⭐ Story 6.22c (AC9) — a doubt about a NOMINEE, the calls, and a person who proves succession. A fresh mount per member. */}
      <HelplineNomineeFinding key={selected?.memberId ?? 'none'} pariwarId={pariwarId} memberId={selected?.memberId ?? null} identityConfirmed={identityConfirmed} />
      {/* Story 6.19a (AC1) — the claim's CONTACT RECORD and the family's agreement to be contacted. Its save sits
          behind the operator's own step-up, so a step-up 403 opens the page's panel (the bank card's treatment). */}
      <HelplineClaimContact
        pariwarId={pariwarId}
        memberId={selected?.memberId ?? null}
        identityConfirmed={identityConfirmed}
        onStepUpRequired={() => setStepUpRequired(true)}
        stepUpRequired={stepUpRequired}
      />
      {/* ⭐ Story 6.27a (PM12) — "Requests to confirm a death": when the CALLER is one of the members the Trust asked about
          a reported death, the operator records their answers (ONLY theirs). EMPTY until 6.27c texts anyone. */}
      <HelplinePeerRequests
        pariwarId={pariwarId}
        memberId={selected?.memberId ?? null}
        identityConfirmed={identityConfirmed}
        onStepUpRequired={() => setStepUpRequired(true)}
        onBusyChange={reportPeerRequestsBusy}
      />
      {peerRequestWarning && <p role="alert">{resolveEn('helpline.peer.caller.blocked')}</p>}
      {/* Code review round 4 — the live region is ALWAYS mounted and only its text changes: a `role="status"` region inserted
          already filled is often ⛔ announced. ⚠ A second held click while the line shows changes nothing, so it is ⛔ re-read. */}
      <p role="status" data-testid="helpline-change-held">
        {intakeChangeHeld ? resolveEn('helpline.intake.changeHeld') : ''}
      </p>
    </>
  );
}

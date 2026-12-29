// Story 6.39c (AC6, AC10; DL10, DL10a; Task 5.3) — ONE case, opened: the facts the server worked out, the claimant's number, every decision made on the claim, and the
// form. The server says what may be answered (`outcomes`): this page re-implements ⛔ no rule about 90 days, an earlier decision or who may decide.
//
//   · `exception_id` is minted ONCE per opened form, so a retry re-sends the same id and the server answers with the first result.
//   · The number and the decision each go through `StepUpPanel` under their own context. An edit of the form drops a held decision (it no longer matches what is shown).
//   · The case read shows personal details and is audited: ⛔ refetched on focus; refetched only after an act that changed it, or a refusal that says it is stale.

import {
  LAPSE_EXCEPTION_CONTACT_STEP_UP_CONTEXT,
  LAPSE_EXCEPTION_FAMILY_CONTACTS,
  LAPSE_EXCEPTION_REASON_CODES,
  LAPSE_EXCEPTION_STEP_UP_CONTEXT,
  LAPSE_EXCEPTION_TEXT_MAX,
  type LapseExceptionCaseResponse,
  type LapseExceptionDecision,
  type LapseExceptionFamilyContact,
  type LapseExceptionReasonCode,
  type LapseExceptionRequest,
  type ReadableErasable,
} from '@twt/contracts';
import type { ReactElement } from 'react';
import { useEffect, useRef, useState } from 'react';

import { ApiError } from '../../api/client.js';
import { useDecideLapseException, useLapseCase, useLapseClaimantNumber } from '../../api/hooks.js';
import { newUuid } from '../../api/new-uuid.js';
import { RenewalReferenceForm } from '../renewal-reference/index.js';
import { StepUpPanel, holdKey, needsStepUp, type PendingWrite } from '../workplaces/StepUpPanel.js';
import { lapseExceptionsEn as t } from './i18n-en.js';

/** A refusal → a plain sentence. ⛔ A raw code. */
export function lapseExceptionErrorWords(err: unknown): string {
  if (err instanceof ApiError) {
    if (err.status === 401) return t.sessionExpired;
    if (err.status === 403 && err.code === 'authz.forbidden') return t.noAccess;
    return t.errors[err.code] ?? t.genericError;
  }
  return t.genericError;
}

export function when(iso: string): string {
  return new Date(iso).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'medium', timeStyle: 'short' });
}

const readable = (v: ReadableErasable | null): string =>
  v === null ? t.case.unknown : v.state === 'readable' ? v.value : v.state === 'anonymized' ? t.case.erased : t.case.unreadable;

export function LapseCase({ pariwarId, claimCaseId, onClose, onDecided }: { pariwarId: string; claimCaseId: string; onClose: () => void; onDecided: (words: string) => void }): ReactElement {
  const query = useLapseCase(pariwarId, claimCaseId);
  const headingRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => headingRef.current?.focus(), []);
  const c = query.data;
  // Held HERE, above the keyed form: the reload a refusal causes must not take its own sentence with it.
  const [actError, setActError] = useState<string | null>(null);
  // A case that stopped waiting while it was open answers 404: what is on screen is gone, ⛔ "may be old".
  const gone = query.error instanceof ApiError && query.error.status === 404;
  useEffect(() => {
    if (gone) headingRef.current?.focus();
  }, [gone]);
  return (
    <section className="flex flex-col gap-3 rounded border p-4" aria-labelledby="lapse-case-heading" data-testid="lapse-case">
      <div className="flex items-baseline justify-between gap-2">
        <h2 id="lapse-case-heading" ref={headingRef} tabIndex={-1} className="text-base font-semibold">
          {t.case.heading}: <code className="font-mono text-xs">{claimCaseId}</code>
        </h2>
        <button type="button" className="text-sm underline" data-testid="lapse-case-close" onClick={onClose}>
          {t.case.close}
        </button>
      </div>
      <p className="text-xs opacity-70">{t.case.audited}</p>
      {c === undefined || gone ? (
        query.isError ? (
          <p role="alert" data-testid="lapse-case-load-error">
            {query.error instanceof ApiError && query.error.status < 500 ? lapseExceptionErrorWords(query.error) : t.case.loadError}
          </p>
        ) : (
          <p role="status">{t.case.loading}</p>
        )
      ) : (
        <>
          {query.isRefetchError ? (
            <p role="alert" className="text-sm text-status-fail-fg" data-testid="lapse-case-refresh-error">
              {t.case.refreshFailed}{' '}
              <button type="button" className="underline" onClick={() => void query.refetch()}>
                {t.case.retry}
              </button>
            </p>
          ) : null}
          <CaseFacts c={c} />
          {/* ⭐ Story 6.39d (T7) — outside the keyed form below: saving a reference must not lose a decision half written. */}
          <RenewalReferenceForm pariwarId={pariwarId} claimCaseId={claimCaseId} membershipCheckId={c.membership_check_id} canEnter={c.can_enter_renewal_reference} />
          {/* The form is keyed by the check it answers: a reloaded case with another check starts a FRESH form, with a fresh id. */}
          <CaseActs key={`${c.membership_check_id ?? '-'}|${c.outcomes.join(',')}`} pariwarId={pariwarId} c={c} stale={query.isFetching || query.isRefetchError} onDecided={onDecided} onError={setActError} />
          <CaseDecisions c={c} />
        </>
      )}
      {actError !== null ? (
        <p role="alert" className="text-sm text-status-fail-fg" data-testid="lapse-act-error">
          {actError}
        </p>
      ) : null}
    </section>
  );
}

function CaseFacts({ c }: { c: LapseExceptionCaseResponse }): ReactElement {
  return (
    <>
      <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">
        <dt>{t.case.member}</dt>
        <dd data-testid="lapse-case-member">{readable(c.deceased_name)}</dd>
        <dt>{t.case.dateOfDeath}</dt>
        <dd data-testid="lapse-case-date-of-death">{c.date_of_death ?? t.case.unknown}</dd>
        <dt>{t.case.lapsedOn}</dt>
        <dd data-testid="lapse-case-lapsed-on">{c.lapsed_on ?? t.case.unknown}</dd>
        <dt>{t.case.days}</dt>
        <dd data-testid="lapse-case-days">{c.days_from_lapse_to_death ?? t.case.unknown}</dd>
        <dt>{t.case.claimant}</dt>
        <dd data-testid="lapse-case-claimant">{readable(c.claimant_name)}</dd>
      </dl>
      {c.way !== null ? <p className="text-sm">{t.waiting.way[c.way]}</p> : null}
      {c.lapse_outcome !== null ? (
        <p className="text-sm font-medium" data-testid="lapse-case-outcome" data-outcome={c.lapse_outcome}>
          {t.waiting.outcome[c.lapse_outcome]}
        </p>
      ) : null}
      {/* ⭐ Story 6.39d (T5b) — the check rests on the bank's date, and the 90 days run from the day shown above. */}
      {c.renewal_bank_date !== null && c.lapsed_on !== null && c.date_of_death !== null && c.renewal_bank_date.bank_credit_date < c.date_of_death ? (
        <p className="text-sm" data-testid="lapse-case-bank-date">
          {t.case.bankDateRanOut(c.renewal_bank_date.bank_credit_date, c.renewal_bank_date.recorded_by_display, c.lapsed_on)}
        </p>
      ) : null}
      {/* ⭐ Story 6.39d (T9, T9a) — a yearly fee was entered after the lapse and no bank date is recorded for it. ⛔ An act this viewer is not offered: T9 only with
          "send the check back" among the answers, T9a only while something can be decided. */}
      {c.renewal_entered_on !== null && c.renewal_bank_date === null && c.way !== null && (c.way === 'appeal' ? c.outcomes.includes('check_again') : c.outcomes.length > 0) ? (
        <p className="text-sm" data-testid="lapse-case-fee-entered">
          {t.case.feeEntered[c.way](c.renewal_entered_on)}
        </p>
      ) : null}
      {c.counted_decision !== null && c.way !== null ? (
        <p className="text-sm" data-testid="lapse-case-counted">
          {t.case.counted[c.counted_decision.decision](c.counted_decision.decided_by_display, when(c.counted_decision.decided_at))}
        </p>
      ) : null}
      {c.way !== null && !c.appeal_flow_live ? (
        <p role="status" className="text-sm" data-testid="lapse-case-not-live">
          {t.case.appealNotLive}
        </p>
      ) : null}
      {c.way !== null && c.viewer_had_a_part ? (
        <p role="status" className="text-sm" data-testid="lapse-case-had-a-part">
          {t.case.hadAPart}
        </p>
      ) : null}
    </>
  );
}

function CaseDecisions({ c }: { c: LapseExceptionCaseResponse }): ReactElement | null {
  if (c.decisions.length === 0) return null;
  return (
    <section aria-labelledby="lapse-case-decisions-heading">
      <h3 id="lapse-case-decisions-heading" className="text-sm font-semibold">
        {t.case.decisionsHeading}
      </h3>
      <ol className="mt-1 flex flex-col gap-2">
        {c.decisions.map((d) => (
          <li key={d.exception_id} className="rounded bg-black/5 p-2 text-sm" data-testid={`lapse-decision-${d.exception_id}`}>
            <p className="font-medium">{t.decision[d.decision]}</p>
            <p className="text-xs">{t.decided.by(d.decided_by_display, when(d.decided_at))}</p>
            <dl className="mt-1 grid grid-cols-[auto_1fr] gap-x-3 text-xs">
              {d.reason_code !== null ? (
                <>
                  <dt>{t.case.reason}</dt>
                  <dd>{t.form.reasonCode[d.reason_code]}</dd>
                </>
              ) : null}
              <dt>{t.case.reasons}</dt>
              <dd className="whitespace-pre-wrap">{readable(d.reasons)}</dd>
              {d.proof !== null ? (
                <>
                  <dt>{t.case.proof}</dt>
                  <dd className="whitespace-pre-wrap">{readable(d.proof)}</dd>
                </>
              ) : null}
              {d.family_contact !== null ? (
                <>
                  <dt>{t.case.contact}</dt>
                  <dd>{t.form.contact[d.family_contact]}</dd>
                </>
              ) : null}
            </dl>
          </li>
        ))}
      </ol>
    </section>
  );
}

/** The claimant's number and the form — together, because ONE step-up hold is open at a time. */
function CaseActs({ pariwarId, c, stale, onDecided, onError }: { pariwarId: string; c: LapseExceptionCaseResponse; stale: boolean; onDecided: (words: string) => void; onError: (words: string | null) => void }): ReactElement | null {
  const decide = useDecideLapseException(pariwarId, c.claim_case_id);
  const reveal = useLapseClaimantNumber(pariwarId, c.claim_case_id);
  const [exceptionId] = useState(newUuid);
  const [decision, setDecision] = useState<LapseExceptionDecision | null>(null);
  const [reasonCode, setReasonCode] = useState<LapseExceptionReasonCode | null>(null);
  const [reasons, setReasons] = useState('');
  const [proof, setProof] = useState('');
  const [chosenContact, setContact] = useState<LapseExceptionFamilyContact | null>(null);
  // A reload can take "could not reach" off the page (no number any more): a choice with no radio is no choice.
  const contact = chosenContact === 'could_not_reach' && c.claimant_number !== 'available' ? null : chosenContact;
  const [notInvolved, setNotInvolved] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [pending, setPending] = useState<PendingWrite<'decide' | 'number'>>(null);
  const holds = useRef(0);
  // Bumped by every edit: a 403 that lands AFTER one holds nothing (a verify would send a body the trustee has already changed).
  const generation = useRef(0);
  // The revealed number takes focus, so it is read out and focus is not left on a button that is gone.
  const numberRef = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (reveal.data !== undefined) numberRef.current?.focus();
  }, [reveal.data]);

  if (c.outcomes.length === 0) return null;

  const edited = (): void => {
    generation.current += 1;
    setProblem(null);
    setPending((p) => (p?.owner === 'decide' ? null : p));
  };
  const hold = (owner: 'decide' | 'number', label: string, retry: () => void): void => {
    holds.current += 1;
    setPending({ owner, id: holds.current, label, retry });
  };

  const showNumber = (): void => {
    onError(null);
    reveal.mutate(undefined, {
      onSuccess: () => setPending(null),
      onError: (err) => {
        if (needsStepUp(err)) return hold('number', t.number.held, showNumber);
        setPending(null);
        onError(lapseExceptionErrorWords(err));
      },
    });
  };

  const send = (body: LapseExceptionRequest): void => {
    const at = generation.current;
    onError(null);
    decide.mutate(body, {
      onSuccess: (done) => {
        setPending(null);
        // A death already paid closes the claim instead of sending it on (DL8).
        const closed = done.claim_state === 'closed' && done.decision !== 'refused';
        onDecided(done.replayed ? t.notice.replayed : closed ? t.notice.closed : t.notice[done.decision]);
      },
      onError: (err) => {
        if (needsStepUp(err)) {
          if (at === generation.current) hold('decide', t.form.held, () => send(body));
          return;
        }
        setPending(null);
        onError(lapseExceptionErrorWords(err));
      },
    });
  };

  const submit = (): void => {
    const p = t.form.problems;
    const final = decision === 'allowed' || decision === 'refused';
    const missing =
      decision === null
        ? p.outcome
        : decision === 'allowed' && reasonCode === null
          ? p.reasonCode
          : reasons.trim() === ''
            ? p.reasons
            : decision === 'allowed' && proof.trim() === ''
              ? p.proof
              : final && contact === null
                ? p.contact
                : decision === 'allowed' && contact !== 'asked'
                  ? p.contactAllowed
                  : !notInvolved
                    ? p.notInvolved
                    : null;
    setProblem(missing);
    if (missing !== null || decision === null) return;
    send({
      exception_id: exceptionId,
      membership_check_id: c.membership_check_id!,
      decision,
      reasons: reasons.trim(),
      not_involved_confirmed: true,
      ...(decision === 'allowed' ? { reason_code: reasonCode!, proof: proof.trim() } : {}),
      ...(final ? { family_contact: contact! } : {}),
    });
  };

  const busy = decide.isPending || reveal.isPending;
  const final = decision === 'allowed' || decision === 'refused';
  return (
    <div className="flex flex-col gap-3">
      <div className="text-sm" data-testid="lapse-case-number">
        {reveal.data !== undefined ? (
          <p ref={numberRef} tabIndex={-1} data-testid="lapse-case-number-value">
            {t.number.label}: <a className="underline" href={`tel:${reveal.data.number}`}>{reveal.data.number}</a>
          </p>
        ) : c.claimant_number === 'available' ? (
          <button type="button" className="rounded border px-3 py-1 disabled:opacity-50" data-testid="lapse-case-number-show" disabled={busy || pending !== null} onClick={showNumber}>
            {t.number.show}
          </button>
        ) : (
          <p data-testid="lapse-case-number-none">{t.number.none[c.claimant_number]}</p>
        )}
      </div>

      <div className="flex flex-col gap-3 rounded border p-3" data-testid="lapse-form">
        <h3 className="text-sm font-semibold">{t.form.heading}</h3>
        <fieldset className="flex flex-col gap-1 text-sm" disabled={busy}>
          <legend className="font-medium">{t.form.outcomeLegend}</legend>
          {c.outcomes.map((o) => (
            <label key={o} className="flex items-start gap-2">
              <input
                type="radio"
                name="lapse-decision"
                checked={decision === o}
                data-testid={`lapse-decision-choice-${o}`}
                onChange={() => {
                  setDecision(o);
                  edited();
                }}
              />
              {o === 'refused' && c.way === 'after_appeal' ? t.form.refusedAfterAppeal : t.form.outcome[o]}
            </label>
          ))}
        </fieldset>

        {decision === 'allowed' ? (
          <fieldset className="flex flex-col gap-1 text-sm" disabled={busy}>
            <legend className="font-medium">{t.form.reasonLegend}</legend>
            {LAPSE_EXCEPTION_REASON_CODES.map((r) => (
              <label key={r} className="flex items-start gap-2">
                <input
                  type="radio"
                  name="lapse-reason"
                  checked={reasonCode === r}
                  data-testid={`lapse-reason-${r}`}
                  onChange={() => {
                    setReasonCode(r);
                    edited();
                  }}
                />
                {t.form.reasonCode[r]}
              </label>
            ))}
          </fieldset>
        ) : null}

        <label className="flex flex-col gap-1 text-sm font-medium">
          {t.form.reasons}
          <textarea
            className="rounded border p-1 font-normal"
            rows={3}
            maxLength={LAPSE_EXCEPTION_TEXT_MAX}
            data-testid="lapse-reasons"
            value={reasons}
            disabled={busy}
            onChange={(e) => {
              setReasons(e.target.value);
              edited();
            }}
          />
        </label>

        {decision === 'allowed' ? (
          <div className="flex flex-col gap-1">
            <label className="flex flex-col gap-1 text-sm font-medium">
              {t.form.proof}
              <textarea
                className="rounded border p-1 font-normal"
                rows={3}
                maxLength={LAPSE_EXCEPTION_TEXT_MAX}
                aria-describedby="lapse-proof-hint"
                data-testid="lapse-proof"
                value={proof}
                disabled={busy}
                onChange={(e) => {
                  setProof(e.target.value);
                  edited();
                }}
              />
            </label>
            <p id="lapse-proof-hint" className="text-xs opacity-70">
              {t.form.proofHint}
            </p>
          </div>
        ) : null}

        {final ? (
          <fieldset className="flex flex-col gap-1 text-sm" disabled={busy} aria-describedby="lapse-contact-hint">
            <legend className="font-medium">{t.form.contactLegend}</legend>
            {LAPSE_EXCEPTION_FAMILY_CONTACTS.filter((f) => f !== 'could_not_reach' || c.claimant_number === 'available').map((f) => (
              <label key={f} className="flex items-start gap-2">
                <input
                  type="radio"
                  name="lapse-contact"
                  checked={contact === f}
                  data-testid={`lapse-contact-${f}`}
                  onChange={() => {
                    setContact(f);
                    edited();
                  }}
                />
                {t.form.contact[f]}
              </label>
            ))}
            <p id="lapse-contact-hint" className="text-xs opacity-70">
              {t.form.contactHint}
            </p>
          </fieldset>
        ) : null}

        <label className="flex items-start gap-2 text-sm">
          <input
            type="checkbox"
            checked={notInvolved}
            disabled={busy}
            data-testid="lapse-not-involved"
            onChange={(e) => {
              setNotInvolved(e.target.checked);
              edited();
            }}
          />
          {t.form.notInvolved}
        </label>

        {problem !== null ? (
          <p role="alert" className="text-sm text-status-fail-fg" data-testid="lapse-form-problem">
            {problem}
          </p>
        ) : null}
        <button
          type="button"
          className="self-start rounded bg-black px-3 py-1 text-sm text-white disabled:opacity-50"
          data-testid="lapse-submit"
          disabled={busy || stale || pending !== null}
          onClick={submit}
        >
          {decide.isPending ? t.form.sending : t.form.submit}
        </button>
      </div>

      {pending !== null ? (
        <StepUpPanel
          key={holdKey(pending)}
          context={pending.owner === 'number' ? LAPSE_EXCEPTION_CONTACT_STEP_UP_CONTEXT : LAPSE_EXCEPTION_STEP_UP_CONTEXT}
          pending={pending}
          onDone={() => setPending(null)}
          onCancel={() => {
            generation.current += 1;
            setPending(null);
          }}
          testId="lapse-step-up"
        />
      ) : null}
    </div>
  );
}

// Story 6.22d (AC11, Task 8) — the fraud register page: every ban with its chain (step, who, when; the reasons in the ORIGIN Pariwar
// only — PQ6 A), the guilty findings awaiting a referral, and ONLY the step the server allows the viewer (`allowed_action`,
// `can_refer`) — the client re-implements no office or separation rule (DL4 is the server's).
//
//   · Refer (the Pariwar Admin, no step-up): `ban_id` and `step_id` are minted ONCE per form open, so a retry re-sends the same ids and
//     the server REPLAYS (⛔ a second ban).
//   · Impose / Decline (a Trustee Panel member) and Lift (the Super Admin) go through `StepUpPanel`: a 403 `auth.step_up_required` holds
//     the act, the admin verifies a code under the act's context constant (`@twt/contracts`, ⛔ a retyped literal), and the SAME act —
//     the same step id — is re-sent. An edit of the form, Cancel, or opening another form drops the hold (the panel's discipline).
//   · The Impose form asks for the reasons, both escalation parts (`TerminationGroundsFields`, escalation only: the impose request has
//     ⛔ evidence field, so evidence is not collected), its OWN immediate-termination reason, and the `-099` Q4.2 re-confirmation.
//
// The nav link is UNGATED inside a Pariwar context (the session carries national grants only); the GET's 403 is the gate and the page
// says "no access". Messages are found by role (`role="alert"` / `role="status"`, the 6.22 R2-11 precedent).

import {
  FRAUD_BAN_IMPOSE_STEP_UP_CONTEXT,
  FRAUD_BAN_REASONS_MAX_CHARS,
  FRAUD_BAN_LIFT_STEP_UP_CONTEXT,
  MODERATION_ESCALATION_MIN_CHARS,
  type FraudRegisterAwaitingReferral,
  type FraudBanStepResponse,
  type FraudRegisterBan,
  type FraudRegisterStep,
} from '@twt/contracts';
import { useNavigate, useParams } from '@tanstack/react-router';
import type { ReactElement } from 'react';
import { useEffect, useRef, useState } from 'react';

import { ApiError } from '../../api/client.js';
import { newUuid } from '../../api/new-uuid.js';
import { useFraudBanAct, useFraudRegister, useSession, type FraudBanAct } from '../../api/hooks.js';
import { TerminationGroundsFields, validateTerminationGrounds } from '../member-status/TerminationGroundsFields.js';
import { StepUpPanel, needsStepUp, type PendingWrite } from '../workplaces/StepUpPanel.js';
import { fraudRegisterEn as t } from './i18n-en.js';

type ActKind = FraudBanAct['kind'];
type BanActKind = Exclude<ActKind, 'refer'>;

/** The form that is open — its ids are minted when it OPENS and live as long as it does (a retry re-sends them). */
type OpenForm =
  | { kind: 'refer'; findingId: string; banId: string; stepId: string }
  | { kind: BanActKind; banId: string; stepId: string };

/** The code the permission hook's 403 carries — the account does not hold the act's key here. */
const DENIED_CODE = 'authz.forbidden';

/** The step-up context of a held act. ⛔ Refer has none. */
const stepUpContextOf = (kind: BanActKind): string =>
  kind === 'lift' ? FRAUD_BAN_LIFT_STEP_UP_CONTEXT : FRAUD_BAN_IMPOSE_STEP_UP_CONTEXT;

function when(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'medium', timeStyle: 'short' });
}

/** A refusal → a plain sentence. */
export function fraudBanErrorWords(err: unknown): string {
  if (err instanceof ApiError) {
    if (err.status === 403 && err.code === DENIED_CODE) return t.forbiddenAct;
    return t.errors[err.code] ?? t.genericError;
  }
  return t.genericError;
}

/** What the response says happened — ⛔ a fixed sentence (CR2-P9): a replay wrote nothing, and an impose lists memberships it may only have KEYED. */
function noticeOf(kind: ActKind, done: FraudBanStepResponse): string {
  if (done.replayed) return t.notice.replayed;
  if (kind !== 'impose') return t.notice[kind];
  const ended = done.memberships.filter((m) => m.ended).length;
  return t.notice.imposeCounts(ended, done.memberships.length);
}

export function FraudRegisterRoute(): ReactElement {
  const session = useSession();
  const navigate = useNavigate();
  const params = useParams({ strict: false }) as { pariwarId?: string };
  const pariwarId = params.pariwarId;

  useEffect(() => {
    if (session.isError) void navigate({ to: '/login' });
  }, [session.isError, navigate]);

  if (session.isLoading) return <p role="status">Checking your session…</p>;
  if (session.isError) return <p role="status">Redirecting to sign in…</p>;
  if (!pariwarId) return <p role="alert">Missing Pariwar in route — cannot load the fraud register.</p>;
  // `key`: a route-param change starts a FRESH page (the open form, its minted ids and any held act are per Pariwar).
  return <FraudRegisterPage key={pariwarId} pariwarId={pariwarId} />;
}

export function FraudRegisterPage({ pariwarId }: { pariwarId: string }): ReactElement {
  const register = useFraudRegister(pariwarId);
  const act = useFraudBanAct(pariwarId);
  const [open, setOpen] = useState<OpenForm | null>(null);
  const [reasons, setReasons] = useState('');
  const [inadequacy, setInadequacy] = useState('');
  const [proportionality, setProportionality] = useState('');
  const [immediateReason, setImmediateReason] = useState('');
  const [confirmImmediate, setConfirmImmediate] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [actError, setActError] = useState<string | null>(null);
  const [notice, setNotice] = useState('');
  const [pending, setPending] = useState<PendingWrite<BanActKind>>(null);
  const holdSeq = useRef(0);
  // Bumped by every gesture that changes what a held act would send or backs out of it: a 403 that lands AFTER such a gesture holds
  // nothing (the refused act wrote nothing, and a verify would re-send a body the admin has already changed).
  const editGeneration = useRef(0);
  const headingRef = useRef<HTMLHeadingElement>(null);
  // CR2-P13 — the button that opened the form (by test id), so Cancel returns focus to it; a form opening moves focus to its first field.
  const returnFocusTo = useRef<string | null>(null);

  const clearFields = (): void => {
    setReasons('');
    setInadequacy('');
    setProportionality('');
    setImmediateReason('');
    setConfirmImmediate(false);
    setProblem(null);
  };

  const dropHold = (): void => {
    editGeneration.current += 1;
    setPending(null);
  };

  /** An edit of the open form: its validation message goes, and so does any held act (it no longer matches what is shown). */
  const edited = (): void => {
    dropHold();
    setProblem(null);
  };

  // CR2-P10 — the Q4.2 sentence is derived from the register's `impose_context`; a refetch can change it under a box already ticked
  // against the old text. A changed context clears the tick (and drops a hold that would re-send it).
  const openImposeBanId = open?.kind === 'impose' ? open.banId : null;
  const imposeContextKey = JSON.stringify(
    openImposeBanId === null ? null : (register.data?.bans.find((b) => b.ban_id === openImposeBanId)?.impose_context ?? null),
  );
  const seenContextKey = useRef(imposeContextKey);
  useEffect(() => {
    if (seenContextKey.current === imposeContextKey) return;
    seenContextKey.current = imposeContextKey;
    if (openImposeBanId !== null) {
      setConfirmImmediate(false);
      dropHold();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `dropHold` only touches refs and a setter
  }, [imposeContextKey, openImposeBanId]);

  // ⭐ CR3-P1 — an act's refusal (`already_decided`, `already_referred`, …) refreshes the register, and the card may then no longer offer the
  // act: its form UNMOUNTS while `open` is still set, so the refusal (rendered in the form, and at the page level only when no form is open)
  // would show nowhere. A form whose target is no longer actionable is closed — the error stays, and the page-level line carries it.
  const openStillActionable = ((): boolean => {
    if (open === null || register.data === undefined) return true;
    if (open.kind === 'refer') return register.data.awaiting_referral.some((f) => f.finding_id === open.findingId && f.can_refer);
    const b = register.data.bans.find((x) => x.ban_id === open.banId);
    const offered = b?.allowed_action === 'impose_or_decline' ? ['impose', 'decline'] : b?.allowed_action === 'lift' ? ['lift'] : [];
    return offered.includes(open.kind);
  })();
  useEffect(() => {
    if (openStillActionable) return;
    dropHold();
    clearFields();
    returnFocusTo.current = null;
    setOpen(null);
    headingRef.current?.focus();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `dropHold` / `clearFields` only touch refs and setters
  }, [openStillActionable]);

  // CR2-P13 — a form opening takes focus; Cancel gives it back to the button that opened it.
  useEffect(() => {
    if (open !== null) {
      document.getElementById('fraud-register-reasons')?.focus();
    } else if (returnFocusTo.current !== null) {
      document.querySelector<HTMLElement>(`[data-testid="${returnFocusTo.current}"]`)?.focus();
      returnFocusTo.current = null;
    }
  }, [open]);

  const openForm = (next: { kind: 'refer'; findingId: string } | { kind: BanActKind; banId: string }): void => {
    returnFocusTo.current = next.kind === 'refer' ? `fraud-register-refer-open-${next.findingId}` : `fraud-register-${next.kind}-open-${next.banId}`;
    dropHold();
    clearFields();
    setActError(null);
    setNotice('');
    // ⭐ Minted ONCE, here — every send from this form (a retry after a failure, the re-send after a step-up) carries these ids.
    //    ⛔ `crypto.randomUUID()` directly: it is undefined outside a secure context (a LAN / staging `http://` host) — `newUuid()` (CR2-P2).
    setOpen(
      next.kind === 'refer'
        ? { kind: 'refer', findingId: next.findingId, banId: newUuid(), stepId: newUuid() }
        : { kind: next.kind, banId: next.banId, stepId: newUuid() },
    );
  };

  const closeForm = (): void => {
    dropHold();
    clearFields();
    setOpen(null);
  };

  const send = (v: FraudBanAct): void => {
    const generation = editGeneration.current;
    setActError(null);
    setNotice('');
    act.mutate(v, {
      onSuccess: (done: FraudBanStepResponse) => {
        setPending(null);
        clearFields();
        returnFocusTo.current = null; // success: the heading takes focus (the pressed button is gone)
        setOpen(null);
        setNotice(noticeOf(v.kind, done));
        headingRef.current?.focus();
      },
      onError: (err) => {
        if (needsStepUp(err) && v.kind !== 'refer') {
          if (generation !== editGeneration.current) return; // edited while in flight — hold nothing
          holdSeq.current += 1;
          const kind = v.kind;
          setPending({ owner: kind, target: v.banId, id: holdSeq.current, label: t.held[kind], retry: () => send(v) });
          return;
        }
        setPending(null);
        setActError(fraudBanErrorWords(err));
      },
    });
  };

  const submit = (): void => {
    if (open === null || act.isPending) return;
    if (reasons.trim() === '') {
      setProblem(t.form.problems.reasons);
      return;
    }
    if (reasons.trim().length > FRAUD_BAN_REASONS_MAX_CHARS) {
      setProblem(t.form.problems.tooLong(FRAUD_BAN_REASONS_MAX_CHARS));
      return;
    }
    if (open.kind === 'refer') {
      send({ kind: 'refer', findingId: open.findingId, body: { ban_id: open.banId, step_id: open.stepId, reasons: reasons.trim() } });
      return;
    }
    if (open.kind === 'impose') {
      const grounds = validateTerminationGrounds({ inadequacy, proportionality, evidenceRefs: [] });
      if (grounds !== null) {
        setProblem(grounds);
        return;
      }
      if (immediateReason.trim().length < MODERATION_ESCALATION_MIN_CHARS) {
        setProblem(t.form.problems.immediateReason(MODERATION_ESCALATION_MIN_CHARS));
        return;
      }
      if (immediateReason.trim().length > FRAUD_BAN_REASONS_MAX_CHARS) {
        setProblem(t.form.problems.tooLong(FRAUD_BAN_REASONS_MAX_CHARS));
        return;
      }
      if (!confirmImmediate) {
        setProblem(t.form.problems.confirmImmediate);
        return;
      }
      send({
        kind: 'impose',
        banId: open.banId,
        body: {
          step_id: open.stepId,
          reasons: reasons.trim(),
          escalation_inadequacy: inadequacy.trim(),
          escalation_proportionality: proportionality.trim(),
          immediate_termination_reason: immediateReason.trim(),
          confirm_immediate_termination: true,
        },
      });
      return;
    }
    send({ kind: open.kind, banId: open.banId, body: { step_id: open.stepId, reasons: reasons.trim() } });
  };

  const status = register.error instanceof ApiError ? register.error.status : null;
  if (register.isLoading) {
    return (
      <p role="status" data-testid="fraud-register-loading">
        {t.loading}
      </p>
    );
  }
  // Only a FIRST load that failed replaces the page — a failed refetch keeps what was shown.
  if (register.data === undefined) {
    return status === 403 ? (
      <p role="alert" data-testid="fraud-register-no-access">
        {t.noAccess}
      </p>
    ) : (
      <p role="alert" data-testid="fraud-register-load-error">
        {t.loadError}
      </p>
    );
  }

  const { bans, awaiting_referral: awaiting } = register.data;
  const busy = act.isPending;
  // CR2-P12 — no step is offered while the register is being re-read after an act: the cards on screen may be the stale ones.
  const refreshing = register.isFetching;

  const form = (target: string): ReactElement | null => {
    if (open === null) return null;
    const openTarget = open.kind === 'refer' ? open.findingId : open.banId;
    if (openTarget !== target) return null;
    // AC4 — the server's facts for the re-confirmation (present only where this viewer may impose).
    const imposeContext =
      open.kind === 'impose' ? register.data?.bans.find((b) => b.ban_id === open.banId)?.impose_context : undefined;
    // 6.22d-CR1-P5 — each affected Pariwar's OWN dwell: one number for all ⇒ the one sentence; different ⇒ one line per Pariwar.
    const waitingPeriods = imposeContext?.waiting_periods ?? [];
    const dwellValues = new Set(waitingPeriods.map((w) => w.dwell_days));
    const perPariwar = dwellValues.size > 1;
    const single = waitingPeriods[0]?.dwell_days ?? null;
    const confirmText = perPariwar
      ? t.form.confirmImmediatePerPariwar
      : imposeContext !== undefined && waitingPeriods.length === 0
        ? t.form.confirmImmediateNoneOpen
      : single !== null
        ? t.form.confirmImmediateWithDays(single)
        : t.form.confirmImmediate;
    const headingOf = { refer: t.form.referHeading, impose: t.form.imposeHeading, decline: t.form.declineHeading, lift: t.form.liftHeading };
    return (
      <div className="mt-2 flex flex-col gap-2 rounded border p-3" data-testid={`fraud-register-form-${open.kind}`}>
        <h3 className="text-sm font-semibold">{headingOf[open.kind]}</h3>
        <label className="text-xs font-medium" htmlFor="fraud-register-reasons">
          {t.form.reasonsLabel}
          <span aria-hidden> *</span>
        </label>
        <textarea
          id="fraud-register-reasons"
          data-testid="fraud-register-reasons-input"
          className="rounded border p-1 text-sm"
          aria-describedby="fraud-register-reasons-hint"
          value={reasons}
          disabled={busy}
          onChange={(e) => {
            setReasons(e.target.value);
            edited();
          }}
        />
        <p id="fraud-register-reasons-hint" className="text-xs opacity-70">
          {t.form.reasonsHint}
        </p>

        {open.kind === 'impose' && (
          <>
            {/* Escalation only: the impose request carries ⛔ evidence field, so the evidence part is not rendered (DL6 A). */}
            <TerminationGroundsFields
              idPrefix="fraud-impose"
              inadequacy={inadequacy}
              onInadequacyChange={setInadequacy}
              proportionality={proportionality}
              onProportionalityChange={setProportionality}
              disabled={busy}
              onEdit={edited}
            />
            <label className="text-xs font-medium" htmlFor="fraud-register-immediate-reason">
              {t.form.immediateReasonLabel}
              <span aria-hidden> *</span>
            </label>
            <textarea
              id="fraud-register-immediate-reason"
              data-testid="fraud-register-immediate-reason"
              className="rounded border p-1 text-sm"
                  value={immediateReason}
              disabled={busy}
              onChange={(e) => {
                setImmediateReason(e.target.value);
                edited();
              }}
            />
            {/* The `-099` Q4.2 re-confirmation — informed intent, ⛔ authority: the server decides whether the act stands. */}
            <label className="flex items-start gap-2 text-sm">
              <input
                type="checkbox"
                data-testid="fraud-register-confirm-immediate"
                checked={confirmImmediate}
                disabled={busy}
                onChange={(e) => {
                  setConfirmImmediate(e.target.checked);
                  edited();
                }}
              />
              <span data-testid="fraud-register-confirm-immediate-text">{confirmText}</span>
            </label>
            {perPariwar && (
              <ul className="list-disc pl-5 text-xs" data-testid="fraud-register-waiting-periods">
                {waitingPeriods.map((w) => (
                  <li key={w.pariwar_id}>
                    {t.form.waitingPeriodItem(w.is_origin ? t.form.thisPariwar : t.form.otherPariwar(w.pariwar_id), w.dwell_days)}
                  </li>
                ))}
              </ul>
            )}
            {imposeContext !== undefined && imposeContext.memberships_past_dwell.length > 0 && (
              <div className="text-xs" data-testid="fraud-register-past-dwell">
                <p>{t.form.pastDwellIntro}</p>
                <ul className="list-disc pl-5">
                  {imposeContext.memberships_past_dwell.map((m) => (
                    <li key={m.member_id}>{t.form.pastDwellItem(m.member_id, m.pariwar_id)}</li>
                  ))}
                </ul>
              </div>
            )}
          </>
        )}

        {problem !== null && (
          <p role="alert" className="text-xs text-status-fail-fg" data-testid="fraud-register-form-problem">
            {problem}
          </p>
        )}
        {/* CR2-P13 — an act's refusal sits WITH the form it refers to (the sighted keyboard user's eye is here), ⛔ at the top of a long page. */}
        {actError !== null && (
          <p role="alert" className="text-xs text-status-fail-fg" data-testid="fraud-register-act-error">
            {actError}
          </p>
        )}

        <div className="flex gap-2">
          <button
            type="button"
            className="rounded bg-black px-3 py-1 text-sm text-white disabled:opacity-50"
            data-testid="fraud-register-send"
            disabled={busy || pending !== null}
            onClick={submit}
          >
            {busy ? t.form.sending : t.form.send[open.kind]}
          </button>
          <button type="button" className="rounded border px-3 py-1 text-sm" data-testid="fraud-register-cancel" disabled={busy} onClick={closeForm}>
            {t.form.cancel}
          </button>
        </div>

        {pending !== null && (
          <StepUpPanel
            key={`${pending.owner}:${pending.target ?? ''}:${pending.id}`}
            context={stepUpContextOf(pending.owner)}
            pending={pending}
            onDone={() => setPending(null)}
            onCancel={dropHold}
            testId="fraud-register-step-up"
          />
        )}
      </div>
    );
  };

  const reasonsOf = (step: FraudRegisterStep): ReactElement | null => {
    if (step.reasons === undefined) return null;
    const text =
      step.reasons.state === 'readable'
        ? step.reasons.value
        : step.reasons.state === 'anonymized'
          ? t.reasonsErased
          : t.reasonsUnreadable;
    return (
      <p className="mt-1 whitespace-pre-wrap text-xs" data-testid={`fraud-register-reasons-${step.step_id}`}>
        <span className="font-medium">{t.reasonsLabel}: </span>
        {text}
      </p>
    );
  };

  /**
   * 6.22d-CR1-P2 — the member a row is about: a membership of THIS Pariwar links to the member page (`?member=` opens it there,
   * under that page's own permission and audit); another Pariwar's (the origin sees every membership its ban keyed) is named,
   * unlinked — ⛔ a cross-Pariwar link. Ids only: no member PII is on this wire (the contract's rule).
   */
  const memberRef = (memberId: string, memberPariwarId: string, testId: string): ReactElement =>
    memberPariwarId.toLowerCase() === pariwarId.toLowerCase() ? (
      <a
        className="underline"
        href={`/p/${encodeURIComponent(pariwarId)}/members?member=${encodeURIComponent(memberId)}`}
        data-testid={testId}
      >
        {t.member.here(memberId)}
      </a>
    ) : (
      <span data-testid={testId}>{t.member.elsewhere(memberId, memberPariwarId)}</span>
    );

  const awaitingRow = (f: FraudRegisterAwaitingReferral): ReactElement => (
    <li key={f.finding_id} className="rounded border p-3 text-sm" data-testid={`fraud-register-awaiting-${f.finding_id}`}>
      <p className="font-medium">{t.awaiting.status}</p>
      <p className="text-xs">
        {t.member.foundGuilty} {memberRef(f.subject_member_id, pariwarId, `fraud-register-awaiting-member-${f.finding_id}`)}
      </p>
      <p className="text-xs">{t.awaiting.found(when(f.found_at), f.finder_display)}</p>
      <p className="text-xs opacity-70">{t.awaiting.claim(f.claim_case_id)}</p>
      {f.can_refer && !(open?.kind === 'refer' && open.findingId === f.finding_id) && (
        <button
          type="button"
          className="mt-2 rounded border px-3 py-1 text-sm disabled:opacity-50"
          data-testid={`fraud-register-refer-open-${f.finding_id}`}
          disabled={busy || refreshing || register.isRefetchError}
          onClick={() => openForm({ kind: 'refer', findingId: f.finding_id })}
        >
          {t.awaiting.refer}
        </button>
      )}
      {f.can_refer && form(f.finding_id)}
    </li>
  );

  const banCard = (b: FraudRegisterBan): ReactElement => {
    const actions: readonly BanActKind[] =
      b.allowed_action === 'impose_or_decline' ? ['impose', 'decline'] : b.allowed_action === 'lift' ? ['lift'] : [];
    const openHere = open !== null && open.kind !== 'refer' && open.banId === b.ban_id && actions.includes(open.kind);
    return (
      <li key={b.ban_id} className="rounded border p-3 text-sm" data-testid={`fraud-register-ban-${b.ban_id}`}>
        <p className="font-medium" data-testid={`fraud-register-status-${b.ban_id}`}>
          {t.status[b.status]}
        </p>
        {b.appeal_allowed_awaiting_lift && (
          <p className="text-xs font-semibold" data-testid={`fraud-register-appeal-${b.ban_id}`}>
            {t.bans.appealAllowed}
          </p>
        )}
        {b.is_origin && b.subject_member_id !== null && (
          <p className="text-xs">
            {t.member.foundGuilty} {memberRef(b.subject_member_id, b.origin_pariwar_id, `fraud-register-subject-${b.ban_id}`)}
          </p>
        )}
        {b.is_origin && b.claim_case_id !== null && <p className="text-xs opacity-70">{t.bans.claim(b.claim_case_id)}</p>}
        {!b.is_origin && <p className="text-xs opacity-70">{t.bans.otherPariwar}</p>}
        {b.memberships.length > 0 && (
          <div className="text-xs" data-testid={`fraud-register-memberships-${b.ban_id}`}>
            <p>{t.member.ended}</p>
            <ul className="list-disc pl-5">
              {b.memberships.map((m) => (
                <li key={m.member_id}>{memberRef(m.member_id, m.pariwar_id, `fraud-register-membership-${b.ban_id}-${m.member_id}`)}</li>
              ))}
            </ul>
          </div>
        )}
        <ol className="mt-2 flex flex-col gap-1">
          {b.steps.map((s) => (
            <li key={s.step_id} className="rounded bg-black/5 p-2 text-xs" data-testid={`fraud-register-step-${s.step_id}`}>
              <span className="font-semibold">{t.step[s.step]}</span> {t.stepBy(s.actor_display, when(s.acted_at))}
              {/* PQ6 A — the reasons in the ORIGIN Pariwar only; elsewhere ⛔ a word of them, even if a field arrived. */}
              {b.is_origin ? reasonsOf(s) : null}
            </li>
          ))}
        </ol>
        {actions.length > 0 && !openHere && (
          <div className="mt-2 flex gap-2">
            {actions.map((k) => (
              <button
                key={k}
                type="button"
                className="rounded border px-3 py-1 text-sm disabled:opacity-50"
                data-testid={`fraud-register-${k}-open-${b.ban_id}`}
                disabled={busy || refreshing || register.isRefetchError}
                onClick={() => openForm({ kind: k, banId: b.ban_id })}
              >
                {t.bans[k]}
              </button>
            ))}
          </div>
        )}
        {openHere && form(b.ban_id)}
      </li>
    );
  };

  return (
    <main className="mx-auto flex max-w-4xl flex-col gap-4 p-4">
      <h1 ref={headingRef} tabIndex={-1} className="text-lg font-semibold">
        {t.heading}
      </h1>
      <p className="text-sm text-slate-600">{t.intro}</p>
      {/* Always mounted, so each outcome is announced. */}
      <p role="status" className="text-sm" data-testid="fraud-register-notice">
        {notice}
      </p>
      {actError !== null && open === null && (
        <p role="alert" className="text-sm text-status-fail-fg" data-testid="fraud-register-act-error">
          {actError}
        </p>
      )}
      {/* CR2-P12 — a re-read after an act that FAILED: what is shown may be stale, and its buttons are not offered meanwhile. */}
      {register.isRefetchError && (
        <p role="alert" className="text-sm text-status-fail-fg" data-testid="fraud-register-refresh-error">
          {t.refreshFailed}{' '}
          <button type="button" className="underline" data-testid="fraud-register-refresh-retry" onClick={() => void register.refetch()}>
            {t.retry}
          </button>
        </p>
      )}

      <section aria-labelledby="fraud-register-awaiting-heading">
        <h2 id="fraud-register-awaiting-heading" className="text-base font-semibold">
          {t.awaiting.heading}
        </h2>
        {awaiting.length === 0 ? (
          <p className="text-sm opacity-70" data-testid="fraud-register-awaiting-empty">
            {t.awaiting.empty}
          </p>
        ) : (
          <ul className="mt-2 flex flex-col gap-3">{awaiting.map(awaitingRow)}</ul>
        )}
      </section>

      <section aria-labelledby="fraud-register-bans-heading">
        <h2 id="fraud-register-bans-heading" className="text-base font-semibold">
          {t.bans.heading}
        </h2>
        {bans.length === 0 ? (
          <p className="text-sm opacity-70" data-testid="fraud-register-bans-empty">
            {t.bans.empty}
          </p>
        ) : (
          <ul className="mt-2 flex flex-col gap-3">{bans.map(banCard)}</ul>
        )}
      </section>
    </main>
  );
}

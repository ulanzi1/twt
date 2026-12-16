// Story 14.1 (AC9, DL10 (i)) — the disaster-window page: propose, confirm (a DIFFERENT account — the button is hidden from the
// proposer; the server refuses anyway), withdraw, end, and the history. Every write is behind `disaster.declare` + a fresh step-up;
// a 403 `auth.step_up_required` is the SIGNAL to elevate, then the SAME act is re-sent (the cycle-freeze page's pattern).
//
// Code review 2026-12-16 (14.1 chunk 3) — what this page now does that the first version did not:
//   · a REFUSED act refetches (the hook), and every control is disabled while the list refetches — a second click can no longer land
//     on a card the server already resolved;
//   · Confirm shows ONLY when the session AND the proposer are known and differ (an unresolved session is ⛔ "not the proposer");
//   · the step-up panel closes on any other error, is cleared when the code verifies, cannot double-send the act, says so when the
//     re-sent act still needs elevation, shows a failed "send code", can be cancelled, and is announced (a labelled group, focus);
//   · a STALE proposal no longer hides the propose form (the server closes it on the next propose — the copy says so);
//   · the start time is read as INDIA time (what every screen shows), ⛔ the browser's zone;
//   · the text limits are checked BEFORE the OTP round trip, in CODE POINTS (the server's unit), from the contract's constants;
//   · each outcome is announced in an always-mounted status line, and focus returns to the heading (the pressed button unmounts).
//
// ⭐ Story 14.1a (AC9; PQ4 B — `-595` item 5; `-598` DL2 "D-two", DL6 A, DL7 A, DL11 A):
//   · the propose form PICKS a live Trustee Panel decision (auto-picked when exactly one is available), or says plainly there is none
//     and who records one;
//   · the in-force card's one-click End is GONE: "Propose to end" (with a reason), then — for a DIFFERENT account — "Confirm the end"
//     and "Withdraw", with the pending end announced (ending takes two accounts; the window stays in force until the second);
//   · a decisions panel lists the Pariwar's recorded decisions, and — for the Trustee Panel's accounts, shown inside the Pariwar and
//     gated by the server's 403 (DL6 A's posture; the session carries national grants only) — the record form, Confirm (hidden from its
//     recorder), Withdraw and Revoke; a trustee (no `disaster.declare`) sees the decisions only;
//   · every new act goes through the SAME step-up round trip (one mutation, the same act re-sent).

import type { DisasterDecisionResponse, DisasterWindowResponse } from '@twt/contracts';
import {
  DISASTER_DECISION_FORM_PERIOD_LEAD_DAYS,
  DISASTER_DECISION_FORM_PERIOD_MONTHS_MAX,
  DISASTER_DECISION_FORM_REF_MAX,
  DISASTER_DECISION_FORM_REF_MIN,
  DISASTER_DECISION_FORM_REVOKE_REASON_MAX,
  DISASTER_DECISION_FORM_REVOKE_REASON_MIN,
  DISASTER_DECISION_FORM_SUMMARY_MAX,
  DISASTER_DECISION_FORM_SUMMARY_MIN,
  DISASTER_WINDOW_FORM_CAP_MAX,
  DISASTER_WINDOW_FORM_CAP_MIN,
  DISASTER_WINDOW_FORM_DURATION_MONTHS_MAX,
  DISASTER_WINDOW_FORM_DURATION_MONTHS_MIN,
  DISASTER_WINDOW_FORM_LABEL_MAX,
  DISASTER_WINDOW_FORM_LABEL_MIN,
  DISASTER_WINDOW_FORM_REASON_MAX,
  DISASTER_WINDOW_FORM_REASON_MIN,
  DISASTER_WINDOW_FORM_START_BACKDATE_MINUTES,
  DISASTER_WINDOW_FORM_START_LEAD_DAYS,
  DISASTER_WINDOW_HISTORY_MAX,
} from '@twt/contracts';
import type { ReactElement } from 'react';
import { useEffect, useRef, useState } from 'react';

import { ApiError } from '../../api/client.js';
import {
  useDisasterDecisions,
  useDisasterWindowAct,
  useDisasterWindows,
  useRequestStepUp,
  useSession,
  useVerifyStepUp,
} from '../../api/hooks.js';
import { disasterWindowEn as t } from './i18n-en.js';

/** Must match the server's `requireStepUp` context. */
export const DISASTER_WINDOW_STEP_UP_CONTEXT = 'disaster_window_declare';

type Act = Parameters<ReturnType<typeof useDisasterWindowAct>['mutate']>[0];

const STEP_UP_CODE = 'auth.step_up_required';
/** The code the permission hook's 403 carries (`AUTHORIZATION_DENIED_CODE`) — the ONLY 403 that means "this account does not hold the act's key". */
const DENIED_CODE = 'authz.forbidden';
const isStepUp = (err: unknown): boolean => err instanceof ApiError && err.code === STEP_UP_CODE;

const DECISION_ACTS = new Set(['record_decision', 'confirm_decision', 'withdraw_decision', 'revoke_decision']);

function errorWords(error: unknown, act?: Act | null): string | undefined {
  if (!error) return undefined;
  if (error instanceof ApiError) {
    // The permission hook's 403 on a WRITE (⛔ the step-up signal, ⛔ any other 403 — a bad origin is not a role problem): the account does
    // not hold this act's key here — say whose act it is (DL6 A: the controls are shown inside the Pariwar; the server's 403 is the gate).
    if (error.status === 403 && error.code === DENIED_CODE && act) return DECISION_ACTS.has(act.kind) ? t.panelOnly : t.carriersOnly;
    return t.errors[error.code] ?? error.message;
  }
  return error instanceof Error ? error.message : undefined;
}

const is403 = (err: unknown): boolean => err instanceof ApiError && err.status === 403;

function when(iso: string): string {
  return new Date(iso).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'medium', timeStyle: 'short' });
}

/** Text length in CODE POINTS — what the server (and Postgres `char_length`) count; ⛔ `String.length` (UTF-16 units). */
export function codePoints(s: string): number {
  return Array.from(s.trim()).length;
}

/**
 * A `datetime-local` value ("2026-12-20T09:30") is a wall-clock time with NO zone. Every screen of this page shows INDIA time, so it
 * is read as India time (+05:30, no DST) — ⛔ `new Date(value)`, which uses the browser's zone. `null` for an unreadable value.
 */
export function indiaLocalToIso(value: string): string | null {
  const m = /^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})(?::(\d{2}))?$/.exec(value);
  if (!m) return null;
  const d = new Date(`${m[1]}T${m[2]}:${m[3] ?? '00'}+05:30`);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

const EMPTY_FORM = { label: '', cap: '', months: '3', startsAt: '', reason: '', decisionId: '' };

/** The first problem with the propose form, or null — checked BEFORE the step-up round trip (the server checks again). */
export function proposeProblem(
  f: typeof EMPTY_FORM,
  now: number = Date.now(),
  /** The decision the window would rest on, when known — its cap and its end bound the window (else the server refuses AFTER the OTP). */
  decision?: Pick<DisasterDecisionResponse, 'max_monthly_claim_cap' | 'valid_until'>,
): string | null {
  const label = codePoints(f.label);
  if (label < DISASTER_WINDOW_FORM_LABEL_MIN || label > DISASTER_WINDOW_FORM_LABEL_MAX) return t.problems.label;
  const cap = Number(f.cap);
  if (f.cap.trim() === '' || !Number.isInteger(cap) || cap < DISASTER_WINDOW_FORM_CAP_MIN || cap > DISASTER_WINDOW_FORM_CAP_MAX) return t.problems.cap;
  const months = Number(f.months);
  if (
    f.months.trim() === '' ||
    !Number.isInteger(months) ||
    months < DISASTER_WINDOW_FORM_DURATION_MONTHS_MIN ||
    months > DISASTER_WINDOW_FORM_DURATION_MONTHS_MAX
  ) {
    return t.problems.months;
  }
  if (f.startsAt !== '') {
    const iso = indiaLocalToIso(f.startsAt);
    if (iso === null) return t.problems.startsAt;
    // The server's start window (the contract constants, held equal to the domain's by the API lockstep test): a start left over from
    // a form that sat open past the backdate tolerance would spend an OTP and THEN be refused.
    const at = Date.parse(iso);
    if (at < now - DISASTER_WINDOW_FORM_START_BACKDATE_MINUTES * 60_000) return t.problems.startsPast;
    if (at > now + DISASTER_WINDOW_FORM_START_LEAD_DAYS * 86_400_000) return t.problems.startsFar;
  }
  const reason = codePoints(f.reason);
  if (reason < DISASTER_WINDOW_FORM_REASON_MIN || reason > DISASTER_WINDOW_FORM_REASON_MAX) return t.problems.reason;
  if (f.decisionId === '') return t.problems.decision;
  if (decision !== undefined) {
    if (cap > decision.max_monthly_claim_cap) return t.problems.capOverDecision(decision.max_monthly_claim_cap);
    const startIso = f.startsAt === '' ? null : indiaLocalToIso(f.startsAt);
    const start = startIso === null ? now : Date.parse(startIso);
    if (addIstMonths(start, months) > Date.parse(decision.valid_until)) return t.problems.outlastsDecision;
  }
  return null;
}

/**
 * `ms` + `n` calendar months in INDIA time, the day clamped to the month's last (what Postgres `timestamp + interval 'n months'` does —
 * the server's `decisionMaxValidUntilSql`). Used only for the form's pre-check; the server decides.
 */
export function addIstMonths(ms: number, n: number): number {
  const IST = 5.5 * 3_600_000;
  const d = new Date(ms + IST);
  const y = d.getUTCFullYear();
  const m = d.getUTCMonth() + n;
  const last = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  return Date.UTC(y, m, Math.min(d.getUTCDate(), last), d.getUTCHours(), d.getUTCMinutes(), d.getUTCSeconds(), d.getUTCMilliseconds()) - IST;
}

const EMPTY_RECORD = { ref: '', cap: '', from: '', until: '', summary: '' };

/** The first problem with the record-a-decision form, or null — checked BEFORE the step-up round trip (the server checks again). */
export function recordProblem(f: typeof EMPTY_RECORD, now: number = Date.now()): string | null {
  const ref = codePoints(f.ref);
  if (ref < DISASTER_DECISION_FORM_REF_MIN || ref > DISASTER_DECISION_FORM_REF_MAX) return t.problems.ref;
  const cap = Number(f.cap);
  if (f.cap.trim() === '' || !Number.isInteger(cap) || cap < DISASTER_WINDOW_FORM_CAP_MIN || cap > DISASTER_WINDOW_FORM_CAP_MAX) return t.problems.decisionCap;
  const from = indiaLocalToIso(f.from);
  if (from === null) return t.problems.from;
  const until = indiaLocalToIso(f.until);
  if (until === null || Date.parse(until) <= Date.parse(from)) return t.problems.until;
  // What the server refuses on the dates (`validateDisasterDecision`): an instant before 1970, and an end that is already past.
  if (Date.parse(from) < 0 || Date.parse(until) < 0) return t.problems.dates1970;
  if (Date.parse(until) <= now) return t.problems.untilPast;
  const max = addIstMonths(Date.parse(from) + DISASTER_DECISION_FORM_PERIOD_LEAD_DAYS * 86_400_000, DISASTER_DECISION_FORM_PERIOD_MONTHS_MAX);
  if (Date.parse(until) > max) return t.problems.untilFar;
  const summary = codePoints(f.summary);
  if (summary < DISASTER_DECISION_FORM_SUMMARY_MIN || summary > DISASTER_DECISION_FORM_SUMMARY_MAX) return t.problems.summary;
  return null;
}

function reasonOk(s: string, min: number, max: number): boolean {
  const n = codePoints(s);
  return n >= min && n <= max;
}

export function DisasterWindowPage({ pariwarId }: { pariwarId: string }): ReactElement {
  const session = useSession();
  const windows = useDisasterWindows(pariwarId);
  const decisions = useDisasterDecisions(pariwarId);
  const act = useDisasterWindowAct(pariwarId);
  const requestStepUp = useRequestStepUp();
  const verifyStepUp = useVerifyStepUp();
  const [lastAct, setLastAct] = useState<Act | null>(null);
  const [stepUpRequired, setStepUpRequired] = useState(false);
  const [stepUpAgain, setStepUpAgain] = useState(false);
  const [otp, setOtp] = useState('');
  const [form, setForm] = useState(EMPTY_FORM);
  const [endReason, setEndReason] = useState('');
  const [record, setRecord] = useState(EMPTY_RECORD);
  const [revokeReasons, setRevokeReasons] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState('');
  const justVerified = useRef(false);
  // Set by Cancel: a verify that resolves AFTER a cancel must not re-send the act (Cancel is also disabled while verifying — belt and braces).
  const cancelled = useRef(false);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const stepUpRef = useRef<HTMLDivElement>(null);

  // The panel is announced: when it appears, focus moves into it (a screen-reader user who pressed Propose is told).
  useEffect(() => {
    if (stepUpRequired) stepUpRef.current?.focus();
  }, [stepUpRequired]);

  const busy = act.isPending || windows.isFetching || decisions.isFetching;

  const run = (v: Act): void => {
    cancelled.current = false;
    setLastAct(v);
    setNotice('');
    act.mutate(v, {
      onSuccess: () => {
        justVerified.current = false;
        setStepUpRequired(false);
        setStepUpAgain(false);
        setOtp('');
        requestStepUp.reset();
        setNotice(t.notice[v.kind] ?? '');
        if (v.kind === 'propose') setForm(EMPTY_FORM);
        if (v.kind === 'propose_end') setEndReason('');
        if (v.kind === 'record_decision') setRecord(EMPTY_RECORD);
        if (v.kind === 'revoke_decision') setRevokeReasons((r) => ({ ...r, [v.decisionId]: '' }));
        headingRef.current?.focus(); // the pressed button is gone — keep focus on the page, ⛔ on <body>
      },
      onError: (err) => {
        if (isStepUp(err)) {
          // Elevated a moment ago and STILL asked to elevate: say so (the panel would otherwise loop with no words).
          setStepUpAgain(justVerified.current);
          justVerified.current = false;
          setStepUpRequired(true);
        } else {
          justVerified.current = false;
          setStepUpRequired(false); // another refusal: the stale "needs verification" prompt must not sit beside it
          setStepUpAgain(false);
        }
      },
    });
  };

  const verify = (): void => {
    const code = otp.trim();
    // ⛔ `busy` here: a focus-triggered background REFETCH of the list sets `windows.isFetching`, and Enter in the OTP field would be
    // silently ignored. Only an act or a verify already in flight blocks it.
    if (code === '' || lastAct === null || act.isPending || verifyStepUp.isPending) return;
    verifyStepUp.mutate(code, {
      onSuccess: () => {
        if (cancelled.current) return; // cancelled while the code was being checked — send nothing
        // The code is SPENT: clear it and close the panel before the act is re-sent (a second click cannot re-send it).
        setOtp('');
        setStepUpRequired(false);
        requestStepUp.reset();
        justVerified.current = true;
        headingRef.current?.focus(); // the panel's button had focus and is gone
        run(lastAct);
      },
    });
  };

  const cancelStepUp = (): void => {
    if (verifyStepUp.isPending) return;
    cancelled.current = true;
    headingRef.current?.focus();
    setStepUpRequired(false);
    setStepUpAgain(false);
    setOtp('');
    setLastAct(null);
    requestStepUp.reset();
    verifyStepUp.reset();
  };

  if (windows.isLoading || decisions.isLoading) return <p role="status">Loading…</p>;
  // Only a FIRST load that failed replaces the page — a failed REFETCH keeps the data (and the success state, the panel, the error).
  // Story 14.1a: a trustee holds no `disaster.declare` (the windows read is a 403) but reads the decisions — the page then shows the
  // decisions only; ⛔ "no access" unless BOTH reads are refused.
  const windowsForbidden = windows.isError && windows.data === undefined && is403(windows.error);
  const decisionsFailed = decisions.isError && decisions.data === undefined;
  const decisionsForbidden = decisionsFailed && is403(decisions.error);
  // "No access" ONLY when BOTH reads are refused (403); a read that FAILED (5xx, network) is a load error, ⛔ a statement about access.
  if (windowsForbidden && decisionsForbidden) return <p role="alert">{t.noAccess}</p>;
  if (windows.isError && windows.data === undefined && (!windowsForbidden || decisionsFailed)) return <p role="alert">{t.loadError}</p>;
  const showWindows = !windowsForbidden;
  const items = windows.data?.items ?? [];
  const decisionItems = decisions.data?.items ?? [];
  const myId = session.data?.userId?.toLowerCase();
  const available = (decisions.data?.available_decision_ids ?? [])
    .map((id) => decisionItems.find((d) => d.decision_id === id))
    .filter((d): d is DisasterDecisionResponse => d !== undefined);
  // The decisions THIS account may put a window on: not one it recorded or confirmed (the server's N3 — `recorder_cannot_sign` — would
  // refuse it AFTER the OTP). An unresolved session leaves them all in (the server is the backstop).
  const signable = available.filter(
    (d) => myId === undefined || (d.recorded_by_actor_id.toLowerCase() !== myId && d.confirmed_by_actor_id?.toLowerCase() !== myId),
  );
  // Exactly one decision a window can rest on ⇒ it is the one (the form says which); several ⇒ the admin picks. A picked decision that is
  // no longer offered (revoked, taken by another window, past its dates) is ⛔ sent: the form falls back as if nothing were picked.
  const pickedDecision = signable.some((d) => d.decision_id === form.decisionId)
    ? form.decisionId
    : signable.length === 1
      ? signable[0]!.decision_id
      : '';
  const pickedRow = signable.find((d) => d.decision_id === pickedDecision);
  const pending = items.find((w) => w.status === 'pending');
  const stale = items.find((w) => w.status === 'stale');
  const inForce = items.filter((w) => w.status === 'active' || w.status === 'scheduled');
  const showActError = act.isError && !isStepUp(act.error);
  const recordIssue = recordProblem(record);
  // The message shows as soon as ANY field is touched (a dates-only slip disables Record — in silence — otherwise).
  const showRecordIssue = recordIssue !== null && Object.values(record).some((v) => v !== '');

  const proposerOf = (w: DisasterWindowResponse): string | undefined => w.signatures.find((s) => s.role === 'proposer')?.signer_actor_id.toLowerCase();
  const proposerName = (w: DisasterWindowResponse): string => w.signatures.find((s) => s.role === 'proposer')?.signer_display ?? '—';

  const problem = proposeProblem({ ...form, decisionId: pickedDecision }, Date.now(), pickedRow);
  const showProblem = problem !== null && (form.label !== '' || form.cap !== '' || form.reason !== '' || form.startsAt !== '');
  const endOk = reasonOk(endReason, DISASTER_WINDOW_FORM_REASON_MIN, DISASTER_WINDOW_FORM_REASON_MAX);

  const card = (w: DisasterWindowResponse, kind: 'pending' | 'stale'): ReactElement => {
    const proposer = proposerOf(w);
    // Confirm is offered ONLY when we KNOW who is signed in AND who proposed, and they differ — an unresolved session or a card with
    // no proposer signature is ⛔ "somebody else" (the server's same_signer 409 is the backstop, ⛔ the only guard).
    const restsOnMine =
      myId !== undefined &&
      decisionItems.some((d) => d.decision_id === w.decision_id && (d.recorded_by_actor_id.toLowerCase() === myId || d.confirmed_by_actor_id?.toLowerCase() === myId));
    const canConfirm = kind === 'pending' && myId !== undefined && proposer !== undefined && proposer !== myId && !restsOnMine;
    const isOwn = kind === 'pending' && myId !== undefined && proposer !== undefined && proposer === myId;
    return (
      <section aria-label={t.pending.heading} className="rounded border p-4" data-testid={kind === 'pending' ? 'disaster-window-pending' : 'disaster-window-stale'}>
        <h2 className="text-sm font-semibold">
          {t.pending.heading}: {w.disaster_label}
        </h2>
        <p className="text-sm">
          {t.active.cap} {w.monthly_claim_cap} {t.active.perMonth} · {w.expected_duration_months} month(s) · {t.pending.proposedBy} {proposerName(w)}
        </p>
        {kind === 'stale' ? (
          <p className="text-sm">{t.pending.stale}</p>
        ) : isOwn ? (
          <p className="text-sm" data-testid="disaster-window-own-proposal">
            {t.pending.ownProposal}
          </p>
        ) : canConfirm ? (
          <button
            type="button"
            className="mt-2 rounded bg-black px-3 py-1 text-sm text-white disabled:opacity-50"
            disabled={busy}
            onClick={() => run({ kind: 'confirm', windowId: w.window_id })}
            data-testid="disaster-window-confirm"
          >
            {t.pending.confirm}
          </button>
        ) : kind === 'pending' && restsOnMine && proposer !== myId ? (
          <p className="text-sm" data-testid="disaster-window-rests-on-mine">
            {t.pending.restsOnMine}
          </p>
        ) : (
          <p className="text-sm opacity-70" data-testid="disaster-window-identity-unknown">
            {t.pending.identityUnknown}
          </p>
        )}
        <button
          type="button"
          className="ml-2 mt-2 rounded border px-3 py-1 text-sm disabled:opacity-50"
          disabled={busy}
          onClick={() => run({ kind: 'withdraw', windowId: w.window_id })}
          data-testid="disaster-window-withdraw"
        >
          {t.pending.withdraw}
        </button>
      </section>
    );
  };

  /** Story 14.1a — the pending END of an in-force window: who proposed it and why; Confirm for a DIFFERENT account; Withdraw. */
  const endCard = (w: DisasterWindowResponse, p: NonNullable<DisasterWindowResponse['end_proposal']>): ReactElement => {
    const own = myId !== undefined && p.proposed_by_actor_id.toLowerCase() === myId;
    const canConfirm = p.status === 'open' && myId !== undefined && !own;
    return (
      <div className="mt-2 flex flex-col gap-1" data-testid="disaster-window-end-pending">
        <p className="text-sm">{p.status === 'stale' ? t.active.endStale : t.active.endProposedBy(p.proposed_by_display, p.reason)}</p>
        {p.status === 'open' && own && (
          <p className="text-sm" data-testid="disaster-window-own-end-proposal">
            {t.active.ownEndProposal}
          </p>
        )}
        <div className="flex gap-2">
          {canConfirm && (
            <button
              type="button"
              className="rounded bg-black px-3 py-1 text-sm text-white disabled:opacity-50"
              disabled={busy}
              onClick={() => run({ kind: 'confirm_end', proposalId: p.proposal_id })}
              data-testid="disaster-window-confirm-end"
            >
              {t.active.confirmEnd}
            </button>
          )}
          <button
            type="button"
            className="rounded border px-3 py-1 text-sm disabled:opacity-50"
            disabled={busy}
            onClick={() => run({ kind: 'withdraw_end', proposalId: p.proposal_id })}
            data-testid="disaster-window-withdraw-end"
          >
            {t.active.withdrawEnd}
          </button>
        </div>
      </div>
    );
  };

  /** The propose-to-end form of an in-force window (ending takes two accounts: this is the FIRST). */
  const endForm = (w: DisasterWindowResponse): ReactElement => (
    <div key={w.window_id} className="mt-2 flex flex-col gap-1">
      <p className="text-xs opacity-70">{t.active.endHint}</p>
      <div className="flex items-end gap-2">
        <label className="flex flex-col text-xs">
          <span className="opacity-70">{t.active.endReason}</span>
          <input
            className="rounded border px-2 py-1 text-sm"
            value={endReason}
            onChange={(e) => setEndReason(e.target.value)}
            data-testid="disaster-window-end-reason"
          />
        </label>
        <button
          type="button"
          className="rounded border px-3 py-1 text-sm disabled:opacity-50"
          disabled={busy || !endOk}
          onClick={() => run({ kind: 'propose_end', windowId: w.window_id, reason: endReason.trim() })}
          data-testid="disaster-window-propose-end"
        >
          {t.active.proposeEnd}
        </button>
        {endReason.trim() !== '' && !endOk && <span className="text-xs opacity-70">{t.problems.endReason}</span>}
      </div>
    </div>
  );

  /** Story 14.1a — the Pariwar's recorded Trustee Panel decisions; the Panel's own controls (the server's 403 is the gate — DL6 A). */
  const decisionsPanel = (): ReactElement => (
    <section aria-label={t.decisions.heading} className="rounded border p-4" data-testid="disaster-decisions">
      <h2 className="mb-1 text-sm font-semibold">{t.decisions.heading}</h2>
      <p className="mb-2 text-xs opacity-70">{t.decisions.intro}</p>
      {decisions.isError && decisions.data === undefined ? (
        <p role="alert" className="text-sm">
          {decisionsForbidden ? t.noAccess : t.decisions.loadError}
        </p>
      ) : decisionItems.length === 0 ? (
        <p className="text-sm opacity-60">{t.decisions.empty}</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {decisionItems.map((d) => {
            const own = myId !== undefined && d.recorded_by_actor_id.toLowerCase() === myId;
            const reason = revokeReasons[d.decision_id] ?? '';
            const revokeOk = reasonOk(reason, DISASTER_DECISION_FORM_REVOKE_REASON_MIN, DISASTER_DECISION_FORM_REVOKE_REASON_MAX);
            return (
              <li key={d.decision_id} className="text-sm" data-testid="disaster-decision-row">
                <p>{t.decisions.line(d.decision_ref, t.decisions.status[d.status] ?? d.status, d.max_monthly_claim_cap, when(d.valid_from), when(d.valid_until))}</p>
                <p className="text-xs opacity-70">
                  {t.decisions.recordedBy} {d.recorded_by_display}
                  {d.confirmed_by_display !== null ? ` · ${t.decisions.confirmedBy} ${d.confirmed_by_display}` : ''} — {d.summary}
                </p>
                {d.status === 'pending' && (
                  <div className="mt-1 flex gap-2">
                    {own ? (
                      <p className="text-xs" data-testid="disaster-decision-own">
                        {t.decisions.ownDecision}
                      </p>
                    ) : myId !== undefined ? (
                      <button
                        type="button"
                        className="rounded bg-black px-3 py-1 text-xs text-white disabled:opacity-50"
                        disabled={busy}
                        onClick={() => run({ kind: 'confirm_decision', decisionId: d.decision_id })}
                        aria-label={`${t.decisions.confirm}: ${d.decision_ref}`}
                        data-testid="disaster-decision-confirm"
                      >
                        {t.decisions.confirm}
                      </button>
                    ) : null}
                    <button
                      type="button"
                      className="rounded border px-3 py-1 text-xs disabled:opacity-50"
                      disabled={busy}
                      onClick={() => run({ kind: 'withdraw_decision', decisionId: d.decision_id })}
                      aria-label={`${t.decisions.withdraw}: ${d.decision_ref}`}
                      data-testid="disaster-decision-withdraw"
                    >
                      {t.decisions.withdraw}
                    </button>
                  </div>
                )}
                {/* A stale decision still OPEN may be withdrawn; one the next record already closed (`withdrawn_at` set) also reads `stale` — and the server refuses it (`not_pending`). */}
                {d.status === 'stale' && d.withdrawn_at === null && (
                  <button
                    type="button"
                    className="mt-1 rounded border px-3 py-1 text-xs disabled:opacity-50"
                    disabled={busy}
                    onClick={() => run({ kind: 'withdraw_decision', decisionId: d.decision_id })}
                    aria-label={`${t.decisions.withdraw}: ${d.decision_ref}`}
                    data-testid="disaster-decision-withdraw"
                  >
                    {t.decisions.withdraw}
                  </button>
                )}
                {(d.status === 'live' || d.status === 'scheduled') && (
                  <div className="mt-1 flex flex-col gap-1">
                    <p className="text-xs opacity-70">{t.decisions.revokeHint}</p>
                    <div className="flex items-end gap-2">
                      <label className="flex flex-col text-xs">
                        <span className="opacity-70">{t.decisions.revokeReason}</span>
                        <input
                          className="rounded border px-2 py-1 text-sm"
                          value={reason}
                          onChange={(e) => setRevokeReasons((r) => ({ ...r, [d.decision_id]: e.target.value }))}
                          aria-label={`${t.decisions.revokeReason}: ${d.decision_ref}`}
                          data-testid="disaster-decision-revoke-reason"
                        />
                      </label>
                      <button
                        type="button"
                        className="rounded border px-3 py-1 text-xs disabled:opacity-50"
                        disabled={busy || !revokeOk}
                        onClick={() => run({ kind: 'revoke_decision', decisionId: d.decision_id, reason: reason.trim() })}
                        aria-label={`${t.decisions.revoke}: ${d.decision_ref}`}
                        data-testid="disaster-decision-revoke"
                      >
                        {t.decisions.revoke}
                      </button>
                      {reason.trim() !== '' && !revokeOk && <span className="text-xs opacity-70">{t.problems.revokeReason}</span>}
                    </div>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
      <form
        aria-label={t.record.heading}
        className="mt-3 flex flex-col gap-2 border-t pt-3"
        onSubmit={(e) => {
          e.preventDefault();
          if (recordIssue !== null || busy) return;
          run({
            kind: 'record_decision',
            body: {
              decision_ref: record.ref.trim(),
              max_monthly_claim_cap: Number(record.cap),
              valid_from: indiaLocalToIso(record.from)!,
              valid_until: indiaLocalToIso(record.until)!,
              summary: record.summary.trim(),
            },
          });
        }}
      >
        <h3 className="text-sm font-semibold">{t.record.heading}</h3>
        <label className="flex flex-col text-xs">
          <span className="opacity-70">{t.record.ref}</span>
          <input className="rounded border px-2 py-1 text-sm" value={record.ref} onChange={(e) => setRecord({ ...record, ref: e.target.value })} data-testid="disaster-decision-ref" />
        </label>
        <label className="flex flex-col text-xs">
          <span className="opacity-70">{t.record.cap}</span>
          <input
            type="number"
            min={DISASTER_WINDOW_FORM_CAP_MIN}
            max={DISASTER_WINDOW_FORM_CAP_MAX}
            className="rounded border px-2 py-1 text-sm"
            value={record.cap}
            onChange={(e) => setRecord({ ...record, cap: e.target.value })}
            data-testid="disaster-decision-cap"
          />
        </label>
        <label className="flex flex-col text-xs">
          <span className="opacity-70">{t.record.from}</span>
          <input type="datetime-local" className="rounded border px-2 py-1 text-sm" value={record.from} onChange={(e) => setRecord({ ...record, from: e.target.value })} data-testid="disaster-decision-from" />
        </label>
        <label className="flex flex-col text-xs">
          <span className="opacity-70">{t.record.until}</span>
          <input type="datetime-local" className="rounded border px-2 py-1 text-sm" value={record.until} onChange={(e) => setRecord({ ...record, until: e.target.value })} data-testid="disaster-decision-until" />
        </label>
        <label className="flex flex-col text-xs">
          <span className="opacity-70">{t.record.summary}</span>
          <textarea className="rounded border px-2 py-1 text-sm" value={record.summary} onChange={(e) => setRecord({ ...record, summary: e.target.value })} data-testid="disaster-decision-summary" />
        </label>
        {showRecordIssue && (
          <p id="disaster-decision-problem" className="text-xs opacity-70" data-testid="disaster-decision-problem">
            {recordIssue}
          </p>
        )}
        <button
          type="submit"
          className="w-fit rounded bg-black px-3 py-1 text-sm text-white disabled:opacity-50"
          disabled={busy || recordIssue !== null}
          aria-describedby={showRecordIssue ? 'disaster-decision-problem' : undefined}
          data-testid="disaster-decision-record"
        >
          {t.record.submit}
        </button>
      </form>
    </section>
  );

  return (
    <div className="flex flex-col gap-6">
      <header>
        <h1 ref={headingRef} tabIndex={-1} className="text-lg font-semibold">
          {t.title}
        </h1>
        <p className="text-sm opacity-70">{t.intro}</p>
        <p className="mt-1 text-xs opacity-60">{t.interim}</p>
      </header>

      {/* Always mounted, so an outcome is ANNOUNCED (a live region inserted together with its words is usually skipped). */}
      <p role="status" aria-live="polite" className="text-sm" data-testid="disaster-window-notice">
        {notice}
      </p>

      {showWindows && inForce.map((w) => (
        <section key={w.window_id} aria-label={t.active.heading} className="rounded border p-4" data-testid="disaster-window-active">
          <h2 className="text-sm font-semibold">
            {w.status === 'scheduled' ? t.active.headingScheduled : t.active.heading}: {w.disaster_label}
          </h2>
          <p className="text-sm">
            {t.active.cap} {w.monthly_claim_cap} {t.active.perMonth}. {t.active.until} {when(w.expires_at)}.
          </p>
          {w.status === 'scheduled' && (
            <p className="text-sm">
              {t.active.scheduled} {when(w.effective_from)}.
            </p>
          )}
          {w.ended_at !== null ? (
            <p className="text-sm">
              {t.active.endsAtBy[w.end_reason ?? 'ended_early'] ?? t.active.endsAt} {when(w.ended_at)}.
            </p>
          ) : w.end_proposal !== null && w.end_proposal.status !== 'confirmed' ? (
            <>
              {endCard(w, w.end_proposal)}
              {/* A STALE proposal can no longer be confirmed: the copy says "or propose the end again", so the form stays (the server's next propose closes it). */}
              {w.end_proposal.status === 'stale' && endForm(w)}
            </>
          ) : (
            endForm(w)
          )}
        </section>
      ))}

      {showWindows && pending && card(pending, 'pending')}
      {showWindows && !pending && stale && card(stale, 'stale')}

      {showWindows && !pending && (
        <section aria-label={t.propose.heading} className="rounded border p-4">
          <h2 className="mb-2 text-sm font-semibold">{t.propose.heading}</h2>
          <form
            className="flex flex-col gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              if (problem !== null || busy) return;
              const startsAt = form.startsAt === '' ? null : indiaLocalToIso(form.startsAt);
              run({
                kind: 'propose',
                body: {
                  disaster_label: form.label.trim(),
                  expected_duration_months: Number(form.months),
                  monthly_claim_cap: Number(form.cap),
                  reason: form.reason.trim(),
                  ...(startsAt ? { effective_from: startsAt } : {}),
                  decision_id: pickedDecision,
                },
              });
            }}
          >
            {decisionsFailed ? (
              // A decisions read that FAILED is ⛔ "none in force" — say it could not be read.
              <p role="alert" className="text-sm" data-testid="disaster-window-decisions-error">
                {t.decisions.loadError}
              </p>
            ) : available.length === 0 ? (
              <p className="text-sm" data-testid="disaster-window-no-decision">
                {t.propose.noDecision}
              </p>
            ) : signable.length === 0 ? (
              <p className="text-sm" data-testid="disaster-window-own-decisions-only">
                {t.propose.ownDecisionsOnly}
              </p>
            ) : (
              <label className="flex flex-col text-xs">
                <span className="opacity-70">{t.propose.decision}</span>
                <select
                  className="rounded border px-2 py-1 text-sm"
                  value={pickedDecision}
                  onChange={(e) => setForm({ ...form, decisionId: e.target.value })}
                  data-testid="disaster-window-decision"
                >
                  {signable.length > 1 && <option value="">—</option>}
                  {signable.map((d) => (
                    <option key={d.decision_id} value={d.decision_id}>
                      {t.propose.decisionOption(d.decision_ref, d.max_monthly_claim_cap, when(d.valid_until))}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <label className="flex flex-col text-xs">
              <span className="opacity-70">{t.propose.label}</span>
              <input className="rounded border px-2 py-1 text-sm" value={form.label} onChange={(e) => setForm({ ...form, label: e.target.value })} data-testid="disaster-window-label" />
            </label>
            <label className="flex flex-col text-xs">
              <span className="opacity-70">{t.propose.cap}</span>
              <input
                type="number"
                min={DISASTER_WINDOW_FORM_CAP_MIN}
                max={DISASTER_WINDOW_FORM_CAP_MAX}
                className="rounded border px-2 py-1 text-sm"
                value={form.cap}
                onChange={(e) => setForm({ ...form, cap: e.target.value })}
                data-testid="disaster-window-cap"
              />
            </label>
            <label className="flex flex-col text-xs">
              <span className="opacity-70">{t.propose.months}</span>
              <input
                type="number"
                min={DISASTER_WINDOW_FORM_DURATION_MONTHS_MIN}
                max={DISASTER_WINDOW_FORM_DURATION_MONTHS_MAX}
                className="rounded border px-2 py-1 text-sm"
                value={form.months}
                onChange={(e) => setForm({ ...form, months: e.target.value })}
                data-testid="disaster-window-months"
              />
            </label>
            <label className="flex flex-col text-xs">
              <span className="opacity-70">{t.propose.startsAt}</span>
              <input
                type="datetime-local"
                className="rounded border px-2 py-1 text-sm"
                value={form.startsAt}
                onChange={(e) => setForm({ ...form, startsAt: e.target.value })}
                data-testid="disaster-window-starts-at"
              />
            </label>
            <label className="flex flex-col text-xs">
              <span className="opacity-70">{t.propose.reason}</span>
              <textarea className="rounded border px-2 py-1 text-sm" value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} data-testid="disaster-window-reason" />
            </label>
            {showProblem && (
              <p id="disaster-window-problem" className="text-xs opacity-70" data-testid="disaster-window-problem">
                {problem}
              </p>
            )}
            <button
              type="submit"
              className="w-fit rounded bg-black px-3 py-1 text-sm text-white disabled:opacity-50"
              disabled={busy || problem !== null}
              aria-describedby={showProblem ? 'disaster-window-problem' : undefined}
              data-testid="disaster-window-propose"
            >
              {t.propose.submit}
            </button>
          </form>
        </section>
      )}

      {stepUpRequired && (
        <div
          ref={stepUpRef}
          tabIndex={-1}
          role="group"
          aria-label={t.stepUp.heading}
          className="flex flex-col gap-2 rounded border border-dashed p-3"
          data-testid="disaster-window-step-up"
        >
          <p className="text-sm">{stepUpAgain ? t.stepUp.again : t.stepUp.prompt}</p>
          <p className="text-xs opacity-70">{t.stepUp.resend}</p>
          <div className="flex gap-2">
            <button type="button" className="w-fit rounded border px-3 py-1 text-sm disabled:opacity-50" disabled={requestStepUp.isPending} onClick={() => requestStepUp.mutate(DISASTER_WINDOW_STEP_UP_CONTEXT)}>
              {t.stepUp.send}
            </button>
            <button
              type="button"
              className="w-fit rounded border px-3 py-1 text-sm disabled:opacity-50"
              disabled={verifyStepUp.isPending}
              onClick={cancelStepUp}
              data-testid="disaster-window-step-up-cancel"
            >
              {t.stepUp.cancel}
            </button>
          </div>
          {errorWords(requestStepUp.error) && (
            <p role="alert" className="text-xs text-status-fail-fg" data-testid="disaster-window-step-up-send-error">
              {errorWords(requestStepUp.error)}
            </p>
          )}
          {requestStepUp.isSuccess && (
            <form
              className="flex items-end gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                verify();
              }}
            >
              <label className="flex flex-col text-xs">
                <span className="opacity-70">{t.stepUp.code}</span>
                <input
                  className="rounded border px-2 py-1 text-sm"
                  value={otp}
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  onChange={(e) => setOtp(e.target.value)}
                  data-testid="disaster-window-otp"
                />
              </label>
              <button
                type="submit"
                className="rounded bg-black px-3 py-1 text-sm text-white disabled:opacity-50"
                disabled={verifyStepUp.isPending || act.isPending || otp.trim() === ''}
                data-testid="disaster-window-verify"
              >
                {t.stepUp.verify}
              </button>
            </form>
          )}
          {errorWords(verifyStepUp.error) && (
            <p role="alert" className="text-xs text-status-fail-fg">
              {errorWords(verifyStepUp.error)}
            </p>
          )}
        </div>
      )}

      {showActError && (
        <p role="alert" className="text-sm text-status-fail-fg" data-testid="disaster-window-error">
          {errorWords(act.error, lastAct)}
        </p>
      )}

      {decisionsPanel()}

      {showWindows && (
      <section aria-label={t.history.heading} className="rounded border p-4">
        <h2 className="mb-2 text-sm font-semibold">{t.history.heading}</h2>
        {items.length === 0 ? (
          <p className="text-sm opacity-60">{t.history.empty}</p>
        ) : (
          <ul className="flex flex-col gap-1">
            {items.map((w) => (
              <li key={w.window_id} className="text-sm" data-testid="disaster-window-history-row">
                {w.disaster_label} — {t.status[w.status] ?? w.status} · {t.active.cap} {w.monthly_claim_cap}/month ·{' '}
                {w.signatures.map((s) => s.signer_display).join(', ')}
                {w.end_reason === 'ended_early' && w.end_proposal?.status === 'confirmed' && w.end_proposal.confirmed_by_display !== null && (
                  <> · {t.active.endedBy(w.end_proposal.proposed_by_display, w.end_proposal.confirmed_by_display)}</>
                )}
              </li>
            ))}
          </ul>
        )}
        {items.length >= DISASTER_WINDOW_HISTORY_MAX && (
          <p className="mt-2 text-xs opacity-70" data-testid="disaster-window-history-full">
            {t.history.full(DISASTER_WINDOW_HISTORY_MAX)}
          </p>
        )}
      </section>
      )}
    </div>
  );
}

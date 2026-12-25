// The Pariwar Admin's CLOSURE DECISIONS — Story 6.19c (AC6, AC8c, AC17; key (3) and D27 under `cycle.freeze`).
//
// Each pending closure request gets a UX-DR54 decision strip: the PRIMARY action leftmost (approve), NUMBERED shortcuts
// (1 approves, 2 declines — ⛔ while typing in the note), and the decline note MANDATORY before the decline acts. After
// a decision the UX-DR44 `<AuditTrailEntry>` shows at once (the server's snapshotted name and instant). Each live
// "no correction needed" record gets approve (D27 — the full checks) or keep (stating who must act, with a note); a
// held claim says so and offers ⛔ no decision (only the Super Admin decides it, `-273` §4).
// ⛔ No name, ⛔ no number: the notes are staff notes.

import type { ApprovalWarningReasonOption, ClosureDecisionClaimResponse, PariwarClosureQueueResponse } from '@twt/contracts';
import type { KeyboardEvent, ReactElement } from 'react';
import { useId, useRef, useState } from 'react';

import { ApiError } from '../../api/client.js';
import {
  useApproveNoCorrectionNeeded,
  useDecideCorrectionClosure,
  useKeepNoCorrectionNeeded,
} from '../../api/hooks.js';
import { AuditTrailEntry } from '../claim-verification/AuditTrailEntry.js';
import {
  LaterApprovalWarnings,
  approvalBlockedReason,
  approvalNeedsWarningReason,
  resolvedWarningReasonCode,
} from '../claim-verification/LaterApprovalWarnings.js';
import { NeighboursAnswersPanel } from '../claim-verification/NeighboursAnswersPanel.js';
import { verifierConsoleEn } from '../claim-verification/i18n-en.js';
import { WithheldNote } from '../claim-verification/WithheldNote.js';
import { FraudFlagLine, fraudFlagBlockedReason, fraudFlagLineId } from '../claim-verification/FraudFlagLine.js';
import { NomineeFindingLine } from '../nominee-finding/NomineeFindingLine.js';
import { FinallyApprovedElsewhereBanner } from '../cycle-freeze/FinallyApprovedElsewhereBanner.js';
import { closureErrorText } from './errors.js';
import { correctionClosureEn as t } from './i18n-en.js';

type QueueItem = PariwarClosureQueueResponse['items'][number];

const tw = verifierConsoleEn.approvalWarnings;

function NoteText({ note }: { note: QueueItem['note'] }): ReactElement {
  // Story 6.27b code review round 2 (X2) — a WITHHELD note is said in words (⛔ never the dash of "no note").
  if (note.state === 'withheld') return <WithheldNote reason={note.reason} />;
  return <>{note.state === 'readable' ? note.value : '—'}</>;
}

function DecidedEntry({ decided, outcome, label }: { decided: ClosureDecisionClaimResponse; outcome: string; label: string }): ReactElement {
  return (
    <ul className="mt-2" data-testid="closure-decided-entry">
      <AuditTrailEntry entry={{ outcome, reasonCode: label, actorDisplay: decided.decided_by, decidedAt: decided.decided_at }} />
    </ul>
  );
}

/** One closure request's UX-DR54 strip. */
export function ClosureRequestStrip({ pariwarId, item }: { pariwarId: string; item: QueueItem }): ReactElement {
  const decide = useDecideCorrectionClosure(pariwarId);
  const [note, setNote] = useState('');
  const [noteMissing, setNoteMissing] = useState(false);
  const [decided, setDecided] = useState<{ response: ClosureDecisionClaimResponse; decision: 'approve' | 'decline' } | null>(null);
  const noteId = useId();
  // Code review patch (2026-10-02): a SYNCHRONOUS ref guard, ⛔ only `decide.isPending` — React state updates
  // are batched/async, so OS key-repeat on "1"/"2" could fire several `keydown`s before a re-render ever makes
  // `isPending` true, calling `act()` (and `decide.mutateAsync`) more than once for one key-press.
  const actingRef = useRef(false);

  async function act(decision: 'approve' | 'decline'): Promise<void> {
    if (actingRef.current || decide.isPending || decided !== null) return;
    if (decision === 'decline' && note.trim() === '') {
      setNoteMissing(true);
      return;
    }
    setNoteMissing(false);
    actingRef.current = true;
    const body = note.trim() === '' ? { decision } : { decision, note };
    await decide.mutateAsync({ claimCaseId: item.claim_case_id, body }).then(
      (response) => setDecided({ response, decision }),
      () => undefined,
    );
    actingRef.current = false;
  }

  // UX-DR54 — 1 / 2 act from anywhere in the strip, ⛔ while the note box has focus (the digits are text there).
  // Code review patch (2026-10-02, corrected 2026-10-03): a held ctrl/alt/meta SKIPS the shortcut, so a browser/OS
  // combo (e.g. ctrl+1 for tab switching) is never hijacked into an approve/decline. ⛔ Shift is not skipped: on
  // layouts where the digits need Shift (AZERTY) `e.key === '1'` arrives WITH Shift, and on QWERTY Shift+1 is `!`
  // anyway. A held key's auto-repeat (`e.repeat`) never acts a second time.
  function onKeyDown(e: KeyboardEvent<HTMLDivElement>): void {
    if ((e.target as HTMLElement).tagName === 'TEXTAREA') return;
    if (e.ctrlKey || e.altKey || e.metaKey || e.repeat) return;
    if (e.key === '1') {
      e.preventDefault();
      void act('approve');
    } else if (e.key === '2') {
      e.preventDefault();
      void act('decline');
    }
  }

  if (decided !== null) {
    return (
      <div data-testid={`closure-strip-${item.claim_case_id}`}>
        <p role="status">{decided.decision === 'approve' ? t.strip.approved : t.strip.declined}</p>
        <DecidedEntry
          decided={decided.response}
          // Code review (2026-10-03) — the approve IS the D1 closure for no response (`denied_no_appeal`), the same
          // closure the Super Admin's `close` records: "Closed by", as Decision 5 ruled for that site.
          outcome={decided.decision === 'approve' ? 'closed' : 'escalated'}
          label={decided.decision === 'approve' ? t.state.closed! : t.state.escalated!}
        />
      </div>
    );
  }

  return (
    <div
      className="sticky bottom-0 mt-2 flex flex-col gap-1 border-t bg-white p-2"
      data-testid={`closure-strip-${item.claim_case_id}`}
      onKeyDown={onKeyDown}
      role="group"
      aria-label={t.strip.heading}
    >
      <label className="flex flex-col">
        {t.strip.declineNote}
        <textarea
          value={note}
          onChange={(e) => setNote(e.target.value)}
          aria-describedby={noteMissing ? noteId : undefined}
          data-testid="closure-decision-note"
        />
      </label>
      {noteMissing ? (
        <p role="alert" id={noteId}>
          {t.strip.noteRequired}
        </p>
      ) : null}
      <p className="text-xs opacity-70">{t.strip.shortcuts}</p>
      <div className="flex gap-2">
        <button
          type="button"
          className="rounded border px-3 py-1"
          aria-keyshortcuts="1"
          disabled={decide.isPending}
          onClick={() => void act('approve')}
          data-testid="closure-approve"
        >
          1 · {t.strip.approve}
        </button>
        <button
          type="button"
          className="rounded border px-3 py-1"
          aria-keyshortcuts="2"
          disabled={decide.isPending}
          onClick={() => void act('decline')}
          data-testid="closure-decline"
        >
          2 · {t.strip.decline}
        </button>
      </div>
      {decide.isError ? (
        <p role="alert" data-testid="closure-decision-error">
          {closureErrorText(decide.error)}
        </p>
      ) : null}
    </div>
  );
}

/**
 * One live "no correction needed" record — D27's approve or `-260` G2's keep. ⭐ Story 6.23b (EA6b; Traps 4, 12) — D27's
 * approve APPROVES the claim, so while a warning shows it carries 6.23a's picker and its OWN note field (⛔ the Keep note
 * reused); ⛔ the closure-request strip above carries none (deciding a closure request is a refusal path).
 */
export function NoCorrectionStrip({
  pariwarId,
  item,
  reasonOptions,
  onConflict,
}: {
  pariwarId: string;
  item: QueueItem;
  /** The response's ACTIVE warning reasons (read once per queue). */
  reasonOptions: readonly ApprovalWarningReasonOption[];
  /** Code review 2026-10-06 — a 409 refetches the queue, matching every other later-approver surface. */
  onConflict?: () => void;
}): ReactElement {
  const approve = useApproveNoCorrectionNeeded(pariwarId);
  const keep = useKeepNoCorrectionNeeded(pariwarId);
  const [mustAct, setMustAct] = useState<'family' | 'staff'>('family');
  const [note, setNote] = useState('');
  const [noteMissing, setNoteMissing] = useState(false);
  const [approved, setApproved] = useState<ClosureDecisionClaimResponse | null>(null);
  // ⭐ Story 6.23b — the approve's warning reason and its OWN note. ⛔ No default; a pick that left the list reads as none.
  const [warningPick, setWarningPick] = useState('');
  const [approveNote, setApproveNote] = useState('');
  const [approveMissing, setApproveMissing] = useState<'reason' | 'note' | null>(null);
  const warningReasonCode = resolvedWarningReasonCode(reasonOptions, warningPick);
  const summary = item.approval_warnings;
  const warned = summary !== null && approvalNeedsWarningReason(summary);
  const approveBlocked = summary !== null ? approvalBlockedReason(summary) : null;
  const flagBlocked = fraudFlagBlockedReason(item.fraud_flag); // ⭐ Story 6.22f (DL4)
  const pickerPrefix = `no-correction-${item.claim_case_id}`;
  const noteId = useId();
  const n = t.strip.noCorrection;

  if (item.held) {
    return (
      <p role="status" className="mt-2 text-xs" data-testid={`no-correction-held-${item.claim_case_id}`}>
        {n.held}
      </p>
    );
  }
  if (approved !== null) {
    return (
      <div data-testid={`no-correction-strip-${item.claim_case_id}`}>
        <p role="status">{n.approved}</p>
        <DecidedEntry decided={approved} outcome="approved" label={t.strip.kind.no_correction_needed!} />
      </div>
    );
  }

  async function onKeep(): Promise<void> {
    if (note.trim() === '') {
      setNoteMissing(true);
      return;
    }
    setNoteMissing(false);
    await keep.mutateAsync({ claimCaseId: item.claim_case_id, body: { must_act: mustAct, note } }).then(
      () => setNote(''),
      (err: unknown) => {
        if (err instanceof ApiError && err.status === 409) onConflict?.();
      },
    );
  }

  function onApprove(): void {
    if (warned) {
      const missing = warningReasonCode === '' ? 'reason' : approveNote.trim() === '' ? 'note' : null;
      setApproveMissing(missing);
      if (missing !== null) return;
    }
    void approve
      .mutateAsync({
        claimCaseId: item.claim_case_id,
        ...(warned ? { body: { warning_reason_code: warningReasonCode, note: approveNote.trim() } } : {}),
      })
      .then(
        (r) => setApproved(r),
        // Code review 2026-10-06 (P31): matches the explicit `onConflict` pattern every other later-approver
        // surface uses on a 409 (the item moved under the viewer). `useApproveNoCorrectionNeeded`'s own
        // `onSettled: invalidate` already marks the closure queue stale on ANY outcome, so this is a deliberate,
        // immediate refetch for the specific conflict case, layered on that general one — not the only thing
        // that refreshes the list.
        (err: unknown) => {
          if (err instanceof ApiError && err.status === 409) onConflict?.();
        },
      );
  }

  return (
    <div className="mt-2 flex flex-col gap-1 border-t p-2" data-testid={`no-correction-strip-${item.claim_case_id}`}>
      {/* ⭐ Story 6.28 (OP14 (b)) — another claim of this death passed the final vote / is paid ⇒ this approve is disabled. */}
      <FinallyApprovedElsewhereBanner
        elsewhere={item.finally_approved_elsewhere}
        pariwarId={pariwarId}
        claimCaseId={item.claim_case_id}
        canClose
      />
      <FraudFlagLine flag={item.fraud_flag} claimCaseId={item.claim_case_id} />
      {/* ⭐ Story 6.22c (AC9) — who is paid after a finding against a nominee. */}
      <NomineeFindingLine line={item.nominee_finding} claimCaseId={item.claim_case_id} />
      <p className="text-xs">{item.checked_after_record === true ? n.checkedAfter : n.notChecked}</p>
      {/* ⭐ Story 6.27b (PM24) — the neighbours' answers, ON DEMAND, BEFORE the approve (⛔ inside a warnings-only branch). */}
      <NeighboursAnswersPanel
        key={item.claim_case_id}
        pariwarId={pariwarId}
        claimCaseId={item.claim_case_id}
        testId={`no-correction-neighbours-${item.claim_case_id}`}
        approvalWarnings={summary}
      />
      {summary !== null ? (
        <LaterApprovalWarnings
          summary={summary}
          options={reasonOptions}
          value={warningReasonCode}
          onChange={(code) => {
            setWarningPick(code);
            setApproveMissing(null);
          }}
          error={approveMissing === 'reason' ? tw.reasonRequiredError : null}
          disabled={approve.isPending}
          idPrefix={pickerPrefix}
        />
      ) : null}
      {warned && approveBlocked === null ? (
        <>
          <label className="flex flex-col text-xs">
            {tw.later.approveNoteLabel}
            <textarea
              value={approveNote}
              onChange={(e) => {
                setApproveNote(e.target.value);
                setApproveMissing(null);
              }}
              aria-describedby={approveMissing === 'note' ? `${noteId}-approve-note` : undefined}
              // Code review 2026-10-06 (P32): the picker above gets `disabled={approve.isPending}` — this didn't.
              disabled={approve.isPending}
              data-testid={`no-correction-approve-note-${item.claim_case_id}`}
            />
          </label>
          {approveMissing === 'note' ? (
            <p role="alert" id={`${noteId}-approve-note`} data-testid={`no-correction-approve-note-missing-${item.claim_case_id}`}>
              {tw.noteRequiredError}
            </p>
          ) : null}
        </>
      ) : null}
      <button
        type="button"
        className="self-start rounded border px-3 py-1"
        disabled={approve.isPending || item.checked_after_record !== true || approveBlocked !== null || flagBlocked !== null || item.finally_approved_elsewhere !== null}
        // Code review 2026-10-06 (P33): both reasons can hold at once — join them rather than picking one.
        aria-describedby={
          [
            approveBlocked !== null ? `${pickerPrefix}-approval-blocked` : null,
            item.checked_after_record !== true ? `${noteId}-check` : null,
            // Code review round 3 (checklist 13(d)) — disabled by the finally-approved banner ⇒ described by it too.
            item.finally_approved_elsewhere !== null ? `finally-approved-elsewhere-${item.claim_case_id}` : null,
            flagBlocked !== null ? fraudFlagLineId(item.claim_case_id) : null,
          ]
            .filter((id): id is string => id !== null)
            .join(' ') || undefined
        }
        onClick={onApprove}
        data-testid="no-correction-approve"
      >
        {n.approve}
      </button>
      {item.checked_after_record !== true ? (
        <span id={`${noteId}-check`} className="sr-only">
          {n.notChecked}
        </span>
      ) : null}
      {approve.isError ? <p role="alert">{closureErrorText(approve.error)}</p> : null}
      <fieldset className="mt-1 flex flex-col gap-1">
        <legend>{n.keep}</legend>
        <label>
          {n.keepMustAct}{' '}
          <select value={mustAct} onChange={(e) => setMustAct(e.target.value as 'family' | 'staff')} data-testid="no-correction-keep-must-act">
            <option value="family">{n.keepFamily}</option>
            <option value="staff">{n.keepStaff}</option>
          </select>
        </label>
        <label className="flex flex-col">
          {n.keepNote}
          <textarea value={note} onChange={(e) => setNote(e.target.value)} aria-describedby={noteMissing ? noteId : undefined} data-testid="no-correction-keep-note" />
        </label>
        {noteMissing ? (
          <p role="alert" id={noteId}>
            {t.strip.noteRequired}
          </p>
        ) : null}
        <button type="button" className="self-start rounded border px-3 py-1" disabled={keep.isPending} onClick={() => void onKeep()} data-testid="no-correction-keep">
          {n.keep}
        </button>
        {keep.isSuccess ? <p role="status">{n.kept}</p> : null}
        {keep.isError ? <p role="alert">{closureErrorText(keep.error)}</p> : null}
      </fieldset>
    </div>
  );
}

/** The whole list — one card per item. */
export function PariwarClosureList({
  pariwarId,
  items,
  reasonOptions,
  onConflict,
}: {
  pariwarId: string;
  items: readonly QueueItem[];
  /** Story 6.23b — the queue response's ACTIVE warning reasons (for the "no correction needed" approves only). */
  reasonOptions: readonly ApprovalWarningReasonOption[];
  /** Code review 2026-10-06 — a 409 on a "no correction needed" approve/keep refetches the queue. */
  onConflict?: () => void;
}): ReactElement {
  return (
    <ul className="mt-4 space-y-3" data-testid="closure-queue">
      {items.map((item) => (
        <li key={`${item.kind}-${item.claim_case_id}`} className="rounded border p-3 text-sm" data-testid={`closure-queue-item-${item.claim_case_id}`}>
          <div className="flex flex-wrap items-baseline gap-x-3">
            <span className="rounded bg-black/5 px-1.5 py-0.5 text-xs">{t.strip.kind[item.kind] ?? item.kind}</span>
            <code className="font-mono text-xs">{item.short_reference}</code>
          </div>
          <dl className="mt-1 grid grid-cols-[auto,1fr] gap-x-3 text-xs">
            <dt className="opacity-70">{item.kind === 'closure_request' ? t.strip.askedBy : t.strip.recordedBy}</dt>
            <dd>
              {item.by} · {item.at}
            </dd>
            <dt className="opacity-70">{t.strip.note}</dt>
            <dd data-testid="closure-queue-note">
              <NoteText note={item.note} />
            </dd>
            {item.family_run_day0 !== null ? (
              <>
                <dt className="opacity-70">{t.strip.familyRunDay0}</dt>
                <dd>{item.family_run_day0}</dd>
              </>
            ) : null}
          </dl>
          {item.kind === 'closure_request' ? (
            <ClosureRequestStrip pariwarId={pariwarId} item={item} />
          ) : (
            <NoCorrectionStrip pariwarId={pariwarId} item={item} reasonOptions={reasonOptions} onConflict={onConflict} />
          )}
        </li>
      ))}
    </ul>
  );
}

// Story 11b.5b — a named relative's own name removed from the memorial's family list, at that person's own request (`-428` PQ2 B;
// `-431` KL14; `-574` KR2 / KR3 / KR4 / KR11; `-575` Q3 A: the person only).
//
// Under the shown list: the operator script (K-6), then one row per entry VISIBLE now (`shown.kinshipEntries` — each name drawn with
// every bidi control made visible, ⛔ never an `inPhoto` tick) with "Remove at this person's request" (K-5) → a confirm step naming
// the entry (K-7; K-12 when another visible entry is identical — ONE entry per act, the caller is asked about the other) → the
// step-up under the removal's OWN context (K-14 — ⛔ never the take-down's panel) → the done line (K-8). Refusals through the removal's
// OWN mapper (`kinshipErrorSentence` — ⛔ never `errorSentence`'s request copy). ⛔ No free-text field anywhere (the module's no-note
// rule): the confirm IS the operator's attestation (`callerAskedForOwnName: true`).
//
// ⭐ ALWAYS MOUNTED while the list is readable (code review P16): the three mutations live HERE, and the refetch every outcome
// triggers can change the drive under them — a new shown version (a `shown_changed` refusal), or no visible entry left (the last
// one removed). A section that unmounted or remounted then took its own done line and its refusal with it, so the page mounts it
// whenever the list can be read, ⛔ keyed on nothing, and the section renders nothing when it has nothing to say. What belongs to
// ONE version (the confirm, the attempt's key) records WHICH version, and is dropped when the shown version is another.
//
// ⭐ ROUND 2 (code review R2-1 … R2-5): ⛔ nothing here waits on the drive read — the position a removal took off is hidden HERE, per
// version, and the refetch only confirms it (a hung read left every control dead; a failed read showed "removed" beside the row).
// A code verify in flight locks Cancel, Confirm and the rows, and its per-call callback runs the removal only while the confirm it
// was opened for is STILL the open one (the section outlives the panel, so a cancelled confirm's callback used to fire). An answer
// that does not say whether the write committed — no answer, a 5xx, `idempotency_in_progress` — keeps the confirm and the key.

import type { MemorialTakedownKinshipEntry } from '@twt/contracts';
import { useEffect, useId, useRef, useState, type ReactElement } from 'react';

import { ApiError } from '../../api/client.js';
import {
  newIdempotencyKey,
  useRemoveMemorialTakedownKinshipEntry,
  useRequestMemorialTakedownKinshipRemovalStepUp,
  useVerifyStepUp,
} from '../../api/hooks.js';
import { bidiMarkerText, bidiVisible, bidiVisibleString } from '../memorial-review/derive.js';
import { kinshipLabel } from '../memorial-review/i18n-en.js';
import { formatEn, isKinshipUnknownOutcome, kinshipErrorSentence, resolveEn as t } from './i18n-en.js';
import { StepUpPanel } from './StepUpPanel.js';

function codeOf(err: unknown): string | undefined {
  return err instanceof ApiError ? err.code : undefined;
}

/** A name as the family typed it, every bidi control shown as a visible marker (the review screen's rule). */
function VisibleName({ text }: { text: string }): ReactElement {
  return (
    <>
      {bidiVisible(text).map((s, i) =>
        s.kind === 'text' ? (
          <span key={i}>{s.text}</span>
        ) : (
          <mark key={i} title={s.codePoint} data-testid="takedown-kinship-bidi-marker">
            {bidiMarkerText(s.codePoint)}
          </mark>
        ),
      )}
    </>
  );
}

export function KinshipRemovalSection({
  pariwarId,
  poolId,
  shownSubmissionId,
  entries,
}: {
  readonly pariwarId: string;
  readonly poolId: string;
  readonly shownSubmissionId: string;
  readonly entries: readonly MemorialTakedownKinshipEntry[];
}): ReactElement | null {
  const remove = useRemoveMemorialTakedownKinshipEntry(pariwarId, poolId);
  const stepUp = useRequestMemorialTakedownKinshipRemovalStepUp();
  const verify = useVerifyStepUp();
  // The entry being confirmed, AND the version it was opened on: a position names a person only in ONE version's list.
  const [confirmingRaw, setConfirming] = useState<{ index: number; forSubmission: string } | null>(null);
  const confirming = confirmingRaw !== null && confirmingRaw.forSubmission === shownSubmissionId ? confirmingRaw.index : null;
  // The confirm that is open RIGHT NOW (a ref, so a callback that outlives its render asks the present, ⛔ its own closure).
  const openConfirm = useRef<{ index: number; forSubmission: string } | null>(null);
  // ONE Idempotency-Key per attempt AT ONE POSITION OF ONE VERSION — a retry of the same attempt (after the step-up, or after an
  // answer that never came) reuses it.
  const attemptKey = useRef<{ index: number; forSubmission: string; key: string } | null>(null);
  // R2-3 — the positions this screen has just taken off, `${version}:${index}`: hidden at once, ⛔ waiting for the drive to say so.
  const [removedHere, setRemovedHere] = useState<readonly string[]>([]);
  // R2-4 — the version the last act was made on: the done line is ABOUT that version.
  const [actVersion, setActVersion] = useState<string | null>(null);
  // R2-5 (a) — the confirm's entry went (another operator took it off, or the version changed) with no sentence of its own to say so.
  const [goneNotice, setGoneNotice] = useState(false);
  const [focusTick, setFocusTick] = useState(0);
  const idBase = useId();
  const sectionRef = useRef<HTMLElement>(null);
  const confirmRef = useRef<HTMLDivElement>(null);
  const rowButtons = useRef(new Map<number, HTMLButtonElement>());
  // Where focus goes when the confirm closes (P19): back to the row's own button on Cancel, otherwise to the section — which stays
  // mounted, ⛔ unlike the row button the removal just took off the page.
  const focusAfterClose = useRef<{ to: 'row' | 'section'; index: number } | null>(null);
  // Set when the removal is retried BY the verified step-up (P22 (c)): a repeat `step_up_required` then means the window did not open.
  const retryAfterVerify = useRef(false);

  const code = codeOf(remove.error);
  const needsStepUp = code === 'auth.step_up_required';
  const visible = entries.filter((e) => !removedHere.includes(`${shownSubmissionId}:${e.index}`));
  const chosen = confirming === null ? null : (visible.find((e) => e.index === confirming) ?? null);
  // P22 (a) — a confirm whose entry is gone (another operator removed it, or the version changed) is dropped WITH its step-up.
  const confirmGone = confirmingRaw !== null && chosen === null;
  useEffect(() => {
    if (!confirmGone) return;
    setConfirming(null);
    openConfirm.current = null;
    attemptKey.current = null;
    stepUp.reset();
    verify.reset();
    // R2-5 (a) — a step-up refusal is ⛔ a sentence about the entry that is gone: drop it and say what happened. Any OTHER answer
    // (`shown_changed`, the unknown outcome) is already on the screen and says it better.
    if (needsStepUp && !remove.isPending) remove.reset();
    if (!(remove.isError && !needsStepUp)) setGoneNotice(true);
    setFocusTick((n) => n + 1);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- fires when the confirm's entry disappears; `reset` is stable
  }, [confirmGone]);
  useEffect(() => {
    if (confirming !== null) {
      confirmRef.current?.focus();
      return;
    }
    const back = focusAfterClose.current;
    focusAfterClose.current = null;
    if (back === null) return;
    const row = back.to === 'row' ? rowButtons.current.get(back.index) : undefined;
    (row ?? sectionRef.current)?.focus();
  }, [confirming]);
  // R2-5 (b) — the confirm vanished under the operator: focus goes to the section, ⛔ to `body`.
  useEffect(() => {
    if (focusTick > 0) sectionRef.current?.focus();
  }, [focusTick]);
  // R2-5 (c) — an answer that did ⛔ close the confirm (the unknown outcome): the disabled Confirm dropped focus; give it back.
  useEffect(() => {
    if (remove.isError && confirming !== null && !needsStepUp) confirmRef.current?.focus();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- fires when a call settles in error; `confirming` is read as it stands
  }, [remove.isError]);

  const closeConfirm = (to: 'row' | 'section', index: number) => {
    focusAfterClose.current = { to, index };
    openConfirm.current = null;
    setConfirming(null);
    attemptKey.current = null;
    // R2-1 — a verify still in flight must ⛔ run this confirm's removal later: reset drops its per-call callback.
    stepUp.reset();
    verify.reset();
  };

  const removeAt = (index: number) => {
    const isRetryAfterVerify = retryAfterVerify.current;
    retryAfterVerify.current = false;
    const k = attemptKey.current;
    if (k === null || k.index !== index || k.forSubmission !== shownSubmissionId) {
      attemptKey.current = { index, forSubmission: shownSubmissionId, key: newIdempotencyKey() };
    }
    setActVersion(shownSubmissionId);
    setGoneNotice(false);
    remove.mutate(
      { body: { shownSubmissionId, index, callerAskedForOwnName: true }, idempotencyKey: attemptKey.current!.key },
      {
        onSuccess: () => {
          // R2-3 — hidden here, now: ⛔ never waiting for the refetch (a hung or failed read must not leave the row listed).
          setRemovedHere((prev) => [...prev, `${shownSubmissionId}:${index}`]);
          closeConfirm('section', index);
        },
        onError: (err) => {
          // ⛔ Not for the step-up: that retries this same removal once the code is verified. ⛔ Not for an answer that does not say
          // whether the write committed either (P17 / R2-2 — no answer, a 5xx, `idempotency_in_progress`): the confirm stays and the
          // next press replays the SAME key.
          const unknown = isKinshipUnknownOutcome(codeOf(err), err instanceof ApiError ? err.status : null);
          if (!unknown && codeOf(err) !== 'auth.step_up_required') closeConfirm('section', index);
          // P22 (c) — the retry after a verified code was refused for the step-up AGAIN: the old "Code sent" and the verified flag
          // would read as a code in hand. Start the prompt over.
          if (isRetryAfterVerify && codeOf(err) === 'auth.step_up_required') {
            stepUp.reset();
            verify.reset();
          }
        },
      },
    );
  };
  const removeStatus = remove.error instanceof ApiError ? remove.error.status : null;
  // R2-4 — the done line is about the version it was made on; a refusal likewise, EXCEPT the two that are ABOUT a change of
  // version or an outcome nobody knows (`shown_changed`, the unknown outcome): those are exactly what the operator must still read.
  const actIsCurrent = actVersion === null || actVersion === shownSubmissionId;
  const refusalOutlivesVersion = code === 'memorial_takedown.shown_changed' || isKinshipUnknownOutcome(code, removeStatus);
  const confirmText =
    chosen === null ? '' : formatEn('takedown.kinship.confirm', { relation: kinshipLabel(chosen.relation), name: bidiVisibleString(chosen.name) });
  // ONE live region for this act, inside ⛔ no conditional block. The confirm is announced here too (P19): its text is already on the
  // screen, so while it only announces it is `sr-only`.
  const codeSent = needsStepUp && stepUp.isSuccess && chosen !== null;
  const announcesConfirm = !(remove.isSuccess && actIsCurrent) && !codeSent && chosen !== null;
  const status = remove.isSuccess && actIsCurrent ? t('takedown.kinship.done') : codeSent ? t('takedown.stepUp.sent') : announcesConfirm ? confirmText : '';
  const twin =
    chosen === null ? null : (visible.find((e) => e.index !== chosen.index && e.relation === chosen.relation && e.name === chosen.name) ?? null);
  const showError = remove.isError && !needsStepUp && (actIsCurrent || refusalOutlivesVersion);
  const locked = remove.isPending || verify.isPending;
  // Nothing to say (a drive whose entries are all gone, no outcome to read): the section keeps its state and renders nothing.
  if (visible.length === 0 && status === '' && !showError && chosen === null && !goneNotice) return null;

  return (
    <section
      ref={sectionRef}
      tabIndex={-1}
      aria-label={t('takedown.kinship.remove')}
      data-testid="takedown-kinship-removal"
      className="mt-3 rounded border p-3"
    >
      {visible.length > 0 && <p data-testid="takedown-kinship-script">{t('takedown.kinship.script')}</p>}
      <p role="status" data-testid="takedown-kinship-status" className={status === '' || announcesConfirm ? 'sr-only' : undefined}>
        {status}
      </p>
      {visible.length > 0 && (
        <ul className="mt-2" data-testid="takedown-kinship-entries">
          {visible.map((e) => (
            <li key={e.index} data-testid={`takedown-kinship-entry-${e.index}`}>
              <span id={`${idBase}-entry-${e.index}`}>
                <span className="font-bold">{kinshipLabel(e.relation)}: </span>
                <span dir="auto">
                  <VisibleName text={e.name} />
                </span>
              </span>{' '}
              <button
                type="button"
                className="underline"
                data-testid={`takedown-kinship-remove-${e.index}`}
                aria-describedby={`${idBase}-entry-${e.index}`}
                ref={(el) => {
                  if (el === null) rowButtons.current.delete(e.index);
                  else rowButtons.current.set(e.index, el);
                }}
                disabled={locked}
                onClick={() => {
                  remove.reset();
                  stepUp.reset();
                  verify.reset();
                  setGoneNotice(false);
                  openConfirm.current = { index: e.index, forSubmission: shownSubmissionId };
                  setConfirming({ index: e.index, forSubmission: shownSubmissionId });
                }}
              >
                {t('takedown.kinship.remove')}
              </button>
            </li>
          ))}
        </ul>
      )}
      {chosen !== null && (
        <div
          ref={confirmRef}
          tabIndex={-1}
          role="group"
          aria-label={t('takedown.kinship.remove')}
          data-testid="takedown-kinship-confirm"
          className="mt-2"
        >
          <p>{confirmText}</p>
          {twin !== null && (
            <p data-testid="takedown-kinship-same-name">
              {formatEn('takedown.kinship.sameNameAlsoListed', { relation: kinshipLabel(twin.relation), name: bidiVisibleString(twin.name) })}
            </p>
          )}
          <button
            type="button"
            className="rounded border px-3 py-1"
            data-testid="takedown-kinship-confirm-remove"
            // R2-1 — a Confirm pressed while a code verifies would unmount the panel and then run the removal TWICE (same key).
            disabled={locked}
            onClick={() => removeAt(chosen.index)}
          >
            {t('takedown.kinship.remove')}
          </button>{' '}
          <button
            type="button"
            data-testid="takedown-kinship-cancel"
            // P18 / R2-1 — a cancel while the call is in flight dropped the done line of a write that then committed; one while a code
            // verifies left that verify's callback to run the removal the operator had just cancelled.
            disabled={locked}
            onClick={() => {
              closeConfirm('row', chosen.index);
              remove.reset();
            }}
          >
            {t('takedown.action.cancel')}
          </button>
        </div>
      )}
      {needsStepUp && chosen !== null && (
        <StepUpPanel
          neededKey="takedown.kinship.stepUpNeeded"
          testId="takedown-kinship-step-up"
          focusOnMount
          request={stepUp}
          verify={verify}
          onVerified={() => {
            // R2-1 — only while THIS confirm is still the open one: the section outlives the panel, so this callback can arrive
            // after the operator cancelled, or after the version moved on.
            const open = openConfirm.current;
            if (open === null || open.index !== chosen.index || open.forSubmission !== shownSubmissionId) return;
            retryAfterVerify.current = true;
            removeAt(chosen.index);
          }}
        />
      )}
      {goneNotice && (
        <p role="alert" data-testid="takedown-kinship-gone">
          {kinshipErrorSentence('memorial_takedown.kinship_entry_not_shown')}
        </p>
      )}
      {showError && (
        <p role="alert" data-testid="takedown-kinship-error">
          {kinshipErrorSentence(code, removeStatus)}
        </p>
      )}
    </section>
  );
}

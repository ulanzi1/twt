// Story 11b.5b — a named relative's own name removed from the memorial's family list, at that person's own request (`-428` PQ2 B;
// `-431` KL14; `-574` KR2 / KR3 / KR4 / KR11; `-575` Q3 A: the person only).
//
// Under the shown list: the operator script (K-6), then one row per entry VISIBLE now (`shown.kinshipEntries` — each name drawn with
// every bidi control made visible, ⛔ never an `inPhoto` tick) with "Remove at this person's request" (K-5) → a confirm step naming
// the entry (K-7; K-12 when another visible entry is identical — ONE entry per act, the caller is asked about the other) → the
// step-up under the removal's OWN context (K-14 — ⛔ never the take-down's panel) → the done line (K-8). Refusals through the removal's
// OWN mapper (`kinshipErrorSentence` — ⛔ never `errorSentence`'s request copy). ⛔ No free-text field anywhere (the module's no-note
// rule): the confirm IS the operator's attestation (`callerAskedForOwnName: true`).

import type { MemorialTakedownKinshipEntry } from '@twt/contracts';
import { useRef, useState, type ReactElement } from 'react';

import { ApiError } from '../../api/client.js';
import {
  newIdempotencyKey,
  useRemoveMemorialTakedownKinshipEntry,
  useRequestMemorialTakedownKinshipRemovalStepUp,
  useVerifyStepUp,
} from '../../api/hooks.js';
import { bidiMarkerText, bidiVisible } from '../memorial-review/derive.js';
import { kinshipLabel } from '../memorial-review/i18n-en.js';
import { formatEn, kinshipErrorSentence, resolveEn as t } from './i18n-en.js';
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

/** The flat string a copy line interpolates — the same visible markers, as text. */
function visibleNameText(text: string): string {
  return bidiVisible(text)
    .map((s) => (s.kind === 'text' ? s.text : bidiMarkerText(s.codePoint)))
    .join('');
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
  const [confirming, setConfirming] = useState<number | null>(null);
  // ONE Idempotency-Key per attempt AT ONE POSITION — a retry of the same attempt (after the step-up) reuses it.
  const attemptKey = useRef<{ index: number; key: string } | null>(null);

  const removeAt = (index: number) => {
    if (attemptKey.current === null || attemptKey.current.index !== index) attemptKey.current = { index, key: newIdempotencyKey() };
    remove.mutate(
      { body: { shownSubmissionId, index, callerAskedForOwnName: true }, idempotencyKey: attemptKey.current.key },
      {
        onSuccess: () => {
          setConfirming(null);
          attemptKey.current = null;
          stepUp.reset();
          verify.reset();
        },
        onError: (err) => {
          // ⛔ Not for the step-up: that retries this same removal once the code is verified.
          if (codeOf(err) !== 'auth.step_up_required') {
            setConfirming(null);
            attemptKey.current = null;
          }
        },
      },
    );
  };
  const code = codeOf(remove.error);
  const needsStepUp = code === 'auth.step_up_required';
  // ONE live region for this act, inside ⛔ no conditional block: the done line outlives the refetch that drops the removed row.
  const status = remove.isSuccess ? t('takedown.kinship.done') : needsStepUp && stepUp.isSuccess ? t('takedown.stepUp.sent') : '';
  const chosen = confirming === null ? null : (entries.find((e) => e.index === confirming) ?? null);
  const twin =
    chosen === null ? null : (entries.find((e) => e.index !== chosen.index && e.relation === chosen.relation && e.name === chosen.name) ?? null);

  return (
    <section aria-label={t('takedown.kinship.remove')} data-testid="takedown-kinship-removal" className="mt-3 rounded border p-3">
      <p data-testid="takedown-kinship-script">{t('takedown.kinship.script')}</p>
      <p role="status" data-testid="takedown-kinship-status" className={status === '' ? 'sr-only' : undefined}>
        {status}
      </p>
      {entries.length > 0 && (
        <ul className="mt-2" data-testid="takedown-kinship-entries">
          {entries.map((e) => (
            <li key={e.index} data-testid={`takedown-kinship-entry-${e.index}`}>
              <span className="font-bold">{kinshipLabel(e.relation)}: </span>
              <span dir="auto">
                <VisibleName text={e.name} />
              </span>{' '}
              <button
                type="button"
                className="underline"
                data-testid={`takedown-kinship-remove-${e.index}`}
                disabled={remove.isPending}
                onClick={() => {
                  remove.reset();
                  stepUp.reset();
                  verify.reset();
                  setConfirming(e.index);
                }}
              >
                {t('takedown.kinship.remove')}
              </button>
            </li>
          ))}
        </ul>
      )}
      {chosen !== null && (
        <div role="group" aria-label={t('takedown.kinship.remove')} data-testid="takedown-kinship-confirm" className="mt-2">
          <p>{formatEn('takedown.kinship.confirm', { relation: kinshipLabel(chosen.relation), name: visibleNameText(chosen.name) })}</p>
          {twin !== null && (
            <p data-testid="takedown-kinship-same-name">
              {formatEn('takedown.kinship.sameNameAlsoListed', { relation: kinshipLabel(twin.relation), name: visibleNameText(twin.name) })}
            </p>
          )}
          <button
            type="button"
            className="rounded border px-3 py-1"
            data-testid="takedown-kinship-confirm-remove"
            disabled={remove.isPending}
            onClick={() => removeAt(chosen.index)}
          >
            {t('takedown.kinship.remove')}
          </button>{' '}
          <button
            type="button"
            onClick={() => {
              setConfirming(null);
              attemptKey.current = null;
              remove.reset();
            }}
          >
            {t('takedown.action.cancel')}
          </button>
        </div>
      )}
      {needsStepUp && confirming !== null && (
        <StepUpPanel
          neededKey="takedown.kinship.stepUpNeeded"
          testId="takedown-kinship-step-up"
          request={stepUp}
          verify={verify}
          onVerified={() => removeAt(confirming)}
        />
      )}
      {remove.isError && !needsStepUp && (
        <p role="alert" data-testid="takedown-kinship-error">
          {kinshipErrorSentence(code)}
        </p>
      )}
    </section>
  );
}

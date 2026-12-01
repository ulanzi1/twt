// The offer's place on the members' offer list, and the staff list of interests withdrawn after the details were sent — Story 12.3
// (Task 7; Decision `2026-12-01-538` QE3 A, QE16 A; AC10, AC7).
//
// POSITION (QE3 A): a whole number 1–9999 (1 first); an offer with none comes after every offer that has one. `module.manage` holds it
// — the Pariwar's admins, ⛔ a trustee (the epic's "partner-trustee-curated" variance, recorded in `-538`). Each Save is a new intent
// (a new Idempotency-Key). The result is said in an ALWAYS-mounted live region; focus returns to the section heading when the Save
// button was disabled under it (the page's RC2 rule).
// STAFF LIST (QE16 A, `trust_sends` offers only; varied by `-539` and `-540`): the interests whose member withdrew after, or while, the
// details were sent — and those whose send got no answer, so the partner MAY hold them (`delivered_on: null`, said as "may have been
// sent") — the interest, the day sent, the day withdrawn. ⛔ A member name. WHO on staff tells the partner is `-484` "not covered"
// (Row 54 (e)) — the page says so.

import type { ReactElement } from 'react';
import { useRef, useState } from 'react';

import { ApiError, WITHDRAWN_AFTER_DELIVERY_LIMIT } from '../../api/client.js';
import { newIdempotencyKey, useModuleShelfPosition, useModuleWithdrawnAfterDelivery, useSetModuleShelfPosition } from '../../api/hooks.js';
import { moduleErrorGuidance } from './derive.js';
import { focusIfUnclaimed } from './focus.js';
import { resolveEn as t } from './i18n-en.js';

/** A typed position as the server takes it, or null (⛔ a whole number in 1–9999). */
export function parsePositionDraft(draft: string): number | null {
  if (!/^\d{1,4}$/.test(draft.trim())) return null;
  const n = Number(draft.trim());
  return n >= 1 && n <= 9999 ? n : null;
}

export interface ModuleShelfSectionProps {
  pariwarId: string;
  moduleId: string;
  /** The staff list applies to offers whose details the Trust sends. */
  sendsDetails: boolean;
}

export function ModuleShelfSection({ pariwarId, moduleId, sendsDetails }: ModuleShelfSectionProps): ReactElement {
  const position = useModuleShelfPosition(pariwarId, moduleId);
  const save = useSetModuleShelfPosition(pariwarId, moduleId);
  const withdrawn = useModuleWithdrawnAfterDelivery(pariwarId, moduleId, sendsDetails);
  const [draft, setDraft] = useState('');
  const [result, setResult] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const formRef = useRef<HTMLDivElement>(null);
  const inFlight = useRef(false);
  const parsed = parsePositionDraft(draft);

  const runSave = async (): Promise<void> => {
    if (inFlight.current || parsed === null) return;
    inFlight.current = true;
    setResult(null);
    try {
      await save.mutateAsync({ position: parsed, idempotencyKey: newIdempotencyKey() });
      setDraft('');
      setResult({ kind: 'ok', text: t('module.shelf.saved') });
    } catch (err) {
      setResult({ kind: 'error', text: err instanceof ApiError ? moduleErrorGuidance(err.code, 'detail') : t('module.error.generic') });
    } finally {
      inFlight.current = false;
      focusIfUnclaimed(headingRef.current, formRef.current);
    }
  };

  return (
    <div className="flex flex-col gap-2 rounded border p-3" data-testid="module-shelf">
      <h2 ref={headingRef} tabIndex={-1} className="font-medium outline-none">
        {t('module.shelf.heading')}
      </h2>
      {position.data !== undefined ? (
        <p className="text-sm" data-testid="module-shelf-current">
          {position.data.position === null ? t('module.shelf.none') : t('module.shelf.current', { n: position.data.position })}
        </p>
      ) : null}
      {/* ALSO beside stale data: a refetch after Save that failed leaves the old position on screen, and "saved" must not read as its confirmation. */}
      {position.isError ? (
        <p role="alert" className="text-sm" data-testid="module-shelf-load-error">
          {t('module.shelf.loadError')}
        </p>
      ) : null}
      <div ref={formRef} className="flex items-end gap-2">
        <label className="flex flex-col text-sm">
          {t('module.shelf.label')}
          <input
            inputMode="numeric"
            className="rounded border px-2 py-1 text-sm"
            value={draft}
            onChange={(e) => {
              setDraft(e.target.value);
              setResult(null);
            }}
            aria-describedby="module-shelf-reason"
            data-testid="module-shelf-input"
          />
        </label>
        <button
          type="button"
          className="rounded bg-black px-3 py-1 text-sm text-white disabled:opacity-50"
          disabled={parsed === null || save.isPending}
          onClick={() => void runSave()}
          data-testid="module-shelf-save"
        >
          {save.isPending ? t('module.shelf.saving') : t('module.shelf.save')}
        </button>
      </div>
      {/* ALWAYS mounted AND always rendered: a status region inserted together with its text is usually not announced, and `display: none`
          while empty (a Tailwind `empty:hidden`) takes it out of the accessibility tree — its text then arrives in a node that was just un-hidden. */}
      <p className="text-xs" role="status" id="module-shelf-reason" data-testid="module-shelf-reason">
        {draft !== '' && parsed === null ? t('module.shelf.invalid') : ''}
      </p>
      <div role="status" aria-live="polite" data-testid="module-shelf-live">
        {result !== null && result.kind === 'ok' ? <p className="text-sm">{result.text}</p> : null}
      </div>
      {result !== null && result.kind === 'error' ? (
        <p role="alert" className="text-sm text-status-fail-fg" data-testid="module-shelf-error">
          {result.text}
        </p>
      ) : null}

      {sendsDetails ? (
        <div className="flex flex-col gap-1" data-testid="module-withdrawn-after-send">
          <h3 className="font-medium">{t('module.withdrawnAfterSend.heading')}</h3>
          <p className="text-xs">{t('module.withdrawnAfterSend.note')}</p>
          {withdrawn.isError ? (
            <p className="text-sm" data-testid="module-withdrawn-after-send-error">
              {t('module.withdrawnAfterSend.loadError')}
            </p>
          ) : withdrawn.data === undefined ? null : withdrawn.data.items.length === 0 ? (
            <p className="text-sm" data-testid="module-withdrawn-after-send-none">
              {t('module.withdrawnAfterSend.none')}
            </p>
          ) : (
            <>
              {withdrawn.data.items.length >= WITHDRAWN_AFTER_DELIVERY_LIMIT ? (
                <p className="text-xs" data-testid="module-withdrawn-after-send-full">
                  {t('module.withdrawnAfterSend.full', { n: WITHDRAWN_AFTER_DELIVERY_LIMIT })}
                </p>
              ) : null}
              <table className="text-sm">
                <caption className="text-left text-xs">{t('module.withdrawnAfterSend.caption')}</caption>
                <thead>
                  <tr>
                    <th scope="col" className="text-left">{t('module.withdrawnAfterSend.col.lead')}</th>
                    <th scope="col" className="text-left">{t('module.withdrawnAfterSend.col.sent')}</th>
                    <th scope="col" className="text-left">{t('module.withdrawnAfterSend.col.withdrawn')}</th>
                  </tr>
                </thead>
                <tbody>
                  {withdrawn.data.items.map((r) => (
                    <tr key={r.lead_id} data-testid={`module-withdrawn-after-send-${r.lead_id}`}>
                      <th scope="row" className="text-left font-mono text-xs">{r.lead_id}</th>
                      <td>{r.delivered_on ?? t('module.withdrawnAfterSend.maybeSent')}</td>
                      <td>{r.withdrawn_on}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </>
          )}
        </div>
      ) : null}
    </div>
  );
}

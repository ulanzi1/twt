// The helpline's RE-FILE CONFIRMATION card — Story 6.19c (AC15, D19, AC8c; key (6)).
//
// Shown when a helpline intake is refused 409 `claim.refile_requires_confirmation`: the death's last claim was closed
// because the family did not respond, so a new claim needs a person's recorded confirmation (with a REQUIRED note)
// first. The card records it against the CLOSED claim the 409 names; the operator then files again. ⛔ No reason, note
// or date from the closed claim is shown.

import type { ReactElement } from 'react';
import { useId, useState } from 'react';

import { useRecordRefileConfirmation } from '../../api/hooks.js';
import { closureErrorText } from './errors.js';
import { correctionClosureEn as t } from './i18n-en.js';

/**
 * ⭐ Story 6.22f (DL7, N7) — the SAME 409 when the member was found alive on an earlier claim: TEXT ONLY. The helpline may ⛔ let the claim through
 * (the server refuses it), so the card gives the operator the claim id to pass to a District Admin, and ⛔ form.
 */
export function RefileHeldCard({ foundClaimCaseId }: { foundClaimCaseId: string }): ReactElement {
  const r = t.refile;
  return (
    <section role="region" aria-label={r.heldHeading} className="mt-3 rounded border p-3 text-sm" data-testid="refile-held-card">
      <h3 className="font-semibold">{r.heldHeading}</h3>
      {/* Mounted by the 409, so it is an ALERT (announced on insertion — the card above's reason). */}
      <p role="alert" data-testid="refile-held-announce">
        {r.heldBody(foundClaimCaseId)}
      </p>
    </section>
  );
}

export function RefileConfirmationCard(props: {
  pariwarId: string;
  closedClaimCaseId: string;
  onConfirmed?: () => void;
}): ReactElement {
  const confirm = useRecordRefileConfirmation(props.pariwarId);
  const [note, setNote] = useState('');
  const [missing, setMissing] = useState(false);
  const id = useId();
  const r = t.refile;
  return (
    // Code review patch (2026-10-02, corrected 2026-10-03) — this card is CONDITIONALLY MOUNTED in response to the 409
    // (AC15). A live region (`aria-live`) mounted already filled is ⛔ reliably announced — screen readers announce
    // CHANGES to a region that already exists — so the body that says a new step is required is `role="alert"`,
    // which IS announced on insertion (family 13(d)).
    <section role="region" aria-label={r.heading} className="mt-3 rounded border p-3 text-sm" data-testid="refile-confirmation-card">
      <h3 className="font-semibold">{r.heading}</h3>
      <p role="alert" data-testid="refile-confirmation-announce">
        {r.body}
      </p>
      <label className="mt-1 flex flex-col">
        {r.note}
        <textarea value={note} onChange={(e) => setNote(e.target.value)} aria-describedby={missing ? id : undefined} data-testid="refile-confirmation-note" />
      </label>
      {missing ? (
        <p role="alert" id={id}>
          {t.column.noteRequired}
        </p>
      ) : null}
      <button
        type="button"
        className="mt-1 rounded border px-3 py-1"
        disabled={confirm.isPending || confirm.isSuccess}
        data-testid="refile-confirmation-submit"
        onClick={() => {
          if (note.trim() === '') return setMissing(true);
          setMissing(false);
          void confirm
            .mutateAsync({ closedClaimCaseId: props.closedClaimCaseId, note })
            .then(() => props.onConfirmed?.(), () => undefined);
        }}
      >
        {r.submit}
      </button>
      {confirm.isSuccess ? <p role="status">{r.recorded}</p> : null}
      {confirm.isError ? <p role="alert">{closureErrorText(confirm.error)}</p> : null}
    </section>
  );
}

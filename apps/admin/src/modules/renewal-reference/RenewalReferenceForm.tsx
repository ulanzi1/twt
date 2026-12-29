// Story 6.39d (Task 5.4; DL7 A, DL9; AC5) — staff enter the payment reference the family gives for a yearly fee, while a lapse holds the claim. ONE component, on the
// District Admin's membership check and on the trustee's case.
//
//   · `request_id` is minted with the form and again whenever the reference is EDITED; a plain retry keeps it, so a lost answer followed by a second press stores one
//     payment and says "saved".
//   · ⭐ The outcome line lives OUTSIDE `canEnter`: a refusal such as "no longer held" reloads the page's data, which takes the form away — ⛔ its sentence with it.
//     A "saved" line is the other way round: it goes with its form, or it would go on asking for an act already done.
//   · While a write is in flight the field is read-only and the button ignores presses; neither is `disabled`, which would drop the keyboard focus to the page body.
//   · It says nothing about whether the family is right: the finance officer must still find the reference on the bank statement.

import { RenewalReferenceAlreadyCounted, renewalReferenceRefusalReasonOf, typedPaymentNumber } from '@twt/contracts';
import type { ReactElement } from 'react';
import { useEffect, useRef, useState } from 'react';

import { ApiError } from '../../api/client.js';
import { usePostRenewalReference } from '../../api/hooks.js';
import { newUuid } from '../../api/new-uuid.js';
import { renewalReferenceEn as t } from './i18n-en.js';

/** A failed entry → its sentence. ⛔ A raw code. */
export function renewalReferenceErrorWords(err: unknown): string {
  if (!(err instanceof ApiError)) return t.lost;
  const reason = renewalReferenceRefusalReasonOf(err.code);
  if (reason === 'already_counted') {
    const details = RenewalReferenceAlreadyCounted.safeParse(err.details);
    if (details.success) return t.alreadyCounted.replace('{date}', () => details.data.entered_on);
  }
  if (reason !== null && t.refused[reason]) return t.refused[reason]!;
  if (err.status === 401) return t.sessionExpired;
  if (err.status === 403) return t.forbidden;
  if (err.status === 400) return t.shape; // the reference is the one thing on this form a person types
  return t.lost;
}

/** Is the refusal about the NUMBER typed (the field is then invalid), or about the claim, the person or the connection? */
function refusesTheNumber(err: unknown): boolean {
  if (!(err instanceof ApiError)) return false;
  const reason = renewalReferenceRefusalReasonOf(err.code);
  return reason === 'used_by_another_member' || reason === 'already_counted' || (reason === null && err.status === 400);
}

export interface RenewalReferenceFormProps {
  readonly pariwarId: string;
  readonly claimCaseId: string;
  /** The live membership check on screen: the server refuses the entry if it moved. */
  readonly membershipCheckId: string | null;
  /** The lapse holds the claim and this viewer may enter a reference. `false` ⇒ ⛔ form; an outcome already shown stays. */
  readonly canEnter: boolean;
}

export function RenewalReferenceForm({ pariwarId, claimCaseId, membershipCheckId, canEnter }: RenewalReferenceFormProps): ReactElement | null {
  const enter = usePostRenewalReference(pariwarId, claimCaseId);
  const [reference, setReference] = useState('');
  const [requestId, setRequestId] = useState(newUuid);
  const [outcome, setOutcome] = useState<{ kind: 'saved' | 'refused'; text: string; seq: number; aboutNumber: boolean } | null>(null);
  // Never restarted by clearing the line: the next line must be a new one to the focus effect and to the screen reader.
  const seq = useRef(0);
  const focused = useRef(0);
  // The press itself, ⛔ `isPending`: a second press in the same tick would still read `false`.
  const sending = useRef(false);
  const outcomeRef = useRef<HTMLParagraphElement>(null);
  const formShown = canEnter && membershipCheckId !== null;

  const say = (kind: 'saved' | 'refused', text: string, aboutNumber = false): void => {
    seq.current += 1;
    setOutcome({ kind, text, seq: seq.current, aboutNumber });
  };
  useEffect(() => {
    if (!formShown) setOutcome((prev) => (prev?.kind === 'saved' ? null : prev));
  }, [formShown]);
  // The line takes the focus when it is what the person should read next: a save (the field is empty again), or a refusal whose form is gone. A refusal with its
  // form still open is an alert, announced where they are. ONCE per line: a later reload of the page does not pull the focus back to it.
  useEffect(() => {
    if (outcome === null || focused.current === outcome.seq || (outcome.kind !== 'saved' && formShown)) return;
    focused.current = outcome.seq;
    outcomeRef.current?.focus();
  }, [outcome, formShown]);

  const submit = (): void => {
    if (sending.current || membershipCheckId === null) return;
    if (typedPaymentNumber(reference) === null) {
      say('refused', t.shape, true);
      return;
    }
    sending.current = true;
    setOutcome(null);
    enter.mutate(
      { request_id: requestId, payment_reference: reference, expected_live_check_id: membershipCheckId },
      {
        onSuccess: (done) => {
          sending.current = false;
          setReference('');
          setRequestId(newUuid());
          say('saved', t.saved[done.next]);
          enter.reset(); // ⛔ the reference kept in the mutation's `variables`
        },
        onError: (err) => {
          sending.current = false;
          say('refused', renewalReferenceErrorWords(err), refusesTheNumber(err));
          enter.reset();
        },
      },
    );
  };

  if (!formShown && outcome === null) return null;
  const helpId = `renewal-reference-help-${claimCaseId}`;
  const outcomeId = `renewal-reference-outcome-${claimCaseId}`;
  const invalid = outcome?.aboutNumber === true;
  return (
    <div className="flex flex-col gap-2 rounded border p-3" data-testid="renewal-reference">
      {formShown ? (
        <>
          <p id={helpId} className="text-sm">
            {t.help}
          </p>
          <label className="flex flex-col text-sm font-medium">
            {t.label}
            <input
              type="text"
              autoComplete="off"
              className="rounded border p-1 font-normal"
              maxLength={40}
              value={reference}
              readOnly={enter.isPending}
              aria-describedby={invalid ? `${helpId} ${outcomeId}` : helpId}
              aria-invalid={invalid || undefined}
              data-testid="renewal-reference-input"
              onChange={(e) => {
                setReference(e.target.value);
                setRequestId(newUuid()); // another number is another request
                setOutcome(null);
              }}
            />
          </label>
          <button
            type="button"
            className="self-start rounded border px-3 py-1 text-sm aria-disabled:opacity-50"
            aria-disabled={enter.isPending}
            data-testid="renewal-reference-submit"
            onClick={submit}
          >
            {t.submit}
          </button>
        </>
      ) : null}
      {outcome !== null ? (
        // Keyed by `seq`: the same words a second time are a NEW node — announced again.
        <p
          key={outcome.seq}
          id={outcomeId}
          ref={outcomeRef}
          tabIndex={-1}
          role={outcome.kind === 'saved' ? 'status' : 'alert'}
          className="text-sm"
          data-testid={outcome.kind === 'saved' ? 'renewal-reference-saved' : 'renewal-reference-refused'}
        >
          {outcome.text}
        </p>
      ) : null}
    </div>
  );
}

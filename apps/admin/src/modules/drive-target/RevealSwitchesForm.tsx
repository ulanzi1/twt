// Drive-target REVEAL switches (Story 11b.13; Story 11b.18).
//
// ⛔⛔ `super_admin` ONLY: `2026-09-04-190` **cl.7(c)** reserves REVEALING the target to the Trust. ⛔ Nobody SETS it: the system
// calculates it (`2026-09-07-204` cl.2). ⚠ This component is rendered ⛔ only when the SERVER answered the read — a `pariwar_admin`
// gets a **403** there and never sees it. ⛔ Never a client-side role check: it could not work (the key is
// pariwar-dimension and never appears in a session's global grant set).
//
// ⭐⭐ TWO INDEPENDENT SWITCHES, ⛔ NOT A TRI-STATE AND ⛔ NOT ORDERED LEVELS. Three of the four
// combinations are legal, and revealing to members without revealing publicly is the ORDINARY case.
// ⛔ Do not "simplify" this into one select — the two decisions are separable by ruling.
//
// ⚠ THE ONE REFUSED COMBINATION is surfaced HERE, in the form, rather than only discovered as a 422:
// public-revealed while members are hidden would show the unauthenticated internet MORE than a
// member of the Pariwar the figure belongs to (`2026-09-04-189` cl.3). ⚠ The client guard is a
// COURTESY; the boundary is the domain refusal AND a DB CHECK. ⛔ Do not remove either believing
// this covers it.

import type { ReactElement } from 'react';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';

import { resolveEn as t } from './i18n-en.js';

export interface RevealSwitchesFormProps {
  onSubmit: (payload: {
    visibility: { revealToMembers: boolean; revealToPublic: boolean };
    rationale: string;
  }) => void;
  pending: boolean;
  submitError?: string;
  /** The newest decision the page knows of. An unconfigured Pariwar is `false` / `false`. */
  current: { revealToMembers: boolean; revealToPublic: boolean };
  /** When that decision was recorded, and by whom. */
  recordedAt: string | null;
  changedBy: string | null;
  /** A save sent from here may have landed. The switches may then have moved and moved back without this page seeing it. */
  unknownOpen: boolean;
  resetToken: number;
  /** ⭐ Fired the instant an edit begins — the parent drops a stale "Saved" line (code review Pass 3). */
  onEdit?: () => void;
}

interface FormValues {
  rationale: string;
}

export function RevealSwitchesForm({
  onSubmit,
  pending,
  submitError,
  current,
  recordedAt,
  changedBy,
  unknownOpen,
  resetToken,
  onEdit,
}: RevealSwitchesFormProps): ReactElement {
  const [revealToMembers, setRevealToMembers] = useState(current.revealToMembers);
  const [revealToPublic, setRevealToPublic] = useState(current.revealToPublic);
  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors, isDirty },
  } = useForm<FormValues>({ defaultValues: { rationale: '' }, mode: 'onChange' });
  // The decision this form was last opened on, or last agreed with. An edit is measured against it, and so is a change by anybody.
  const [startedFrom, setStartedFrom] = useState({ ...current, recordedAt });
  const [submitAttempted, setSubmitAttempted] = useState(false);

  // ⭐ Re-seeds from the RECORDED posture on a save and whenever it changes — the form opens on the
  // truth, ⛔ never on a constant. ⚠ `rationale` is always blank: a justification
  // for a disclosure decision belongs to ONE decision.
  // ⚠⛔ RE-SEED ONLY AN UNTOUCHED FORM (Pass 2 / G3, decision D-C — BigDev option 2). ⛔ This used to
  // reset BOTH toggles AND the rationale on every change of the recorded posture, so a background
  // refetch wiped a disclosure decision the operator was in the middle of making.
  const differs = revealToMembers !== current.revealToMembers || revealToPublic !== current.revealToPublic;

  // ⚠ BOTH STEPS BELOW HAPPEN WHILE DRAWING, ⛔ not in an effect (React's way to adjust state when a prop changes: this drawing is thrown
  // away). In an effect the form was first drawn with the NEW record beside the OLD switches, and a person who was not editing was told
  // "the saved switches have changed since you started" for a moment, in a live region (code review 2026-12-28).
  const recordKey = `${String(current.revealToMembers)}|${String(current.revealToPublic)}|${recordedAt ?? ''}`;
  const [seen, setSeen] = useState({ recordKey, resetToken });
  if (seen.recordKey !== recordKey || seen.resetToken !== resetToken) {
    setSeen({ recordKey, resetToken });
    // A form nobody is editing follows the record. ⚠ "Editing" is asked against what the form was opened on, ⛔ not against the new record.
    const editing =
      isDirty || revealToMembers !== startedFrom.revealToMembers || revealToPublic !== startedFrom.revealToPublic;
    if (!editing || seen.resetToken !== resetToken) {
      setRevealToMembers(current.revealToMembers);
      setRevealToPublic(current.revealToPublic);
      setStartedFrom({ ...current, recordedAt });
    }
  }
  // After a save the reason is cleared: a justification belongs to ONE decision.
  useEffect(() => {
    reset({ rationale: '' });
    setSubmitAttempted(false);
  }, [resetToken, reset]);

  // Nothing typed and the same switches as the record: the next edit starts from here.
  useEffect(() => {
    if (!isDirty && !differs) setStartedFrom({ ...current, recordedAt });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `current` is a new object at every drawing
  }, [isDirty, differs, recordedAt]);

  // ⭐ Said ONLY while the saved switches differ from the chosen ones. ⛔ It does not say WHOSE change it is beyond the name on the record
  // (`2026-12-28-705`). ⚠ While a save of this person's has an unknown outcome, a newer record counts even with the old switches: their save
  // may have landed and somebody may have put the switches back, and saving again would replace that decision unseen.
  const changedUnderEdit =
    differs &&
    (current.revealToMembers !== startedFrom.revealToMembers ||
      current.revealToPublic !== startedFrom.revealToPublic ||
      (unknownOpen && recordedAt !== startedFrom.recordedAt));

  // ⛔ `member ≥ public` — the ONE forbidden combination. ⚠ ONE-WAY: members-without-public is never
  // refused.
  const orderInvalid = revealToPublic && !revealToMembers;
  // ⚠⛔ REACT-HOOK-FORM'S `required` DOES ⛔ NOT TRIM (verified in the installed 7.79.0: `isEmpty`
  // tests `=== ''`), so `'   '` PASSES it. ⇒ blank is checked here as well, or a whitespace-only
  // rationale would be submittable on the DISCLOSURE control and come back as a server 400.
  const rationaleIsBlank = (watch('rationale') ?? '').trim() === '';
  const blocked = pending || orderInvalid || rationaleIsBlank;
  const blockedReason = pending
    ? undefined
    : orderInvalid
      ? t('driveTarget.reveal.orderInvalid')
      : rationaleIsBlank
        ? t('driveTarget.form.blockedNeedsRationale')
        : undefined;

  const submit = handleSubmit((values) => {
    setSubmitAttempted(true);
    // ⛔ The button's `disabled` is a COURTESY, ⛔ not the guard: `handleSubmit` validates only the
    // registered `rationale`, so an implicit Enter submit / re-enable race could still fire the ONE
    // forbidden combination (public-revealed while members hidden) and get a generic 422 instead of
    // the inline message. The domain refusal + DB CHECK stay the boundary. 2026-09-06 review.
    if (orderInvalid) return;
    if (pending) return;
    // ⭐ Trimmed HERE too — RHF's `required` cannot see whitespace.
    if (values.rationale.trim() === '') return;
    // ⭐⭐ ⛔ NO DIRTY CHECK, DELIBERATELY — decision **D-D** (BigDev, 2026-09-06). An operator MAY save unchanged switches with a
    // fresh rationale: a re-affirmation (*"reaffirmed after the Panel meeting"*) IS a governed act, and the trail is the point.
    // The cost is accepted: it writes one more audit line and becomes the "last changed" entry. ⛔ Do not disable Save on unchanged
    // switches: that is a governance change and owes its own decision entry.
    onSubmit({
      visibility: { revealToMembers, revealToPublic },
      rationale: values.rationale.trim(),
    });
  });

  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={(e) => void submit(e)}
      aria-label={t('driveTarget.reveal.heading')}
    >
      <p className="text-sm">{t('driveTarget.reveal.intro')}</p>

      {/*
        ⭐⭐ FAMILY 13(d), THE SHARPEST INSTANCE. `orderInvalid` is a state AC4 RATIFIES as reachable
        and a test PINS — and ⛔ NEITHER checkbox the operator must change to clear it was marked
        invalid or linked to the message. ⇒ a screen-reader user heard the alert once, then found
        two unremarkable checkboxes with no route back to why. `aria-describedby` also binds
        `orderHint` (the `member ≥ public` rule) and `where` (which screens each switch controls)
        to the controls, so someone who tabs straight here meets them.
      */}
      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={revealToMembers}
          aria-disabled={pending}
          onChange={(e) => {
            if (pending) return;
            setRevealToMembers(e.target.checked);
            onEdit?.();
          }}
          aria-invalid={orderInvalid}
          aria-describedby={
            orderInvalid
              ? 'dt-reveal-order-hint dt-reveal-order-error dt-reveal-where'
              : 'dt-reveal-order-hint dt-reveal-where'
          }
          data-testid="drive-target-reveal-members"
        />
        {t('driveTarget.reveal.members')}
      </label>
      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={revealToPublic}
          aria-disabled={pending}
          onChange={(e) => {
            if (pending) return;
            setRevealToPublic(e.target.checked);
            onEdit?.();
          }}
          aria-invalid={orderInvalid}
          aria-describedby={
            orderInvalid
              ? 'dt-reveal-order-hint dt-reveal-order-error dt-reveal-where'
              : 'dt-reveal-order-hint dt-reveal-where'
          }
          data-testid="drive-target-reveal-public"
        />
        {t('driveTarget.reveal.public')}
      </label>
      <p id="dt-reveal-order-hint" className="text-xs opacity-60">
        {t('driveTarget.reveal.orderHint')}
      </p>
      {orderInvalid && (
        <p
          id="dt-reveal-order-error"
          role="alert"
          className="text-sm text-status-fail-fg"
          data-testid="drive-target-reveal-order-error"
        >
          {t('driveTarget.reveal.orderInvalid')}
        </p>
      )}
      {/* The live region is ALWAYS here; only its words come and go. Added together with its words, it is often not read out. */}
      <div
        role="status"
        className={changedUnderEdit ? 'rounded border border-status-warn-fg/40 bg-status-warn-fg/5 p-2 text-sm' : 'sr-only'}
        data-testid="drive-target-edit-status"
      >
        {changedUnderEdit && (
          <p data-testid="drive-target-reveal-changed-under-edit">{t('driveTarget.reveal.changedUnderEdit').replace('{name}', changedBy ?? '—')}</p>
        )}
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor="dt-reveal-rationale" className="text-sm font-medium">
          {t('driveTarget.reveal.rationaleLabel')}
        </label>
        <textarea
          id="dt-reveal-rationale"
          className="rounded border px-2 py-1"
          rows={3}
          // ⚠ Closed while a save is on its way (so are the switches): a success clears the form, and what was typed meanwhile was lost.
          // `readOnly` / `aria-disabled`, ⛔ not `disabled`: focus stays where it is.
          readOnly={pending}
          {...register('rationale', {
            required: t('driveTarget.form.rationaleRequired'),
            maxLength: { value: 2000, message: t('driveTarget.form.rationaleTooLong') },
            onChange: () => onEdit?.(),
          })}
          aria-invalid={errors.rationale !== undefined || (submitAttempted && rationaleIsBlank)}
          aria-describedby={
            errors.rationale
              ? 'dt-reveal-rationale-hint dt-reveal-rationale-error'
              : 'dt-reveal-rationale-hint'
          }
          data-testid="drive-target-reveal-rationale"
        />
        <p id="dt-reveal-rationale-hint" className="text-xs opacity-60">
          {t('driveTarget.reveal.rationaleHint')}
        </p>
        {errors.rationale && (
          <p id="dt-reveal-rationale-error" role="alert" className="text-sm text-status-fail-fg">
            {errors.rationale.message}
          </p>
        )}
      </div>

      {/* Which screens each switch controls. It must stay true: the three readers are `pool/public-read.ts` (the website's drive list),
          `pool/member-drive-list.ts` and `pool/member-drive-detail.ts` (the app). */}
      <p id="dt-reveal-where" className="text-xs opacity-70" data-testid="drive-target-reveal-where">
        {t('driveTarget.reveal.where')}
      </p>

      {/*
        ⚠⛔ `aria-disabled`, ⛔ NOT `disabled`. A `disabled` button is removed from the tab order and
        skipped by some AT browse modes, so a blank form would present a greyed-out control and ⛔ no
        text saying why (react-hook-form's `required` only appears after a submit ATTEMPT, which a
        disabled button prevents). ⇒ the button stays focusable, announces its blocked state, and
        names the reason. The guards are in `submit`.
      */}
      <button
        type="submit"
        aria-disabled={blocked}
        aria-busy={pending}
        aria-describedby={blockedReason ? 'dt-reveal-submit-blocked' : undefined}
        className="rounded bg-black px-4 py-2 text-white aria-disabled:opacity-60"
        data-testid="drive-target-reveal-submit"
      >
        {pending ? t('driveTarget.reveal.submitPending') : t('driveTarget.reveal.submit')}
      </button>
      <div role="status" className={blockedReason ? 'text-xs opacity-70' : 'sr-only'}>
        {blockedReason && <p id="dt-reveal-submit-blocked">{blockedReason}</p>}
      </div>

      {submitError && (
        <p role="alert" className="text-sm text-status-fail-fg" data-testid="drive-target-reveal-error">
          {submitError}
        </p>
      )}
    </form>
  );
}

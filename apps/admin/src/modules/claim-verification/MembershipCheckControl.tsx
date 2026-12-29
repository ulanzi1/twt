// The District Admin's MEMBERSHIP CHECK on the verifier console — Story 6.39 (Task 6; DL8, DL12; AC12).
//
// `2026-10-31-424` Q1 (a) C: an identity nobody has checked *"is checked first, by staff, from the death documents and
// the details on record, before any drive opens."* `2026-10-31-430` Q1 B: *"staff compare the date of death on the
// certificate with the date the fee was paid."*
//   · The FEE half is the SYSTEM's: the two dates and the result are SHOWN — the staff member sees the comparison and
//     records the check, but types neither date and cannot change the result (N3).
//   · The IDENTITY half is the STAFF MEMBER's, and only when nobody has checked the identity: the death documents on
//     the claim beside the details on record, then `confirmed` or `not confirmed` (a reason and a note). ⛔ Nothing is
//     pre-selected. "Not confirmed" makes the claim WAIT — it is ⛔ never a refusal (N5).
// PURE presentational — the route owns the preview query, the mutation, the open state and the claim keying, and mounts
// this ONLY for `membershipCheckGate.viewer.canCheckMembership` (judged server-side); the route's key stays the boundary.
// ⛔ Never colour alone: every state is WORDS. English only (the admin console's posture).

import type { MembershipCheckGateStatus, MembershipCheckPreviewResponse } from '@twt/contracts';
import { MEMBERSHIP_CHECK_IDENTITY_REASONS } from '@twt/contracts';
import type { ReactElement, ReactNode } from 'react';
import { useEffect, useState } from 'react';

import { DocumentPreview } from './DocumentPreview.js';
import { verifierConsoleEn } from './i18n-en.js';

const t = verifierConsoleEn.membershipCheck;

type IdentityJudgment = 'confirmed' | 'not_confirmed';
type IdentityReason = (typeof MEMBERSHIP_CHECK_IDENTITY_REASONS)[number];
const JUDGMENTS: readonly IdentityJudgment[] = ['confirmed', 'not_confirmed'];

/** One death document on the claim, as the console packet already carries it (a short-lived signed URL). */
export interface MembershipCheckDocument {
  readonly key: string;
  /** `death_certificate` | `hospital_record` | `ground_inspection_photo` | `original_certificate_photo` | another type. */
  readonly kind: string;
  readonly signedUrl: string;
  readonly contentType: string;
  readonly filename?: string;
}

export interface MembershipCheckSubmit {
  identity_outcome: 'not_required' | IdentityJudgment;
  identity_reason?: IdentityReason;
  note?: string;
}

export interface MembershipCheckControlProps {
  /** The console packet's section — the gate's own answer, known WITHOUT opening the control. */
  gate: MembershipCheckGateStatus;
  /** The claim's current death certificate is accepted (and its determination is current). */
  certificateAccepted: boolean;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** The audited preview — `undefined` until it has loaded. */
  preview: MembershipCheckPreviewResponse | undefined;
  loading?: boolean;
  loadError?: string | null;
  /** The details on record the console packet already carries (⛔ a second place that opens them). */
  memberRecord: { readonly name: string | null; readonly dateOfBirth: string | null };
  documents: readonly MembershipCheckDocument[];
  /** Resolves `true` when the check was recorded — the form clears ONLY then. */
  onSubmit: (input: MembershipCheckSubmit) => Promise<boolean>;
  processing?: boolean;
  error?: string | null;
  recorded?: boolean;
  /** ⭐ Story 6.39d — the form for a payment reference from the family (the route owns its write). Shown under the lapse. */
  renewalReference?: ReactNode;
}

/** Fill `{key}` slots with VALUES — a replacer function, so a value's `$&` / `$'` is never read as a pattern (code review 2026-11-27). */
function fill(template: string, values: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (slot, key: string) => values[key] ?? slot);
}

function fmt(iso: string): string {
  return new Date(iso).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'medium', timeStyle: 'short' });
}

/** The gate's state in WORDS — shown whether or not the control is open. */
export function membershipCheckGateWords(gate: MembershipCheckGateStatus): string {
  if (!gate.available) return t.approveBlocked.unavailable!;
  if (gate.passed) return t.passed;
  return t.approveBlocked[gate.reason ?? 'not_checked'] ?? t.approveBlocked.not_checked!;
}

/** ⭐ Story 6.39d — the RECORDED check says the membership had lapsed: the second round of T6a, and what the family's payment reference can be entered against. */
export function liveCheckSaysLapsed(preview: MembershipCheckPreviewResponse | undefined): boolean {
  const recorded = preview?.live_check?.lapse_outcome ?? null;
  return recorded !== null && recorded !== 'not_lapsed';
}

export function MembershipCheckControl(props: MembershipCheckControlProps): ReactElement {
  const { gate, preview, open } = props;
  const [judgment, setJudgment] = useState<IdentityJudgment | null>(null);
  const [reason, setReason] = useState<IdentityReason | null>(null);
  const [note, setNote] = useState('');
  const [incomplete, setIncomplete] = useState(false);

  // ⭐ A different certificate review, or a different live check, is a different judgement: start again.
  // Story 6.39a — a different bank-date record too (the comparison it feeds changed); ⭐ Story 6.39d — of either fee.
  const fingerprint = `${preview?.expected_live_review_id ?? '-'}|${preview?.live_check?.check_id ?? '-'}|${(preview?.fee_bank_date ?? preview?.renewal_bank_date)?.record_id ?? '-'}|${open ? 'open' : 'closed'}`;
  useEffect(() => {
    setJudgment(null);
    setReason(null);
    setNote('');
    setIncomplete(false);
  }, [fingerprint]);

  const identityRequired = preview?.identity_required === true;
  const ready = !identityRequired
    ? true
    : judgment === 'confirmed'
      ? true
      : judgment === 'not_confirmed'
        ? reason !== null && note.trim() !== ''
        : false;
  // The refusal clears itself once the form becomes valid — ⛔ only on the next submit attempt.
  useEffect(() => {
    if (ready) setIncomplete(false);
  }, [ready]);

  // ⭐ Story 3.17 (DL8 / DL11) — the member joined WITHOUT paying: judged by the day of Submit, with ⛔ payment to find.
  const submitted = preview !== undefined && preview.fee_date_source === 'submitted';
  // The check can be recorded only against an accepted certificate, inside the window, with the joining fee's record identified
  // — or, for a member who joined without paying, the day they pressed Submit.
  const recordable =
    preview !== undefined &&
    preview.window_open &&
    preview.expected_live_review_id !== null &&
    (preview.fee_receipt_found || submitted) &&
    preview.fee_outcome !== null &&
    // ⭐ Story 6.39b (DL7) — ⛔ readable joining wait ⇒ the POST is refused (`joining_wait_unreadable`): ⛔ offered.
    preview.joining_wait_found !== false &&
    // ⭐ Story 6.39c (AC2) — likewise a record of fees and lapses that cannot answer (`lapse_unreadable`).
    preview.lapse_found !== false;
  const outcomeWords = submitted ? t.submitOutcome : t.feeOutcome;
  const recordedCheckSaysLapsed = liveCheckSaysLapsed(preview);

  async function submit(): Promise<void> {
    if (!ready || !recordable) {
      setIncomplete(true);
      return;
    }
    setIncomplete(false);
    const trimmed = note.trim();
    await props.onSubmit({
      identity_outcome: identityRequired ? judgment! : 'not_required',
      ...(identityRequired && judgment === 'not_confirmed' ? { identity_reason: reason! } : {}),
      ...(trimmed !== '' ? { note: trimmed } : {}),
    });
  }

  return (
    <div className="flex flex-col gap-2" data-testid="membership-check-control">
      <p className="text-xs">{t.intro}</p>
      <p className="text-sm" data-testid="membership-check-gate" data-passed={gate.available && gate.passed ? 'true' : 'false'}>
        {membershipCheckGateWords(gate)}
      </p>

      {!props.certificateAccepted ? (
        // ⭐ Disabled WITH A LINE until a certificate is accepted — the comparison needs its date.
        <p className="text-sm" data-testid="membership-check-needs-certificate">
          {t.needsCertificate}
        </p>
      ) : (
        <>
          <button
            type="button"
            className="self-start text-sm underline"
            aria-expanded={open}
            data-testid="membership-check-disclosure"
            onClick={() => props.onOpenChange(!open)}
          >
            {open ? t.hide : t.show}
          </button>
          <p className="text-xs">{t.audited}</p>
        </>
      )}

      {open && props.certificateAccepted ? (
        props.loading ? (
          <p role="status" data-testid="membership-check-loading">
            {t.loading}
          </p>
        ) : props.loadError ? (
          <p role="alert" data-testid="membership-check-load-error">
            {props.loadError}
          </p>
        ) : preview ? (
          <div className="flex flex-col gap-3 rounded border p-3" data-testid="membership-check-body">
            {/* ── The fee half — the SYSTEM's comparison, shown (N3). ── */}
            <section aria-labelledby="membership-check-fee-heading" className="flex flex-col gap-1">
              <h4 id="membership-check-fee-heading" className="text-sm font-semibold">
                {submitted ? t.submitHeading : t.feeHeading}
              </h4>
              <dl className="grid grid-cols-[auto_1fr] gap-x-3 text-sm">
                <dt>{t.dateOfDeath}</dt>
                <dd data-testid="membership-check-date-of-death">{preview.date_of_death ?? t.recordUnknown}</dd>
                {submitted ? (
                  <>
                    <dt>{t.submitPressedOn}</dt>
                    <dd data-testid="membership-check-submitted-on">{preview.submitted_on ?? t.recordUnknown}</dd>
                  </>
                ) : (
                  <>
                    <dt>{t.feePaidOn}</dt>
                    <dd data-testid="membership-check-fee-paid-on">{preview.fee_paid_on ?? t.recordUnknown}</dd>
                  </>
                )}
              </dl>
              {preview.fee_outcome !== null ? (
                <p className="text-sm font-medium" data-testid="membership-check-fee-outcome" data-outcome={preview.fee_outcome}>
                  {outcomeWords[preview.fee_outcome]}
                </p>
              ) : null}
              {/* Story 6.39a, K1-P (`2026-11-27-513` item 1): the result rests on the BANK's date, not the "paid on" date above. */}
              {preview.fee_date_source === 'bank' ? (
                <p className="text-sm" data-testid="membership-check-fee-bank-result-note">
                  {t.feeBankDateResultNote}
                </p>
              ) : null}
              {!preview.fee_receipt_found && !submitted ? (
                <p role="alert" data-testid="membership-check-no-joining-fee">
                  {t.noFeeReceipt}
                </p>
              ) : (
                <p className="text-xs">{t.feeComputed}</p>
              )}
              {/* Story 6.39a — the bank-date record the comparison CONSIDERED (the SERVER says which date it used — DL6):
                  · used (`'bank'`) — DL11's line;
                  · considered but ⛔ earlier, so the recorded date is used — `2026-11-27-512` D1's line. */}
              {preview.fee_bank_date ? (
                <p className="text-sm" data-testid="membership-check-fee-bank-date" data-source={preview.fee_date_source}>
                  {fill(preview.fee_date_source === 'bank' ? t.feeBankDateUsed : t.feeBankDateNotEarlier, {
                    date: preview.fee_bank_date.bank_credit_date,
                    name: preview.fee_bank_date.recorded_by_display,
                  })}
                </p>
              ) : null}
              {/* `-473` Q1 B — a fee paid ON the day of death counts as after: the same note (`-474` item 3). The SERVER says
                  which outcomes stop the drive (N1 — ⛔ a second definition here; code review 2026-11-21). Story 6.39a: the
                  amended record-first note (DL11) ONLY for a blocking RECORDED date with ⛔ bank-date record considered — the
                  finance officer has not looked yet; once a bank date was considered (used or ⛔ earlier) TODAY's note stands
                  (`2026-11-27-512` D1). */}
              {preview.fee_blocks_approval ? (
                <p
                  className="text-sm"
                  data-testid="membership-check-fee-after-death-note"
                  data-source={preview.fee_date_source}
                >
                  {/* Story 3.17 — ⛔ finance-officer step for a member who joined without paying (DL11 item 3). */}
                  {submitted
                    ? t.submitAfterDeathNote
                    : preview.fee_bank_date === null
                      ? t.feeAfterDeathNoteRecorded
                      : t.feeAfterDeathNote}
                </p>
              ) : null}
              {/* ⭐ Story 6.39b (DL7, DL10 items 3, 4, 6) — the JOINING WAIT, the SYSTEM's comparison: its length and last day and
                  whether the death fell within it; the note ONLY when the WAIT — ⛔ the fee — holds the claim (TR11: the server's
                  `wait_blocks_approval`, ⛔ the outcome); ⛔ readable wait ⇒ the Super Admin line and ⛔ a form. */}
              {preview.joining_wait_found === false ? (
                <p role="alert" data-testid="membership-check-joining-wait-unreadable">
                  {t.joiningWaitUnreadable}
                </p>
              ) : preview.joining_wait_outcome !== null && preview.joining_wait_days !== null && preview.joining_wait_last_day !== null ? (
                <p className="text-sm font-medium" data-testid="membership-check-joining-wait" data-outcome={preview.joining_wait_outcome}>
                  {fill(t.joiningWaitOutcome[preview.joining_wait_outcome]!, {
                    days: String(preview.joining_wait_days),
                    lastDay: preview.joining_wait_last_day,
                  })}
                </p>
              ) : null}
              {preview.wait_blocks_approval === true ? (
                <p className="text-sm" data-testid="membership-check-joining-wait-note">
                  {t.joiningWaitNote}
                </p>
              ) : null}
              {/* ⭐ Story 6.39c (AC2; S5, S6, S10, S11) — the LAPSE, the SYSTEM's answer for the day of death; the note only when the LAPSE is
                  what holds the claim (the server's `lapse_blocks_approval`); a trustee's standing exception says so. */}
              {preview.lapse_found === false ? (
                <p role="alert" data-testid="membership-check-lapse-unreadable">
                  {t.lapseUnreadable}
                </p>
              ) : preview.lapse_outcome !== null ? (
                <p className="text-sm font-medium" data-testid="membership-check-lapse" data-outcome={preview.lapse_outcome} data-source={preview.lapse_date_source}>
                  {preview.lapsed_on === null || preview.days_from_lapse_to_death === null
                    ? preview.lapse_recorded_on !== null && preview.renewal_bank_date !== null
                      ? fill(t.lapseLiftedByBank, {
                          lapsed: preview.lapse_recorded_on,
                          date: preview.renewal_bank_date.bank_credit_date,
                          name: preview.renewal_bank_date.recorded_by_display,
                        })
                      : t.lapseOutcome.not_lapsed
                    : fill(preview.days_from_lapse_to_death === 1 ? t.lapseOutcome.lapsed_one_day : t.lapseOutcome.lapsed, {
                        date: preview.lapsed_on,
                        days: String(preview.days_from_lapse_to_death),
                      })}
                </p>
              ) : null}
              {/* ⭐ Story 6.39d (T5a, T5b) — the bank's date was considered and the lapse still stands. */}
              {preview.lapsed_on !== null && preview.renewal_bank_date !== null && preview.date_of_death !== null ? (
                <p className="text-sm" data-testid="membership-check-lapse-bank-date">
                  {fill(preview.renewal_bank_date.bank_credit_date >= preview.date_of_death ? t.lapseBankDateTooLate : t.lapseBankDateRanOut, {
                    lapsed: preview.lapsed_on,
                    date: preview.renewal_bank_date.bank_credit_date,
                    name: preview.renewal_bank_date.recorded_by_display,
                  })}
                </p>
              ) : null}
              {/* ⭐ Story 6.39d (T6, T6a) — a yearly fee was entered after the lapse and its bank date is not recorded: the finance officer looks before anyone
                  refuses. When the RECORDED check already says lapsed, a new one recorded too early cannot be sent back a second time. */}
              {preview.lapse_blocks_approval === true ? (
                <p className="text-sm" data-testid="membership-check-lapse-note">
                  {preview.renewal_entered_on === null || preview.renewal_bank_date !== null
                    ? t.lapseNote
                    : fill(recordedCheckSaysLapsed ? t.lapseFeeEnteredSecondRoundNote : t.lapseFeeEnteredNote, { date: preview.renewal_entered_on })}
                </p>
              ) : null}
              {props.renewalReference}
              {preview.lapse_exception_allowed_on !== null ? (
                <p className="text-sm" data-testid="membership-check-lapse-exception">
                  {fill(t.lapseExceptionAllowed, { date: preview.lapse_exception_allowed_on })}
                </p>
              ) : null}
            </section>

            {/* ── The details on record. ── */}
            <section aria-labelledby="membership-check-identity-heading" className="flex flex-col gap-1">
              <h4 id="membership-check-identity-heading" className="text-sm font-semibold">
                {t.identityHeading}
              </h4>
              <dl className="grid grid-cols-[auto_1fr] gap-x-3 text-sm">
                <dt>{t.kycRouteLabel}</dt>
                <dd data-testid="membership-check-kyc-route" data-route={preview.kyc_route}>
                  {t.kycRoute[preview.kyc_route]}
                </dd>
                <dt>{t.recordName}</dt>
                <dd data-testid="membership-check-record-name">{props.memberRecord.name ?? t.recordUnknown}</dd>
                <dt>{t.recordDateOfBirth}</dt>
                <dd data-testid="membership-check-record-dob">{props.memberRecord.dateOfBirth ?? t.recordUnknown}</dd>
                <dt>{t.recordPosting}</dt>
                <dd data-testid="membership-check-record-posting">{preview.latest_posting_district ?? t.recordUnknown}</dd>
                {/* Story 3.20 (`-633` Q3 B) — the latest designation on record. */}
                <dt>{t.recordDesignation}</dt>
                <dd data-testid="membership-check-record-designation">{preview.latest_designation ?? t.recordUnknown}</dd>
              </dl>
            </section>

            {/* ── The death documents on the claim (`-424`: "from the death documents and the details on record"). ── */}
            <section aria-labelledby="membership-check-documents-heading" className="flex flex-col gap-2" data-testid="membership-check-documents">
              <h4 id="membership-check-documents-heading" className="text-sm font-semibold">
                {t.documentsHeading}
              </h4>
              {props.documents.length === 0 ? (
                <p className="text-sm">{t.documentsNone}</p>
              ) : (
                props.documents.map((d) => (
                  <div key={d.key} data-testid="membership-check-document" data-kind={d.kind}>
                    <DocumentPreview
                      signedUrl={d.signedUrl}
                      contentType={d.contentType}
                      // A KNOWN kind always shows its words: the packet's `filename` is the raw document type
                      // (`death_certificate`) — found in the real-browser pass, ⛔ shown to staff as a code.
                      filename={t.documentLabel[d.kind] ?? d.filename ?? d.kind}
                    />
                  </div>
                ))
              )}
            </section>

            {preview.live_check ? (
              <p className="text-sm" data-testid="membership-check-live">
                <span className="font-medium">{t.liveHeading}:</span> {outcomeWords[preview.live_check.fee_outcome]} ·{' '}
                {t.liveIdentity[preview.live_check.identity_outcome]}
                {preview.live_check.identity_reason ? <> — {t.reasons[preview.live_check.identity_reason]}</> : null} {t.liveBy}{' '}
                {preview.live_check.decided_by_display} {t.liveOn} {fmt(preview.live_check.decided_at)}
              </p>
            ) : null}

            {/* ── The form. ── */}
            {!preview.window_open ? (
              <p className="text-sm" data-testid="membership-check-window-closed">
                {t.windowClosed}
              </p>
            ) : preview.expected_live_review_id === null ? (
              <p className="text-sm" data-testid="membership-check-needs-certificate">
                {t.needsCertificate}
              </p>
            ) : recordable ? (
              <div className="flex flex-col gap-2" data-testid="membership-check-form">
                {identityRequired ? (
                  <fieldset className="flex flex-col gap-2" data-testid="membership-check-identity" aria-describedby="membership-check-criterion">
                    <legend className="text-sm font-medium">{t.identityLegend}</legend>
                    <p id="membership-check-criterion" className="text-xs" data-testid="membership-check-criterion">
                      {t.identityCriterion}
                    </p>
                    {JUDGMENTS.map((j) => (
                      <label key={j} className="flex items-center gap-2 text-sm">
                        <input
                          type="radio"
                          name="membership-check-identity"
                          value={j}
                          checked={judgment === j}
                          onChange={() => setJudgment(j)}
                          data-testid={`membership-check-identity-${j}`}
                        />
                        {t.identityOutcome[j]}
                      </label>
                    ))}
                  </fieldset>
                ) : (
                  <p className="text-sm" data-testid="membership-check-identity-not-required">
                    {t.identityNotRequired}
                  </p>
                )}

                {identityRequired && judgment === 'not_confirmed' ? (
                  <>
                    <fieldset className="flex flex-col gap-2" data-testid="membership-check-reasons">
                      <legend className="text-sm">{t.reasonLegend}</legend>
                      {MEMBERSHIP_CHECK_IDENTITY_REASONS.map((r) => (
                        <label key={r} className="flex items-center gap-2 text-sm">
                          <input
                            type="radio"
                            name="membership-check-reason"
                            value={r}
                            checked={reason === r}
                            onChange={() => setReason(r)}
                            data-testid={`membership-check-reason-${r}`}
                          />
                          {t.reasons[r]}
                        </label>
                      ))}
                    </fieldset>
                    <p className="text-xs" data-testid="membership-check-not-confirmed-help">
                      {t.notConfirmedHelp}
                    </p>
                  </>
                ) : null}

                <label className="flex flex-col text-sm">
                  {t.note}
                  <textarea
                    value={note}
                    maxLength={2000}
                    onChange={(e) => setNote(e.target.value)}
                    aria-describedby="membership-check-note-help"
                    data-testid="membership-check-note"
                  />
                </label>
                <p id="membership-check-note-help" className="text-xs">
                  {identityRequired && judgment === 'not_confirmed' ? t.noteHelpRequired : t.noteHelpOptional}
                </p>

                {incomplete ? (
                  <p role="alert" data-testid="membership-check-incomplete">
                    {judgment === 'not_confirmed' ? t.incompleteNotConfirmed : t.incompleteIdentity}
                  </p>
                ) : null}
                <button
                  type="button"
                  className="self-start rounded bg-accent px-3 py-1 text-sm font-semibold text-white aria-disabled:opacity-50"
                  disabled={props.processing}
                  aria-disabled={!ready || Boolean(props.processing)}
                  data-testid="membership-check-submit"
                  onClick={() => void submit()}
                >
                  {t.submit}
                </button>
              </div>
            ) : null}
          </div>
        ) : null
      ) : null}

      {props.error ? (
        <p role="alert" data-testid="membership-check-error">
          {props.error}
        </p>
      ) : null}
      {props.recorded && !props.error ? (
        <p role="status" data-testid="membership-check-recorded">
          {t.recorded}
        </p>
      ) : null}
    </div>
  );
}

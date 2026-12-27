// Trustee fixed-amount schedule page — Story 7.5 (Task 6; AC1/AC3). The [SURFACE] demoable.
//
// Shows the current effective amount + the full schedule history (standard + emergency, with the
// immutable Emergency Adjustment Records read-only), a standard-change form (a date picker enforcing
// the +90d floor client-side — the server is the REAL gate), and an emergency-override form
// (documented-reason + panel roster + step-up prompt). `pariwarId` is a prop (from the route) so the
// page is testable without a router (the CycleFreezePage precedent). NO client-side grant gate —
// both keys are per-Pariwar grants, so the REAL boundary is the server's requirePermissionHook (+
// requireStepUp on the emergency route); a non-holder / un-elevated actor sees the API 403 here.

import type { ReactElement } from 'react';
import { useEffect, useRef, useState } from 'react';

import { ApiError, isOutcomeUnknown } from '../../api/client.js';
import {
  attemptKey,
  FIXED_AMOUNT_VERSION_CONFLICT,
  noteAttemptOutcome,
  sameAttemptBody,
  useApplyFixedAmountEmergency,
  useFixedAmountEligibleAttestors,
  useFixedAmountView,
  useRequestStepUp,
  useScheduleFixedAmountChange,
  useVerifyStepUp,
  type AttemptKey,
} from '../../api/hooks.js';
import { resolveEn as t } from './i18n-en.js';
import { localDatetimeInDays } from './local-datetime.js';

export interface FixedAmountPageProps {
  pariwarId: string;
}

/** The step-up action context the emergency route is gated on (must match the server's requireStepUp arg). */
const EMERGENCY_STEP_UP_CONTEXT = 'pool_fixed_amount_emergency';

function errorMessage(error: unknown): string | undefined {
  if (!error) return undefined;
  if (error instanceof ApiError) return `${error.code}: ${error.message}`;
  return error instanceof Error ? error.message : 'Something went wrong.';
}

/**
 * A failed SAVE (Story 11b.24, S7). ⛔ Kept apart from `errorMessage`, which also serves the load: only a save can leave the person not
 * knowing whether it happened.
 */
function saveErrorMessage(error: unknown): string | undefined {
  if (!error) return undefined;
  if (isOutcomeUnknown(error)) return t('fixedAmount.save.noConnection');
  if (error instanceof ApiError) {
    if (error.code === FIXED_AMOUNT_VERSION_CONFLICT) return t('fixedAmount.save.versionConflict');
    if (error.code === 'pool.fixed_amount_idempotency_in_progress') return t('fixedAmount.save.stillSaving');
  }
  return errorMessage(error);
}

/**
 * The version one form sends (Story 11b.24, S2): it follows `newest` while the form is not being edited, and stays where it was while
 * it is. So a change that arrives during an edit is refused by the server instead of being replaced by a decision made without it.
 * (State set during render, ⛔ not an effect: no render ever pairs an unedited form with an old version.)
 */
function useSeenVersion(newest: number | null, editing: boolean): number | null {
  const [seen, setSeen] = useState(newest);
  if (!editing && seen !== newest) setSeen(newest);
  return editing ? seen : newest;
}

/** The higher of two versions; `null` only when there is neither. */
function newer(a: number | null, b: number | null): number | null {
  if (a === null || b === null) return a ?? b;
  return Math.max(a, b);
}

/** Local wall time ~91 days out — the default the standard-change date picker suggests (server re-checks). */
function defaultStandardEffectiveFrom(): string {
  return localDatetimeInDays(91);
}

/** The `min` attribute for the standard-change picker — 90 days out (the server's real floor; the
 *  picker rejects an earlier pick client-side instead of only discovering it after a round-trip 400).
 *  ⛔ The SERVER is the real gate: this literal duplicates `FIXED_AMOUNT_NOTICE_DAYS` because the admin
 *  app does not import @twt/domain. Convenience only — never the boundary. */
const STANDARD_EFFECTIVE_FROM_MIN = localDatetimeInDays(90);

export function FixedAmountPage({ pariwarId }: FixedAmountPageProps): ReactElement {
  const view = useFixedAmountView(pariwarId);
  // ⚠ CONVENIENCE, NEVER THE BOUNDARY (the file-header posture, restated). The server re-checks every
  // submitted actor on the emergency POST whether or not this list loaded, so a 403/failure here
  // degrades the picker, never the guarantee.
  const attestors = useFixedAmountEligibleAttestors(pariwarId);
  const standard = useScheduleFixedAmountChange(pariwarId);
  const emergency = useApplyFixedAmountEmergency(pariwarId);
  const requestStepUp = useRequestStepUp();
  const verifyStepUp = useVerifyStepUp();

  // Standard-change form.
  const [stdAmount, setStdAmount] = useState('');
  // `…Start` is the date the form was opened with: a date the person has not touched is not an edit.
  const [stdStart, setStdStart] = useState(() => defaultStandardEffectiveFrom());
  const [stdEffectiveFrom, setStdEffectiveFrom] = useState(stdStart);

  // Emergency-override form.
  const [emgAmount, setEmgAmount] = useState('');
  const [emgStart, setEmgStart] = useState(() => localDatetimeInDays(0));
  const [emgEffectiveFrom, setEmgEffectiveFrom] = useState(emgStart);
  const [emgReason, setEmgReason] = useState('');
  // ⭐ Story 10.13 (AC2) — the panel is now a SELECTION over the eligible-attestor directory, not free
  // text. A Set (not an array) so toggling is O(1) and a double-click cannot produce a duplicate at all
  // — the client-side de-dupe the textarea needed is now structural.
  const [emgPanel, setEmgPanel] = useState<ReadonlySet<string>>(() => new Set());

  // Review Findings, patch 4 — prune a checked selection the moment the eligible-attestor list no
  // longer contains it (e.g. a background refetch shrinks it because a grant was revoked). Without
  // this, a hidden actor id could stay in `emgPanel` — no visible checkbox for it, but still submitted.
  useEffect(() => {
    const eligibleIds = attestors.data?.attestors;
    if (!eligibleIds) return; // still loading / errored — nothing to reconcile against yet.
    const validIds = new Set(eligibleIds.map((a) => a.actor_id));
    setEmgPanel((prev) => {
      const pruned = new Set([...prev].filter((id) => validIds.has(id)));
      return pruned.size === prev.size ? prev : pruned;
    });
  }, [attestors.data]);

  const [stepUpRequired, setStepUpRequired] = useState(false);
  const [otp, setOtp] = useState('');

  // ── A stale save is refused, and a retry is not a second change (Story 11b.24, `2026-12-26-668`) ──
  // The version to send is the NEWEST in the schedule, ⛔ not `effective_version`: a change scheduled ahead is newer than the amount in
  // force. After a save its own answer counts too, so the person is not refused because of their own last change when the reload
  // after it failed.
  const [savedVersion, setSavedVersion] = useState<number | null>(null);
  const newestVersion = newer(view.data?.schedule[0]?.version ?? null, savedVersion);
  const stdEditing = stdAmount !== '' || stdEffectiveFrom !== stdStart;
  const emgEditing = emgAmount !== '' || emgReason !== '' || emgPanel.size > 0 || emgEffectiveFrom !== emgStart;
  const stdVersion = useSeenVersion(newestVersion, stdEditing);
  const emgVersion = useSeenVersion(newestVersion, emgEditing);
  // One `Idempotency-Key` per attempt: the same body keeps its key, an edited one gets a new key.
  const stdAttempt = useRef<AttemptKey | null>(null);
  const emgAttempt = useRef<AttemptKey | null>(null);

  // After a successful save the WHOLE form starts again, date included: a date left behind would count as an edit and keep the old
  // version, and the person's next change would be refused.
  const resetStandard = (): void => {
    const start = defaultStandardEffectiveFrom();
    setStdAmount('');
    setStdStart(start);
    setStdEffectiveFrom(start);
  };
  const resetEmergency = (): void => {
    const start = localDatetimeInDays(0);
    setEmgAmount('');
    setEmgStart(start);
    setEmgEffectiveFrom(start);
    setEmgReason('');
    setEmgPanel(new Set());
  };

  const submitStandard = (): void => {
    const amount = Number(stdAmount);
    if (!Number.isInteger(amount) || amount <= 0) return;
    if (!stdEffectiveFrom) return; // an emptied date field must not reach `new Date('')` (Invalid Date)
    // ⚠ After a save whose outcome is unknown, the same change entered again is the SAME attempt: it goes out with the version, and
    // so the key, it had (`sameAttemptBody`). Otherwise it was saved a second time.
    const body = sameAttemptBody(
      stdAttempt,
      { expected_version: stdVersion, fixed_amount: amount, effective_from: new Date(stdEffectiveFrom).toISOString() },
      'expected_version',
    );
    standard.mutate(
      { body, idempotencyKey: attemptKey(stdAttempt, body) },
      {
        onSuccess: ({ entry }) => {
          stdAttempt.current = null;
          setSavedVersion((v) => newer(v, entry.version));
          resetStandard();
        },
        onError: (err) => noteAttemptOutcome(stdAttempt, err, FIXED_AMOUNT_VERSION_CONFLICT),
      },
    );
  };

  /** The selected roster, ordered deterministically so two identical selections submit identically. */
  const panelActorIds = (): string[] => [...emgPanel].sort();

  const togglePanelMember = (actorId: string): void => {
    setEmgPanel((prev) => {
      const next = new Set(prev);
      if (next.has(actorId)) next.delete(actorId);
      else next.add(actorId);
      return next;
    });
  };

  const runEmergency = (): void => {
    const amount = Number(emgAmount);
    if (!Number.isInteger(amount) || amount <= 0) return;
    if (!emgEffectiveFrom) return; // an emptied date field must not reach `new Date('')` (Invalid Date)
    const panel = panelActorIds();
    // A lone actor is not a "panel" (POOL_FIXED_AMOUNT_PANEL_MIN — server rejects too).
    if (panel.length < 2 || emgReason.trim() === '') return;
    const body = sameAttemptBody(
      emgAttempt,
      {
        expected_version: emgVersion,
        fixed_amount: amount,
        effective_from: new Date(emgEffectiveFrom).toISOString(),
        documented_reason: emgReason.trim(),
        panel_actor_ids: panel,
      },
      'expected_version', // the same change again after a lost answer: see `submitStandard`
    );
    emergency.mutate(
      // The step-up re-send below passes the same body, so it carries the same version and the same key.
      { body, idempotencyKey: attemptKey(emgAttempt, body) },
      {
        onSuccess: ({ entry }) => {
          emgAttempt.current = null;
          setSavedVersion((v) => newer(v, entry.version));
          resetEmergency();
          setStepUpRequired(false);
          setOtp('');
          requestStepUp.reset();
        },
        onError: (err) => {
          // ⚠ A step-up prompt in answer to a RETRY must not erase "the first try may have been saved": the mark is on the attempt.
          noteAttemptOutcome(emgAttempt, err, FIXED_AMOUNT_VERSION_CONFLICT);
          // A step-up-required 403 is the SIGNAL to elevate — not a hard error (the cycle-freeze precedent).
          if (err instanceof ApiError && err.code === 'auth.step_up_required') setStepUpRequired(true);
        },
      },
    );
  };

  const verify = (): void => {
    const code = otp.trim();
    if (code === '') return;
    verifyStepUp.mutate(code, {
      onSuccess: () => {
        setStepUpRequired(false);
        setOtp('');
        requestStepUp.reset();
        runEmergency(); // re-submit the emergency override now that the session is elevated
      },
    });
  };

  const data = view.data;
  const eligible = attestors.data?.attestors ?? [];

  // ⚠ The emergency form is BUSY while its save OR the step-up verification is in progress: the verification sends the save itself
  // when it succeeds. With "Apply" still open during it, two saves could be in flight, and the first one's answer (a lost one
  // included) was then never handled; with the fields open, the save went out with values that were no longer on screen.
  const emgBusy = emergency.isPending || verifyStepUp.isPending;

  // ONE message per form, the first that applies (S4): a save error, then "changed while editing", then the last success.
  // ⛔ "Changed while editing" is not said while a save is in progress: the newer version is then usually the person's own.
  const stdError = saveErrorMessage(standard.error);
  const stdChanged = !stdError && stdEditing && !standard.isPending && stdVersion !== newestVersion;
  // A step-up-required 403 is the signal to elevate, ⛔ not an error to show.
  const stepUpSignal = emergency.error instanceof ApiError && emergency.error.code === 'auth.step_up_required';
  const emgError = stepUpSignal ? undefined : saveErrorMessage(emergency.error);
  const emgChanged = !emgError && emgEditing && !emergency.isPending && emgVersion !== newestVersion;

  return (
    <div className="flex flex-col gap-6">
      <header>
        <h1 className="text-lg font-semibold">Fixed contribution amount — schedule &amp; changes</h1>
        <p className="text-sm opacity-70">{t('fixedAmount.header.subtitle')}</p>
      </header>

      {/* ⚠ A failed RELOAD sets `isError` while the schedule is still held. The forms are hidden only when there is no schedule at all:
          one lost connection must not take away what the person typed, or the message about their save (Story 11b.24, S6). */}
      {view.isError && (
        <p role="alert" className="text-status-fail-fg">
          {errorMessage(view.error)}
        </p>
      )}
      {!data ? (
        !view.isError && <p role="status">Loading schedule…</p>
      ) : (
        <>
          <section aria-label="Current effective amount" className="rounded border p-4">
            <h2 className="mb-1 text-sm font-semibold uppercase tracking-wide opacity-70">Effective now</h2>
            {data.effective_amount !== null ? (
              <p className="text-sm">
                ₹{data.effective_amount} (schedule version {data.effective_version})
              </p>
            ) : (
              <p className="text-sm text-status-warn-fg">
                No effective amount configured — pool spawn will fail until a change is scheduled.
              </p>
            )}
          </section>

          {/* ⭐ Story 10.13 (AC4) — the SCHEDULED value, in its OWN labelled region between "Effective
              now" and the change forms. ⛔ Deliberately NOT another row in the undifferentiated history
              list below: that list is where this value hid, because a future-dated entry looks exactly
              like a past one there. A trustee about to schedule a change needs to see what is ALREADY
              coming before they add to it. */}
          <section aria-label="Scheduled change" className="rounded border p-4">
            <h2 className="mb-1 text-sm font-semibold uppercase tracking-wide opacity-70">
              {t('fixedAmount.scheduled.heading')}
            </h2>
            {data.upcoming ? (
              <>
                <p className="text-sm">
                  ₹{data.upcoming.fixed_amount} {t('fixedAmount.scheduled.from')}{' '}
                  {new Date(data.upcoming.effective_from).toLocaleDateString()} (
                  {t('fixedAmount.scheduled.versionLabel')} {data.upcoming.version}, {data.upcoming.change_type})
                </p>
                <p className="mt-1 text-xs opacity-70">{t('fixedAmount.scheduled.hint')}</p>
              </>
            ) : (
              <p className="text-sm opacity-70">{t('fixedAmount.scheduled.none')}</p>
            )}
          </section>

          <section aria-label="Standard change" className="rounded border p-4">
            <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide opacity-70">
              Schedule a standard change (90-day notice)
            </h2>
            <div className="flex flex-wrap items-end gap-3">
              <label className="flex flex-col text-xs">
                <span className="opacity-70">New amount (₹, whole rupees)</span>
                <input
                  className="rounded border px-2 py-1 text-sm"
                  inputMode="numeric"
                  value={stdAmount}
                  // ⚠ Closed while the save is in progress: the form is reset when the answer comes, and what was typed meanwhile
                  // would be wiped without a word (code review 2026-12-27). The same on every field of both forms.
                  disabled={standard.isPending}
                  onChange={(e) => setStdAmount(e.target.value)}
                />
              </label>
              <label className="flex flex-col text-xs">
                <span className="opacity-70">Effective from (≥ 90 days out)</span>
                <input
                  type="datetime-local"
                  className="rounded border px-2 py-1 text-sm"
                  min={STANDARD_EFFECTIVE_FROM_MIN}
                  value={stdEffectiveFrom}
                  disabled={standard.isPending}
                  onChange={(e) => setStdEffectiveFrom(e.target.value)}
                />
              </label>
              <button
                type="button"
                className="rounded bg-black px-4 py-2 text-sm text-white disabled:opacity-50"
                disabled={standard.isPending}
                onClick={submitStandard}
              >
                Schedule change
              </button>
            </div>
            {stdError && (
              <p role="alert" className="mt-2 text-sm text-status-fail-fg">
                {stdError}
              </p>
            )}
            {/* ⚠ The `role="status"` element is ALWAYS on the page and only its text comes and goes: a status element added with its
                text already in it is not reliably spoken by a screen reader (checklist family 13 (d); code review 2026-12-27).
                The success line and "changed while editing" both arrive inside it. */}
            <div role="status">
              {standard.isSuccess && !stdChanged && (
                <p className="mt-2 text-sm text-status-ok-fg">
                  Scheduled version {standard.data?.entry.version} — ₹{standard.data?.entry.fixed_amount} effective{' '}
                  {standard.data ? new Date(standard.data.entry.effective_from).toLocaleDateString() : ''}.
                </p>
              )}
              {stdChanged && <p className="mt-2 text-sm text-status-warn-fg">{t('fixedAmount.save.changedWhileEditing')}</p>}
            </div>
          </section>

          <section aria-label="Emergency override" className="rounded border border-status-warn-fg p-4">
            <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide opacity-70">
              Emergency adjustment override
            </h2>
            <p className="mb-2 text-xs text-status-warn-fg">
              The documented reason MUST be a policy/operational justification — reserve adequacy, inflation,
              regulatory change, actuarial review, or financial sustainability — and MUST NOT contain any
              member-specific information. This is a permanent, immutable attestation record.
            </p>
            <div className="flex flex-col gap-3">
              <div className="flex flex-wrap items-end gap-3">
                <label className="flex flex-col text-xs">
                  <span className="opacity-70">New amount (₹, whole rupees)</span>
                  <input
                    className="rounded border px-2 py-1 text-sm"
                    inputMode="numeric"
                    value={emgAmount}
                    disabled={emgBusy}
                    onChange={(e) => setEmgAmount(e.target.value)}
                  />
                </label>
                <label className="flex flex-col text-xs">
                  <span className="opacity-70">Effective from (may be immediate)</span>
                  <input
                    type="datetime-local"
                    className="rounded border px-2 py-1 text-sm"
                    value={emgEffectiveFrom}
                    disabled={emgBusy}
                    onChange={(e) => setEmgEffectiveFrom(e.target.value)}
                  />
                </label>
              </div>
              <label className="flex flex-col text-xs">
                <span className="opacity-70">Documented reason (policy/operational only — never member-specific)</span>
                <textarea
                  className="rounded border px-2 py-1 text-sm"
                  rows={2}
                  value={emgReason}
                  disabled={emgBusy}
                  onChange={(e) => setEmgReason(e.target.value)}
                />
              </label>
              {/* ⭐ Story 10.13 (AC2) — the eligible-attestor PICKER, replacing the raw-UUID textarea.
                  ⚠ Loading / error / empty render OUTSIDE the list, never as rows inside it: a list that
                  crosses empty→populated in place is a known hazard, and keeping the states separate is
                  the discipline regardless of renderer ([[project_fabric_flatlist_empty_populated_crash]]).
                  ⚠ A 403 here is a settled authorization fact (you hold the set key, not the emergency
                  key) and gets its OWN message — never a generic failure that reads as an outage. */}
              <fieldset className="flex flex-col gap-1 text-xs">
                <legend className="opacity-70">{t('fixedAmount.panel.heading')}</legend>
                <p className="opacity-70">{t('fixedAmount.panel.hint')}</p>
                {/* ⚠ A failed RELOAD of the list sets `isError` while the list is still held. The list then stays, with the error above
                    it: the ticks are still sent with the form, so the person must be able to see and change them (Story 11b.24
                    code review, the S6 shape). */}
                {attestors.isError && (
                  <p role="alert" className="text-status-fail-fg">
                    {attestors.error instanceof ApiError && attestors.error.status === 403
                      ? t('fixedAmount.panel.forbidden')
                      : t('fixedAmount.panel.error')}
                  </p>
                )}
                {attestors.isLoading ? (
                  <p role="status">{t('fixedAmount.panel.loading')}</p>
                ) : !attestors.data ? null : eligible.length === 0 ? (
                  <p role="status" className="text-status-warn-fg">
                    {t('fixedAmount.panel.empty')}
                  </p>
                ) : (
                  <>
                    {eligible.length < 2 && (
                      <p role="status" className="text-status-warn-fg">
                        {t('fixedAmount.panel.insufficient')}
                      </p>
                    )}
                    <ul className="flex flex-col gap-1">
                      {eligible.map((a) => (
                        <li key={a.actor_id}>
                          <label className="flex items-center gap-2">
                            <input
                              type="checkbox"
                              checked={emgPanel.has(a.actor_id)}
                              disabled={emgBusy}
                              onChange={() => togglePanelMember(a.actor_id)}
                            />
                            {/* Display NAME is what a trustee recognises; the actor id is what is
                                submitted. Showing the raw UUID as the label was the old surface's
                                real defect — it made the roster unreviewable by the person signing it. */}
                            <span>{a.display_name}</span>
                          </label>
                        </li>
                      ))}
                    </ul>
                    <p className="opacity-70">
                      {emgPanel.size} {t('fixedAmount.panel.selectedCount')} · {t('fixedAmount.panel.recordNote')}
                    </p>
                  </>
                )}
              </fieldset>
              <button
                type="button"
                className="w-fit rounded bg-status-fail-fg px-4 py-2 text-sm text-white disabled:opacity-50"
                disabled={emgBusy}
                onClick={runEmergency}
              >
                Apply emergency override
              </button>
            </div>

            {stepUpRequired && (
              <div className="mt-3 flex flex-col gap-2 rounded border border-dashed p-3">
                <p className="text-sm">This action requires step-up verification.</p>
                <button
                  type="button"
                  className="w-fit rounded border px-3 py-1 text-sm disabled:opacity-50"
                  disabled={requestStepUp.isPending}
                  onClick={() => requestStepUp.mutate(EMERGENCY_STEP_UP_CONTEXT)}
                >
                  Send verification code
                </button>
                {requestStepUp.isSuccess && (
                  <div className="flex items-end gap-2">
                    <label className="flex flex-col text-xs">
                      <span className="opacity-70">Enter code</span>
                      <input
                        className="rounded border px-2 py-1 text-sm"
                        value={otp}
                        onChange={(e) => setOtp(e.target.value)}
                      />
                    </label>
                    <button
                      type="button"
                      className="rounded bg-black px-3 py-1 text-sm text-white disabled:opacity-50"
                      disabled={emgBusy || otp.trim() === ''}
                      onClick={verify}
                    >
                      Verify &amp; apply
                    </button>
                  </div>
                )}
                {errorMessage(verifyStepUp.error) && (
                  <p role="alert" className="text-xs text-status-fail-fg">
                    {errorMessage(verifyStepUp.error)}
                  </p>
                )}
              </div>
            )}

            {emgError && (
              <p role="alert" className="mt-2 text-sm text-status-fail-fg">
                {emgError}
              </p>
            )}
            <div role="status">
              {emergency.isSuccess && !emgChanged && (
                <p className="mt-2 text-sm text-status-ok-fg">
                  Emergency override applied — version {emergency.data?.entry.version}, ₹
                  {emergency.data?.entry.fixed_amount}.
                </p>
              )}
              {emgChanged && <p className="mt-2 text-sm text-status-warn-fg">{t('fixedAmount.save.changedWhileEditing')}</p>}
            </div>
          </section>

          <section aria-label="Schedule history" className="rounded border p-4">
            <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide opacity-70">Schedule history</h2>
            {data.schedule.length === 0 ? (
              <p className="text-sm opacity-60">No schedule entries yet.</p>
            ) : (
              <ul className="flex flex-col gap-2">
                {data.schedule.map((entry) => (
                  <li key={entry.version} className="rounded border p-3 text-sm">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold">v{entry.version}</span>
                      <span>₹{entry.fixed_amount}</span>
                      <span
                        className={
                          entry.change_type === 'emergency'
                            ? 'rounded bg-status-fail-fg px-1.5 py-0.5 text-xs text-white'
                            : 'rounded border px-1.5 py-0.5 text-xs opacity-70'
                        }
                      >
                        {entry.change_type}
                      </span>
                      <span className="text-xs opacity-60">
                        {new Date(entry.effective_from).toLocaleDateString()} →{' '}
                        {entry.effective_until ? new Date(entry.effective_until).toLocaleDateString() : 'open'}
                      </span>
                    </div>
                    {entry.emergency_record && (
                      <div className="mt-2 rounded bg-black/5 p-2 text-xs">
                        <p className="font-semibold">Emergency Adjustment Record (immutable)</p>
                        <p>Reason: {entry.emergency_record.documented_reason}</p>
                        <p>
                          Attested by {entry.emergency_record.attested_display} on{' '}
                          {new Date(entry.emergency_record.attested_at).toLocaleString()}
                        </p>
                        <p>
                          Panel:{' '}
                          {entry.emergency_record.panel.map((m) => m.actor_display).join(', ')}
                        </p>
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            )}
            {data.schedule_has_more && (
              <p className="mt-2 text-xs opacity-60">Older entries exist and are not shown on this page.</p>
            )}
          </section>
        </>
      )}
    </div>
  );
}

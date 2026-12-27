// Nominee-bank masking-schedule page (Story 11b.3a, Task 5; AC5, AC6) — the [SURFACE] deliverable.
//
// ⭐⭐ THE PROJECT'S FIRST SELF-SERVE PRESENTATION-TOGGLE UI, and that is recorded rather than
// discovered. Story 11a.1 shipped ⛔ NO admin toggle screen, deliberately, as a scope boundary:
// presentation changes were governed by a WRITE PATH with required rationale + actor + audit anchor
// and ⛔ no screen at all. ⛔ That was ⛔ not a reason to refuse this screen — `2026-09-02-178` put
// the authority centrally, and a lever with no surface is what `2026-08-21-147` cl.1(c) withdrew as
// an acceptable answer for the sibling kill switch.
//
// A `super_admin` reads what is in force, sees who last set it and why, and changes it in EVERY
// direction with a required reason — ⛔ without database access.
//
// `pariwarId` is a prop (from the route) so the page is testable without a router (the
// directory-publication / degraded-mode / feature-flags precedent).
//
// ⛔ NO client-side capability check. `pariwar.manage_nominee_bank_masking` is a PARIWAR-dimension
// grant and never appears in an admin session's global grant set, so a client gate modelled on the
// global-scope pattern would deny EVERY operator including super_admin. The server's
// `requirePermissionHook` is the boundary; its 403 surfaces here as a readable page error.

import type { ReactElement } from 'react';
import { useEffect, useRef, useState } from 'react';

import { ApiError, isOutcomeUnknown } from '../../api/client.js';
import {
  attemptKey,
  NOMINEE_BANK_MASKING_VERSION_CONFLICT,
  noteAttemptOutcome,
  sameAttemptBody,
  useNomineeBankMaskingSchedule,
  useSetNomineeBankMaskingSchedule,
  type AttemptKey,
} from '../../api/hooks.js';
import { resolveEn as t } from './i18n-en.js';
import { MaskingScheduleForm } from './MaskingScheduleForm.js';

export interface MaskingSchedulePageProps {
  pariwarId: string;
}

/**
 * A failed LOAD. ⚠ Its own sentence (`2026-12-27-679`), ⛔ not the general "the change may not have been saved": nothing was being
 * saved. After a save whose reload failed, that sentence stood beside "Saved." Curated copy, ⛔ never the raw server code or the
 * browser's own message. ⚠ A 401 gets it too: an expired session IS resolved by reloading.
 */
function loadErrorMessage(error: unknown): string | undefined {
  if (!error) return undefined;
  // The one denial an operator is most likely to hit gets copy that explains it — and names the
  // RULING, because "you lack a permission" invites a catalog edit and "the Panel ruled this is
  // held centrally" does not.
  if (error instanceof ApiError && error.status === 403) return t('nomineeBankMasking.error.forbidden');
  return t('nomineeBankMasking.error.loadFailed');
}

/**
 * A failed SAVE. ⛔ Kept apart from the load (Story 11b.24, S7): only a save can leave the person not knowing whether it happened.
 * ⚠ THREE different 409s share the status and ⛔ must not share words, so they are told apart by `code`. Until 11b.24 every 409 read
 * as "your user record has no display name set". An unknown one gets the general words rather than a wrong cause.
 */
function saveErrorMessage(error: unknown): string | undefined {
  if (!error) return undefined;
  if (isOutcomeUnknown(error)) return t('nomineeBankMasking.error.noConnection');
  if (error instanceof ApiError) {
    if (error.code === NOMINEE_BANK_MASKING_VERSION_CONFLICT) return t('nomineeBankMasking.error.versionConflict');
    if (error.code === 'nominee_bank_masking.idempotency_in_progress') return t('nomineeBankMasking.error.stillSaving');
    // ⛔ Nothing was written and no reload will fix it: the name is resolved BEFORE the write, and the
    // fix is on the operator's own user record.
    if (error.code === 'admin.display_name_missing') return t('nomineeBankMasking.error.displayNameMissing');
    if (error.status === 400) return t('nomineeBankMasking.error.invalid');
    if (error.status === 403) return t('nomineeBankMasking.error.forbidden'); // the ruling
  }
  // Curated copy, ⛔ not the raw server code/message, which may carry internal detail.
  return t('nomineeBankMasking.error.unexpected');
}

function formatTimestamp(iso: string): string {
  const parsed = new Date(iso);
  return Number.isNaN(parsed.getTime()) ? iso : parsed.toLocaleString();
}

/**
 * Describe the setting in force, in words.
 *
 * ⭐⭐ `0` GETS ITS OWN SENTENCE, ⛔ not "0 days" rendered through the N-days template. It is
 * cl.10(c)'s zero-day setting — masked from the close instant — and reads as a different decision to
 * the person holding the knob —
 * and a template that says *"stay visible for 0 days"* is exactly the phrasing that makes a reader
 * wonder whether the setting took.
 * ⚠⛔ AND `permanent` SAYS *"at all times, including while a drive is still collecting"* — the
 * TERMINAL RUNG (`2026-09-02-183` cl.4). ⛔ Do not soften it to "after a drive closes": an operator
 * choosing it must know it also covers the active campaign.
 */
function describeSetting(
  setting: { mode: 'after_days'; maskAfterDays: number } | { mode: 'permanent' },
): string {
  if (setting.mode === 'permanent') return t('nomineeBankMasking.status.permanent');
  if (setting.maskAfterDays === 0) return t('nomineeBankMasking.status.afterDaysZero');
  return t('nomineeBankMasking.status.afterDays').replace(
    '{days}',
    String(setting.maskAfterDays),
  );
}

export function MaskingSchedulePage({ pariwarId }: MaskingSchedulePageProps): ReactElement {
  const schedule = useNomineeBankMaskingSchedule(pariwarId);
  const change = useSetNomineeBankMaskingSchedule(pariwarId);
  // The version the person's last successful save made. "Saved. This is now the setting of record" is shown only while that IS the
  // setting: once a newer one arrives from elsewhere the sentence would be false (code review 2026-12-27).
  const [savedVersion, setSavedVersion] = useState<number | null>(null);
  // Story 11b.8 (web audit, AC7 (a)) — where focus goes after a successful Save: the submit button turns DISABLED (pending, then the
  // cleared rationale) and real Chrome drops focus to <body>; the change section's heading takes it (`tabIndex -1`).
  const changeHeadingRef = useRef<HTMLHeadingElement>(null);
  const [resetToken, setResetToken] = useState(0);
  // One `Idempotency-Key` per attempt: the same body keeps its key, so a retry after a lost answer is not a second change; an edited
  // body gets a new one, or the server would answer it with the first body's result.
  const attempt = useRef<AttemptKey | null>(null);

  // The route gives this page a `key` per Pariwar, so a move to another Pariwar is a new page (Story 11b.24 code review). This effect
  // is for a host that renders the page WITHOUT that key (the tests do): it then clears the per-tenant "Saved" line, the last save's
  // error and its key, so none can leak from the previous Pariwar's view.
  useEffect(() => {
    setSavedVersion(null);
    attempt.current = null;
    change.reset();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- reset() is stable; this runs on a change of Pariwar only
  }, [pariwarId]);

  return (
    <div className="flex flex-col gap-6">
      <header>
        <h1 className="text-lg font-semibold">{t('nomineeBankMasking.header.title')}</h1>
        <p className="text-sm opacity-70">{t('nomineeBankMasking.header.subtitle')}</p>
      </header>

      {/*
        ⭐ AC6 — the propagation-floor disclosure. STANDING copy: rendered unconditionally, above the
        control, on every render, in every state. ⛔ NOT a success-state message and ⛔ not collapsed
        behind a disclosure widget — an operator has to read it BEFORE acting, because the gap it
        describes is the window in which a FULL ACCOUNT NUMBER is still being served from warm PoPs.
      */}
      <section
        aria-label={t('nomineeBankMasking.propagation.heading')}
        className="rounded border border-status-warn-fg/40 bg-status-warn-fg/5 p-4"
        data-testid="nominee-bank-masking-propagation-notice"
      >
        <h2 className="mb-1 text-sm font-semibold">
          {t('nomineeBankMasking.propagation.heading')}
        </h2>
        <p className="text-sm">{t('nomineeBankMasking.propagation.body')}</p>
      </section>

      <section aria-label={t('nomineeBankMasking.status.heading')} className="rounded border p-4">
        <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide opacity-70">
          {t('nomineeBankMasking.status.heading')}
        </h2>
        {/* ⚠ A failed RELOAD sets `isError` while the setting is still held. The setting, its version and the hint stay, with the
            error above them: one lost connection must not take away what the person is deciding about (the S6 shape; code review
            2026-12-27). */}
        {schedule.isError && (
          <p role="alert" className="text-status-fail-fg" data-testid="nominee-bank-masking-status-error">
            {loadErrorMessage(schedule.error)}
          </p>
        )}
        {schedule.isLoading ? (
          <p role="status">{t('nomineeBankMasking.status.loading')}</p>
        ) : schedule.data ? (
          <div className="flex flex-col gap-2">
            {/*
              ⛔ `configured: false` is reported EXPLICITLY, ⛔ never inferred from all-null fields —
              and on this control it is the most consequential state: no setting has ever been
              recorded, which resolves FAIL-OPEN (`D8-default`, `2026-09-02-179` cl.1). An operator
              must not read silence as safety. ⛔ [Review, 11b.11] As of Story 11b.11 that FAIL-OPEN
              default has no visible consequence on the public Sahyog Vivran page — it shows no bank
              detail at all, regardless of this setting.
            */}
            {!schedule.data.configured || schedule.data.setting === null ? (
              <p data-testid="nominee-bank-masking-unconfigured">
                {t('nomineeBankMasking.status.unconfigured')}
              </p>
            ) : (
              <>
                <p data-testid="nominee-bank-masking-setting">
                  {describeSetting(schedule.data.setting)}
                </p>
                <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">
                  <dt className="font-medium opacity-70">
                    {t('nomineeBankMasking.status.lastChangedBy')}
                  </dt>
                  <dd data-testid="nominee-bank-masking-changed-by">
                    {schedule.data.changedByDisplay ?? '—'}
                  </dd>
                  <dt className="font-medium opacity-70">
                    {t('nomineeBankMasking.status.inForceSince')}
                  </dt>
                  <dd data-testid="nominee-bank-masking-effective-from">
                    {schedule.data.effectiveFrom ? formatTimestamp(schedule.data.effectiveFrom) : '—'}
                  </dd>
                  <dt className="font-medium opacity-70">
                    {t('nomineeBankMasking.status.lastRationale')}
                  </dt>
                  <dd data-testid="nominee-bank-masking-rationale-shown">
                    {schedule.data.rationale ?? '—'}
                  </dd>
                  <dt className="font-medium opacity-70">
                    {t('nomineeBankMasking.status.version')}
                  </dt>
                  <dd data-testid="nominee-bank-masking-version">
                    {schedule.data.version ?? '—'}
                  </dd>
                </dl>
                <p className="text-xs opacity-60" data-testid="nominee-bank-masking-version-hint">
                  {t('nomineeBankMasking.status.versionHint')}
                </p>
              </>
            )}
          </div>
        ) : null}
      </section>

      {schedule.data && (
        <section aria-label={t('nomineeBankMasking.form.heading')} className="rounded border p-4">
          <h2 ref={changeHeadingRef} tabIndex={-1} className="mb-2 text-sm font-semibold uppercase tracking-wide opacity-70">
            {t('nomineeBankMasking.form.heading')}
          </h2>
          <MaskingScheduleForm
            key={pariwarId}
            // ⭐⭐ THE SETTING IN FORCE, SEEDED INTO THE FORM (review 2026-09-03).
            //
            // ⛔ Without this the form ALWAYS opened on `after_days` / `0` regardless of what the
            // Pariwar had chosen. On a Pariwar set to `permanent` that is not a cosmetic mismatch: a
            // pre-selected `after_days: 0` LOOKS like the current state, and `permanent` masks a LIVE
            // drive where `after_days: 0` does ⛔ not. An operator re-recording a rationale would have
            // published the complete holder name, account number, IFSC and VPA on every live drive in
            // that Pariwar — and `s-maxage=300` means it cannot be pulled back for five minutes.
            // ⚠ Every other guard on this path (required rationale, audit anchor, super_admin key) is
            // SATISFIED by that mistake; none of them can catch it. The form showing the truth is what
            // catches it.
            currentSetting={schedule.data.setting}
            currentVersion={schedule.data.version}
            pending={change.isPending}
            submitError={saveErrorMessage(change.error)}
            savedMessage={
              savedVersion !== null && schedule.data.version === savedVersion && !change.isPending
                ? t('nomineeBankMasking.result.saved')
                : undefined
            }
            resetToken={resetToken}
            onSubmit={(typed) => {
              // ⚠ After a save whose outcome is unknown, the same change entered again is the SAME attempt: it goes out with the
              // version, and so the key, it had (`sameAttemptBody`). Otherwise it was saved a second time.
              const body = sameAttemptBody(attempt, typed, 'expectedVersion');
              change.mutate(
                { body, idempotencyKey: attemptKey(attempt, body) },
                {
                  onSuccess: (row) => {
                    attempt.current = null;
                    setSavedVersion(row.version);
                    changeHeadingRef.current?.focus();
                    // Clears the form so a prior submit's text can never be silently resubmitted as
                    // the justification for a DIFFERENT setting.
                    setResetToken((n) => n + 1);
                  },
                  onError: (err) => noteAttemptOutcome(attempt, err, NOMINEE_BANK_MASKING_VERSION_CONFLICT),
                },
              );
            }}
          />
        </section>
      )}
    </div>
  );
}

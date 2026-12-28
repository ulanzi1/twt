// Drive-target admin page: who may SEE a drive's target (Story 11b.13; Story 11b.18).
//
// A **Super Admin** decides whether members, and whether the public, may see the target (`2026-09-04-190` cl.7(c)). ⛔ Nobody types a
// target in: the system calculates it for each drive (`2026-09-07-204` cl.2). Story 11b.13 had a form for that; Story 11b.18 removed it.
//
// ⭐ THE SWITCHES ARE LIVE. The app's drive list and drive page follow the members' switch, the website's drive list the public one.
//
// ── ⭐⭐ THE SWITCHES ARE SERVER-GATED, ⛔ NOT ROLE-CHECKED HERE ──────────────────────────────────────
// A `pariwar_admin` gets a **403** on the read and sees one sentence saying who decides. ⛔ THERE IS NO CLIENT-SIDE CAPABILITY CHECK, and
// adding one would break the page for everyone: the key is a PARIWAR-dimension grant and never appears in an admin session's global
// grant set, so a gate modelled on the global-scope pattern would deny every operator including `super_admin`.
// ⚠ That 403 is an ORDINARY, EXPECTED outcome — ⛔ it must not be rendered as a page error.
//
// ── A SAVE THAT FAILS IS DESCRIBED TRUTHFULLY (`2026-12-28-703`) ───────────────────────────────────────
// After a lost answer the page says it does not know; it keeps the choices and the reason, loads nothing by itself, and pressing Save
// again unchanged sends the SAME key.
//
// `pariwarId` is a prop (from the route) so the page is testable without a router (the
// nominee-bank-masking / directory-publication / feature-flags precedent).

import type { ReactElement } from 'react';
import { useEffect, useRef, useState } from 'react';

import { ApiError, isOutcomeUnknown } from '../../api/client.js';
import {
  type AttemptKey,
  attemptKey,
  useDriveTargetVisibility,
  useSetDriveTargetVisibility,
} from '../../api/hooks.js';
import { resolveEn as t } from './i18n-en.js';
import { RevealSwitchesForm } from './RevealSwitchesForm.js';

export interface DriveTargetPageProps {
  pariwarId: string;
}

/** The words for a SAVE that failed. ⛔ Not for a failed load: that has its own (`reveal.loadError`). */
function errorMessage(error: unknown): string | undefined {
  if (!error) return undefined;
  // ⭐ FIRST: no answer, an answer that could not be read, or a gateway's 502 / 503 / 504. The change may have been saved, so ⛔ never
  // say that it was not. ⛔ A raw `Error.message` is never shown: it is the browser's "Failed to fetch" or a JSON dump.
  if (isOutcomeUnknown(error)) return t('driveTarget.error.noConnection');
  if (error instanceof ApiError) {
    // ⭐ EVERY DESIGNED STATUS GETS ITS OWN ANSWER. `unexpected` says the change "may not have been saved" and to reload: for most of
    // these that is untrue, and a reload fixes none of them.
    const code = error.code ?? '';
    // 401 — the session expired: definitely ⛔ NOT saved, and a reload would lose what was typed.
    if (error.status === 401) return t('driveTarget.error.sessionExpired');
    if (error.status === 403) return t('driveTarget.error.forbidden');
    // ⭐ 404 IS A DENIAL, ⛔ NOT A FAULT: *404 = "this Pariwar is not yours"; 403 = "it is yours, but you lack this key"*.
    if (error.status === 404) return t('driveTarget.error.notYours');
    if (error.status === 400) {
      return code === 'pariwar.drive_target_idempotency_key_invalid'
        ? t('driveTarget.error.idempotencyKeyInvalid')
        : t('driveTarget.error.invalid');
    }
    // ⚠ Two 409s share a status and must NOT share copy. An unrecognised one falls through to the generic copy rather than asserting
    // a specific (probably wrong) cause.
    if (error.status === 409 && code === 'pariwar.drive_target_idempotency_in_progress') {
      return t('driveTarget.error.idempotencyInProgress');
    }
    if (error.status === 409 && code === 'admin.display_name_missing') {
      return t('driveTarget.error.displayNameMissing');
    }
    if (error.status === 422) {
      return code === 'pariwar.drive_target_visibility_invalid'
        ? t('driveTarget.error.visibilityInvalid')
        : t('driveTarget.error.invalid');
    }
  }
  return t('driveTarget.error.unexpected');
}

/**
 * ⭐ A provenance timestamp, WITH ITS ZONE (code review Pass 2 / G3).
 *
 * ⚠ `toLocaleString()` alone renders in the viewer's zone with ⛔ no offset shown, so two operators
 * in different zones read the SAME audit record as different times and ⛔ neither can tell.
 * ⭐ The `NaN` guard falling back to the raw ISO string is correct and stays.
 */
function formatTimestamp(iso: string): string {
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return iso;
  return parsed.toLocaleString(undefined, { timeZoneName: 'short' });
}

export function DriveTargetPage({ pariwarId }: DriveTargetPageProps): ReactElement {
  const visibility = useDriveTargetVisibility(pariwarId);
  const changeVisibility = useSetDriveTargetVisibility(pariwarId);
  const [savedReveal, setSavedReveal] = useState(false);
  const [revealResetToken, setRevealResetToken] = useState(0);
  // ⭐ ONE `Idempotency-Key` PER ATTEMPT AND BODY (`attemptKey`): pressing Save again unchanged sends the same key, so a save whose
  // answer was lost is not made twice; changing a switch or the reason makes a new key, so an edit is never swallowed by a replay.
  const attemptRef = useRef<AttemptKey | null>(null);

  // Client-side nav between two Pariwars' pages does not remount this component — clear the
  // per-tenant "Saved" line AND any stale mutation error / pending state so neither leaks from
  // the previous Pariwar's view into this one's fresh form (the form remounts via `key={pariwarId}`,
  // but the mutation object does not). 2026-09-06 review.
  useEffect(() => {
    setSavedReveal(false);
    // ⚠ A tenant switch is a NEW decision — drop any key held for the previous Pariwar's.
    attemptRef.current = null;
    changeVisibility.reset();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- reset() is stable; this runs only on a tenant switch
  }, [pariwarId]);

  // ⭐⭐ A 403 HERE IS AN ORDINARY OUTCOME, ⛔ NOT AN ERROR TO RENDER: the operator is a Pariwar Admin. They get one sentence saying who
  // decides (`reveal.notHeld`).
  const revealForbidden =
    visibility.isError && visibility.error instanceof ApiError && visibility.error.status === 403;
  // ⭐⭐ A 404 IS ALSO A DENIAL, ⛔ NOT A LOAD FAILURE: "this is not a permissions problem" would be false, and a retry could never work.
  const revealNotYours =
    visibility.isError && visibility.error instanceof ApiError && visibility.error.status === 404;
  // ⚠ Any OTHER error on the read — a transient 500, a network drop, a 401 — must surface as a retryable error. `retry: false` on the
  // query means there is no auto-recovery, so the retry has to be offered here. 2026-09-06 review.
  // ⚠⛔ THE OFFLINE / `paused` CELL. `createQueryClient` sets no `networkMode`, so the default `'online'` PAUSES a fetch when
  // connectivity drops — and a paused query has `isLoading === false`, `isError === false`, `data === undefined`. ⛔ Never let it fall
  // through to nothing: the page would look as if it had no switches.
  const revealPaused = visibility.fetchStatus === 'paused' && visibility.data === undefined;
  const revealLoadError = visibility.isError && !revealForbidden && !revealNotYours;
  // ⚠⛔ `revealForbidden` / `revealNotYours` MUST gate this too (code review Pass 3). A failed refetch
  // RETAINS `data`, so after a `super_admin` loaded the switches and a later refetch 403s (a grant
  // revoked mid-session, or any 403 blip — `refetchOnMount: 'always'` + `staleTime: 0` make refetches
  // routine), `visibility.data !== undefined` AND `revealForbidden` were BOTH true ⇒ the page rendered
  // "you don't hold the reveal control" AND the full editable form together. `revealStale` did not
  // catch it either — `revealLoadError` already excludes the 403.
  const showReveal = visibility.data !== undefined && !revealForbidden && !revealNotYours;
  // ⭐ A FAILED REFETCH RETAINS `data`, so an error and a live form can co-exist. The operator must
  // be told the values are stale rather than shown a red alert above a Save button they can press.
  const revealStale = revealLoadError && showReveal;

  return (
    <div className="flex flex-col gap-6">
      <header>
        <h1 className="text-lg font-semibold">{t('driveTarget.header.title')}</h1>
        <p className="text-sm opacity-70">{t('driveTarget.header.subtitle')}</p>
      </header>

      {/* STANDING copy: rendered above the switches in every state, so it is read BEFORE acting. ⛔ Not a success-state message. */}
      <section
        aria-label={t('driveTarget.notice.heading')}
        className="rounded border border-status-warn-fg/40 bg-status-warn-fg/5 p-4"
        data-testid="drive-target-hidden-notice"
      >
        <h2 className="mb-1 text-sm font-semibold">{t('driveTarget.notice.heading')}</h2>
        <p className="text-sm">{t('driveTarget.notice.body')}</p>
      </section>

      {/* ⭐⭐ The switches are rendered ⛔ only when the server answered the read; every other state says which one it is. */}
      {visibility.isLoading && (
        <p role="status" data-testid="drive-target-reveal-loading">
          {t('driveTarget.reveal.loading')}
        </p>
      )}
      {revealPaused && (
        <p role="status" data-testid="drive-target-reveal-offline">
          {t('driveTarget.reveal.offline')}
        </p>
      )}
      {revealForbidden && (
        <p className="text-sm opacity-70" data-testid="drive-target-reveal-not-held">
          {t('driveTarget.reveal.notHeld')}
        </p>
      )}
      {revealNotYours && (
        <p role="alert" className="text-status-fail-fg" data-testid="drive-target-reveal-not-yours">
          {t('driveTarget.error.notYours')}
        </p>
      )}
      {revealLoadError && !revealStale && (
        <section aria-label={t('driveTarget.reveal.heading')} className="rounded border p-4">
          {/* ⭐ A heading, like every sibling section — it had an `aria-label` and none. */}
          <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide opacity-70">
            {t('driveTarget.reveal.heading')}
          </h2>
          <p
            role="alert"
            className="text-status-fail-fg"
            data-testid="drive-target-reveal-load-error"
          >
            {t('driveTarget.reveal.loadError')}
          </p>
          <button
            type="button"
            onClick={() => void visibility.refetch()}
            className="mt-2 rounded border px-3 py-1 text-sm"
            data-testid="drive-target-reveal-retry"
          >
            {t('driveTarget.reveal.retry')}
          </button>
        </section>
      )}
      {revealStale && (
        <p
          role="status"
          className="rounded border border-status-warn-fg/40 bg-status-warn-fg/5 p-3 text-sm"
          data-testid="drive-target-reveal-stale"
        >
          {t('driveTarget.reveal.stale')}
        </p>
      )}
      {/* ⚠ `showReveal && visibility.data` was redundant — `showReveal` IS that check. */}
      {showReveal && (
        <section aria-label={t('driveTarget.reveal.heading')} className="rounded border p-4">
          <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide opacity-70">
            {t('driveTarget.reveal.heading')}
          </h2>
          {!visibility.data.configured && (
            <p className="mb-3 text-sm" data-testid="drive-target-reveal-unconfigured">
              {t('driveTarget.reveal.unconfigured')}
            </p>
          )}
          {visibility.data.configured && (
            <dl className="mb-3 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">
              <dt className="font-medium opacity-70">{t('driveTarget.reveal.lastChangedBy')}</dt>
              <dd data-testid="drive-target-reveal-changed-by">
                {visibility.data.changedByDisplay ?? '—'}
              </dd>
              <dt className="font-medium opacity-70">{t('driveTarget.reveal.updatedAt')}</dt>
              <dd data-testid="drive-target-reveal-updated-at">
                {visibility.data.updatedAt ? formatTimestamp(visibility.data.updatedAt) : '—'}
              </dd>
              <dt className="font-medium opacity-70">{t('driveTarget.reveal.lastRationale')}</dt>
              <dd data-testid="drive-target-reveal-rationale-shown">
                {visibility.data.rationale ?? '—'}
              </dd>
            </dl>
          )}
          <RevealSwitchesForm
            key={pariwarId}
            current={visibility.data.visibility}
            pending={changeVisibility.isPending}
            submitError={errorMessage(changeVisibility.error)}
            resetToken={revealResetToken}
            onEdit={() => setSavedReveal(false)}
            onSubmit={(payload) =>
              changeVisibility.mutate(
                { body: payload, idempotencyKey: attemptKey(attemptRef, payload) },
                {
                  onSuccess: () => {
                    setSavedReveal(true);
                    attemptRef.current = null;
                    setRevealResetToken((n) => n + 1);
                  },
                },
              )
            }
          />
          {savedReveal && !changeVisibility.isPending && !changeVisibility.error && (
            <p role="status" className="mt-3 text-sm" data-testid="drive-target-reveal-saved">
              {t('driveTarget.result.revealSaved')}
            </p>
          )}
        </section>
      )}
    </div>
  );
}

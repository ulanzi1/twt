// The contribution amount page — Story 7.5 (FR-15); Stories 7.20, 11b.24; Story 7.21 (two trustees decide every amount, `2026-12-27-673`).
//
// From top to bottom: the amount in force; the change that waits for a second trustee (`WaitingChange.tsx`); what is planned; the form or
// forms to enter a change (`ChangeForm.tsx`: a first amount when nothing is in force, else a normal and an emergency change); the history.
// While a change waits, no form is shown. Someone who is not a trustee of the Pariwar sees it all, with no form and no button (DL2 A).
//
// `pariwarId` is a prop (from the route) so the page is testable without a router (the CycleFreezePage precedent). ⚠ `can_act` decides what is
// SHOWN; the server decides who may act.

import { type ReactElement, useState } from 'react';

import { useFixedAmountView } from '../../api/hooks.js';
import { ChangeForm } from './ChangeForm.js';
import { resolveEn as t } from './i18n-en.js';
import { errorMessage, newer } from './shared.js';
import { type SettledHere, WaitingChange } from './WaitingChange.js';

export interface FixedAmountPageProps {
  pariwarId: string;
}

/** `takenAway`: not a part, but what the waiting change's box says was the last thing to happen. */
type Part = 'waiting' | 'first' | 'standard' | 'emergency' | 'takenAway';

export function FixedAmountPage({ pariwarId }: FixedAmountPageProps): ReactElement {
  const view = useFixedAmountView(pariwarId);
  const readAt = view.dataUpdatedAt;
  /** The part of the page the person used last: what the others say about an earlier act is old. */
  const [latest, setLatest] = useState<Part | null>(null);
  const [settled, setSettled] = useState<SettledHere | null>(null);

  const data = view.data;
  // ⚠ After an act the page is read again. When THAT read failed, what this person has just done still counts: the change no longer waits, and
  // an amount approved to start at once is in force.
  const unread = settled !== null && settled.sure && readAt === settled.readBefore;
  const waiting = unread && data?.waiting?.proposal_id === settled.proposalId ? null : (data?.waiting ?? null);
  const inForce =
    unread && settled.entry !== null && settled.atOnce
      ? { amount: settled.entry.fixed_amount, version: settled.entry.version }
      : data && data.effective_amount !== null
        ? { amount: data.effective_amount, version: data.effective_version }
        : null;
  // The version to send is the NEWEST in the schedule, ⛔ not `effective_version`: a change planned ahead is newer than the amount in force. The
  // person's own approval counts too, so they are not refused because of it when the read after it failed.
  const newestVersion = newer(data?.schedule[0]?.version ?? null, settled?.entry?.version ?? null);

  const common = data && {
    pariwarId,
    canAct: data.can_act,
    waiting,
    schedule: data.schedule,
    readAt,
    newestVersion,
  };
  const mayEnter = data?.can_act === true && waiting === null;
  const part = (name: Part) => ({ latest: latest === name, onAct: () => setLatest(name) });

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
      {!data || !common ? (
        !view.isError && <p role="status">Loading schedule…</p>
      ) : (
        <>
          <section aria-label="Current effective amount" className="rounded border p-4">
            <h2 className="mb-1 text-sm font-semibold uppercase tracking-wide opacity-70">Effective now</h2>
            {inForce ? (
              <p className="text-sm">
                ₹{inForce.amount} (schedule version {inForce.version})
              </p>
            ) : (
              <p className="text-sm text-status-warn-fg">{t('fixedAmount.none')}</p>
            )}
            {!data.can_act && <p className="mt-1 text-sm">{t('fixedAmount.lookOnly')}</p>}
          </section>

          {/* These parts are always mounted, also with nothing to show: `-mt-6` takes back the page's gap, and each box brings its own. */}
          <div className="-mt-6">
            <WaitingChange
              pariwarId={pariwarId}
              waiting={waiting}
              lastClosed={data.last_closed}
              amountInForce={inForce?.amount ?? null}
              versionInForce={inForce?.version ?? null}
              newestRead={data.schedule[0]?.version ?? null}
              canAct={data.can_act}
              readAt={readAt}
              settled={settled}
              onSettled={setSettled}
              {...part('waiting')}
              takenAway={latest === 'takenAway'}
              onTakenAway={() => setLatest('takenAway')}
              onTakenAwaySeen={() => setLatest((l) => (l === 'takenAway' ? null : l))}
            />
          </div>

          {/* ⭐ Story 10.13 (AC4) — the SCHEDULED value, in its OWN labelled region between "Effective
              now" and the change forms. ⛔ Deliberately NOT another row in the undifferentiated history
              list below: that list is where this value hid, because a future-dated entry looks exactly
              like a past one there. A trustee about to enter a change needs to see what is ALREADY
              coming before they add to it. */}
          {/* Story 7.20 — with no amount in force, only when there IS one coming: its empty text speaks of "the amount above". */}
          {(inForce || data.upcoming) && (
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
                  {/* Story 7.20 — the hint speaks of "the current amount": only when there is one. */}
                  {inForce && <p className="mt-1 text-xs opacity-70">{t('fixedAmount.scheduled.hint')}</p>}
                </>
              ) : (
                <p className="text-sm opacity-70">{t('fixedAmount.scheduled.none')}</p>
              )}
            </section>
          )}

          {/* ⚠ All three are always mounted, so that what they say, and what was typed, outlives the form. Each shows its form only when it can
              be used. */}
          <div className="-mt-6">
            <ChangeForm {...common} {...part('first')} kind="first" open={mayEnter && !inForce} />
            <ChangeForm {...common} {...part('standard')} kind="standard" open={mayEnter && inForce !== null} />
            <ChangeForm {...common} {...part('emergency')} kind="emergency" open={mayEnter && inForce !== null} />
          </div>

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
                    {entry.decided_by && (
                      <p className="mt-1 text-xs">
                        {t('fixedAmount.history.decidedBy', { name: entry.decided_by.entered_by, by: entry.decided_by.approved_by })}
                      </p>
                    )}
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

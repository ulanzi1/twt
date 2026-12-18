// The disaster-window FRAMING reads — Story 14.2 (DL1 A, DL2 A, DL3 A; N3, N4; AC4, AC7).
//
// ⭐ The ONE `apps/jobs` file that reads a disaster window (the `disaster-mode-invariant` gate allowlists THIS FILE — ⛔ its
// directory — and holds it to legs (iii) no-switch and (iv) no-money). It answers ONE question per alert — "should this message use
// the gentler words?" — and it decides WORDS ONLY (N1): who is sent a message, on which day and channel, and every fact in it are
// decided elsewhere and are the same either way. The caller stamps the answer on the child job's envelope (`disasterFraming`) and
// the builders pick their i18n keys from it (N5).
//
// ── The two instants (DL1 A) ────────────────────────────────────────────────────────────────────────────────────────────────
//   · CYCLE-OPEN — the cycle's OWN `cycle_freeze_commits` row (the parent's `cycleId` IS its `commit_id`), read through
//     `claim.getCycleFreezeDisasterHold`: `true` only when that commit recorded a window AND held at least one family back (the
//     Panel's PQ2 A2, `2026-12-17-600`). The row is written at the commit's one instant and LOCKED after insert, so the hourly
//     recovery sweep's re-run of a parent stamps the same answer, and the framing can ⛔ disagree with the throttle that paced the
//     cycle (`docs/disaster-window/README.md`: "never re-derive that from 'now'"). ⛔ `getActiveDisasterWindow(committed_at)`.
//   · REMINDER — the window active at the sweep's `now` at that Pariwar (`disasterWindow.getActiveDisasterWindow`, the Pariwar bound
//     explicitly): a reminder describes the present, so a window ended mid-cycle restores the everyday words on the next send day.
//     Read per alert per tick — ⛔ cached across alerts or ticks (a superseding confirm can move `ended_at`). ⛔
//     `listActiveDisasterWindows('all')`, so `active.ts`'s re-examination trigger (a) does ⛔ fire; ⛔ the `disaster.*` event stream.
//
// ── Failure (DL3 A, N3) ───────────────────────────────────────────────────────────────────────────────────────────────────────
// Each read runs in its OWN `withPariwarScope` call (G10: inside a shared transaction a failed read would roll back — and fail — the
// caller's other reads, delaying the send), and ANY failure — the connection, a malformed id, the query, a missing commit row —
// returns `false` and raises ONE alarm naming the caller's context and the Pariwar. `false` = the everyday words: a member in a
// window may get the firmer everyday words for one message during a blip; ⛔ a skip, ⛔ a delay, ⛔ a retry.
//
// ⚠ The jobs connect as a BYPASSRLS login that inherits `twt_service` (SELECT on the window tables — `0239` / `0240`). `twt_service`
// holds ⛔ grant on `cycle_freeze_commits` (a pre-existing gap the jobs already depend on — `deferred-work.md`, recorded by 14.2).

import { claim as claimDomain, disasterWindow, ids, withPariwarScope, type Db } from '@twt/domain';
import { getLogger } from '@twt/logger';
import type pg from 'pg';

/** What the framing reads need — the jobs' domain pool and the alarm sink (the triggers' `deps` satisfies it). */
export interface DisasterFramingDeps {
  readonly pool: pg.Pool;
  readonly onAlarm?: (message: string) => void;
}

/**
 * The alarm sink, GUARDED (Story 14.2 code review): both resolvers call it INSIDE their `catch`, so a sink that throws (a paging
 * transport failing once real alerting is wired) would turn a framing blip into a thrown resolver — and the parent and the sweep
 * hold no outer guard, so it would skip a fan-out or an alert (N3, DL3 A: a failure is the everyday words, ⛔ a skip). A throwing
 * sink falls back to a `warn` log line carrying the original message (Story 14.7a: the process logger, ⛔ console).
 */
function alarmOf(deps: DisasterFramingDeps): (message: string) => void {
  const sink = deps.onAlarm ?? ((m: string): void => getLogger().warn(m));
  return (message: string): void => {
    try {
      sink(message);
    } catch (err) {
      getLogger().warn({ component: 'disaster-framing', alarm: message, err }, 'the alarm sink itself threw');
    }
  };
}

/**
 * Should a cycle's OPENING message use the gentler words? `true` iff the cycle's own commit recorded a window AND held at least one
 * family back. `context` names the caller for the alarm (e.g. `cycle_open:<alertId>`). Never throws.
 */
export async function resolveCycleOpenFraming(
  deps: DisasterFramingDeps,
  pariwarId: string,
  cycleId: string,
  context: string,
): Promise<boolean> {
  const alarm = alarmOf(deps);
  try {
    const hold = await withPariwarScope(deps.pool, pariwarId, (db: Db) =>
      claimDomain.getCycleFreezeDisasterHold(db, ids.pariwarId(pariwarId), ids.cycleFreezeCommitId(cycleId)),
    );
    if (hold.kind === 'missing') {
      alarm(
        `[jobs] disaster-framing: ${context} — ⛔ cycle-freeze commit ${cycleId} at Pariwar ${pariwarId}; sending the everyday words ` +
          `(a live cycle with no commit row is a data defect)`,
      );
      return false;
    }
    return hold.kind === 'window' && hold.heldCount > 0;
  } catch (err) {
    alarm(`[jobs] disaster-framing: ${context} — the commit-row read failed at Pariwar ${pariwarId}; sending the everyday words — ${String(err)}`);
    return false;
  }
}

/**
 * Should a deadline REMINDER sent at `at` use the gentler words? `true` iff a window is active at that Pariwar at `at`. `context`
 * names the caller for the alarm (e.g. `deadline_reminder:<alertId>:<cycleDay>`). Never throws.
 */
export async function resolveReminderFraming(
  deps: DisasterFramingDeps,
  pariwarId: string,
  at: Date,
  context: string,
): Promise<boolean> {
  const alarm = alarmOf(deps);
  try {
    const active = await withPariwarScope(deps.pool, pariwarId, (db: Db) =>
      disasterWindow.getActiveDisasterWindow(db, ids.pariwarId(pariwarId), at),
    );
    return active !== null;
  } catch (err) {
    alarm(`[jobs] disaster-framing: ${context} — the active-window read failed at Pariwar ${pariwarId}; sending the everyday words — ${String(err)}`);
    return false;
  }
}

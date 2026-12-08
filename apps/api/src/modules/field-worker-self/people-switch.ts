// The people-list switch seam — Story 13.3b (Task 2.3; AC8; QB2 (A); Decisions `2026-12-08-563` item 2, `2026-12-08-564` Q3 A).
//
// ONE read of `field_worker_people_list` for this module's two readers (`GET /me`'s counts and `GET /me/members`), in the shape of
// `vyawastha-shulk/joining-fee-seam.ts`: on `deps.serviceDb`, OUTSIDE the worker's scope transaction (a SQL failure inside a scope tx
// leaves Postgres at 25P02 even when JS catches it — 3.17 TR14), context `{ pariwarId }` ONLY.
//
// ⚠ NAMED FOR THE NON-DEFAULT: `true` = the list is ON in this Pariwar (a Pariwar-scoped version at `full`); `false` = off — the
// shipped default (no version row, `off`, `rolled_back`, `canary` / `rollout` with an empty cohort).
// ⚠ A FAILED READ THROWS here; BOTH callers fail CLOSED (`/me` → `counts: null`; `/me/members` → 404 `field_worker.people_unavailable`)
// — an unreadable switch never shows a name.
// ⭐ The per-read trace: like the joining-fee seam, an `onAccess` observer — ONE structured debug line with the flag key, the reason,
// `enabled` and the source; never a worker id or a Pariwar id.

import { featureFlags, ids } from '@twt/domain';

import type { AppDeps } from '../../context.js';

/** The capability-bar-admitted flag key (`governance_boundary.yaml`, `member_flow`). */
export const FIELD_WORKER_PEOPLE_LIST_FLAG = 'field_worker_people_list';

export type PeopleListAccessObserver = (decision: { reason: string; enabled: boolean }, source: string | null) => void;

/** The request-log observer both readers pass. A failed lookup carries no decision — `enabled` is left OUT of that line. */
export function peopleListAccessLogger(log: { debug: (obj: object, msg: string) => void }): PeopleListAccessObserver {
  return (d, source) =>
    log.debug(
      { flag: FIELD_WORKER_PEOPLE_LIST_FLAG, reason: d.reason, ...(d.reason === 'lookup_error' ? {} : { enabled: d.enabled }), source },
      d.reason === 'lookup_error' ? 'field-worker people list: flag lookup FAILED' : 'field-worker people list: flag resolved',
    );
}

/** Is the people list ON in this Pariwar at `now`? Throws when the switch cannot be read (each caller fails closed). */
export async function readPeopleListOn(deps: AppDeps, pariwarIdStr: string, now: Date, onAccess?: PeopleListAccessObserver): Promise<boolean> {
  const resolve = deps.fieldWorkerPeopleFlagRead ?? featureFlags.resolveFlagAudited;
  const decision = await resolve(
    deps.serviceDb,
    FIELD_WORKER_PEOPLE_LIST_FLAG,
    ids.pariwarId(pariwarIdStr),
    { pariwarId: pariwarIdStr },
    now,
    false,
    { ...(onAccess ? { onAccess } : {}) },
  );
  return decision.enabled === true;
}

/** The fail-closed form both readers use: an unreadable switch reads as OFF (and is logged by the observer as `lookup_error`). */
export async function peopleListOnOrClosed(deps: AppDeps, pariwarIdStr: string, log: { debug: (obj: object, msg: string) => void }): Promise<boolean> {
  try {
    return await readPeopleListOn(deps, pariwarIdStr, new Date(), peopleListAccessLogger(log));
  } catch {
    return false;
  }
}

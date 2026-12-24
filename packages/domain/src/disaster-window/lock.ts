// The disaster-window locks, the one clock read and the two shared refusals — Story 14.1 (moved here, unchanged in behaviour, by
// Story 14.1a so `decisions.ts` and `persist.ts` share them without an import cycle; `persist.ts` re-exports the 14.1 names).
//
// Every write of the module takes `pg_advisory_xact_lock(hashtext('disaster.window:' || pariwarId))` first — serialising every
// decision, window and end-proposal act of one Pariwar; the acts that change what PACES (confirm, end) then ALSO take the
// `disaster.commit:` lock, the lock every cycle-freeze commit takes first (N5).

import { sql } from 'drizzle-orm';

import type { Db } from '../db.js';
import { DisasterWindowSignerDisplayMissingError } from './errors.js';

/** The commit lock namespace — `claim.commitCycleFreeze` takes `hashtext('disaster.commit:' || pariwarId)` FIRST, always. */
export function disasterCommitLockKey(pariwarId: string): string {
  return `disaster.commit:${pariwarId}`;
}
/** The window lock namespace — exported (Story 14.1a) so a race leg can wait on it in `pg_locks` (`hashtext($1)`). */
export function disasterWindowLockKey(pariwarId: string): string {
  return `disaster.window:${pariwarId}`;
}

/** Take the Pariwar's window lock — every decision, window and end-proposal write of that Pariwar. */
export async function lockDisasterWindow(db: Db, pariwarId: string): Promise<void> {
  await db.execute(sql`SELECT pg_advisory_xact_lock(hashtext(${disasterWindowLockKey(pariwarId)}))`);
}
/** Take the Pariwar's commit lock (N5). Exported for `commitCycleFreeze` — the one other taker. */
export async function lockDisasterCommit(db: Db, pariwarId: string): Promise<void> {
  await db.execute(sql`SELECT pg_advisory_xact_lock(hashtext(${disasterCommitLockKey(pariwarId)}))`);
}

/** ONE `clock_timestamp()` — read AFTER the locks (TR18). */
export async function readClockNow(db: Db): Promise<Date> {
  const [row] = (await db.execute<{ clock: Date | string }>(sql`SELECT clock_timestamp() AS clock`)).rows;
  if (!row) throw new Error('[disaster-window] clock_timestamp() returned no row');
  return row.clock instanceof Date ? row.clock : new Date(row.clock);
}

/** The R5 display-name snapshot — a missing name fails CLOSED (⛔ fallback). */
export function requireDisplay(actorId: string, display: string | null): string {
  if (display === null || display.trim() === '') throw new DisasterWindowSignerDisplayMissingError(actorId);
  return display;
}

// Story 14.1a's `holdsPariwarRole` MOVED to `rbac-grants/holds-pariwar-role.ts` by Story 6.22d (its second consumer — `-622` DL4 A);
// re-exported here UNCHANGED so `decisions.ts`, `persist.ts` and the barrel keep their imports.
export { holdsPariwarRole } from '../rbac-grants/holds-pariwar-role.js';

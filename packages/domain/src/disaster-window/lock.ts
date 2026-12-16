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

/**
 * Story 14.1a — does `actorId` hold `role` at `scope_dimension = 'pariwar'` at THIS Pariwar (DL11 A: `pariwar_admin` signs; DL2
 * D-two: `trustee_panel` records)? A `super_admin` grant (`scope_dimension = 'global'`) does NOT count — holding the KEY admits the
 * route, only this grant lets the account act. The same predicate the 0240 triggers run (`pariwar_disaster_holds_role`).
 */
export async function holdsPariwarRole(
  db: Db,
  actorId: string,
  pariwarId: string,
  role: 'pariwar_admin' | 'trustee_panel',
): Promise<boolean> {
  const [row] = (
    await db.execute<{ ok: boolean }>(
      sql`SELECT EXISTS (SELECT 1 FROM role_grants g WHERE g.user_id::text = ${actorId} AND g.pariwar_id = ${pariwarId}::uuid
            AND g.role = ${role} AND g.scope_dimension = 'pariwar') AS ok`,
    )
  ).rows;
  return row?.ok === true;
}

// Disaster-window reads — Story 14.1 (AC1, AC2, DL6, DL10, N5, TR9).
//
// "Active at `at`" is COMPUTED (⛔ a state column): activated_at ≤ at, effective_from ≤ at < expires_at, ended_at NULL or
// > at (an INSTANT read as time — a superseded window with a future end keeps reading as active until then), ⛔ withdrawn.
// Every read binds `pariwar_id` EXPLICITLY in its WHERE — ⛔ relying on RLS: Story 14.2's jobs and the API's actor-scoped
// active read run on a BYPASSRLS / service connection (footgun #83 (b)).

import { and, desc, eq, gt, inArray, isNotNull, isNull, lte, or } from 'drizzle-orm';

import type { Db } from '../db.js';
import type { PariwarId } from '../ids/index.js';
import { clampLimit } from '../pagination.js';
import {
  type PariwarDisasterWindowEndProposalRow,
  type PariwarDisasterWindowRow,
  type PariwarDisasterWindowSignatureRow,
  pariwarDisasterWindowEndProposals,
  pariwarDisasterWindowSignatures,
  pariwarDisasterWindows,
} from '../schema/pariwar_disaster_windows.js';

/** The history list's bounds (forced pagination — G21). */
export const DISASTER_WINDOW_HISTORY_LIMIT_DEFAULT = 20;
export const DISASTER_WINDOW_HISTORY_LIMIT_CAP = 100;
/** The cross-Pariwar active read's bound (the banner). A Pariwar has at most ONE active window at any instant. */
export const DISASTER_WINDOW_ACTIVE_LIMIT_CAP = 500;

function activeAt(at: Date) {
  return and(
    isNotNull(pariwarDisasterWindows.activatedAt),
    lte(pariwarDisasterWindows.activatedAt, at),
    isNull(pariwarDisasterWindows.withdrawnAt),
    lte(pariwarDisasterWindows.effectiveFrom, at),
    gt(pariwarDisasterWindows.expiresAt, at),
    or(isNull(pariwarDisasterWindows.endedAt), gt(pariwarDisasterWindows.endedAt, at)),
  );
}

/**
 * The window active for a Pariwar at instant `at`, or null. ⚠ The commit passes ITS one `at` (read after the commit lock —
 * N5); ⛔ call this with "now" for a past act. `ORDER BY activated_at DESC LIMIT 1` is a defensive read guard only — the
 * confirm's close-every-running-row at `b` is what guarantees at most one qualifying row (AC1's probe legs).
 */
export async function getActiveDisasterWindow(db: Db, pariwarId: PariwarId, at: Date): Promise<PariwarDisasterWindowRow | null> {
  const rows = await db
    .select()
    .from(pariwarDisasterWindows)
    .where(and(eq(pariwarDisasterWindows.pariwarId, pariwarId), activeAt(at)))
    .orderBy(desc(pariwarDisasterWindows.activatedAt))
    .limit(1);
  return rows[0] ?? null;
}

/**
 * Every window active at `at` across a SET of Pariwars — or across all (`'all'`). ONE query.
 *
 * ⭐ DELIBERATE (checklist family 9): `'all'` is a CROSS-TENANT read — it names no Pariwar and, on the service connection, RLS is
 * bypassed, so the gate is the CALLER's convention (the API handler passes `'all'` only to a GLOBAL holder of `disaster.declare`
 * or `cycle.freeze`, and the Pariwar set otherwise). Why: the admin chrome banner must show a global holder every Pariwar's
 * window. RE-EXAMINE when (a) Story 14.2's `apps/jobs` dispatcher starts calling this, or (b) any non-global role gains
 * `disaster.declare` / `cycle.freeze`.
 * ⭐ (b) RE-EXAMINED 2026-12-16 (Story 14.1a — `pariwar_admin` gains `disaster.declare`): the API handler still passes `'all'` ONLY to
 * a GLOBAL holder (`hasPermission` at `dimension: 'global'`), and a Pariwar holder gets `{ pariwarIds }` of the Pariwars its grants
 * name — a `pariwar_admin` of X sees X's windows only (a live leg in `apps/api/tests/integration/disaster-window.spec.ts` and a
 * mutant treating a Pariwar grant as global hold it). (a) stays open.
 * ⭐ (a) NOT FIRED 2026-12-17 (Story 14.2): the `apps/jobs` framing reads (`apps/jobs/src/scheduler/disaster-framing.ts`) landed reading
 * PER PARIWAR — `getActiveDisasterWindow(db, pariwarId, at)` for a reminder, the cycle's own commit row for a cycle-open — and ⛔
 * this function; a jobs caller of `'all'` would still re-trigger (a).
 * ⚠ Returns AT MOST `limit` rows; use `listActiveDisasterWindowsPage` when a cut-off must be SIGNALLED (the banner does).
 */
export async function listActiveDisasterWindows(
  db: Db,
  scope: { readonly pariwarIds: readonly string[] } | 'all',
  at: Date,
  limit?: number,
): Promise<PariwarDisasterWindowRow[]> {
  return (await listActiveDisasterWindowsPage(db, scope, at, limit)).rows;
}

export interface ActiveDisasterWindowsPage {
  readonly rows: PariwarDisasterWindowRow[];
  /** More windows were in force than `limit` rows — the rest (highest `pariwar_id`s) were NOT returned. */
  readonly truncated: boolean;
}

/**
 * `listActiveDisasterWindows` with the cut-off SIGNALLED: it reads `limit + 1` rows and reports whether the extra one existed,
 * so a banner that cannot show every Pariwar's window says so instead of silently leaving the highest-id Pariwars without one
 * (review 2026-12-16, 14.1 chunk 1+2). Same DELIBERATE `'all'` rule as above.
 */
export async function listActiveDisasterWindowsPage(
  db: Db,
  scope: { readonly pariwarIds: readonly string[] } | 'all',
  at: Date,
  limit?: number,
): Promise<ActiveDisasterWindowsPage> {
  if (scope !== 'all' && scope.pariwarIds.length === 0) return { rows: [], truncated: false };
  const where =
    scope === 'all'
      ? activeAt(at)
      : and(inArray(pariwarDisasterWindows.pariwarId, scope.pariwarIds as PariwarId[]), activeAt(at));
  const bound = clampLimit(limit, { default: DISASTER_WINDOW_ACTIVE_LIMIT_CAP, cap: DISASTER_WINDOW_ACTIVE_LIMIT_CAP });
  const rows = await db
    .select()
    .from(pariwarDisasterWindows)
    .where(where)
    .orderBy(pariwarDisasterWindows.pariwarId)
    .limit(clampLimit(bound + 1, { default: bound + 1, cap: DISASTER_WINDOW_ACTIVE_LIMIT_CAP + 1 }));
  return { rows: rows.slice(0, bound), truncated: rows.length > bound };
}

export interface DisasterWindowWithSignatures {
  readonly window: PariwarDisasterWindowRow;
  readonly signatures: readonly PariwarDisasterWindowSignatureRow[];
  /**
   * Story 14.1a — the window's end proposal to SHOW: the OPEN one if any, else the CONFIRMED one (the two accounts that ended it),
   * else null (withdrawn and stale-closed proposals are history, ⛔ shown).
   */
  readonly endProposal: PariwarDisasterWindowEndProposalRow | null;
}

function pickEndProposal(rows: readonly PariwarDisasterWindowEndProposalRow[]): PariwarDisasterWindowEndProposalRow | null {
  const open = rows.find((p) => p.confirmedAt === null && p.withdrawnAt === null);
  return open ?? rows.find((p) => p.confirmedAt !== null) ?? null;
}

async function endProposalsOf(db: Db, pariwarId: PariwarId, windowIds: readonly string[]): Promise<PariwarDisasterWindowEndProposalRow[]> {
  if (windowIds.length === 0) return [];
  return db
    .select()
    .from(pariwarDisasterWindowEndProposals)
    .where(
      and(
        eq(pariwarDisasterWindowEndProposals.pariwarId, pariwarId),
        inArray(pariwarDisasterWindowEndProposals.windowId, windowIds as PariwarDisasterWindowRow['windowId'][]),
        // Only what `pickEndProposal` can ever show — an OPEN proposal or the CONFIRMED one (withdrawn and stale-closed ones are
        // history, never read here). The bound is this PREDICATE, ⛔ a `LIMIT`: it rests on the one-open partial unique and on a window
        // ending once (nothing in the schema makes a CONFIRMED proposal unique), so in practice ≤ 2 rows per window and the history of
        // withdrawn proposals never loads.
        or(
          isNotNull(pariwarDisasterWindowEndProposals.confirmedAt),
          isNull(pariwarDisasterWindowEndProposals.withdrawnAt),
        ),
      ),
    )
    .orderBy(desc(pariwarDisasterWindowEndProposals.proposedAt));
}

/** A Pariwar's windows, newest proposal first, with their signatures (the page's history). Bounded. */
export async function listDisasterWindows(
  db: Db,
  pariwarId: PariwarId,
  limit?: number,
): Promise<DisasterWindowWithSignatures[]> {
  const windows = await db
    .select()
    .from(pariwarDisasterWindows)
    .where(eq(pariwarDisasterWindows.pariwarId, pariwarId))
    .orderBy(desc(pariwarDisasterWindows.proposedAt))
    .limit(clampLimit(limit, { default: DISASTER_WINDOW_HISTORY_LIMIT_DEFAULT, cap: DISASTER_WINDOW_HISTORY_LIMIT_CAP }));
  if (windows.length === 0) return [];
  const sigs = await db
    .select()
    .from(pariwarDisasterWindowSignatures)
    .where(
      and(
        eq(pariwarDisasterWindowSignatures.pariwarId, pariwarId),
        inArray(
          pariwarDisasterWindowSignatures.windowId,
          windows.map((w) => w.windowId),
        ),
      ),
    );
  const ends = await endProposalsOf(
    db,
    pariwarId,
    windows.map((w) => w.windowId),
  );
  return windows.map((w) => ({
    window: w,
    signatures: sigs
      .filter((s) => s.windowId === w.windowId)
      .sort((a, b) => (a.role === b.role ? 0 : a.role === 'proposer' ? -1 : 1)),
    endProposal: pickEndProposal(ends.filter((p) => p.windowId === w.windowId)),
  }));
}

/** One window of a Pariwar with its signatures, or null (⛔ this Pariwar's — explicit `pariwar_id`). */
export async function getDisasterWindow(
  db: Db,
  pariwarId: PariwarId,
  windowId: string,
): Promise<DisasterWindowWithSignatures | null> {
  const [window] = await db
    .select()
    .from(pariwarDisasterWindows)
    .where(and(eq(pariwarDisasterWindows.pariwarId, pariwarId), eq(pariwarDisasterWindows.windowId, windowId as never)));
  if (!window) return null;
  const sigs = await db
    .select()
    .from(pariwarDisasterWindowSignatures)
    .where(and(eq(pariwarDisasterWindowSignatures.pariwarId, pariwarId), eq(pariwarDisasterWindowSignatures.windowId, window.windowId)));
  return {
    window,
    signatures: sigs.sort((a, b) => (a.role === b.role ? 0 : a.role === 'proposer' ? -1 : 1)),
    endProposal: pickEndProposal(await endProposalsOf(db, pariwarId, [window.windowId])),
  };
}

/** The window's status as read at `now` (the page's label — computed, ⛔ stored). */
export type DisasterWindowStatusAt = 'pending' | 'stale' | 'withdrawn' | 'scheduled' | 'active' | 'ended';
export function disasterWindowStatusAt(w: PariwarDisasterWindowRow, now: Date, staleMs: number): DisasterWindowStatusAt {
  if (w.withdrawnAt !== null) return 'withdrawn';
  if (w.activatedAt === null) return w.proposedAt.getTime() <= now.getTime() - staleMs ? 'stale' : 'pending';
  if ((w.endedAt !== null && w.endedAt.getTime() <= now.getTime()) || w.expiresAt.getTime() <= now.getTime()) return 'ended';
  if (w.effectiveFrom.getTime() > now.getTime()) return 'scheduled';
  return 'active';
}

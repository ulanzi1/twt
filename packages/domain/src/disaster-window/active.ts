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
  type PariwarDisasterWindowRow,
  type PariwarDisasterWindowSignatureRow,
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

/** Every window active at `at` across a SET of Pariwars — or across all (`'all'` — a GLOBAL holder only). ONE query. */
export async function listActiveDisasterWindows(
  db: Db,
  scope: { readonly pariwarIds: readonly string[] } | 'all',
  at: Date,
  limit?: number,
): Promise<PariwarDisasterWindowRow[]> {
  if (scope !== 'all' && scope.pariwarIds.length === 0) return [];
  const where =
    scope === 'all'
      ? activeAt(at)
      : and(inArray(pariwarDisasterWindows.pariwarId, scope.pariwarIds as PariwarId[]), activeAt(at));
  return db
    .select()
    .from(pariwarDisasterWindows)
    .where(where)
    .orderBy(pariwarDisasterWindows.pariwarId)
    .limit(clampLimit(limit, { default: DISASTER_WINDOW_ACTIVE_LIMIT_CAP, cap: DISASTER_WINDOW_ACTIVE_LIMIT_CAP }));
}

export interface DisasterWindowWithSignatures {
  readonly window: PariwarDisasterWindowRow;
  readonly signatures: readonly PariwarDisasterWindowSignatureRow[];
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
  return windows.map((w) => ({
    window: w,
    signatures: sigs
      .filter((s) => s.windowId === w.windowId)
      .sort((a, b) => (a.role === b.role ? 0 : a.role === 'proposer' ? -1 : 1)),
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
  return { window, signatures: sigs.sort((a, b) => (a.role === b.role ? 0 : a.role === 'proposer' ? -1 : 1)) };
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

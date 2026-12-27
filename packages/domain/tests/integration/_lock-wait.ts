// A helper for forced two-connection races (Story 11b.24 code review, 2026-12-27).
//
// A race leg holds writer A open, starts writer B, and commits A only once B is SEEN waiting for the per-Pariwar advisory lock.
// A fixed sleep cannot tell "B is waiting" from "B has not started yet": on a loaded machine B could start after A's COMMIT, and
// the leg was then green with the lock removed. With this wait, a removed lock fails the leg, because B never waits for it.

import type pg from 'pg';

/** The backend pid of `client`'s session, to look it up in `pg_locks` from another connection. */
export async function backendPid(client: pg.PoolClient): Promise<number> {
  const res = await client.query<{ pid: number }>('SELECT pg_backend_pid() AS pid');
  const pid = res.rows[0]?.pid;
  if (pid === undefined) throw new Error('[lock-wait] pg_backend_pid() returned no row');
  return pid;
}

/**
 * Resolve once the session `pid` is waiting for a lock of `locktype` it has not been granted. Throws after `timeoutMs` if it never
 * waits: the writer finished, failed, or is blocked on something else. ⚠ 10 s by default: well inside the race legs' 20 s, and long
 * enough for a writer that is slow to start on a loaded machine (a false failure costs a re-run of the whole suite).
 * ⚠ It matches ANY advisory lock the session waits for, ⛔ not this Pariwar's key: the leg's own `actualVersion` assertion is what
 * tells them apart.
 *   · `'advisory'`      — the per-Pariwar `pg_advisory_xact_lock`.
 *   · `'transactionid'` — another transaction's uncommitted row or unique-index entry.
 */
export async function waitUntilWaitingForLock(
  pool: pg.Pool,
  pid: number,
  locktype: 'advisory' | 'transactionid',
  timeoutMs = 10_000,
): Promise<void> {
  const deadline = Date.now() + timeoutMs;
  const watcher = await pool.connect();
  try {
    for (;;) {
      const res = await watcher.query('SELECT 1 FROM pg_locks WHERE pid = $1 AND locktype = $2 AND NOT granted LIMIT 1', [
        pid,
        locktype,
      ]);
      if (res.rows.length > 0) return;
      if (Date.now() > deadline) {
        throw new Error(
          `[lock-wait] session ${String(pid)} never waited for a lock of type ${locktype} within ${String(timeoutMs)} ms`,
        );
      }
      await new Promise((resolve) => setTimeout(resolve, 20));
    }
  } finally {
    watcher.release();
  }
}

/** The per-Pariwar advisory lock: if the writer never waits for it, the lock is not what serializes the write. */
export function waitUntilWaitingForAdvisoryLock(pool: pg.Pool, pid: number, timeoutMs = 10_000): Promise<void> {
  return waitUntilWaitingForLock(pool, pid, 'advisory', timeoutMs);
}

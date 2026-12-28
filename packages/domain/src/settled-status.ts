// What became of a transaction whose COMMIT gave no answer (Story 11b.18; shared with the audit writer by `2026-12-28-706`).
//
// When COMMIT throws, the change is NOT always undone: the connection can break after Postgres committed and before its answer arrived.
// Postgres remembers the fate of every transaction (`pg_xact_status`), so it is asked on another connection.

import type pg from 'pg';

/** `unknown`: Postgres could not be asked, or had not settled the transaction in time. ⛔ Never read it as "undone". */
export type SettledStatus = 'committed' | 'aborted' | 'unknown';

/** How often, and how long apart, Postgres is asked. It says "in progress" until the broken session has ended. */
const ATTEMPTS = 5;
const WAIT_MS = 200;
/** And the most it may take in all. In a bad outage ONE try can wait ten seconds for a connection. */
const DEADLINE_MS = 4_000;

/** What became of transaction `xid`, or `unknown` when Postgres could not be asked or had not settled it in time. */
export async function settledStatus(pool: pg.Pool, xid: string): Promise<SettledStatus> {
  let late: NodeJS.Timeout | undefined;
  const deadline = new Promise<'unknown'>((resolve) => {
    late = setTimeout(() => resolve('unknown'), DEADLINE_MS);
  });
  const controller = { stop: false };
  try {
    return await Promise.race([askUntilSettled(pool, xid, controller), deadline]);
  } finally {
    controller.stop = true;
    clearTimeout(late);
  }
}

async function askUntilSettled(pool: pg.Pool, xid: string, controller: { stop: boolean }): Promise<SettledStatus> {
  for (let attempt = 1; attempt <= ATTEMPTS && !controller.stop; attempt += 1) {
    if (attempt > 1) await new Promise((resolve) => setTimeout(resolve, WAIT_MS));
    try {
      const { rows } = await pool.query<{ status: string | null }>('SELECT pg_xact_status($1::xid8) AS status', [xid]);
      const status = rows[0]?.status;
      if (status === 'committed' || status === 'aborted') return status;
    } catch {
      // The database cannot be reached just now: ask again.
    }
  }
  return 'unknown';
}

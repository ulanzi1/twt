// A COMMIT whose answer may be lost (Story 11b.18, code review 2026-12-28).
//
// When COMMIT throws, the change is NOT always undone: the connection can break after Postgres committed and before its answer
// arrived. Writing a `_rolled_back` audit line then would deny a change that stands. So the transaction's own fate is asked of
// Postgres (`pg_xact_status`), on another connection, before anybody calls it a failure.
//
// Used by the drive-target reveal, the bank-masking schedule, the directory switch and the two contribution-amount writes
// (`2026-12-28-704` item 2). ⛔ Other writes still treat every failed COMMIT as undone.

import type { FastifyRequest } from 'fastify';
import type pg from 'pg';

import { ServiceUnavailableError } from '../http-errors.js';
import { closeScopeTx } from '../modules/multi-tenant/scope-tx.js';
import type { ScopeTx } from '../types.js';

/** How often, and how long apart, Postgres is asked. It says "in progress" until the broken session has ended. */
const ATTEMPTS = 5;
const WAIT_MS = 200;
/** And the most it may take in all. In a bad outage ONE try can wait ten seconds for a connection. */
const DEADLINE_MS = 4_000;

/**
 * 503 — nobody knows whether the change was saved. ⛔ Not a rollback: no compensating audit line may be written for it, and its
 * `Idempotency-Key` is not freed (`optional-idempotency.ts`), so a retry waits, and is then answered or refused by what was saved.
 */
export class CommitOutcomeUnknownError extends ServiceUnavailableError {
  public constructor(code: string) {
    super('The server could not confirm whether the change was saved — send the same request again', code);
  }
}

/** What became of transaction `xid`, or `unknown` when Postgres could not be asked or had not settled it in time. */
async function settledStatus(pool: pg.Pool, xid: string): Promise<Settled> {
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

type Settled = 'committed' | 'aborted' | 'unknown';

async function askUntilSettled(pool: pg.Pool, xid: string, controller: { stop: boolean }): Promise<Settled> {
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

/**
 * COMMIT `scopeTx`, and say what really happened.
 *   · `committed` — the change is saved, also when the answer to COMMIT was lost.
 *   · `unknown`   — Postgres could not be asked. ⛔ Do not compensate and do not free a key: the change may stand.
 *   · throws      — the change was undone. The original error is passed on.
 */
export async function commitScopeTx(pool: pg.Pool, scopeTx: ScopeTx): Promise<'committed' | 'unknown'> {
  let xid: string | null;
  try {
    const { rows } = await scopeTx.client.query<{ xid: string | null }>('SELECT pg_current_xact_id_if_assigned()::text AS xid');
    xid = rows[0]?.xid ?? null;
  } catch (err) {
    await closeScopeTx(scopeTx, false); // nothing was committed; a caller that opened the transaction itself has no other close
    throw err;
  }
  try {
    await closeScopeTx(scopeTx, true);
    return 'committed';
  } catch (err) {
    if (xid === null) throw err; // nothing was written, so nothing can stand
    const status = await settledStatus(pool, xid);
    if (status === 'aborted') throw err;
    return status;
  }
}

/** What a `mutate` returns from its COMMIT. ⚠ RETURNED, ⛔ not thrown, when unknown: `withCompensatingAudit` compensates for a throw. */
export interface SettledWrite<T> {
  readonly answer: T;
  readonly auditId: string;
  readonly outcome: 'committed' | 'unknown';
}

/** The answer of a settled write, or the 503 with its own `code`. Call it OUTSIDE `withCompensatingAudit`. */
export function answerOf<T>(request: FastifyRequest, saved: SettledWrite<T>, code: string): T {
  if (saved.outcome === 'committed') return saved.answer;
  request.log.error(
    { auditId: saved.auditId, code },
    '[settled-commit] the outcome of the COMMIT is unknown: the audit line may stand for a change that was not made',
  );
  throw new CommitOutcomeUnknownError(code);
}

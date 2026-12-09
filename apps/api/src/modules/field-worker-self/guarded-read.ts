// An OPTIONAL read on the worker's home, GUARDED and BOUNDED — extracted from `people-counts.ts` (Story 13.3b) when a SECOND consumer
// arrived: Story 13.3c's `nextVisits` (decision `2026-12-09-567`, code review D1). The rule both obey: `GET /me` is the worker's own code
// first; a number or a list they never asked for must neither hide it (a 500 — the phone treats it as a failed load, not an offline one,
// so there is no saved copy to fall back to) nor hold it up past the phone's 15 s call timeout.
//
// ⭐ The mechanism (unchanged by the extraction — `field-worker-people-counts.test.ts` pins the exact SQL ORDER for the counts):
//   · BUDGET — `statement_timeout` set LOCAL to a SAVEPOINT, never LOOSER than a cap already in force (the smaller of the two; an existing
//     0 means "off", so the budget applies). It is PER STATEMENT, and a read that runs two statements can spend two budgets. It is REVERTED
//     by `ROLLBACK TO` — on the success path (then `RELEASE`) and on the failure path (the savepoint then stays until the transaction
//     ends); `RELEASE` alone would leave it set. ⛔ The read must stay a READ: a write inside it would be discarded by that `ROLLBACK TO`.
//   · SAVEPOINT — a failed statement aborts the scope transaction (every later statement fails 25P02); `ROLLBACK TO` puts it back, so the
//     next statement someone adds after the call does not inherit a poisoned one.
//   · The success-path cleanup (`ROLLBACK TO`, `RELEASE`) is OUTSIDE the `try`: a cleanup failure is not a read failure, and must neither be
//     logged as one nor throw a valid answer away.
//   · What degrades to `null`: an error with a DATABASE error's shape — a string SQLSTATE `code` AND a `severity` (what `pg`'s
//     `DatabaseError` carries; ⛔ a Node errno such as `EPIPE`, five characters and no severity). Every class: a missing grant (42501) or a
//     missing table (42P01) after a bad deploy degrades the home too, because the alternative is a 500 on every worker's `/me`. The
//     loudness is the log line — error level, the class name and the SQLSTATE only (⛔ a code of the worker's, ⛔ an id, ⛔ a name),
//     written BEFORE the rollback so a dead connection cannot swallow it.
//   · ⭐ DELIBERATE (checklist 9; code review round 3, 2026-12-09): EVERY database class degrades, not only timeouts — a missing grant
//     (42501) or table (42P01) after a bad deploy, a lock wait — because the alternative is a 500 on every worker's `/me`. The price: a
//     broken optional read is invisible to the worker; the error-level log line is the ONLY signal and there is no metric. RE-EXAMINE when
//     an alert or a metric on these log lines exists (then a class may page), or when an optional read on `/me` carries something a worker
//     must not miss.
//   · Everything else is NOT swallowed: a scope-mismatch error (a tenancy bug), a scope-unset error, a `TypeError`, a Node errno — an error
//     in OUR code stays loud (500), and no `ROLLBACK TO` is sent for it (the request is a 500 and its scope transaction is rolled back).

/** What the guard needs of a connection: `pg`'s `PoolClient` fits. */
export interface GuardedClient {
  query(sql: string, params?: unknown[]): Promise<unknown>;
}

const SQLSTATE = /^[0-9A-Z]{5}$/;

/** The largest budget `set_config('statement_timeout', … ::int …)` accepts (a Postgres `int`, in ms). */
export const MAX_BUDGET_MS = 2_147_483_647;

/** A `pg` DatabaseError, by shape: a SQLSTATE `code` AND a `severity` (⛔ a Node errno — `EPIPE`, `EBUSY`, … — which has no severity). */
function sqlstateOf(err: unknown): string | null {
  if (typeof err !== 'object' || err === null) return null;
  const { code, severity } = err as { code?: unknown; severity?: unknown };
  return typeof code === 'string' && SQLSTATE.test(code) && typeof severity === 'string' ? code : null;
}

/** The budget as SQL: the smaller of `$1` (ms) and the cap already in force (`pg_settings.setting` is in ms; 0 = off). */
const SET_BUDGET_SQL = `SELECT set_config(
    'statement_timeout',
    (CASE WHEN s.v = 0 THEN $1::int ELSE LEAST(s.v, $1::int) END)::text || 'ms',
    true)
  FROM (SELECT setting::int AS v FROM pg_settings WHERE name = 'statement_timeout') s`;

export interface GuardedReadOptions {
  /** The savepoint's name (one per read, so two guarded reads on one transaction never share one). */
  readonly savepoint: string;
  /** The read's own time budget, in whole milliseconds (> 0). */
  readonly budgetMs: number;
  /** The log line written when the read degrades — it names the read, never a value. */
  readonly failureMessage: string;
  /** The caller's name, for the programming-error message. */
  readonly name: string;
}

/** The read's answer, or `null` when it FAILED in the database (and the failure was logged and rolled back). */
export async function guardedRead<C extends GuardedClient, T>(
  client: C,
  read: (client: C) => Promise<T>,
  log: { error: (obj: object, msg: string) => void },
  options: GuardedReadOptions,
): Promise<T | null> {
  const { savepoint, budgetMs, failureMessage, name } = options;
  // A programming error, before any SQL: 0 would switch the cap off, NaN / Infinity would be an invalid setting (22023) swallowed on every
  // request, and a value past a Postgres `int` would raise 22003 inside the `try` — logged and degraded on EVERY request.
  if (!Number.isInteger(budgetMs) || budgetMs <= 0 || budgetMs > MAX_BUDGET_MS) {
    throw new RangeError(`${name}: budgetMs must be a positive integer no greater than ${String(MAX_BUDGET_MS)} (a Postgres int), got ${String(budgetMs)}`);
  }
  await client.query(`SAVEPOINT ${savepoint}`);
  let answer: T;
  try {
    await client.query(SET_BUDGET_SQL, [budgetMs]);
    answer = await read(client);
  } catch (err) {
    const sqlstate = sqlstateOf(err);
    if (sqlstate === null) throw err;
    // Logged FIRST: a dead connection makes the rollback below throw, and that must not take the only trace of the real failure with it.
    log.error({ error: err instanceof Error ? err.name : 'unknown', sqlstate }, failureMessage);
    await client.query(`ROLLBACK TO SAVEPOINT ${savepoint}`);
    return null;
  }
  await client.query(`ROLLBACK TO SAVEPOINT ${savepoint}`); // reverts the budget; the read wrote nothing
  await client.query(`RELEASE SAVEPOINT ${savepoint}`);
  return answer;
}

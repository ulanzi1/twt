// The home's four counts, GUARDED — Story 13.3b (code-review patch, 2026-12-08, two rounds; AC7, AC8; I9).
//
// `GET /me` carries two things of very different weight: the worker's district and code (13.3a's whole purpose — a worker who cannot
// see or share their code cannot recruit) and, while the people list is on, four counts over every person who entered it (13.3b — an
// optional, flag-gated aggregate with a correlated subplan, a LATERAL and two EXISTS probes per row, uncached, on every home open).
// An unguarded counts failure (a statement timeout, a lock wait, a missing grant) propagated and answered 500 with NO code. The phone
// treats a 500 as a failed load, not an offline one, so it has no snapshot to fall back to: the worker lost their own code because of a
// number they never asked for. THE FIX IS THE CATCH — and, because nothing in the request path bounds a statement (no global
// `statement_timeout`, no pool `query_timeout`), a BUDGET: a slow count that never throws would hold `/me` past the phone's 15 s call
// timeout just the same.
//
// ⭐ BUDGET. `PEOPLE_COUNTS_BUDGET_MS` (5 s — leaves the rest of `/me` and the phone's 15 s `CALL_TIMEOUT_MS` ten seconds of room) is set
//   as `statement_timeout` LOCAL to a SAVEPOINT — but never LOOSER than a cap already in force (the smaller of the two; an existing 0
//   means "off", so the budget applies). It is PER STATEMENT, and the read runs two (the scope check and the one count): the worst
//   case is two budgets, not an unbounded wait. The read is either completed or cancelled (57014) and degrades like any other database
//   failure; it covers a lock wait too. The budget is REVERTED by `ROLLBACK TO` — on the success path (then `RELEASE`) and on the
//   failure path (the savepoint then stays until the transaction ends); `RELEASE` alone would leave it set. ⛔ The read must stay a
//   READ: a write inside `count` would be discarded by that `ROLLBACK TO`.
// ⭐ The SAVEPOINT is also defence in depth: a failed statement aborts the scope transaction (every later statement on it fails 25P02),
//   and `/me` happens to run none after the counts (its emit goes to a sink and the commit of an aborted transaction is a plain
//   rollback — shown by removing the `ROLLBACK TO` and watching the route-level test stay green). `ROLLBACK TO` puts the transaction
//   back, so the next statement someone adds after this call does not inherit a poisoned one. A helper-level LIVE test (a real aborted
//   transaction, then `SELECT 1` on the same client) pins that; the route-level test cannot. On an error that is NOT degraded (the
//   rethrow paths) the savepoint and the budget stay until the transaction ends — the request is a 500 and its scope transaction is
//   rolled back by the `onSend` hook; nothing else runs on it.
// ⭐ The success-path cleanup (`ROLLBACK TO`, `RELEASE`) is OUTSIDE the `try`: a cleanup failure is not a counts failure, and must neither
//   be logged as one nor throw valid counts away.
// ⭐ What degrades to `null`: an error with a DATABASE error's shape — a string SQLSTATE `code` AND a `severity` (what `pg`'s
//   `DatabaseError` carries; ⛔ a Node errno such as `EPIPE`, five characters and no severity). That is deliberately every class: a
//   missing grant (42501) or a missing table (42P01) after a bad deploy degrades the home too, because the alternative is a 500 on every
//   worker's `/me`. The loudness is the log line — error level, the class name and the SQLSTATE only (⛔ a code, ⛔ a member id, ⛔ a
//   name), written BEFORE the rollback so a dead connection cannot swallow it. `null` is the answer an off switch gives (`/me` carries
//   `counts: null`; the phone clears the people copy and hides the counts — I11's ruled reading of `null`, which cannot tell a blip from
//   "off": accepted, recorded at AC7 / I11).
// ⛔ Everything else is NOT swallowed: `AttributedPeopleScopeMismatchError` (the connection is scoped to another Pariwar — a tenancy
//   bug), a scope-unset error, a `TypeError`, a Node errno — an error in OUR code stays loud (500).

import { memberAttribution } from '@twt/domain';

type Client = Parameters<typeof memberAttribution.countAttributedForCode>[0];
type CountInput = Parameters<typeof memberAttribution.countAttributedForCode>[1];

const SAVEPOINT = 'field_worker_people_counts';
const SQLSTATE = /^[0-9A-Z]{5}$/;

/** The counts read's own time budget (see above). */
export const PEOPLE_COUNTS_BUDGET_MS = 5_000;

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

export async function peopleCountsOrNull(
  client: Client,
  input: CountInput,
  log: { error: (obj: object, msg: string) => void },
  count: typeof memberAttribution.countAttributedForCode = memberAttribution.countAttributedForCode,
  budgetMs: number = PEOPLE_COUNTS_BUDGET_MS,
): Promise<memberAttribution.AttributedCounts | null> {
  // A programming error, before any SQL: 0 would switch the cap off, NaN / Infinity would be an invalid setting (22023) swallowed on every request.
  if (!Number.isInteger(budgetMs) || budgetMs <= 0) throw new RangeError(`peopleCountsOrNull: budgetMs must be a positive integer, got ${String(budgetMs)}`);
  await client.query(`SAVEPOINT ${SAVEPOINT}`);
  let counts: memberAttribution.AttributedCounts;
  try {
    await client.query(SET_BUDGET_SQL, [budgetMs]);
    counts = await count(client, input);
  } catch (err) {
    const sqlstate = sqlstateOf(err);
    if (sqlstate === null) throw err;
    // Logged FIRST: a dead connection makes the rollback below throw, and that must not take the only trace of the real failure with it.
    log.error({ error: err instanceof Error ? err.name : 'unknown', sqlstate }, '[field-worker-self] the people counts failed; the home answers without them');
    await client.query(`ROLLBACK TO SAVEPOINT ${SAVEPOINT}`);
    return null;
  }
  await client.query(`ROLLBACK TO SAVEPOINT ${SAVEPOINT}`); // reverts the budget; the read wrote nothing
  await client.query(`RELEASE SAVEPOINT ${SAVEPOINT}`);
  return counts;
}

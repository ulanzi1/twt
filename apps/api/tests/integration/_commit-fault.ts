// Story 3.16 (code review R3, R4) — make the COMMIT of ONE transaction throw, deterministically.
//
// The transaction is the one that took THE MEMBER'S intake advisory lock — the key is passed in (`claim.intakeAdvisoryLockKey`):
// the scope transaction of a photo write. ⛔ Any other advisory lock — the audit chain's own transaction takes one too, and
// COMMITs first on a shared pool. At that COMMIT the fault fires ONCE: with `lands` the COMMIT really happens and the ACKNOWLEDGEMENT is lost (the person's write is in the
// database, the caller sees an error); without it the transaction is rolled back and the same error is thrown (nothing landed).
// Returns `{ restore, fired }` — call `restore` in a `finally`, and ASSERT `fired()` (code review R45): a leg whose fault never fired
// asserts the unfaulted outcome and stays green whatever the code does.

import type pg from 'pg';
import { vi } from 'vitest';

export interface CommitFault {
  restore(): void;
  fired(): boolean;
}

export function failIntakeCommitOnce(
  pool: pg.Pool,
  opts: {
    lands: boolean;
    intakeKey: bigint;
    /** Runs AFTER the faulted transaction ended (its intake lock released) and BEFORE the error is thrown — a second request can land here. */
    afterEnd?: () => Promise<void>;
  },
): CommitFault {
  const key = opts.intakeKey.toString();
  const realConnect = pool.connect.bind(pool) as (...a: unknown[]) => Promise<pg.PoolClient> | undefined;
  const patched = new Set<pg.PoolClient>();
  const holdsIntakeLock = new WeakSet<pg.PoolClient>();
  let fired = false;
  const spy = vi.spyOn(pool, 'connect').mockImplementation(((...args: unknown[]) => {
    if (typeof args[0] === 'function') return realConnect(...args); // the callback form (the pool's own plumbing)
    return (async () => {
      const client = (await realConnect())!;
      if (!patched.has(client)) {
        patched.add(client);
        const realQuery = client.query.bind(client) as (...a: unknown[]) => Promise<unknown>;
        (client as { query: unknown }).query = async (...a: unknown[]) => {
          if (typeof a[0] === 'string' && a[0].includes('pg_advisory_xact_lock') && Array.isArray(a[1]) && String(a[1][0]) === key) holdsIntakeLock.add(client);
          if (!fired && a[0] === 'COMMIT' && holdsIntakeLock.has(client)) {
            fired = true;
            await realQuery(opts.lands ? 'COMMIT' : 'ROLLBACK');
            if (opts.afterEnd !== undefined) await opts.afterEnd();
            throw new Error('Connection terminated unexpectedly');
          }
          return realQuery(...a);
        };
      }
      return client;
    })();
  }) as never);
  return {
    restore: () => {
      for (const c of patched) delete (c as { query?: unknown }).query;
      spy.mockRestore();
    },
    fired: () => fired,
  };
}

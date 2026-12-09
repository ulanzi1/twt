// The NUMBER-ROLE lock — Story 13.3d (QD3 A, `2026-12-09-569` item 4 as amended by `-570` item 1; I2, I9).
//
// "One number, one role" (`2026-12-07-559`, Trustee-ratified) is checked on four write paths, each reading the OTHER side: the member
// signup/create reads the current workers; the officer's registration, undo and allowed appeal read the members. Two of them racing on one
// number would each read "free" and each write. This transaction-scoped advisory lock, keyed on the number's MEMBER blind index (the one
// key all four paths can compute from the same canonical number — TR12), serialises them.
//
// The discipline (I9): on the scope transaction's connection, take it BEFORE the read of the other side and BEFORE every row lock and every
// write of that path; what runs before it may only read and may not lock a row. One lock per path. The other side's read is a NEW statement
// on the service pool AFTER the lock is held, so under READ COMMITTED it sees the other path's committed row. ⛔ "The first statement after
// BEGIN" — `openScopeTx` runs its own statements first (F12).
// ⛔ The worker's first-sign-in key (`field_worker_login:` — `lockWorkerLogin`): a DIFFERENT lock, untouched.
// ⛔ The blind index in any log line.

import type pg from 'pg';

/** The lock's key prefix — distinct from every other advisory key in the code (`field_worker_login:`, …). */
export const NUMBER_ROLE_LOCK_PREFIX = 'number_role:';

/** Take the number-role lock for this MEMBER blind index on `client`'s open transaction (held until it commits or rolls back). */
export async function lockNumberRole(client: pg.PoolClient, memberBlindIndex: string): Promise<void> {
  await client.query(`SELECT pg_advisory_xact_lock(hashtext('number_role:' || $1::text))`, [memberBlindIndex]);
}

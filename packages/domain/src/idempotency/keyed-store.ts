// Idempotency keyed store — Story 1.12 (Task 3, AC-2 / AC-4 / DD-2).
//
// The replay-safe primitive every downstream queue consumer reuses to make its
// handler run-once. The flow:
//
//   const outcome = await store.claim(key, ttlSeconds);
//   if (outcome === 'acquired') {        // we own this key — do the work once
//     const result = await doWork();
//     await store.recordResult(key, result);
//   } else {                              // someone else already ran it
//     const result = await store.getResult(key);  // observe their result (AC-4)
//   }
//
// ── Mechanism (DD-2) ──────────────────────────────────────────────────────────
// `claim` runs inside its OWN short transaction on a dedicated pool client:
//   1. `pg_advisory_xact_lock(hashtext(key))` serializes concurrent claimants of
//      the SAME key (the lock auto-releases at COMMIT/ROLLBACK — no leak), closing
//      the TOCTOU gap between the INSERT-conflict and the SELECT/UPDATE below.
//   2. `INSERT … ON CONFLICT (key) DO NOTHING`. rowCount === 1 → we inserted →
//      'acquired' (path a).
//   3. On conflict, inspect the existing row: if it is EXPIRED AND PENDING, reclaim
//      it via UPDATE → 'acquired' (path b); a completed+expired row is left intact
//      (still readable by getResult until the vacuum runs) → 'already_claimed' (path c).
//      A live row of any status → 'already_claimed' (path c).
// The claim transaction COMMITS independently of any caller transaction: an
// idempotency claim MUST be durable even if the caller's own work later rolls back
// or the process crashes — the TTL is what makes a crashed/abandoned claim
// reclaimable (path b).
//
// ── Clock injection (architecture L3911-3915) ─────────────────────────────────
// `expires_at` / `created_at` / `completed_at` derive from the injected `clock`, not
// a bare `new Date()` in the query path. Tests drive a controllable clock to prove
// expiry/reclaim deterministically. The default `() => new Date()` is the sanctioned
// injection seam (the composition-root clock) — business logic below only ever calls
// `clock()`.
//
// ── TTL sizing (caller contract) ──────────────────────────────────────────────
// `ttlSeconds` MUST exceed the maximum handler runtime for the key. If a handler
// runs longer than its TTL, the key can expire mid-execution and be reclaimed by a
// concurrent caller (path b) — at which point `recordResult` would complete the
// OTHER caller's claim. Size the TTL with headroom; this is documented in the
// job-queue runbook.

import type pg from 'pg';

/** Outcome of `claim`: we acquired the key (run the work) or someone else holds it. */
export type ClaimOutcome = 'acquired' | 'already_claimed';

/** The replay-safe keyed-store operations (AC-2). */
export interface KeyedStore {
  /**
   * Attempt to claim `key` for `ttlSeconds`. Returns `'acquired'` if this caller
   * now owns the key (a fresh insert OR a reclaim of an expired key), or
   * `'already_claimed'` if a live claim exists. Serialized per-key by an advisory
   * lock; commits its own transaction.
   */
  claim(key: string, ttlSeconds: number): Promise<ClaimOutcome>;
  /**
   * Persist `result` for a previously-claimed `key` (status → 'completed'). Throws
   * if the key is absent (never claimed, or expired + vacuumed mid-execution — a
   * signal the TTL was too short).
   * `options.extendTtlSeconds` (Story 5.8b, code review 2026-10-28, third pass) — ALSO keep the completed row until at least
   * `now + extendTtlSeconds` (⛔ ever shortened). Absent ⇒ the statement is the one every other caller has always run.
   */
  recordResult(key: string, result: unknown, options?: RecordResultOptions): Promise<void>;
  /**
   * Return the stored result for a completed, non-expired `key`, or `null` if there
   * is none / it expired (AC-2). The replay path the second caller uses (AC-4).
   */
  getResult(key: string): Promise<unknown>;
  /**
   * Release a still-`pending` claim early (before its TTL), so the very next `claim` call
   * succeeds immediately instead of waiting out the TTL. A no-op if the key is absent or
   * already `completed` (never releases a recorded result out from under a reader). Callers
   * use this when the claimed work fails outright — there is no point making a caller wait
   * the full TTL to retry a claim that is known to have failed (Story 7.3's cycle-spawn-parent
   * precedent).
   * `options.lockTimeoutMs` (Story 11b.18 review) — give up, with an error, when another session holds the row for longer. For a caller that
   * locked the row itself ({@link holdClaimInTx}): when its connection broke, Postgres can keep that lock until it notices.
   */
  release(key: string, options?: { readonly lockTimeoutMs?: number }): Promise<void>;
  /**
   * Read a key's row as it stands — status, when it was claimed (or last reclaimed), its expiry and any result — WHETHER OR
   * NOT it has expired, or `null` if there is no row. Read-only. For a caller that must tell an IN-FLIGHT claim from an
   * ABANDONED one (a worker died between `claim` and `recordResult`) or a COMPLETED-but-expired one, which `getResult` and
   * `claim` both collapse (Story 5.11 review, E1 (a) — the moderation notifier; `created_at` is the injected-clock claim time).
   */
  inspect(key: string): Promise<KeyInspection | null>;
  /**
   * ATOMICALLY take over an ABANDONED claim: under the same per-key advisory lock as `claim`, re-claim `key` for `ttlSeconds`
   * ONLY if its row is still `pending` and was claimed before `staleBefore` — or insert it if the row is gone. `'acquired'` ⇒
   * this caller now owns it; `'already_claimed'` ⇒ the row completed, or someone else claimed or took it over since (Story 5.11
   * review, F1 — two take-overs can never both win, and a COMPLETED row is never touched).
   */
  takeOver(key: string, ttlSeconds: number, staleBefore: Date): Promise<ClaimOutcome>;
}

/** `recordResult`'s optional behaviour (see its doc). */
export interface RecordResultOptions {
  readonly extendTtlSeconds?: number;
}

/** One key's row, as `inspect` reads it. */
export interface KeyInspection {
  readonly status: 'pending' | 'completed';
  readonly createdAt: Date;
  readonly expiresAt: Date;
  readonly result: unknown;
}

export interface KeyedStoreOptions {
  /**
   * Time source for `expires_at` / `created_at` / `completed_at`. Inject a fixed
   * clock in tests; defaults to the real wall clock (the DI seam). Architecture
   * forbids bare `new Date()` in the query path — everything below calls `clock()`.
   */
  clock?: () => Date;
}

/** Thrown by `recordResult` when the key no longer exists (see method doc). */
export class IdempotencyKeyNotClaimedError extends Error {
  readonly key: string;
  constructor(key: string) {
    super(
      `[idempotency] recordResult called for an unclaimed/expired key — claim it first ` +
        `and ensure ttlSeconds exceeds the handler runtime`,
    );
    this.name = 'IdempotencyKeyNotClaimedError';
    this.key = key;
  }
}

function assertKey(key: string): void {
  if (typeof key !== 'string' || key.length === 0) {
    throw new TypeError('[idempotency] key must be a non-empty string');
  }
}

/**
 * Construct a keyed store bound to a node-postgres pool. The store checks out a
 * client per operation and manages its own transactions — do NOT pass a
 * request-scoped client (claim must commit independently of the caller's tx).
 */
export function createKeyedStore(pool: pg.Pool, options: KeyedStoreOptions = {}): KeyedStore {
  const clock = options.clock ?? (() => new Date());

  async function claim(key: string, ttlSeconds: number): Promise<ClaimOutcome> {
    assertKey(key);
    if (!Number.isFinite(ttlSeconds) || ttlSeconds <= 0) {
      throw new RangeError('[idempotency] ttlSeconds must be a positive, finite number');
    }

    const now = clock();
    const expiresAt = new Date(now.getTime() + ttlSeconds * 1000);

    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      // Serialize concurrent claimants of the SAME key; auto-released at COMMIT.
      await client.query('SELECT pg_advisory_xact_lock(hashtext($1))', [key]);

      const inserted = await client.query(
        `INSERT INTO idempotency_keys (key, status, created_at, expires_at)
         VALUES ($1, 'pending', $2, $3)
         ON CONFLICT (key) DO NOTHING`,
        [key, now, expiresAt],
      );
      if (inserted.rowCount === 1) {
        await client.query('COMMIT');
        return 'acquired'; // path (a): fresh claim
      }

      // Conflict: a row already exists under the lock. Inspect its expiry AND status.
      const existing = await client.query<{ expires_at: Date; status: string }>(
        `SELECT expires_at, status FROM idempotency_keys WHERE key = $1`,
        [key],
      );
      const row = existing.rows[0];
      // path (b): expired AND still pending — reclaim it (reset result + window).
      // A completed+expired row is treated as already_claimed: its result is still
      // readable by getResult until the vacuum runs (wiping it here would destroy
      // a result the losing caller may be about to read via getResult).
      if (row && row.expires_at.getTime() < now.getTime() && row.status === 'pending') {
        await client.query(
          `UPDATE idempotency_keys
             SET status = 'pending', result = NULL, created_at = $2, expires_at = $3, completed_at = NULL
           WHERE key = $1 AND status = 'pending'`,
          [key, now, expiresAt],
        );
        await client.query('COMMIT');
        return 'acquired';
      }

      await client.query('COMMIT');
      return 'already_claimed'; // path (c): a live claim holds the key
    } catch (err) {
      await client.query('ROLLBACK').catch(() => undefined);
      throw err;
    } finally {
      client.release();
    }
  }

  async function recordResult(key: string, result: unknown, options: RecordResultOptions = {}): Promise<void> {
    assertKey(key);
    const extend = options.extendTtlSeconds;
    if (extend !== undefined && (!Number.isFinite(extend) || extend <= 0)) {
      throw new RangeError('[idempotency] extendTtlSeconds must be a positive, finite number');
    }
    const now = clock();
    // JSON.stringify so any JSON-serialisable value (object/array/string/number/
    // boolean/null) becomes a valid jsonb literal; `?? null` coerces undefined.
    const serialized = JSON.stringify(result ?? null);
    const client = await pool.connect();
    let releaseErr: unknown;
    try {
      const updated =
        extend === undefined
          ? await client.query(
              `UPDATE idempotency_keys
           SET status = 'completed', result = $2::jsonb, completed_at = $3
         WHERE key = $1 AND status = 'pending'`,
              [key, serialized, now],
            )
          : await client.query(
              `UPDATE idempotency_keys
           SET status = 'completed', result = $2::jsonb, completed_at = $3, expires_at = GREATEST(expires_at, $4)
         WHERE key = $1 AND status = 'pending'`,
              [key, serialized, now, new Date(now.getTime() + extend * 1000)],
            );
      if (updated.rowCount === 0) {
        throw new IdempotencyKeyNotClaimedError(key);
      }
    } catch (e) {
      releaseErr = e;
      throw e;
    } finally {
      client.release(releaseErr as Error | undefined);
    }
  }

  async function getResult(key: string): Promise<unknown> {
    assertKey(key);
    const now = clock();
    const client = await pool.connect();
    let releaseErr: unknown;
    try {
      // AC-2: completed AND not-yet-expired. The Task-3 pseudocode omits the expiry
      // guard, but AC-2 says "null if … expired" — honoured here so a stale result
      // (past its TTL, pre-vacuum) reads as absent.
      const { rows } = await client.query<{ result: unknown }>(
        `SELECT result FROM idempotency_keys
         WHERE key = $1 AND status = 'completed' AND expires_at >= $2`,
        [key, now],
      );
      return rows.length === 0 ? null : (rows[0]?.result ?? null);
    } catch (e) {
      releaseErr = e;
      throw e;
    } finally {
      client.release(releaseErr as Error | undefined);
    }
  }

  async function release(key: string, options: { readonly lockTimeoutMs?: number } = {}): Promise<void> {
    assertKey(key);
    const { lockTimeoutMs } = options;
    if (lockTimeoutMs !== undefined && (!Number.isInteger(lockTimeoutMs) || lockTimeoutMs <= 0)) {
      throw new RangeError('[idempotency] lockTimeoutMs must be a positive whole number');
    }
    const client = await pool.connect();
    let releaseErr: unknown;
    try {
      // Only a still-pending row is ours to drop — a completed row's result must survive for
      // getResult (AC-4), and a row some other claimant reclaimed since is not ours to touch.
      const drop = `DELETE FROM idempotency_keys WHERE key = $1 AND status = 'pending'`;
      if (lockTimeoutMs === undefined) {
        await client.query(drop, [key]);
      } else {
        await client.query('BEGIN');
        await client.query(`SET LOCAL lock_timeout = '${String(lockTimeoutMs)}ms'`); // a checked whole number, ⛔ never a caller's text
        await client.query(drop, [key]);
        await client.query('COMMIT');
      }
    } catch (e) {
      releaseErr = e;
      throw e;
    } finally {
      client.release(releaseErr as Error | undefined);
    }
  }

  async function inspect(key: string): Promise<KeyInspection | null> {
    assertKey(key);
    const client = await pool.connect();
    let releaseErr: unknown;
    try {
      const { rows } = await client.query<{ status: 'pending' | 'completed'; created_at: Date; expires_at: Date; result: unknown }>(
        `SELECT status, created_at, expires_at, result FROM idempotency_keys WHERE key = $1`,
        [key],
      );
      const row = rows[0];
      return row ? { status: row.status, createdAt: row.created_at, expiresAt: row.expires_at, result: row.result ?? null } : null;
    } catch (e) {
      releaseErr = e;
      throw e;
    } finally {
      client.release(releaseErr as Error | undefined);
    }
  }

  async function takeOver(key: string, ttlSeconds: number, staleBefore: Date): Promise<ClaimOutcome> {
    assertKey(key);
    if (!Number.isFinite(ttlSeconds) || ttlSeconds <= 0) {
      throw new RangeError('[idempotency] ttlSeconds must be a positive, finite number');
    }
    const now = clock();
    const expiresAt = new Date(now.getTime() + ttlSeconds * 1000);
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      // The SAME lock `claim` takes — a take-over and a claim (or two take-overs) of one key are serialized.
      await client.query('SELECT pg_advisory_xact_lock(hashtext($1))', [key]);
      const updated = await client.query(
        `UPDATE idempotency_keys
           SET created_at = $2, expires_at = $3, result = NULL, completed_at = NULL
         WHERE key = $1 AND status = 'pending' AND created_at < $4`,
        [key, now, expiresAt, staleBefore],
      );
      if (updated.rowCount === 1) {
        await client.query('COMMIT');
        return 'acquired'; // the abandoned claim is ours now
      }
      const inserted = await client.query(
        `INSERT INTO idempotency_keys (key, status, created_at, expires_at)
         VALUES ($1, 'pending', $2, $3)
         ON CONFLICT (key) DO NOTHING`,
        [key, now, expiresAt],
      );
      await client.query('COMMIT');
      return inserted.rowCount === 1 ? 'acquired' : 'already_claimed'; // gone ⇒ claimed fresh; else completed / fresh
    } catch (err) {
      await client.query('ROLLBACK').catch(() => undefined);
      throw err;
    } finally {
      client.release();
    }
  }

  return { claim, recordResult, getResult, release, inspect, takeOver };
}

/** What {@link holdClaimInTx} found. `gone`: no row is left (released or purged). */
export type HeldClaim = { readonly state: 'held' } | { readonly state: 'completed'; readonly result: unknown } | { readonly state: 'gone' };

/**
 * Lock a claimed key's row in the CALLER'S OWN transaction, so the work and its recorded result settle together (Story 11b.18 review).
 * Pair it with {@link recordResultInTx} on the same client, before the same COMMIT.
 *
 * The claim's TTL alone does not keep a second request out: it can expire while the first is still working. This lock does. A request
 * that takes over the expired claim waits here (or in `claim`) until the first transaction ends, and then reads `completed`: it must
 * return that result and ⛔ not work again. If the first rolled back, the row is still `pending` and the caller does the work.
 *
 * ⚠ While the lock is held, `release(key)` on another connection WAITS for it. Roll back first, then release.
 */
export async function holdClaimInTx(client: pg.PoolClient, key: string): Promise<HeldClaim> {
  assertKey(key);
  const { rows } = await client.query<{ status: 'pending' | 'completed'; result: unknown }>(
    `SELECT status, result FROM idempotency_keys WHERE key = $1 FOR UPDATE`,
    [key],
  );
  const row = rows[0];
  if (!row) return { state: 'gone' };
  return row.status === 'completed' ? { state: 'completed', result: row.result ?? null } : { state: 'held' };
}

/**
 * Record a held key's result in the CALLER'S OWN transaction: it is there if, and only if, the work committed. Throws
 * {@link IdempotencyKeyNotClaimedError} when the key is not pending. `extendTtlSeconds` as in `recordResult`.
 */
export async function recordResultInTx(
  client: pg.PoolClient,
  key: string,
  result: unknown,
  options: { readonly extendTtlSeconds: number; readonly clock?: () => Date },
): Promise<void> {
  assertKey(key);
  const { extendTtlSeconds } = options;
  if (!Number.isFinite(extendTtlSeconds) || extendTtlSeconds <= 0) {
    throw new RangeError('[idempotency] extendTtlSeconds must be a positive, finite number');
  }
  const now = (options.clock ?? (() => new Date()))();
  const updated = await client.query(
    `UPDATE idempotency_keys
       SET status = 'completed', result = $2::jsonb, completed_at = $3, expires_at = GREATEST(expires_at, $4)
     WHERE key = $1 AND status = 'pending'`,
    [key, JSON.stringify(result ?? null), now, new Date(now.getTime() + extendTtlSeconds * 1000)],
  );
  if (updated.rowCount === 0) throw new IdempotencyKeyNotClaimedError(key);
}

/**
 * TTL vacuum: delete every expired key in one statement (AC-5). Wired as the first
 * pg-boss-scheduled cron consumer in apps/jobs/src/boot.ts. Uses the DB clock
 * (`now()`) deliberately — this is maintenance, not per-key business logic, so it
 * needs no injected clock (the DB-authoritative time is correct and avoids skew
 * between the worker host and Postgres). Returns the number of rows deleted.
 */
export async function purgeExpiredKeys(pool: pg.Pool): Promise<number> {
  const result = await pool.query('DELETE FROM idempotency_keys WHERE expires_at < now()');
  return result.rowCount ?? 0;
}

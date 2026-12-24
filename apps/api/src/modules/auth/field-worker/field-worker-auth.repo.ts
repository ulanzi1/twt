// Field-worker auth repository — Story 13.3a (Task 2.1; `2026-12-06-554` items 1-2, 5-6; `2026-12-07-557`, `-558`).
//
// ⭐ THE ONE QUERY PATH for a worker's identity (ADR-0009 §5 as amended by ADR-0040, read by `2026-12-07-558` item 5; TR38): every read
// or write of `users`, `role_grants` and `field_worker_logins` this story makes lives HERE (or in the guard beside the member guard,
// `../shared/field-worker-session-guard.ts`). `modules/field-worker-self/` and the officers' field-worker module never query them.
// Raw parameterised SQL, three postures:
//   · the sign-in LOOKUP runs BEFORE any Pariwar is known — the login index (tenant-isolated) joined to `field_workers` on the BYPASSRLS
//     `servicePool` (the `resolveMembersByMobile` precedent, R2);
//   · the PRINCIPAL is written inside the worker's own scope transaction (`SET LOCAL ROLE twt_app` + the Pariwar — the policies apply),
//     under a per-worker ADVISORY lock (TR28 — ⛔ `FOR UPDATE`: `field_worker_logins` has no UPDATE grant);
//   · the refresh tokens are a GLOBAL carve-out on `deps.pool` (the `member_refresh_tokens` posture); the refresh's state re-check reads
//     on the BYPASSRLS `servicePool` (a plain read on `deps.pool` sees no tenant row).
// ⭐ DELIBERATE (code review 2026-12-07; checklist family 9) — the BYPASSRLS `servicePool` reads (`resolveActiveWorkerRegistrations`,
// `isListedButNotActive`, `readWorkerSessionStanding`) cross tenants on purpose: the sign-in lookup runs before any Pariwar is known and
// the refresh re-check runs on a global route, so no `app.pariwar_id` can be set. Each read is keyed by an opaque value (a login hash, a
// token's own ids) and returns ids, a Pariwar name, a district or a state only; the one client-supplied Pariwar id
// (`isListedButNotActive`) only picks which refusal is answered, never grants anything. The `twt_service` GRANTs these reads need are NOT
// in migration 0232 (roster Row 26 `jobs-db-role` — the member lookup has the same gap). ⛔ Re-examine when Row 26 closes (the grants
// and the role posture are then known), or if any read here is ever keyed by something a client chose as authority, or returns a column
// beyond ids / a name / a district / a state.
// ⭐ Story 13.3d (code review 2026-12-09) extends the same DELIBERATE block to `numberHeldByCurrentWorker`: a cross-Pariwar read on the
// `servicePool`, keyed by the login hash, answering a yes / no only (`2026-12-07-559` (i): a current worker's number, in ANY Pariwar,
// cannot join as a member). ⛔ ALSO re-examine it when `CURRENT_WORKER_STATES` changes (its SQL twin is the `IN (…)` list); and BEFORE GO-LIVE
// confirm that the login-index backfill (Row 64 (c)) has run — a worker with no `field_worker_login_index` row is invisible to it (F24).
// ⛔ A mobile, a hash or a token in any log line.

import { fieldWorker } from '@twt/domain';
import type pg from 'pg';

/** One `active` registration a login hash names (the select step's row). */
export interface ActiveWorkerRegistration {
  fieldWorkerId: string;
  pariwarId: string;
  /** `pariwar_passport.display_name_en`, else the Pariwar id (the member repo's derivation — TR36). */
  pariwarName: string;
  district: string;
}

/**
 * The worker registrations a login hash names that are `active` AT THIS MOMENT (`-557` item 2). Across tenants (BYPASSRLS
 * `servicePool`). Ordered by Pariwar name then id, so the select step lists them stably. ⭐ `w.current_state = 'active'` here is the SQL
 * TWIN of `fieldWorker.mayUseWorkerApp` (as is `isListedButNotActive`'s `<> 'active'`): change the predicate and these statements together.
 */
export async function resolveActiveWorkerRegistrations(servicePool: pg.Pool, loginBlindIndex: string): Promise<ActiveWorkerRegistration[]> {
  const res = await servicePool.query<{ field_worker_id: string; pariwar_id: string; display_name_en: string | null; district: string }>(
    `SELECT i.field_worker_id, i.pariwar_id, pp.display_name_en, w.district
       FROM field_worker_login_index i
       JOIN field_workers w ON w.pariwar_id = i.pariwar_id AND w.field_worker_id = i.field_worker_id
       LEFT JOIN pariwar_passport pp ON pp.pariwar_id = i.pariwar_id
      WHERE i.blind_index = $1 AND w.current_state = 'active'
      ORDER BY coalesce(pp.display_name_en, i.pariwar_id::text), i.pariwar_id, i.field_worker_id`,
    [loginBlindIndex],
  );
  return res.rows.map((r) => ({
    fieldWorkerId: r.field_worker_id,
    pariwarId: r.pariwar_id,
    pariwarName: r.display_name_en ?? r.pariwar_id,
    district: r.district,
  }));
}

/**
 * ⭐ Story 13.3d (`2026-12-07-559` (i), Trustee-ratified; I3) — does a CURRENT worker (`pending_kyc`, `active` or `suspended`, in ANY
 * Pariwar) hold this login hash? A yes / no, across tenants (BYPASSRLS `servicePool`, the `resolveActiveWorkerRegistrations` posture).
 * The state is read from `field_workers.current_state`, ⛔ from the presence of an index row (a terminated worker's row persists — TR6).
 * ⭐ `current_state IN ('pending_kyc','active','suspended')` is the SQL TWIN of `fieldWorker.CURRENT_WORKER_STATES` /
 * `holdsWorkerNumber` (a live-DB test pins them equal): change them together. Used by the member sign-in's verify and signup/create.
 */
export async function numberHeldByCurrentWorker(servicePool: pg.Pool, loginBlindIndex: string): Promise<boolean> {
  const res = await servicePool.query(
    `SELECT 1 FROM field_worker_login_index i
       JOIN field_workers w ON w.pariwar_id = i.pariwar_id AND w.field_worker_id = i.field_worker_id
      WHERE i.blind_index = $1 AND w.current_state IN ('pending_kyc', 'active', 'suspended')
      LIMIT 1`,
    [loginBlindIndex],
  );
  return (res.rowCount ?? 0) > 0;
}

/**
 * ⭐ Story 13.6 (AC11; the Panel's `2026-12-24-630` Q2 B and `-631` *"(B) in every Pariwar"*, Trustee-ratified; QE15 A — ⛔ override) —
 * is this login hash held by a worker, in ANY Pariwar, who is ENDED for a reason after which the person is taken on again only by a
 * decision of the Trustee Panel (`conduct`, `fraud_confirmed`)? A yes / no across tenants (BYPASSRLS `servicePool`, the
 * `numberHeldByCurrentWorker` posture — the same DELIBERATE block in this file's header covers it): ⛔ which Pariwar, date, reason or
 * worker (`-631` — the other Pariwar learns nothing more). Here, ⛔ in `modules/field-worker/`, because the login index is named in code
 * only under `modules/auth/` (TR38 — `field-worker-identity-query-path.test.ts`). The reasons are BOUND from
 * `fieldWorker.FIELD_WORKER_PANEL_RETURN_REASONS` (⛔ a literal SQL list that could drift — a live-DB test walks every ending reason).
 * `current_state = 'terminated'` is read from `field_workers`, so an ending UNDONE or restored on appeal is ⛔ caught (the Panel's
 * "restored"). ⚠ A worker with no login-index row (before the backfill, Row 64 (c)) is invisible to it, as to `numberHeldByCurrentWorker`;
 * a return on a DIFFERENT number is ⛔ caught (row `13-1h` — recorded in `-631`). ⛔ A row lock: an ending committed after this read
 * does not reach a registration already past it (the officer's acts are minutes apart, not milliseconds; accepted).
 */
export async function numberBarredByPanelReturnReason(servicePool: pg.Pool, loginBlindIndex: string): Promise<boolean> {
  const res = await servicePool.query(
    `SELECT 1 FROM field_worker_login_index i
       JOIN field_workers w ON w.pariwar_id = i.pariwar_id AND w.field_worker_id = i.field_worker_id
      WHERE i.blind_index = $1 AND w.current_state = 'terminated' AND w.state_reason_code::text = ANY($2::text[])
      LIMIT 1`,
    [loginBlindIndex, [...fieldWorker.FIELD_WORKER_PANEL_RETURN_REASONS]],
  );
  return (res.rowCount ?? 0) > 0;
}

/**
 * Story 13.6 (AC11) — the APPROVAL's form of `numberBarredByPanelReturnReason`: the pending worker's OWN login-index row supplies the
 * hash (the approval computes ⛔ hash and decrypts nothing), and the worker itself is EXCLUDED. Same posture, same answer shape; a
 * pending worker with no index row reads `false` (the backfill note above).
 */
export async function workerNumberBarredByPanelReturnReason(servicePool: pg.Pool, pariwarId: string, fieldWorkerId: string): Promise<boolean> {
  const res = await servicePool.query(
    `SELECT 1 FROM field_worker_login_index me
       JOIN field_worker_login_index i ON i.blind_index = me.blind_index
       JOIN field_workers w ON w.pariwar_id = i.pariwar_id AND w.field_worker_id = i.field_worker_id
      WHERE me.pariwar_id = $1 AND me.field_worker_id = $2
        AND NOT (i.pariwar_id = $1 AND i.field_worker_id = $2)
        AND w.current_state = 'terminated' AND w.state_reason_code::text = ANY($3::text[])
      LIMIT 1`,
    [pariwarId, fieldWorkerId, [...fieldWorker.FIELD_WORKER_PANEL_RETURN_REASONS]],
  );
  return (res.rowCount ?? 0) > 0;
}

// ── The principal — inside the worker's scope transaction (twt_app + the Pariwar) ───────────────────────────────────────────────────

/** TR28 — serialise a worker's first sign-ins: a transaction-scoped advisory lock keyed on the worker id. FIRST in the transaction. */
export async function lockWorkerLogin(client: pg.PoolClient, fieldWorkerId: string): Promise<void> {
  await client.query(`SELECT pg_advisory_xact_lock(hashtext('field_worker_login:' || $1::text))`, [fieldWorkerId]);
}

/** The worker's state, read in its scope (`null` when no such worker in this Pariwar). */
export async function readWorkerState(client: pg.PoolClient, pariwarId: string, fieldWorkerId: string): Promise<string | null> {
  const res = await client.query<{ current_state: string }>(
    'SELECT current_state FROM field_workers WHERE pariwar_id = $1 AND field_worker_id = $2',
    [pariwarId, fieldWorkerId],
  );
  return res.rows[0]?.current_state ?? null;
}

/** The link worker → principal and the principal's status (`null` when the worker never signed in). */
export async function findWorkerLogin(
  client: pg.PoolClient,
  fieldWorkerId: string,
): Promise<{ userId: string; pariwarId: string; userStatus: string | null } | null> {
  const res = await client.query<{ user_id: string; pariwar_id: string; status: string | null }>(
    `SELECT l.user_id, l.pariwar_id, u.status
       FROM field_worker_logins l
       LEFT JOIN users u ON u.id = l.user_id
      WHERE l.field_worker_id = $1`,
    [fieldWorkerId],
  );
  const row = res.rows[0];
  return row ? { userId: row.user_id, pariwarId: row.pariwar_id, userStatus: row.status } : null;
}

/**
 * The worker's principal, first sign-in only: the `users` row with `identity_type = 'field_worker'` SET EXPLICITLY (the column DEFAULTs
 * to `admin` — TR24), ⛔ a display name; then the link. Caller holds the advisory lock and has read that no link exists.
 */
export async function insertWorkerPrincipal(
  client: pg.PoolClient,
  p: { userId: string; fieldWorkerId: string; pariwarId: string },
): Promise<void> {
  await client.query(`INSERT INTO users (id, identity_type, status) VALUES ($1, 'field_worker', 'active')`, [p.userId]);
  await client.query('INSERT INTO field_worker_logins (field_worker_id, user_id, pariwar_id) VALUES ($1, $2, $3)', [
    p.fieldWorkerId,
    p.userId,
    p.pariwarId,
  ]);
}

/** Insert the ONE `self` grant for (user, worker) unless it exists (`role_grants` has no unique constraint — F8). */
export async function ensureWorkerSelfGrant(
  client: pg.PoolClient,
  p: { userId: string; fieldWorkerId: string; pariwarId: string },
): Promise<void> {
  const existing = await client.query(
    `SELECT 1 FROM role_grants
      WHERE user_id = $1 AND pariwar_id = $2 AND role = 'field_worker' AND scope_dimension = 'self' AND scope_value = $3
      LIMIT 1`,
    [p.userId, p.pariwarId, p.fieldWorkerId],
  );
  if ((existing.rowCount ?? 0) > 0) return;
  await client.query(
    `INSERT INTO role_grants (user_id, pariwar_id, role, scope_dimension, scope_value, created_by)
       VALUES ($1, $2, 'field_worker', 'self', $3, NULL)`,
    [p.userId, p.pariwarId, p.fieldWorkerId],
  );
}

// ── The guard's facts — inside the request's scope transaction ────────────────────────────────────────────────────────────────────

export interface WorkerGuardFacts {
  /** The link row for the token's worker id (`null` ⇒ no principal). */
  link: { userId: string; pariwarId: string } | null;
  /** `field_workers.current_state` (`null` ⇒ no such worker in this Pariwar). */
  workerState: string | null;
  /** `users.status` of the token's principal (`null` ⇒ no such user). */
  userStatus: string | null;
  /** The principal's grants in this Pariwar (the tenant policy filters). */
  grants: { id: string; pariwarId: string; role: string; scopeDimension: string; scopeValue: string | null }[];
}

/** Everything `requireFieldWorkerSession` decides on (I2, I3), read in ONE scope transaction — no cache, no token claim. */
export async function readWorkerGuardFacts(
  client: pg.PoolClient,
  p: { userId: string; fieldWorkerId: string; pariwarId: string },
): Promise<WorkerGuardFacts> {
  const link = await client.query<{ user_id: string; pariwar_id: string }>(
    'SELECT user_id, pariwar_id FROM field_worker_logins WHERE field_worker_id = $1',
    [p.fieldWorkerId],
  );
  const worker = await client.query<{ current_state: string }>(
    'SELECT current_state FROM field_workers WHERE pariwar_id = $1 AND field_worker_id = $2',
    [p.pariwarId, p.fieldWorkerId],
  );
  const user = await client.query<{ status: string; identity_type: string }>('SELECT status, identity_type FROM users WHERE id = $1', [p.userId]);
  const grants = await client.query<{ id: string; pariwar_id: string; role: string; scope_dimension: string; scope_value: string | null }>(
    'SELECT id, pariwar_id, role, scope_dimension, scope_value FROM role_grants WHERE user_id = $1',
    [p.userId],
  );
  const linkRow = link.rows[0];
  const userRow = user.rows[0];
  return {
    link: linkRow ? { userId: linkRow.user_id, pariwarId: linkRow.pariwar_id } : null,
    workerState: worker.rows[0]?.current_state ?? null,
    // A `users` row of another kind is no worker principal — read as absent.
    userStatus: userRow && userRow.identity_type === 'field_worker' ? userRow.status : null,
    grants: grants.rows.map((g) => ({
      id: g.id,
      pariwarId: g.pariwar_id,
      role: g.role,
      scopeDimension: g.scope_dimension,
      scopeValue: g.scope_value,
    })),
  };
}

// ── The refresh re-check — BYPASSRLS `servicePool` (pre-scope) ─────────────────────────────────────────────────────────────────────

/** The worker's state and the principal's status for a refresh (I2): `null` fields when a row is missing. */
export async function readWorkerSessionStanding(
  servicePool: pg.Pool,
  p: { userId: string; fieldWorkerId: string; pariwarId: string },
): Promise<{ workerState: string | null; userStatus: string | null; linked: boolean }> {
  const res = await servicePool.query<{ current_state: string | null; status: string | null; linked: boolean }>(
    `SELECT (SELECT current_state FROM field_workers WHERE pariwar_id = $3 AND field_worker_id = $2) AS current_state,
            (SELECT status FROM users WHERE id = $1 AND identity_type = 'field_worker') AS status,
            EXISTS (SELECT 1 FROM field_worker_logins WHERE field_worker_id = $2 AND user_id = $1 AND pariwar_id = $3) AS linked`,
    [p.userId, p.fieldWorkerId, p.pariwarId],
  );
  const row = res.rows[0]!;
  return { workerState: row.current_state, userStatus: row.status, linked: row.linked };
}

// ── field_worker_refresh_tokens (global carve-out, deps.pool) ─────────────────────────────────────────────────────────────────────

export interface WorkerRefreshTokenRow {
  id: string;
  userId: string;
  fieldWorkerId: string;
  pariwarId: string;
  deviceId: string;
  expiresAt: Date;
  createdAt: Date;
  rotatedAt: Date | null;
  revokedAt: Date | null;
}

export async function insertWorkerRefreshToken(
  pool: pg.Pool,
  p: { userId: string; fieldWorkerId: string; pariwarId: string; deviceId: string; tokenHash: string; expiresAt: Date },
): Promise<void> {
  await pool.query(
    `INSERT INTO field_worker_refresh_tokens (user_id, field_worker_id, pariwar_id, device_id, token_hash, expires_at)
       VALUES ($1, $2, $3, $4, $5, $6)`,
    [p.userId, p.fieldWorkerId, p.pariwarId, p.deviceId, p.tokenHash, p.expiresAt.toISOString()],
  );
}

export async function findWorkerRefreshTokenByHash(pool: pg.Pool, tokenHash: string): Promise<WorkerRefreshTokenRow | null> {
  const res = await pool.query<{
    id: string;
    user_id: string;
    field_worker_id: string;
    pariwar_id: string;
    device_id: string;
    expires_at: Date;
    created_at: Date;
    rotated_at: Date | null;
    revoked_at: Date | null;
  }>(
    `SELECT id, user_id, field_worker_id, pariwar_id, device_id, expires_at, created_at, rotated_at, revoked_at
       FROM field_worker_refresh_tokens WHERE token_hash = $1 LIMIT 1`,
    [tokenHash],
  );
  const row = res.rows[0];
  if (!row) return null;
  return {
    id: row.id,
    userId: row.user_id,
    fieldWorkerId: row.field_worker_id,
    pariwarId: row.pariwar_id,
    deviceId: row.device_id,
    expiresAt: row.expires_at,
    createdAt: row.created_at,
    rotatedAt: row.rotated_at,
    revokedAt: row.revoked_at,
  };
}

/** Atomically rotate. True iff THIS call rotated it. */
export async function markWorkerRefreshTokenRotated(pool: pg.Pool, id: string, now: Date): Promise<boolean> {
  const res = await pool.query(
    `UPDATE field_worker_refresh_tokens SET rotated_at = $2
       WHERE id = $1 AND rotated_at IS NULL AND revoked_at IS NULL RETURNING id`,
    [id, now.toISOString()],
  );
  return (res.rowCount ?? 0) === 1;
}

/** Revoke the (user, device) refresh chain. Returns the rows revoked. */
export async function revokeWorkerDeviceChain(pool: pg.Pool, userId: string, deviceId: string, now: Date): Promise<number> {
  const res = await pool.query(
    `UPDATE field_worker_refresh_tokens SET revoked_at = $3
       WHERE user_id = $1 AND device_id = $2 AND revoked_at IS NULL RETURNING id`,
    [userId, deviceId, now.toISOString()],
  );
  return res.rowCount ?? 0;
}

/**
 * Story 13.3e (`2026-12-09-572` QE4 A; I2; TR18) — DELETE every saved sign-in of a worker, when a Pariwar Admin gives them a NEW number after
 * an allowed appeal: on the SCOPE transaction's client (the same transaction as the restore and the index replace — both or neither; the
 * table's GLOBAL policy admits it under `twt_app`). DELETE, ⛔ `SET revoked_at`: a revoked or rotated row read back by a later refresh is
 * REUSE (`field_worker_session.reuse_revoked` — a theft signal), a deleted one is `unknown` (`refresh.failure`) — the member precedent
 * `revokeAllMemberSessions`. Keyed by the worker AND its Pariwar. ⭐ DELIBERATE (the 0232 policy note's re-examine trigger (a)/(b)): a FOURTH
 * path touching `field_worker_refresh_tokens`, keyed by worker — a WRITE that removes rows (it returns nothing to anyone), run only by the
 * new-number route after its gate, pre-reads, member check and restore. No index covers `field_worker_id` (0232 indexes `token_hash` and
 * `(user_id, device_id)`) — a scan, accepted for a rare officer act at this scale (recorded, no index added). Returns the rows deleted.
 */
export async function deleteAllWorkerRefreshTokens(client: pg.PoolClient, pariwarId: string, fieldWorkerId: string): Promise<number> {
  const res = await client.query('DELETE FROM field_worker_refresh_tokens WHERE field_worker_id = $1 AND pariwar_id = $2', [fieldWorkerId, pariwarId]);
  return res.rowCount ?? 0;
}

/** The select step's 403 vs 401: does the hash name a registration in this Pariwar that is no longer `active`? (BYPASSRLS.) */
export async function isListedButNotActive(servicePool: pg.Pool, loginBlindIndex: string, pariwarId: string): Promise<boolean> {
  const res = await servicePool.query(
    `SELECT 1 FROM field_worker_login_index i
       JOIN field_workers w ON w.pariwar_id = i.pariwar_id AND w.field_worker_id = i.field_worker_id
      WHERE i.blind_index = $1 AND i.pariwar_id = $2 AND w.current_state <> 'active'
      LIMIT 1`,
    [loginBlindIndex, pariwarId],
  );
  return (res.rowCount ?? 0) > 0;
}

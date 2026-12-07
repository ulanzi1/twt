// Shared fixtures for the three Story 13.3a login tables' policy regression specs (migration 0232). As the superuser.

import { randomUUID } from 'node:crypto';

import pg from 'pg';
import { expect } from 'vitest';

/** The pooled per-test client (`getTx().client`) and a dedicated `pg.Client` are both a `ClientBase`. */
export type Client = pg.ClientBase;

/** A `users` row of the worker kind — `identity_type` written EXPLICITLY (the column DEFAULTs to `admin`, TR24). */
export async function seedWorkerUser(client: Client): Promise<string> {
  const id = randomUUID();
  await client.query(`INSERT INTO users (id, identity_type) VALUES ($1, 'field_worker')`, [id]);
  return id;
}

export async function expectPgError(
  client: Client,
  run: () => Promise<unknown>,
  expected: { readonly code: string; readonly constraint?: string; readonly message?: unknown },
): Promise<void> {
  await client.query('SAVEPOINT expect_pg_error');
  await expect(run()).rejects.toMatchObject(expected);
  await client.query('ROLLBACK TO SAVEPOINT expect_pg_error');
}

export async function expectAccepted(client: Client, run: () => Promise<{ rowCount: number | null }>): Promise<void> {
  await client.query('SAVEPOINT expect_ok');
  expect((await run()).rowCount).toBe(1);
  await client.query('ROLLBACK TO SAVEPOINT expect_ok');
}

/**
 * Run `fn` on a FRESH backend — a dedicated `pg.Client`, never the pooled per-test one — inside a transaction that is ALWAYS rolled back.
 * ⚠ WHY: a pooled backend that has ever set `app.pariwar_id` (every earlier scoped test did) reads the GUC as the EMPTY STRING afterwards,
 * not NULL — PostgreSQL keeps a custom setting's placeholder (probed on the `:5433` container: a fresh backend reads NULL; after a
 * rolled-back local `set_config` it reads `''`). So on a pooled client the "unset" case and the "empty string" case are ONE case, and a
 * policy rewritten to `… OR current_setting('app.pariwar_id', true) IS NULL` is not caught by either. Only a backend that has never set it
 * reads NULL. Uses `DATABASE_URL` (the same login the pooled client uses; superuser, so `SET LOCAL ROLE twt_app` works).
 */
export async function onFreshBackend<T>(fn: (client: pg.Client) => Promise<T>): Promise<T> {
  const client = new pg.Client({ connectionString: process.env['DATABASE_URL'] });
  await client.connect();
  try {
    await client.query('BEGIN');
    return await fn(client);
  } finally {
    await client.query('ROLLBACK').catch(() => undefined);
    await client.end();
  }
}

/** `current_setting('app.pariwar_id', true)` as THIS session reads it now: `null` (never set) or a string (`''` once it has been). */
export async function scopeGuc(client: Client): Promise<string | null> {
  return (await client.query<{ v: string | null }>(`SELECT current_setting('app.pariwar_id', true) AS v`)).rows[0]!.v;
}

/**
 * The mutation the fail-closed legs name — `… OR current_setting('app.pariwar_id', true) IS NULL` added to the INSERT policy — built on a
 * `pg_temp` CLONE of `table` (columns, NOT NULLs and defaults; no FKs), so it can be exercised WITHOUT touching any shared table or policy
 * (the clone and its policy are dropped with the transaction, which `onFreshBackend` always rolls back). Runs, as `twt_app` on the fresh
 * backend, one insert with the GUC never set (NULL) and one with it set to the empty string, and reports whether each was ADMITTED.
 * Expected on the weakened policy: NULL ⇒ admitted, `''` ⇒ denied — i.e. ONLY a NULL-scope leg can see this mutation.
 */
export async function weakenedPolicyAdmits(
  table: string,
  columns: readonly string[],
  values: readonly unknown[],
): Promise<{ readonly nullScopeAdmitted: boolean; readonly emptyScopeAdmitted: boolean }> {
  return onFreshBackend(async (client) => {
    await client.query(`CREATE TEMP TABLE fw_weakened (LIKE ${table} INCLUDING DEFAULTS) ON COMMIT DROP`);
    await client.query('ALTER TABLE fw_weakened ENABLE ROW LEVEL SECURITY');
    await client.query('ALTER TABLE fw_weakened FORCE ROW LEVEL SECURITY');
    await client.query(
      `CREATE POLICY fw_weakened_insert ON fw_weakened FOR INSERT TO twt_app
         WITH CHECK (pariwar_id = nullif(current_setting('app.pariwar_id', true), '')::uuid OR current_setting('app.pariwar_id', true) IS NULL)`,
    );
    await client.query('GRANT INSERT ON fw_weakened TO twt_app');
    await client.query('SET LOCAL ROLE twt_app');
    const placeholders = values.map((_, i) => `$${i + 1}`).join(', ');
    const attempt = async (): Promise<boolean> => {
      await client.query('SAVEPOINT weakened_try');
      try {
        await client.query(`INSERT INTO fw_weakened (${columns.join(', ')}) VALUES (${placeholders})`, [...values]);
        return true;
      } catch (e) {
        if ((e as { code?: string }).code !== '42501') throw e;
        return false;
      } finally {
        await client.query('ROLLBACK TO SAVEPOINT weakened_try');
      }
    };
    expect(await scopeGuc(client)).toBeNull();
    const nullScopeAdmitted = await attempt();
    await client.query(`SELECT set_config('app.pariwar_id', '', true)`);
    const emptyScopeAdmitted = await attempt();
    return { nullScopeAdmitted, emptyScopeAdmitted };
  });
}

export const DENIED = { code: '42501', message: expect.stringMatching(/permission denied/) };
export const RLS_DENIED = { code: '42501', message: expect.stringMatching(/row-level security/) };

export async function forceRls(client: Client, table: string): Promise<boolean> {
  const { rows } = await client.query<{ relrowsecurity: boolean; relforcerowsecurity: boolean }>(
    `SELECT relrowsecurity, relforcerowsecurity FROM pg_class WHERE relname = $1 AND relnamespace = (SELECT oid FROM pg_namespace WHERE nspname = current_schema())`,
    [table],
  );
  expect(rows).toHaveLength(1);
  return rows[0]!.relrowsecurity && rows[0]!.relforcerowsecurity;
}

export async function policyCommands(client: Client, table: string): Promise<string[]> {
  const { rows } = await client.query<{ cmd: string }>(`SELECT cmd FROM pg_policies WHERE schemaname = current_schema() AND tablename = $1`, [table]);
  return rows.map((r) => r.cmd).sort();
}

export async function tableGrants(client: Client, table: string, grantee: string): Promise<string[]> {
  const { rows } = await client.query<{ privilege_type: string }>(
    `SELECT privilege_type FROM information_schema.role_table_grants WHERE table_name = $1 AND grantee = $2 ORDER BY privilege_type`,
    [table, grantee],
  );
  return rows.map((r) => r.privilege_type);
}

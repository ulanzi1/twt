// Shared fixtures for the three Story 13.3a login tables' policy regression specs (migration 0232). As the superuser.

import { randomUUID } from 'node:crypto';

import { expect } from 'vitest';

import type { getTx } from '../../../src/test-utils/integration-setup.js';

export type Client = ReturnType<typeof getTx>['client'];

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

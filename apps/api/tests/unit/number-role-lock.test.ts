// Story 13.3d (Task 2.1; QD3 A; I9, TR12) — `lockNumberRole`: ONE transaction-scoped advisory lock keyed on the MEMBER blind index, in the
// `lockWorkerLogin` cast form — and NOT the worker's first-sign-in key. DB-free (a recording client); the races are in
// `tests/integration/field-worker/number-role-race.spec.ts`.

import type pg from 'pg';
import { describe, expect, it } from 'vitest';

import { lockWorkerLogin } from '../../src/modules/auth/field-worker/field-worker-auth.repo.js';
import { NUMBER_ROLE_LOCK_PREFIX, lockNumberRole } from '../../src/modules/auth/shared/number-role-lock.js';

function recorder(): { client: pg.PoolClient; calls: Array<{ sql: string; params: unknown[] }> } {
  const calls: Array<{ sql: string; params: unknown[] }> = [];
  const client = { query: async (sql: string, params: unknown[]) => (calls.push({ sql, params }), { rows: [], rowCount: 1 }) } as unknown as pg.PoolClient;
  return { client, calls };
}

describe('lockNumberRole (Story 13.3d)', () => {
  it('takes ONE pg_advisory_xact_lock(hashtext(\'number_role:\' || $1::text)) with the member blind index as the only parameter', async () => {
    const { client, calls } = recorder();
    await lockNumberRole(client, 'member-hash-abc');
    expect(calls).toEqual([{ sql: `SELECT pg_advisory_xact_lock(hashtext('number_role:' || $1::text))`, params: ['member-hash-abc'] }]);
    expect(NUMBER_ROLE_LOCK_PREFIX).toBe('number_role:');
  });

  it('is a TRANSACTION-scoped lock (released at COMMIT / ROLLBACK), never a session lock', async () => {
    const { client, calls } = recorder();
    await lockNumberRole(client, 'x');
    expect(calls[0]!.sql).toContain('pg_advisory_xact_lock');
    expect(calls[0]!.sql).not.toMatch(/pg_advisory_lock\(|pg_try_advisory/);
  });

  it('is NOT the worker first-sign-in key (`field_worker_login:`) — a different lock, untouched', async () => {
    const a = recorder();
    const b = recorder();
    await lockNumberRole(a.client, 'same');
    await lockWorkerLogin(b.client, 'same');
    expect(a.calls[0]!.sql).not.toContain('field_worker_login:');
    expect(b.calls[0]!.sql).toContain('field_worker_login:');
    expect(a.calls[0]!.sql).not.toBe(b.calls[0]!.sql);
  });
});

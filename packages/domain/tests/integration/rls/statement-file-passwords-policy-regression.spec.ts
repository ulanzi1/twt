// Migration 0261 — `statement_file_passwords` (Story 7.19, AC11): the four RLS cases, FORCE, the column grant. Live DB; per-test ROLLBACK.
// And its one module, `reconciliation/statement-passwords.ts`: of this drive only, newest first, deleted when unused for 180 days.

import { randomUUID } from 'node:crypto';

import { describe, expect, it } from 'vitest';

import { bindScopedDb } from '../../../src/db.js';
import { createFakeKmsProvider } from '../../../src/encryption/index.js';
import { poolId as toPoolId } from '../../../src/ids/index.js';
import {
  deleteUnusedStatementPasswords,
  keepStatementPassword,
  listPariwarsWithUnusedStatementPasswords,
  markStatementPasswordUsed,
  readStatementPasswords,
  sealStatementPassword,
} from '../../../src/reconciliation/statement-passwords.js';
import { getTx, hasDatabase, setupLiveDb } from '../../../src/test-utils/integration-setup.js';
import { PARIWAR_A, PARIWAR_B, enterAppRoleNoScope, enterAppScope } from '../_helpers.js';

const crypto = {
  kms: createFakeKmsProvider({ kekBytes: new Uint8Array(32).fill(7), hmacKeyBytes: new Uint8Array(32).fill(9) }),
  kekRef: { resourceName: 'fake:kek' },
};
const DAY = 86_400_000;
const INSERT = `INSERT INTO statement_file_passwords (pariwar_id, pool_id, password_ciphertext, created_at, last_used_at) VALUES ($1, $2, $3, $4, $5) RETURNING password_id`;
const seed = async (pariwarId: string, poolId = randomUUID(), lastUsed = new Date(), created = lastUsed): Promise<{ id: string; poolId: string }> => {
  const { rows } = await getTx().client.query<{ password_id: string }>(INSERT, [pariwarId, poolId, 'enc:v1:made-up', created, lastUsed]);
  return { id: rows[0]!.password_id, poolId };
};
/** Under a SAVEPOINT: the SQLSTATE, or the number of rows. */
async function attempt(text: string, params: unknown[] = []): Promise<string | number> {
  const { client } = getTx();
  await client.query('SAVEPOINT probe');
  try {
    const { rowCount } = await client.query(text, params);
    await client.query('RELEASE SAVEPOINT probe');
    return rowCount ?? 0;
  } catch (err) {
    await client.query('ROLLBACK TO SAVEPOINT probe');
    return (err as { code?: string }).code ?? 'unknown';
  }
}

describe.skipIf(!hasDatabase)('0261 — statement_file_passwords', () => {
  setupLiveDb();

  it('select, update and delete touch only the caller’s own Pariwar; insert is refused for another', async () => {
    const a = await seed(PARIWAR_A);
    const b = await seed(PARIWAR_B);
    await enterAppScope(getTx().client, PARIWAR_A);
    const one = `password_id = $1`;
    expect(await attempt(`SELECT 1 FROM statement_file_passwords WHERE ${one}`, [a.id])).toBe(1);
    expect(await attempt(`SELECT 1 FROM statement_file_passwords WHERE ${one}`, [b.id])).toBe(0);
    expect(await attempt(`UPDATE statement_file_passwords SET last_used_at = now() WHERE ${one}`, [b.id])).toBe(0);
    expect(await attempt(`DELETE FROM statement_file_passwords WHERE ${one}`, [b.id])).toBe(0);
    expect(await attempt(INSERT, [PARIWAR_B, randomUUID(), 'x', new Date(), new Date()])).toBe('42501');
    expect(await attempt(INSERT, [PARIWAR_A, randomUUID(), 'x', new Date(), new Date()])).toBe(1);
    expect(await attempt(`UPDATE statement_file_passwords SET last_used_at = now() WHERE ${one}`, [a.id])).toBe(1);
    expect(await attempt(`DELETE FROM statement_file_passwords WHERE ${one}`, [a.id])).toBe(1);
  });

  it('without a scope there is nothing to see, and the owner is held to the policies too', async () => {
    await seed(PARIWAR_A);
    const { rows } = await getTx().client.query<{ f: boolean }>(`SELECT relforcerowsecurity AND relrowsecurity AS f FROM pg_class WHERE relname = 'statement_file_passwords'`);
    expect(rows[0]!.f).toBe(true);
    await enterAppRoleNoScope(getTx().client);
    expect(await attempt('SELECT 1 FROM statement_file_passwords')).toBe(0);
  });

  it('only `last_used_at` can be changed', async () => {
    const { id } = await seed(PARIWAR_A);
    await enterAppScope(getTx().client, PARIWAR_A);
    for (const column of ['password_ciphertext', 'pool_id', 'pariwar_id', 'created_at', 'password_id']) {
      expect(await attempt(`UPDATE statement_file_passwords SET ${column} = ${column} WHERE password_id = $1`, [id]), column).toBe('42501');
    }
    expect(await attempt('TRUNCATE statement_file_passwords')).toBe('42501');
  });

  it('keeps a password as ciphertext, gives it back for its own drive only, the newest first', async () => {
    const { client } = getTx();
    await enterAppScope(client, PARIWAR_A);
    const db = bindScopedDb(client);
    const [mine, other] = [toPoolId(randomUUID()), toPoolId(randomUUID())];
    for (const [poolId, password] of [[mine, 'RAME1987'], [other, 'not mine']] as const) {
      await keepStatementPassword(db, { pariwarId: PARIWAR_A, poolId, sealed: await sealStatementPassword(crypto, PARIWAR_A, password) });
    }
    await client.query(`UPDATE statement_file_passwords SET last_used_at = now() - interval '1 day' WHERE pool_id = $1`, [mine]);
    await seedSealed(mine, ' नया पासवर्ड ', new Date(Date.now() + 60_000));

    const { rows } = await client.query<{ c: string }>('SELECT password_ciphertext AS c FROM statement_file_passwords WHERE pool_id = $1', [mine]);
    expect(rows.some((r) => r.c.includes('RAME1987'))).toBe(false);
    const kept = await readStatementPasswords(db, crypto, { pariwarId: PARIWAR_A, poolId: mine });
    expect(kept.map((k) => k.password)).toEqual([' नया पासवर्ड ', 'RAME1987']);

    const at = new Date('2027-01-01T00:00:00Z');
    await markStatementPasswordUsed(db, { pariwarId: PARIWAR_A, passwordId: kept[1]!.passwordId, at });
    const used = await client.query<{ at: Date }>('SELECT last_used_at AS at FROM statement_file_passwords WHERE password_id = $1', [kept[1]!.passwordId]);
    expect(used.rows[0]!.at).toEqual(at);
  });

  it('unused for 180 days: gone. One used a day less stays, however old it is', async () => {
    const now = new Date('2027-06-30T00:00:00Z');
    const daysAgo = (n: number): Date => new Date(now.getTime() - n * DAY);
    const old = await seed(PARIWAR_A, undefined, daysAgo(181));
    const used = await seed(PARIWAR_A, undefined, daysAgo(179), daysAgo(400));
    const theirs = await seed(PARIWAR_B, undefined, daysAgo(181));
    const { client } = getTx();
    expect(await listPariwarsWithUnusedStatementPasswords(bindScopedDb(client), { now })).toEqual(expect.arrayContaining([PARIWAR_A, PARIWAR_B]));
    await deleteUnusedStatementPasswords(bindScopedDb(client), { pariwarId: PARIWAR_A, now });
    const { rows } = await client.query<{ id: string }>('SELECT password_id AS id FROM statement_file_passwords WHERE password_id = ANY($1)', [[old.id, used.id, theirs.id]]);
    expect(new Set(rows.map((r) => r.id))).toEqual(new Set([used.id, theirs.id]));
  });
});

async function seedSealed(poolId: string, password: string, created: Date): Promise<void> {
  await getTx().client.query(INSERT, [PARIWAR_A, poolId, await sealStatementPassword(crypto, PARIWAR_A, password), created, created]);
}

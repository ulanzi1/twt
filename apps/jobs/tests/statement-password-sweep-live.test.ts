// The daily delete of statement passwords unused for 180 days — Story 7.19 (AC9), LIVE and own-committing, on the service login as jobs runs.
// ⚠ Other suites share the database: every row here lives in 1999, and the sweep runs at a clock in 2000, so nobody else's row is ever due.

import { randomUUID } from 'node:crypto';

import pg from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { runStatementPasswordSweep } from '../src/statement-password-sweep.js';

const DATABASE_URL = process.env['DATABASE_URL'];
const [A, B]: [string, string] = [randomUUID(), randomUUID()];

describe.skipIf(!DATABASE_URL)('the statement-password sweep', { timeout: 30_000 }, () => {
  let pool: pg.Pool;
  /** As in production: a login that passes RLS and holds only what `twt_service` holds. ⚠ Look again when Row 26 (`jobs-db-role`) changes that. */
  let asJobs: pg.Pool;
  const role = `sweep_like_${randomUUID().slice(0, 8)}`;
  beforeAll(async () => {
    pool = new pg.Pool({ connectionString: DATABASE_URL, max: 2 });
    await pool.query(`CREATE ROLE ${role} NOLOGIN BYPASSRLS IN ROLE twt_service`);
    asJobs = new pg.Pool({ connectionString: DATABASE_URL, max: 2, options: `-c role=${role}` });
  });
  afterAll(async () => {
    await asJobs.end();
    await pool.query('DELETE FROM statement_file_passwords WHERE pariwar_id = ANY($1)', [[A, B]]);
    await pool.query(`DROP ROLE IF EXISTS ${role}`);
    await pool.end();
  });

  it('deletes in every Pariwar what last opened a file more than 180 days ago, and nothing else; a repeat finds nothing', async () => {
    const add = async (pariwarId: string, lastUsed: string): Promise<string> =>
      (
        await pool.query<{ id: string }>(
          `INSERT INTO statement_file_passwords (pariwar_id, pool_id, password_ciphertext, created_at, last_used_at) VALUES ($1, $2, 'enc:v1:made-up', '1999-01-01', $3) RETURNING password_id AS id`,
          [pariwarId, randomUUID(), lastUsed],
        )
      ).rows[0]!.id;
    const gone = [await add(A, '1999-06-01T00:00:00Z'), await add(B, '1999-06-02T00:00:00Z')];
    const stays = [await add(A, '1999-12-01T00:00:00Z')];
    const now = (): Date => new Date('2000-01-01T00:00:00Z');
    expect((await asJobs.query<{ u: string }>('SELECT current_user AS u')).rows[0]!.u).toBe(role);
    expect(await runStatementPasswordSweep({ pool: asJobs, now })).toEqual({ deleted: 2, failed: 0 });
    const { rows } = await pool.query<{ id: string }>('SELECT password_id AS id FROM statement_file_passwords WHERE password_id = ANY($1)', [[...gone, ...stays]]);
    expect(rows.map((r) => r.id)).toEqual(stays);
    expect(await runStatementPasswordSweep({ pool: asJobs, now })).toEqual({ deleted: 0, failed: 0 });
  });
});

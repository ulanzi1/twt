// Who gets `twt_service` from migration 0002 (Story 14.13, AC2 and AC4; the code review's patch 5).
//
// Only a SUPERUSER called `twt_dev_app` does: local Docker's and CI's login. Terraform's environment `dev` gives a deployment's login
// the same name, and that one is no superuser. ⛔ The real file cannot run here a second time, and its roles belong to the whole
// cluster: so this takes the file's own block and puts roles of its own, with random names, in the place of the three names.

import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import pg from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { hasDatabase } from '../../../src/test-utils/index.js';

const FILE = fileURLToPath(new URL('../../../migrations/0002_events-log-rls.sql', import.meta.url));

describe.skipIf(!hasDatabase)('migration 0002: who gets twt_service', () => {
  const suffix = randomUUID().slice(0, 8);
  const login = `grants_login_${suffix}`;
  const app = `grants_app_${suffix}`;
  const service = `grants_service_${suffix}`;
  let superuser: pg.Pool;
  let block: string;

  /** The block run in a transaction that is rolled back: nothing of it stays in the cluster, also no superuser. */
  const groupsAfterTheBlock = async (before: string | undefined): Promise<string[]> => {
    const client = await superuser.connect();
    try {
      await client.query('BEGIN');
      if (before !== undefined) await client.query(before);
      await client.query(block);
      const groups = await client.query<{ name: string }>(
        `SELECT g.rolname AS name FROM pg_auth_members m JOIN pg_roles g ON g.oid = m.roleid JOIN pg_roles u ON u.oid = m.member
         WHERE u.rolname = $1 ORDER BY 1`,
        [login],
      );
      return groups.rows.map((row) => row.name);
    } finally {
      // A connection that cannot roll back is thrown away, not given back: the pool has one place, and afterAll needs it.
      const lost = await client.query('ROLLBACK').then(
        () => false,
        () => true,
      );
      client.release(lost);
    }
  };

  beforeAll(async () => {
    superuser = new pg.Pool({ connectionString: process.env['DATABASE_URL'], max: 1 });
    const pieces = readFileSync(FILE, 'utf8')
      .split('--> statement-breakpoint')
      .filter((piece) => piece.includes("rolname = 'twt_dev_app'"));
    expect(pieces).toHaveLength(1);
    block = pieces[0]!.replaceAll('twt_dev_app', login).replaceAll('twt_service', service).replaceAll('twt_app', app);
    expect(block).not.toContain('twt_');
    await superuser.query(`CREATE ROLE ${app} NOLOGIN`);
    await superuser.query(`CREATE ROLE ${service} NOLOGIN`);
    await superuser.query(`CREATE ROLE ${login} NOLOGIN NOSUPERUSER`);
  });

  afterAll(async () => {
    for (const role of [login, app, service]) await superuser.query(`DROP ROLE IF EXISTS ${role}`).catch(() => undefined);
    await superuser.end();
  });

  it('⛔ for a role of that name that is no superuser, the block gives twt_app only', async () => {
    expect(await groupsAfterTheBlock(undefined)).toEqual([app]);
  });

  it('for a superuser of that name it gives both, as development and CI always had it', async () => {
    expect(await groupsAfterTheBlock(`ALTER ROLE ${login} SUPERUSER`)).toEqual([app, service]);
  });
});

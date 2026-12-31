// The first staff account under a login shaped like a deployment's (Story 14.9, code review; checklist family 15).
//
// CI's own login is a superuser, which no row-level rule stops. A deployment's is not: `scripts/provision-admin.ts` once made the
// account, had its role refused and lost the password, and every test was green. So the script is run here as a login that is no
// superuser and holds only what the app's login holds: membership of `twt_app` (the grant of infra/dokploy/README.md).

import { spawnSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';

import pg from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { hasDatabase } from './_setup.js';

const ROOT = fileURLToPath(new URL('../../../../', import.meta.url));

describe.skipIf(!hasDatabase)('provision:admin under a login that is no superuser', () => {
  const member = `prov_app_${randomUUID().slice(0, 8)}`;
  const outsider = `prov_none_${randomUUID().slice(0, 8)}`;
  const pariwarId = randomUUID();
  // Each run of the script gets a display name of its own: what it wrote is found by that, also when no role was given.
  const made: string[] = [];
  let owner: pg.Pool;

  const urlOf = (role: string): string => {
    const url = new URL(process.env['DATABASE_URL']!);
    url.username = role;
    url.password = 'devpass';
    return url.toString();
  };

  /** The script, with the settings of nobody's shell: a development database address and made-up secrets. */
  const provision = (settings: Record<string, string>): { code: number | null; out: string; name: string } => {
    const name = `Provision Test ${randomUUID()}`;
    made.push(name);
    const run = spawnSync(process.execPath, ['--import', 'tsx', 'scripts/provision-admin.ts'], {
      cwd: ROOT,
      encoding: 'utf8',
      // Nothing else would end a script that hangs: this call blocks the test's own clock.
      timeout: 50_000,
      env: {
        PATH: process.env['PATH'],
        HOME: process.env['HOME'],
        NODE_ENV: 'test',
        DATABASE_URL: urlOf(member),
        SESSION_SECRET: 'test-session-secret-0123456789-0123456789',
        OTP_AUDIT_CORRELATION_KEY: 'test-otp-audit-key',
        WEBAUTHN_RP_ID: 'localhost',
        WEBAUTHN_EXPECTED_ORIGIN: 'http://localhost:5173',
        MEMBER_JWT_PRIVATE_KEY_SECRET_NAME: 'unused-by-this-script',
        ARGON2_PEPPER_SECRET_NAME: 'unused-by-this-test',
        ARGON2_PEPPER: 'test-pepper',
        ADMIN_EMAIL: `prov-${randomUUID()}@example.test`,
        ADMIN_DISPLAY_NAME: name,
        ADMIN_PARIWAR_ID: pariwarId,
        // The suite's database, wherever it stands.
        PROVISION_ALLOW_REMOTE: 'yes',
        ...settings,
      },
    });
    return { code: run.status, out: `${run.stdout}${run.stderr}`, name };
  };

  const accounts = async (names: readonly string[]): Promise<string[]> =>
    (await owner.query<{ id: string }>('SELECT id FROM users WHERE display_name = ANY($1)', [names])).rows.map((row) => row.id);

  const grants = async (): Promise<{ user_id: string; role: string }[]> =>
    (await owner.query<{ user_id: string; role: string }>('SELECT user_id, role FROM role_grants WHERE pariwar_id = $1', [pariwarId])).rows;

  beforeAll(async () => {
    owner = new pg.Pool({ connectionString: process.env['DATABASE_URL'], max: 2 });
    await owner.query(`CREATE ROLE ${member} LOGIN PASSWORD 'devpass' NOSUPERUSER NOBYPASSRLS IN ROLE twt_app`);
    await owner.query(`CREATE ROLE ${outsider} LOGIN PASSWORD 'devpass' NOSUPERUSER NOBYPASSRLS`);
  });

  afterAll(async () => {
    const users = await accounts(made);
    await owner.query('DELETE FROM role_grants WHERE pariwar_id = $1 OR user_id = ANY($2)', [pariwarId, users]);
    await owner.query('DELETE FROM users WHERE id = ANY($1)', [users]);
    await owner.query(`DROP ROLE IF EXISTS ${member}`);
    await owner.query(`DROP ROLE IF EXISTS ${outsider}`);
    await owner.end();
  });

  it('⛔ a login can switch into twt_app only when it was granted it', async () => {
    const trySwitch = async (role: string): Promise<void> => {
      const client = new pg.Client({ connectionString: urlOf(role) });
      await client.connect();
      try {
        await client.query('SET ROLE twt_app');
      } finally {
        await client.end();
      }
    };
    await expect(trySwitch(outsider)).rejects.toThrow(/permission denied to set role/);
    await expect(trySwitch(member)).resolves.toBeUndefined();
  });

  it('makes the account and gives it its role', async () => {
    const { code, out, name } = provision({});
    expect(out).toContain('granted pariwar_admin');
    expect(code).toBe(0);
    const [account] = await accounts([name]);
    expect(await grants()).toEqual([{ user_id: account, role: 'pariwar_admin' }]);
  }, 60_000);

  it.each<[string, Record<string, string>, string]>([
    ['an ADMIN_PARIWAR_ID that is no id', { ADMIN_PARIWAR_ID: 'bihar' }, 'ADMIN_PARIWAR_ID is not an id'],
    ['an empty ADMIN_PARIWAR_ID', { ADMIN_PARIWAR_ID: '' }, 'ADMIN_PARIWAR_ID is not an id'],
    ['a role for a place, with no place', { ADMIN_ROLE: 'state_trustee' }, 'ADMIN_SCOPE_VALUE is required'],
  ])('⛔ stops before anything is written: %s', async (_what, settings, said) => {
    const { code, out, name } = provision(settings);
    expect(out).toContain(said);
    expect(code).toBe(1);
    expect(await accounts([name])).toEqual([]);
  }, 60_000);
});

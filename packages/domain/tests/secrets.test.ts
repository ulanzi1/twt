// Story 14.9 (AC4.2, AC4.3) — which secret a server asks Google for.
//
// Before: in production the api asked for the DEVELOPMENT database secret, whatever the environment (F7), and for names with a dot,
// which Google does not allow, so nobody could create them (F9).

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const asked = vi.hoisted(() => [] as string[]);

vi.mock('@google-cloud/secret-manager', () => ({
  SecretManagerServiceClient: class {
    accessSecretVersion({ name }: { name: string }) {
      asked.push(name);
      return Promise.resolve([{ payload: { data: Buffer.from('value') } }]);
    }
  },
}));

const { resolveConnectionString, resolveSecretValue, secretManagerName } = await import('../src/secrets.js');

const latest = (name: string): string => `projects/twt-staging/secrets/${name}/versions/latest`;

beforeEach(() => {
  asked.length = 0;
  for (const name of ['NODE_ENV', 'GOOGLE_APPLICATION_CREDENTIALS', 'DRIZZLE_FORCE_SECRET_MANAGER', 'DATABASE_URL_SECRET_NAME', 'DATABASE_URL']) vi.stubEnv(name, '');
  vi.stubEnv('GOOGLE_CLOUD_PROJECT', 'twt-staging');
});
afterEach(() => vi.unstubAllEnvs());

describe('the database secret (F7)', () => {
  it.each(['', '  '])('production without DATABASE_URL_SECRET_NAME (%j): stops, names the setting, asks Google nothing', async (value) => {
    vi.stubEnv('NODE_ENV', 'Production');
    vi.stubEnv('DATABASE_URL_SECRET_NAME', value);
    await expect(resolveConnectionString()).rejects.toThrow('DATABASE_URL_SECRET_NAME');
    expect(asked).toEqual([]);
  });

  it('production ignores DATABASE_URL, and says so by asking for the secret', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('DATABASE_URL', 'postgresql://elsewhere');
    await expect(resolveConnectionString()).rejects.toThrow('DATABASE_URL_SECRET_NAME');
  });

  it('control: production asks for the secret the setting names', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('DATABASE_URL_SECRET_NAME', ' twt-staging-cloud-sql-conn-string ');
    await expect(resolveConnectionString()).resolves.toBe('value');
    expect(asked).toEqual([latest('twt-staging-cloud-sql-conn-string')]);
  });

  it('a name given by the caller comes first', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('DATABASE_URL_SECRET_NAME', 'other');
    await resolveConnectionString('given');
    expect(asked).toEqual([latest('given')]);
  });

  it('outside production, with Google asked for on purpose, the development secret stays the default', async () => {
    vi.stubEnv('DRIZZLE_FORCE_SECRET_MANAGER', '1');
    await resolveConnectionString();
    expect(asked).toEqual([latest('twt-dev-cloud-sql-conn-string')]);
  });

  it('control: local work reads DATABASE_URL, as before', async () => {
    vi.stubEnv('DATABASE_URL', 'postgresql://local');
    await expect(resolveConnectionString()).resolves.toBe('postgresql://local');
    expect(asked).toEqual([]);
  });
});

describe('a dot in a name (F9)', () => {
  it('becomes "-" where Google is asked, and nowhere else', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    await resolveSecretValue('sms.dlt.template_id.otp_login');
    expect(asked).toEqual([latest('sms-dlt-template_id-otp_login')]);
    expect(secretManagerName('twt-staging-argon2-pepper')).toBe('twt-staging-argon2-pepper');
  });

  it('the local stand-in of a dotted name is still read under its own variable', async () => {
    vi.stubEnv('SMS_DLT_X', 'local');
    await expect(resolveSecretValue('sms.dlt.x', { envFallback: 'SMS_DLT_X' })).resolves.toBe('local');
  });
});

// Story 14.9 (AC4) — in production the api and the jobs worker stop when a setting would let them go wrong quietly. DB-free.
//   · stand-in encryption keys (F8): both servers, by the one rule in `@twt/domain` (its own test: encryption/from-settings);
//   · the name of the member key's secret (F7): the development one is never assumed.

import { buildJobsEncryptionDeps } from '@twt/jobs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { loadConfig } from '../../src/config.js';
import { buildEncryptionDeps } from '../../src/deps.js';

const LIVE = {
  KMS_TEST_MODE: 'live',
  ADMIN_KEK_RESOURCE_NAME: 'projects/p/locations/l/keyRings/r/cryptoKeys/kek',
  ADMIN_HMAC_RESOURCE_NAME: 'projects/p/locations/l/keyRings/r/cryptoKeys/hmac',
  ADMIN_HMAC_KEY_VERSION: '3',
  ADMIN_KMS_LOCATION: 'l',
  GOOGLE_CLOUD_PROJECT: 'p',
};

describe.each([
  ['api', buildEncryptionDeps],
  ['jobs', buildJobsEncryptionDeps],
])('%s: its encryption keys in production', (_server, build) => {
  beforeEach(() => {
    for (const [name, value] of Object.entries({ ...LIVE, NODE_ENV: 'production' })) vi.stubEnv(name, value);
  });
  afterEach(() => vi.unstubAllEnvs());

  it.each(['', 'fake'])('⛔ KMS_TEST_MODE %j: stops, and names the setting', (mode) => {
    vi.stubEnv('KMS_TEST_MODE', mode);
    expect(() => build('pepper')).toThrow('KMS_TEST_MODE');
  });

  it('⛔ no version for the signing key: stops, and names the setting', () => {
    vi.stubEnv('ADMIN_HMAC_KEY_VERSION', '');
    expect(() => build('pepper')).toThrow('ADMIN_HMAC_KEY_VERSION');
  });

  it('control: with every setting it starts, and the signing key has its version', () => {
    expect(build('pepper').hmacKeyRef).toEqual({ resourceName: LIVE.ADMIN_HMAC_RESOURCE_NAME, keyVersion: '3' });
  });
});

describe("the secret that holds the members' sign-in key", () => {
  const load = (env: Record<string, string | undefined>): string =>
    loadConfig({
      SESSION_SECRET: 's'.repeat(64),
      EDGE_AUTH_SECRET: 'e'.repeat(32),
      WEBAUTHN_RP_ID: 'example.org',
      WEBAUTHN_EXPECTED_ORIGIN: 'https://admin.example.org',
      ARGON2_PEPPER_SECRET_NAME: 'pepper',
      OTP_AUDIT_CORRELATION_KEY: 'k',
      ...env,
    }).memberJwt.privateKeySecretName;

  it.each([undefined, '', ' '])('⛔ production without MEMBER_JWT_PRIVATE_KEY_SECRET_NAME (%j): stops, and names it', (value) => {
    expect(() => load({ NODE_ENV: 'production', MEMBER_JWT_PRIVATE_KEY_SECRET_NAME: value })).toThrow('MEMBER_JWT_PRIVATE_KEY_SECRET_NAME');
  });

  it('control: production uses the name it is given; development keeps its own', () => {
    expect(load({ NODE_ENV: 'production', MEMBER_JWT_PRIVATE_KEY_SECRET_NAME: 'twt-prod-member-jwt-private-key' })).toBe('twt-prod-member-jwt-private-key');
    expect(load({ NODE_ENV: 'development' })).toBe('twt-dev-member-jwt-private-key');
  });
});

describe('the secret that proves a request came through Cloudflare (Story 14.10, AC4.1)', () => {
  const load = (env: Record<string, string | undefined>): string | undefined =>
    loadConfig({
      SESSION_SECRET: 's'.repeat(64),
      WEBAUTHN_RP_ID: 'example.org',
      WEBAUTHN_EXPECTED_ORIGIN: 'https://admin.example.org',
      ARGON2_PEPPER_SECRET_NAME: 'pepper',
      OTP_AUDIT_CORRELATION_KEY: 'k',
      MEMBER_JWT_PRIVATE_KEY_SECRET_NAME: 'twt-prod-member-jwt-private-key',
      ...env,
    }).edgeAuthSecret;

  it.each([undefined, '', ' ', 'e'.repeat(31)])('⛔ production with %j: stops, and names the setting', (value) => {
    expect(() => load({ NODE_ENV: 'production', EDGE_AUTH_SECRET: value })).toThrow('EDGE_AUTH_SECRET');
  });

  it('control: 32 characters start; development may go without', () => {
    expect(load({ NODE_ENV: 'production', EDGE_AUTH_SECRET: 'e'.repeat(32) })).toBe('e'.repeat(32));
    expect(load({ NODE_ENV: 'development' })).toBeUndefined();
  });
});

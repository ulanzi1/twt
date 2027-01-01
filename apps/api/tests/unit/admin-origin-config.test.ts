// `WEBAUTHN_EXPECTED_ORIGIN` — the admin site's address, checked when the api starts (Story 14.8, AC3 / F12). DB-free.
//
// In a deployment the value is `https://${ADMIN_HOST}` (infra/dokploy/compose.yaml). Browsers send an origin in ONE spelling: small
// letters, no path, no closing slash. The passkey library compares the text exactly, so any other spelling lets the site open and
// refuses every passkey. ⛔ The api refuses to start instead; it never repairs the value silently.

import { describe, expect, it } from 'vitest';

import { loadConfig } from '../../src/config.js';

const base = {
  NODE_ENV: 'test',
  SESSION_SECRET: 's'.repeat(64),
  WEBAUTHN_RP_ID: 'localhost',
  ARGON2_PEPPER_SECRET_NAME: 'pepper',
} as NodeJS.ProcessEnv;

const load = (origin: string): string => loadConfig({ ...base, WEBAUTHN_EXPECTED_ORIGIN: origin }).webauthn.expectedOrigin;

describe('WEBAUTHN_EXPECTED_ORIGIN — the exact origin a browser sends, or the api does not start', () => {
  it.each(['https://admin.example.org', 'http://localhost:3001'])('%s starts, unchanged', (origin) => {
    expect(load(origin)).toBe(origin);
  });

  it.each([
    ['a capital letter', 'https://Admin.example.org'],
    ['https:// typed in front', 'https://https://admin.example.org'],
    ['a closing slash', 'https://admin.example.org/'],
    ['a path', 'https://admin.example.org/admin'],
    ['the default port', 'https://admin.example.org:443'],
    ['a space', 'https://admin.example.org '],
    ['no scheme', 'admin.example.org'],
    ['a scheme without an origin', 'admin:example'],
  ])('⛔ %s (%s) refuses, and names both settings', (_what, origin) => {
    expect(() => load(origin)).toThrow(/WEBAUTHN_EXPECTED_ORIGIN[^]*ADMIN_HOST/);
  });
});

describe('in a deployment — a bare host name under the passkey domain', () => {
  const deployed = (origin: string, rpId = 'example.org'): string =>
    loadConfig({
      ...base,
      NODE_ENV: 'production',
      EDGE_AUTH_SECRET: 'e'.repeat(32),
      OTP_AUDIT_CORRELATION_KEY: 'k',
      MEMBER_JWT_PRIVATE_KEY_SECRET_NAME: 'twt-staging-member-jwt-private-key',
      WEBAUTHN_RP_ID: rpId,
      WEBAUTHN_EXPECTED_ORIGIN: origin,
    }).webauthn.expectedOrigin;

  it.each(['https://admin.example.org', 'https://admin.staging.example.org'])('%s starts, unchanged', (origin) => {
    expect(deployed(origin)).toBe(origin);
  });

  it.each([
    ['a dot at the end', 'https://admin.example.org.'],
    ['a port', 'https://admin.example.org:8443'],
    ['a wildcard', 'https://*.example.org'],
    ['plain http', 'http://admin.example.org'],
    ['the main domain', 'https://example.org'],
    ['www', 'https://www.example.org'],
    ['another domain', 'https://admin.example.net'],
    ['a name that only ends alike', 'https://adminexample.org'],
  ])('⛔ %s (%s) refuses, and names both settings', (_what, origin) => {
    expect(() => deployed(origin)).toThrow(/ADMIN_HOST[^]*WEBAUTHN_RP_ID/);
  });

  it.each([
    ['typed with https://', 'https://example.org'],
    ['in capitals', 'Example.org'],
    ['mistyped', 'exmaple.org'],
    ['of one word', 'org'],
    ['the admin address itself', 'admin.example.org'],
  ])('⛔ a passkey domain %s (%s) refuses', (_what, rpId) => {
    expect(() => deployed('https://admin.example.org', rpId)).toThrow(/WEBAUTHN_RP_ID/);
  });
});

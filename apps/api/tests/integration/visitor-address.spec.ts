// Story 14.10 (AC2, AC4.2, AC5.2; `2026-12-31-766`) — each visitor has a count of their own, and nobody gets a second one by what they
// write into a header. On the real `buildServer`; all but the sign-in leg need no database (the limits run before any handler).
//
// ⚠ In `inject` the test itself is the direct caller, the one that is believed (`trustProxy: 1`): a changing ONE-entry `X-Forwarded-For`
// rightly gives a count each time. So a false address goes into Cloudflare's header, or BEFORE the entry that the caller wrote.
// ⚠ The limiter uses the real clock, so each leg stays well inside one minute.

import { randomUUID } from 'node:crypto';

import { EDGE_AUTH_HEADER, EDGE_WARNING_INTERVAL_MS, VISITOR_ADDRESS_HEADER } from '@twt/edge';
import { afterEach, describe, expect, it } from 'vitest';

import { createAdminAccount } from '../../src/modules/auth/admin/admin-auth.service.js';
import { createTestApp, hasDatabase, teardown, type TestApp } from './_setup.js';

const SECRET = 'a-made-up-edge-secret-0123456789abcdef';
const HEALTH = '/api/v1/_meta/health';
const A = '203.0.113.10';
const B = '198.51.100.20';
/** What Traefik writes: the address of Cloudflare's server, the same for everybody. */
const CLOUDFLARE = '192.0.2.1';

type Headers = Record<string, string>;
const proven = (address: string): Headers => ({ [EDGE_AUTH_HEADER]: SECRET, [VISITOR_ADDRESS_HEADER]: address, 'x-forwarded-for': CLOUDFLARE });

let apps: TestApp[] = [];
afterEach(async () => {
  await Promise.all(apps.map((t) => teardown(t)));
  apps = [];
});

async function appWith(env: NodeJS.ProcessEnv, more: Parameters<typeof createTestApp>[0] = {}): Promise<TestApp> {
  const t = await createTestApp({ ...more, env: { EDGE_AUTH_SECRET: SECRET, ...env } });
  apps.push(t);
  return t;
}

async function ask(t: TestApp, headers: Headers, url = HEALTH): Promise<number> {
  return (await t.app.inject({ method: 'GET', url, headers })).statusCode;
}
async function askAll(t: TestApp, all: readonly Headers[]): Promise<number[]> {
  const codes: number[] = [];
  for (const headers of all) codes.push(await ask(t, headers));
  return codes;
}
const ten = (headers: (n: number) => Headers): Headers[] => Array.from({ length: 10 }, (_, n) => headers(n));
/** Three are answered, and no more: all ten are one visitor. */
const ONE_COUNT = [200, 200, 200, 429, 429, 429, 429, 429, 429, 429];

describe('the general limit counts visitors', () => {
  it('⭐ with proof, two visitors behind one Cloudflare server have two counts', async () => {
    const t = await appWith({ RATE_LIMIT_MAX: '3' });
    expect(await askAll(t, [A, A, A, A].map(proven))).toEqual([200, 200, 200, 429]);
    expect(await askAll(t, [B, B, B, B].map(proven))).toEqual([200, 200, 200, 429]);
  });

  it('⛔ without proof, ten false addresses have ONE count', async () => {
    const t = await appWith({ RATE_LIMIT_MAX: '3' });
    expect(await askAll(t, ten((n) => ({ [VISITOR_ADDRESS_HEADER]: `10.0.0.${String(n)}`, 'x-forwarded-for': CLOUDFLARE })))).toEqual(ONE_COUNT);
  });

  it('⛔ a wrong secret, and the right one with no address, fall into that same count', async () => {
    const t = await appWith({ RATE_LIMIT_MAX: '3' });
    const behind = { 'x-forwarded-for': CLOUDFLARE };
    expect(
      await askAll(t, [
        { ...behind, [EDGE_AUTH_HEADER]: 'another-text', [VISITOR_ADDRESS_HEADER]: A },
        { ...behind, [EDGE_AUTH_HEADER]: SECRET, [VISITOR_ADDRESS_HEADER]: 'unknown' },
        behind,
        { ...behind, [VISITOR_ADDRESS_HEADER]: B },
      ]),
    ).toEqual([200, 200, 200, 429]);
  });

  it('⛔ ten false entries BEFORE the one the caller wrote have ONE count: the LAST entry is read', async () => {
    const t = await appWith({ RATE_LIMIT_MAX: '3' });
    expect(await askAll(t, ten((n) => ({ 'x-forwarded-for': `10.0.0.${String(n)}, ${CLOUDFLARE}` })))).toEqual(ONE_COUNT);
    expect(await ask(t, { 'x-forwarded-for': `10.0.0.1, ${B}` })).toBe(200);
  });

  it('the public site\'s own call, one entry and no proof, still counts by the visitor it names', async () => {
    const t = await appWith({ RATE_LIMIT_MAX: '1' });
    expect(await askAll(t, [A, B, A].map((address) => ({ 'x-forwarded-for': address })))).toEqual([200, 200, 429]);
  });

  it('one IPv6 connection is one visitor, the next one another; an IPv4 address in its IPv6 spelling is the same visitor', async () => {
    const t = await appWith({ RATE_LIMIT_MAX: '1' });
    expect(await askAll(t, ['2001:db8:0:1::1', '2001:db8:0:1:ffff::2', '2001:db8:0:2::1'].map(proven))).toEqual([200, 429, 200]);
    expect(await askAll(t, [A, `::ffff:${A}`].map(proven))).toEqual([200, 429]);
  });

  it('a server without the setting (development) believes nobody', async () => {
    const t = await appWith({ RATE_LIMIT_MAX: '3', EDGE_AUTH_SECRET: '' });
    expect(await askAll(t, ten((n) => proven(`10.0.0.${String(n)}`)))).toEqual(ONE_COUNT);
  });
});

describe("the routes' own limits", () => {
  it.each(['/api/v1/member/auth/otp/verify', '/api/v1/field-worker/auth/otp/select-pariwar', '/api/v1/auth/login'])(
    '⭐ %s: one visitor uses up the sign-in limit, the other is still answered; IPv6 counts by connection',
    async (url) => {
      const t = await appWith({ LOGIN_RATE_MAX: '2' });
      // An empty body: refused as such, before anything is looked up.
      const post = async (address: string): Promise<number> =>
        (await t.app.inject({ method: 'POST', url, headers: proven(address), payload: {} })).statusCode;
      expect([await post(A), await post(A), await post(A)]).toEqual([400, 400, 429]);
      expect(await post(B)).toBe(400);
      expect([await post('2001:db8::1'), await post('2001:db8::2'), await post('2001:db8::3')]).toEqual([400, 400, 429]);
    },
  );

  it.each(['/api/v1/member/auth/token/refresh', '/api/v1/field-worker/auth/token/refresh'])(
    '⭐ %s: the 11th renewal in a minute from one address is answered (DL4); the general limit still holds',
    async (url) => {
      const t = await appWith({ LOGIN_RATE_MAX: '10', RATE_LIMIT_MAX: '12' });
      const codes: number[] = [];
      for (let n = 0; n < 13; n += 1) codes.push((await t.app.inject({ method: 'POST', url, headers: proven(A), payload: {} })).statusCode);
      expect(codes).toEqual([...new Array<number>(12).fill(400), 429]);
    },
  );

  it('the audit line of a refusal keeps the whole address, and names the key', async () => {
    const t = await appWith({ RATE_LIMIT_MAX: '1' });
    await askAll(t, [proven('2001:db8:0:1::1'), proven('2001:db8:0:1::2')]);
    expect(t.auditSink.ofType('rate_limit.exceeded').map((line) => line.context)).toEqual([
      expect.objectContaining({ ip: '2001:db8:0:1::2', key: '2001:db8:0:1::/64' }),
    ]);
  });
});

describe('what the log is told', () => {
  it('⭐ one warning every 10 minutes for each reason, ⛔ without an address or the secret', async () => {
    const written: string[] = [];
    let now = Date.parse('2027-01-01T10:00:00.000Z');
    const logStream = { write: (line: string) => written.push(line) } as unknown as NodeJS.WritableStream;
    const t = await appWith({}, { logStream, clock: () => new Date(now) });
    const warnings = (): string[] => written.filter((line) => line.includes('"edgeReason"'));
    const reasons = (): unknown[] => warnings().map((line) => (JSON.parse(line) as { edgeReason: unknown }).edgeReason);

    await askAll(t, [{}, { 'x-forwarded-for': A }, proven(A)]);
    expect(reasons()).toEqual([]);

    const noProof = { [VISITOR_ADDRESS_HEADER]: A };
    const wrongProof = { [EDGE_AUTH_HEADER]: 'sent-in-place-of-it', [VISITOR_ADDRESS_HEADER]: A };
    const noAddress = { [EDGE_AUTH_HEADER]: SECRET };
    await askAll(t, [noProof, noProof, wrongProof, noAddress, wrongProof, noAddress]);
    expect(reasons()).toEqual(['no_proof', 'wrong_proof', 'no_address']);
    now += EDGE_WARNING_INTERVAL_MS;
    await askAll(t, [wrongProof]);
    expect(reasons()).toEqual(['no_proof', 'wrong_proof', 'no_address', 'wrong_proof']);

    for (const line of warnings()) {
      expect((JSON.parse(line) as { severity: string }).severity).toBe('WARNING');
      expect(line).not.toContain(A);
    }
    // ⛔ In no line at all, the request's own included.
    expect(written.join('')).not.toMatch(/a-made-up-edge-secret|sent-in-place-of-it/);
  });
});

describe.skipIf(!hasDatabase)('a staff sign-in behind Traefik', () => {
  it('⭐ still gets its session cookie, which is sent over HTTPS only (F9: with `trustProxy: false` there is none, and no error)', async () => {
    const t = await appWith({ COOKIE_SECURE: '1' });
    const email = `visitor-${randomUUID()}@example.test`;
    const password = 'CorrectHorseBatteryStaple9';
    const userId = await createAdminAccount(t.deps, { email, password });
    try {
      const signIn = async (headers: Headers) =>
        t.app.inject({ method: 'POST', url: '/api/v1/auth/login', headers: { ...proven(A), ...headers }, payload: { email, password } });
      const overHttps = await signIn({ 'x-forwarded-proto': 'https' });
      expect(overHttps.statusCode).toBe(200);
      expect(overHttps.cookies.find((cookie) => cookie.name === 'twt_admin_sid')).toMatchObject({ secure: true, httpOnly: true });
      // Control: without Traefik's word that it was HTTPS there is no cookie, so the leg above does ask `trustProxy`.
      expect((await signIn({})).cookies.find((cookie) => cookie.name === 'twt_admin_sid')).toBeUndefined();
    } finally {
      await t.deps.pool.query(`DELETE FROM admin_sessions WHERE sess ->> 'pendingMfaUserId' = $1` /* the first step only: nobody is signed in yet */, [userId]);
      await t.deps.pool.query('DELETE FROM users WHERE id = $1', [userId]);
    }
  });
});

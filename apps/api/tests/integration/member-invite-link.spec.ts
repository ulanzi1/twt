// Story 13.7 (Task 3; AC5; Decision `2026-12-25-640`) — POST /api/v1/member/invite-link through `app.inject` (live DB). Each test mints its
// OWN Pariwar (the handler commits).
//   · ⛔ session → 401 (a valid body); a body with anything in it → 400; the per-member limit → 429;
//   · a joined member → the link in the app-link grammar, their FULL name, the Pariwar's two names; `private, no-store`; the same link ever
//     after; ONE audit line for the first creation, ⛔ one later, ⛔ code or name in it; ⛔ either in any log line;
//   · every `null` reason → `{ invite: null }` and ⛔ a row: the switch at `0` / `true` / ` 1` / unset, an unset or bad base, ⛔ passport, not
//     joined, removed, a standing death report (a finding of innocence brings a link);
//   · the name: a one-word, an initials and a Hindi name in full; the erasure sentinel, ⛔ profile, a KMS failure ⇒ `null` WITH the link, 200.

import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { Writable } from 'node:stream';

import { MemberInviteLinkResponse, parseAppLinkCode } from '@twt/contracts';
import { encryption, ids, member as memberDomain } from '@twt/domain';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

import { signAccessToken, signPariwarSelect, signSignupContinuation } from '../../src/modules/auth/member/tokens.js';
import { FIELD_WORKER_ACCESS_TYP } from '../../src/plugins/jwt/index.js';
import { fileClaim, findInnocent, inScope, seedMemberAt, terminate, type SeedLifecycleState } from './_death-report-fixture.js';
import { createTestApp, hasDatabase, teardown, type TestApp } from './_setup.js';

const URL_PATH = '/api/v1/member/invite-link';
const ON = { INVITE_LINKS_ENABLED: '1', APP_LINKS_BASE_URL: 'https://links.example.org' };
type Json = Record<string, unknown>;
type Who = { memberId: string; pariwarId: string };

async function passport(t: TestApp, pariwarId: string): Promise<void> {
  await t.pool.query(
    `INSERT INTO pariwar_passport (pariwar_id, display_name_en, display_name_hi, legal_name, branding_bundle, locale_default)
     VALUES ($1, 'Bihar Family', 'बिहार परिवार', 'Fixture', $2, 'hi') ON CONFLICT (pariwar_id) DO NOTHING`,
    [pariwarId, JSON.stringify({ logo_url: 'https://x/l.png', primary_color: '#0A3D62', secondary_color: '#FFFFFF' })],
  );
}
async function named(t: TestApp, who: Who, name: string | null): Promise<void> {
  const ct = name === null ? 'enc:v1:not-a-real-envelope' : await encryption.encryptKycField(name, who.pariwarId, t.deps.encryption);
  await t.pool.query(`DELETE FROM member_kyc_profiles WHERE member_id = $1`, [who.memberId]);
  await t.pool.query(
    `INSERT INTO member_kyc_profiles (member_id, pariwar_id, name_ciphertext, dob_ciphertext, verification_strength, source) VALUES ($1, $2, $3, $3, 'self_declared', 'manual')`,
    [who.memberId, who.pariwarId, ct],
  );
}
async function member(t: TestApp, state: SeedLifecycleState = 'lock-in'): Promise<Who> {
  const who = await seedMemberAt(t, state);
  await passport(t, who.pariwarId);
  return who;
}
async function post(t: TestApp, who: Who | null, payload: unknown = {}): Promise<{ status: number; body: Json; headers: Json }> {
  const res = await t.app.inject({
    method: 'POST',
    url: URL_PATH,
    payload: payload as Json,
    headers: {
      origin: 'http://localhost:3001',
      ...(who === null ? {} : { authorization: `Bearer ${signAccessToken(t.app, { memberId: who.memberId, pariwarId: who.pariwarId, deviceId: 'test-device' }, 900_000)}` }),
    },
  });
  return { status: res.statusCode, body: res.json() as Json, headers: res.headers as Json };
}
const rowsOf = async (t: TestApp, who: Who) => (await t.pool.query('SELECT link_code FROM member_invite_links WHERE member_id = $1', [who.memberId])).rows;
const invite = (r: { body: Json }) => MemberInviteLinkResponse.parse(r.body).invite;

describe.skipIf(!hasDatabase)('Story 13.7 — POST /member/invite-link', { timeout: 30000 }, () => {
  let t: TestApp;
  const logs: string[] = [];
  beforeAll(async () => {
    t = await createTestApp({ env: ON, logStream: new Writable({ write: (chunk, _enc, done) => (logs.push(String(chunk)), done()) }) });
  });
  afterAll(async () => {
    await teardown(t);
  });

  it('⛔ session → 401; a body that carries anything → 400 (I2 — ⛔ a contact can be sent)', async () => {
    expect((await post(t, null)).status).toBe(401);
    const who = await member(t);
    for (const body of [{ phone: '9999999999' }, { member_id: randomUUID() }, []]) expect((await post(t, who, body)).status, JSON.stringify(body)).toBe(400);
    expect(await rowsOf(t, who)).toEqual([]);
  });

  it('R3 / family 3 — tampered, wrong-kind, field-worker and system bearers cannot create a link or a creation audit', async () => {
    const who = await member(t);
    const token = signAccessToken(t.app, { ...who, deviceId: 'test-device' }, 900_000);
    const [header, encoded, signature] = token.split('.');
    const claims = JSON.parse(Buffer.from(encoded!, 'base64url').toString('utf8')) as Json;
    // Change a claim without re-signing: the request must fail signature verification.
    const tampered = `${header}.${Buffer.from(JSON.stringify({ ...claims, device_id: 'changed-device' })).toString('base64url')}.${signature}`;
    const bearers = {
      tampered,
      signup: signSignupContinuation(t.app, { mobileBlindIndex: who.memberId, jti: randomUUID() }, 900_000),
      selection: signPariwarSelect(t.app, { mobileBlindIndex: who.memberId, deviceId: 'test-device', jti: randomUUID() }, 900_000),
      // Keep a real member's ids: only the runtime token-kind check must refuse these otherwise validly signed bearers.
      fieldWorker: t.app.jwt.sign({ typ: FIELD_WORKER_ACCESS_TYP, sub: who.memberId, pariwar_id: who.pariwarId, field_worker_id: randomUUID(), device_id: 'test-device' }, { expiresIn: 60 }),
      // Deliberately outside MemberJwtClaims; the runtime boundary must refuse a system actor too.
      system: t.app.jwt.sign({ typ: 'system', sub: who.memberId, pariwar_id: who.pariwarId, device_id: 'test-device' } as never, { expiresIn: 60 }),
    };
    const auditBefore = t.auditSink.ofType('member.invite_link_created').length;
    for (const [label, bearer] of Object.entries(bearers)) {
      const res = await t.app.inject({ method: 'POST', url: URL_PATH, payload: {}, headers: { origin: 'http://localhost:3001', authorization: `Bearer ${bearer}` } });
      expect(res.statusCode, label).toBe(401);
      expect(res.json<{ error: { code: string } }>().error.code, label).toBe('auth.session_required');
      expect(await rowsOf(t, who), label).toEqual([]);
      expect(t.auditSink.ofType('member.invite_link_created'), label).toHaveLength(auditBefore);
    }
    // Positive control: the same member, body and enabled route work with the original access token.
    expect(invite(await post(t, who))).not.toBeNull();
    expect(await rowsOf(t, who)).toHaveLength(1);
    expect(t.auditSink.ofType('member.invite_link_created')).toHaveLength(auditBefore + 1);
  });

  it('a joined member: the link, their full name, the Pariwar\'s names; the same link ever after; ONE audit line; ⛔ the code or the name logged', async () => {
    const who = await member(t);
    await named(t, who, 'K. S. Rao');
    const auditBefore = t.auditSink.ofType('member.invite_link_created').length;
    const first = await post(t, who);
    expect(first.status, JSON.stringify(first.body)).toBe(200);
    expect(first.headers['cache-control']).toBe('private, no-store');
    const got = invite(first)!;
    expect(got).toEqual({ link: expect.any(String), inviterName: 'K. S. Rao', pariwarNameEn: 'Bihar Family', pariwarNameHi: 'बिहार परिवार' });
    const url = new URL(got.link);
    expect(`${url.origin}${url.pathname}`).toBe('https://links.example.org/invite');
    const code = parseAppLinkCode(Object.fromEntries(url.searchParams))!;
    expect(got.link).toBe(`https://links.example.org/invite?c=${code}`);
    expect(await rowsOf(t, who)).toEqual([{ link_code: code }]);
    expect(invite(await post(t, who))).toEqual(got);

    const lines = t.auditSink.ofType('member.invite_link_created').slice(auditBefore);
    expect(lines).toHaveLength(1);
    expect(lines[0]).toMatchObject({ actorId: who.memberId, pariwarId: who.pariwarId });
    expect(JSON.stringify(lines[0])).not.toMatch(new RegExp(`${code}|Rao`));
    expect(logs.join('\n')).not.toMatch(new RegExp(`${code}|Rao`));
    // Review round 2 (CR2-P6 (e)) — `logLevel: 'warn'` on the route: ⛔ an info line per invite (the request lines name the URL). The
    // control: the SAME logger does write info request lines for a route without the pin.
    const requestLines = (path: string) => logs.filter((line) => line.includes(`"url":"${path}"`) && /"level":(10|20|30)\b/.test(line));
    expect(requestLines(URL_PATH)).toEqual([]);
    await t.app.inject({ method: 'GET', url: '/api/v1/_meta/health' });
    expect(requestLines('/api/v1/_meta/health').length).toBeGreaterThan(0);
  });

  it.each([
    ['one word', 'गुड्डी', 'गुड्डी'],
    ['a long Hindi name', 'श्रीमती सावित्री देवी यादव', 'श्रीमती सावित्री देवी यादव'],
    ['the erasure sentinel', memberDomain.ANONYMIZED_SENTINEL, null],
    ['an unreadable envelope', null, null],
  ])('the name — %s', async (_label, stored, shown) => {
    const who = await member(t);
    await named(t, who, stored);
    const got = invite(await post(t, who))!;
    expect(got.inviterName).toBe(shown);
    expect(got.link).toMatch(/\/invite\?c=[0-9A-Za-z]{12}$/);
  });

  it('⛔ profile, or KMS down: the link WITHOUT a name, 200 — the log carries the error\'s NAME only', async () => {
    const [bare, down] = [await member(t), await member(t)];
    expect(invite(await post(t, bare))).toMatchObject({ link: expect.any(String), inviterName: null });
    await named(t, down, 'Sushil Kumar');
    const spy = vi.spyOn(t.deps.encryption.kms, 'decryptDek').mockRejectedValue(Object.assign(new Error('SECRET-DETAIL'), { name: 'KmsDown', code: 14 }));
    logs.length = 0;
    const r = await post(t, down);
    spy.mockRestore();
    expect(r.status).toBe(200);
    expect(invite(r)).toMatchObject({ link: expect.any(String), inviterName: null });
    expect(logs.join('\n')).toContain('KmsDown');
    expect(logs.join('\n')).not.toMatch(/SECRET-DETAIL|Sushil/);
    expect(invite(await post(t, down))?.inviterName).toBe('Sushil Kumar'); // control: the same member, KMS back
  });

  it('⛔ passport, not joined, removed, death reported ⇒ `{ invite: null }`, ⛔ a row; a finding of innocence brings a link', async () => {
    const noPassport = await seedMemberAt(t, 'lock-in');
    const notJoined = await member(t, 'pending-fee');
    const removed = await member(t);
    await terminate(t, removed.pariwarId, removed.memberId);
    const reported = await member(t);
    const claimId = await fileClaim(t, reported.pariwarId, reported.memberId);
    for (const [label, who] of Object.entries({ noPassport, notJoined, removed, reported })) {
      const r = await post(t, who);
      expect(r.status, label).toBe(200);
      expect(r.body, label).toEqual({ invite: null });
      expect(await rowsOf(t, who), label).toEqual([]);
    }
    await findInnocent(t, reported.pariwarId, claimId);
    expect(invite(await post(t, reported))).not.toBeNull();
  });

  it('two first calls at once: the same link, ONE row, ONE audit line', async () => {
    const who = await member(t);
    const before = t.auditSink.ofType('member.invite_link_created').length;
    const [a, b] = await Promise.all([post(t, who), post(t, who)]);
    expect(invite(a)!.link).toBe(invite(b)!.link);
    expect(await rowsOf(t, who)).toHaveLength(1);
    expect(t.auditSink.ofType('member.invite_link_created')).toHaveLength(before + 1);
  });

  it('erased: `{ invite: null }`, ⛔ a new code', async () => {
    const who = await member(t);
    expect(invite(await post(t, who))).not.toBeNull();
    await inScope(t, who.pariwarId, (s) => memberDomain.anonymizeMember(s.tx, t.deps.encryption, { memberId: ids.memberId(who.memberId), pariwarId: ids.pariwarId(who.pariwarId) }));
    expect((await post(t, who)).body).toEqual({ invite: null });
    expect(await rowsOf(t, who)).toEqual([{ link_code: null }]);
  });
});

describe.skipIf(!hasDatabase)('Story 13.7 — the switch (QE10 A): anything but exactly `1`, or ⛔ a usable base ⇒ ⛔ link, ⛔ a row', { timeout: 30000 }, () => {
  it.each([
    ['unset', { APP_LINKS_BASE_URL: ON.APP_LINKS_BASE_URL }],
    ['0', { ...ON, INVITE_LINKS_ENABLED: '0' }],
    ['true', { ...ON, INVITE_LINKS_ENABLED: 'true' }],
    ['" 1"', { ...ON, INVITE_LINKS_ENABLED: ' 1' }],
    ['the base unset', { INVITE_LINKS_ENABLED: '1' }],
    ['the base http', { ...ON, APP_LINKS_BASE_URL: 'http://links.example.org' }],
    ['the base with a port', { ...ON, APP_LINKS_BASE_URL: 'https://links.example.org:8443' }],
  ])('%s', async (_label, env) => {
    const t = await createTestApp({ env });
    try {
      const who = await member(t);
      expect((await post(t, who)).body).toEqual({ invite: null });
      expect(await rowsOf(t, who)).toEqual([]);
    } finally {
      await teardown(t);
    }
  });

  it('the per-member limit → 429', async () => {
    const t = await createTestApp({ env: { ...ON, WRITE_RATE_MAX: '2' } });
    try {
      const [who, other] = [await member(t), await member(t)];
      const statuses = [await post(t, who), await post(t, who), await post(t, who)].map((r) => r.status);
      expect(statuses).toEqual([200, 200, 429]);
      expect((await post(t, other)).status).toBe(200); // per MEMBER, ⛔ per address
    } finally {
      await teardown(t);
    }
  });
});

describe.skipIf(!hasDatabase)('Story 13.7 review round 2 (CR2-P8) — the switch ON with ⛔ usable base says so ONCE at start', { timeout: 30000 }, () => {
  const ALARM = 'config:app_links_base_url_invalid';
  async function startLines(env: Record<string, string>): Promise<string[]> {
    const lines: string[] = [];
    const app = await createTestApp({ env, logStream: new Writable({ write: (chunk, _enc, done) => (lines.push(String(chunk)), done()) }) });
    await teardown(app);
    return lines.filter((line) => line.includes(ALARM));
  }
  it.each([
    ['a base with a path', { INVITE_LINKS_ENABLED: '1', APP_LINKS_BASE_URL: 'https://user:SECRET@links.example.org/x' }],
    ['⛔ base at all', { INVITE_LINKS_ENABLED: '1' }],
  ])('%s: ONE warn line, naming the two settings and ⛔ the raw value', async (_label, env) => {
    const lines = await startLines(env);
    expect(lines).toHaveLength(1);
    expect(JSON.parse(lines[0]!)).toMatchObject({ level: 40, alarm: ALARM });
    expect(lines[0]).toMatch(/INVITE_LINKS_ENABLED.*APP_LINKS_BASE_URL/);
    expect(lines[0]).not.toMatch(/SECRET|links\.example\.org/);
  });
  it.each([
    ['the switch on with a good base', ON],
    ['the switch off with a bad base', { INVITE_LINKS_ENABLED: '0', APP_LINKS_BASE_URL: 'http://links.example.org' }],
    ['neither set', {}],
  ])('%s: ⛔ line', async (_label, env) => {
    expect(await startLines(env)).toEqual([]);
  });
});

it('Story 13.7 review round 2 (CR2-P9) — the handler reads the name\'s ciphertext ALONE, ⛔ the whole KYC profile row (family 6)', () => {
  const src = readFileSync(new URL('../../src/modules/member-invite/handlers.ts', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
  expect(src).toMatch(/kycDomain\.getMemberNameCiphertext\(scopeTx\.tx, pariwarId, memberId\)/);
  expect(src).not.toMatch(/getMemberKycProfile/);
});

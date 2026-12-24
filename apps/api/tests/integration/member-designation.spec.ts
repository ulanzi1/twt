// Story 3.20 (Task 2; AC3) — GET / POST /api/v1/member/life-events/designation E2E through `app.inject` (live DB). Each test
// mints its OWN Pariwar (the handlers commit). Every row of AC3's outcome table, each traced to its guard:
//   · ⛔ session → 401 (a VALID body sent — footgun #67(g)); the per-member rate limit → 429; a contract failure → 400;
//   · ⛔ Idempotency-Key → 400 life_events.idempotency_key_required; the same key while the first is still running → 409
//     life_events.idempotency_in_progress; a replay after success → the first answer and ⛔ a second row;
//   · member not found / a death report standing / terminal → 409 (the shared guard, `lockAndReadDeathReport` FIRST — the forced
//     race proves the intake key is taken); the rule → 422 life_events.designation_invalid (and the claim RELEASED);
//   · valid → 200, ONE row, stored NORMALISED; GET answers the newest; another Pariwar's member's row is invisible;
//   · the audit line carries ⛔ the text.

import { randomUUID } from 'node:crypto';

import { idempotency } from '@twt/domain';
import { describe, expect, it } from 'vitest';

import { signAccessToken } from '../../src/modules/auth/member/tokens.js';
import { fileClaim, findInnocent, raceFirstIntake, seedMemberAt } from './_death-report-fixture.js';
import { createTestApp, hasDatabase, teardown, type TestApp } from './_setup.js';

const ACCESS_TTL_MS = 15 * 60 * 1000;
const URL = '/api/v1/member/life-events/designation';
type Json = Record<string, unknown>;

const ZWJ = String.fromCharCode(0x200d);
const RLO = String.fromCharCode(0x202e);
const PDF = String.fromCharCode(0x202c);

function token(t: TestApp, memberId: string, pariwarId: string): string {
  return signAccessToken(t.app, { memberId, pariwarId, deviceId: 'test-device' }, ACCESS_TTL_MS);
}

async function call(
  t: TestApp,
  method: 'GET' | 'POST',
  opts: { payload?: unknown; token?: string; key?: string | null } = {},
): Promise<{ status: number; body: Json; headers: Record<string, unknown> }> {
  const res = await t.app.inject({
    method,
    url: URL,
    payload: opts.payload as Json | undefined,
    headers: {
      origin: 'http://localhost:3001',
      ...(opts.token ? { authorization: `Bearer ${opts.token}` } : {}),
      ...(method === 'POST' && opts.key !== null ? { 'idempotency-key': opts.key ?? randomUUID() } : {}),
    },
  });
  let body: Json = {};
  try {
    body = res.json();
  } catch {
    body = {};
  }
  return { status: res.statusCode, body, headers: res.headers };
}

const errCode = (r: { body: Json }) => (r.body.error as { code?: string } | undefined)?.code;

async function rowsOf(t: TestApp, memberId: string): Promise<{ designation: string | null }[]> {
  return (
    await t.pool.query<{ designation: string | null }>(
      `SELECT designation FROM member_designations WHERE member_id = $1 ORDER BY created_at, designation_id`,
      [memberId],
    )
  ).rows;
}

describe.skipIf(!hasDatabase)('Story 3.20 — the designation routes (E2E, live DB)', { timeout: 30000 }, () => {
  it('valid → 200 and ONE row, stored NORMALISED (bidi removed, edges trimmed, an interior ZWJ KEPT); GET answers the newest', async () => {
    const t = await createTestApp();
    try {
      const { memberId, pariwarId } = await seedMemberAt(t, 'pending-fee');
      const tok = token(t, memberId, pariwarId);
      const empty = await call(t, 'GET', { token: tok });
      expect(empty.status).toBe(200);
      expect(empty.body).toEqual({ designation: null });
      expect(String(empty.headers['cache-control'])).toBe('private, no-store');

      const first = await call(t, 'POST', { token: tok, payload: { designation: `  ${RLO}सहायक   अध्यापक${PDF} ` } });
      expect(first.status, JSON.stringify(first.body)).toBe(200);
      expect(first.body).toEqual({ designation: 'सहायक अध्यापक' });
      const pragya = `प्रज्${ZWJ}ञा प्रधानाध्यापक`;
      const second = await call(t, 'POST', { token: tok, payload: { designation: pragya } });
      expect(second.body).toEqual({ designation: pragya });
      expect(await rowsOf(t, memberId)).toEqual([{ designation: 'सहायक अध्यापक' }, { designation: pragya }]);
      expect((await call(t, 'GET', { token: tok })).body).toEqual({ designation: pragya });
    } finally {
      await teardown(t);
    }
  });

  it('the audit line: ONE `member.designation_recorded` per write, carrying ⛔ the text', async () => {
    const t = await createTestApp();
    try {
      const { memberId, pariwarId } = await seedMemberAt(t, 'pending-fee');
      expect((await call(t, 'POST', { token: token(t, memberId, pariwarId), payload: { designation: 'Head Teacher' } })).status).toBe(200);
      const lines = t.auditSink.ofType('member.designation_recorded');
      expect(lines).toHaveLength(1);
      expect(JSON.stringify(lines[0])).not.toContain('Head Teacher');
      expect(lines[0]).toMatchObject({ actorId: memberId, pariwarId });
    } finally {
      await teardown(t);
    }
  });

  it('⛔ session → 401 (a VALID body); a contract failure → 400 (an extra key, ⛔ a string, > 1000)', async () => {
    const t = await createTestApp();
    try {
      expect((await call(t, 'POST', { payload: { designation: 'Clerk' } })).status).toBe(401);
      expect((await call(t, 'GET')).status).toBe(401);
      const { memberId, pariwarId } = await seedMemberAt(t, 'pending-fee');
      const tok = token(t, memberId, pariwarId);
      for (const payload of [{ designation: 'Clerk', extra: 1 }, { designation: 7 }, { designation: 'x'.repeat(1001) }, {}]) {
        expect((await call(t, 'POST', { token: tok, payload })).status, JSON.stringify(payload)).toBe(400);
      }
      expect(await rowsOf(t, memberId)).toEqual([]);
    } finally {
      await teardown(t);
    }
  });

  it('⛔ Idempotency-Key → 400; a replay after success → the first answer and ⛔ a second row; the key is ⛔ shared with the posting route', async () => {
    const t = await createTestApp();
    try {
      const { memberId, pariwarId } = await seedMemberAt(t, 'pending-fee');
      const tok = token(t, memberId, pariwarId);
      const noKey = await call(t, 'POST', { token: tok, payload: { designation: 'Clerk' }, key: null });
      expect(noKey.status).toBe(400);
      expect(errCode(noKey)).toBe('life_events.idempotency_key_required');
      const key = randomUUID();
      expect((await call(t, 'POST', { token: tok, payload: { designation: 'Clerk' }, key })).body).toEqual({ designation: 'Clerk' });
      // The replay with a DIFFERENT body answers the FIRST answer, writes nothing.
      const replay = await call(t, 'POST', { token: tok, payload: { designation: 'Head Teacher' }, key });
      expect(replay.status).toBe(200);
      expect(replay.body).toEqual({ designation: 'Clerk' });
      expect(await rowsOf(t, memberId)).toEqual([{ designation: 'Clerk' }]);
      expect(t.auditSink.ofType('member.designation_recorded')).toHaveLength(1);
      // Its own prefix: the stored claim is under `life_events.designation_update:`.
      const { rows } = await t.pool.query(`SELECT status FROM idempotency_keys WHERE key = $1`, [
        `life_events.designation_update:${pariwarId}:${memberId}:${key}`,
      ]);
      expect(rows).toHaveLength(1);
    } finally {
      await teardown(t);
    }
  });

  it('the same key while the first is still running → 409 life_events.idempotency_in_progress, ⛔ a row', async () => {
    const t = await createTestApp();
    try {
      const { memberId, pariwarId } = await seedMemberAt(t, 'pending-fee');
      const key = randomUUID();
      const store = idempotency.createKeyedStore(t.pool);
      expect(await store.claim(`life_events.designation_update:${pariwarId}:${memberId}:${key}`, 300)).toBe('acquired');
      const r = await call(t, 'POST', { token: token(t, memberId, pariwarId), payload: { designation: 'Clerk' }, key });
      expect(r.status).toBe(409);
      expect(errCode(r)).toBe('life_events.idempotency_in_progress');
      expect(await rowsOf(t, memberId)).toEqual([]);
    } finally {
      await teardown(t);
    }
  });

  it('the rule → 422 life_events.designation_invalid, ⛔ a row, ⛔ the text in the message; the claim is RELEASED (the corrected retry with the same key goes through)', async () => {
    const t = await createTestApp();
    try {
      const { memberId, pariwarId } = await seedMemberAt(t, 'pending-fee');
      const tok = token(t, memberId, pariwarId);
      for (const designation of ['क', 'Teacher 98765 43210', 'www.example.in', 'a@b.in', `${ZWJ}${ZWJ}`, '12', 'क'.repeat(81)]) {
        const r = await call(t, 'POST', { token: tok, payload: { designation } });
        expect(r.status, designation).toBe(422);
        expect(errCode(r), designation).toBe('life_events.designation_invalid');
        // ⛔ the input in the message (a short input could match the random request id, so only the message is checked).
        expect((r.body.error as { message?: string }).message).toBe('That designation cannot be used');
      }
      expect(await rowsOf(t, memberId)).toEqual([]);
      const key = randomUUID();
      expect((await call(t, 'POST', { token: tok, payload: { designation: 'Teacher 9876543' }, key })).status).toBe(422);
      expect((await call(t, 'POST', { token: tok, payload: { designation: 'Teacher' }, key })).status).toBe(200);
      expect(t.auditSink.ofType('member.designation_recorded')).toHaveLength(1);
    } finally {
      await teardown(t);
    }
  });

  it('member not found → 409 life_events.member_not_found; terminal → 409 life_events.member_terminal', async () => {
    const t = await createTestApp();
    try {
      const ghost = await call(t, 'POST', { token: token(t, randomUUID(), randomUUID()), payload: { designation: 'Clerk' } });
      expect(ghost.status).toBe(409);
      expect(errCode(ghost)).toBe('life_events.member_not_found');
      const w = await seedMemberAt(t, 'withdrawn');
      const term = await call(t, 'POST', { token: token(t, w.memberId, w.pariwarId), payload: { designation: 'Clerk' } });
      expect(term.status).toBe(409);
      expect(errCode(term)).toBe('life_events.member_terminal');
      expect(await rowsOf(t, w.memberId)).toEqual([]);
    } finally {
      await teardown(t);
    }
  });

  it('⭐ a death report stands → 409 life_events.death_reported, ⛔ a row, the earlier row kept (`-424` Q2 (b) A); the innocence finding lifts it', async () => {
    const t = await createTestApp();
    try {
      const { memberId, pariwarId } = await seedMemberAt(t, 'active');
      const tok = token(t, memberId, pariwarId);
      expect((await call(t, 'POST', { token: tok, payload: { designation: 'Clerk' } })).status).toBe(200);
      const cid = await fileClaim(t, pariwarId, memberId);
      const r = await call(t, 'POST', { token: tok, payload: { designation: 'Head Clerk' } });
      expect(r.status).toBe(409);
      expect(errCode(r)).toBe('life_events.death_reported');
      expect(await rowsOf(t, memberId)).toEqual([{ designation: 'Clerk' }]);
      // the read still answers (the GET is ⛔ refused — the member sees what is recorded)
      expect((await call(t, 'GET', { token: tok })).body).toEqual({ designation: 'Clerk' });
      await findInnocent(t, pariwarId, cid);
      expect((await call(t, 'POST', { token: tok, payload: { designation: 'Head Clerk' } })).status).toBe(200);
    } finally {
      await teardown(t);
    }
  });

  it('⭐ FORCED race — the write WAITS on the claim-intake key, then sees the claim a first intake committed and is refused', async () => {
    const t = await createTestApp();
    try {
      const { memberId, pariwarId } = await seedMemberAt(t, 'active');
      const tok = token(t, memberId, pariwarId);
      const race = await raceFirstIntake(t, pariwarId, memberId, () => call(t, 'POST', { token: tok, payload: { designation: 'Clerk' } }));
      expect(race.waited, 'the designation write did not wait on the claim-intake key — ' + race.answeredWithoutWaiting).toBe(true);
      expect(race.response.status).toBe(409);
      expect(errCode(race.response)).toBe('life_events.death_reported');
      expect(await rowsOf(t, memberId)).toEqual([]);
    } finally {
      await teardown(t);
    }
  });

  it('another Pariwar: a member there sees ⛔ this member’s designation (RLS + pariwar_id)', async () => {
    const t = await createTestApp();
    try {
      const a = await seedMemberAt(t, 'pending-fee');
      expect((await call(t, 'POST', { token: token(t, a.memberId, a.pariwarId), payload: { designation: 'Clerk' } })).status).toBe(200);
      // the SAME member id under another Pariwar's token: the scope is the token's Pariwar
      const other = await call(t, 'GET', { token: token(t, a.memberId, randomUUID()) });
      expect(other.body).toEqual({ designation: null });
    } finally {
      await teardown(t);
    }
  });

  it('the write is rate-limited PER MEMBER: the N+1th write of one member is 429; another member is untouched', async () => {
    const t = await createTestApp({ env: { WRITE_RATE_MAX: '2' } });
    try {
      const a = await seedMemberAt(t, 'pending-fee');
      const b = await seedMemberAt(t, 'pending-fee', { pariwarId: a.pariwarId });
      const codes: number[] = [];
      for (let i = 0; i < 3; i += 1) codes.push((await call(t, 'POST', { token: token(t, a.memberId, a.pariwarId), payload: { designation: 'Clerk' } })).status);
      expect(codes).toEqual([200, 200, 429]);
      expect(await rowsOf(t, a.memberId)).toHaveLength(2);
      expect((await call(t, 'POST', { token: token(t, b.memberId, b.pariwarId), payload: { designation: 'Clerk' } })).status).toBe(200);
    } finally {
      await teardown(t);
    }
  });
});

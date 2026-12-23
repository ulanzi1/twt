// Story 3.19b — GET /api/v1/member/vyawastha-shulk/home-cards through HTTP (AC1, AC2; Decision `2026-12-23-620` option A; `-621` DL1 A,
// DL2 A). Live DB, own-committing: every request runs on its own scoped connection, so the seeds COMMIT — each test mints a FRESH Pariwar.
//
// The AC1 per-outcome table, one leg per row (footgun #89 (b)): 401 with no session; 429 over the per-member read limit; `feeCards: true`
// with no claim; `false` for a claim in ANY state; `true` once the only claim has an innocent finding; `false` with two claims, one
// released; `false` on a GUILTY finding only (the predicate's PQ1 swap point — ⛔ re-decided here); `true` for a claim in ANOTHER Pariwar
// (a SANITY leg — the API runs under RLS, which hides the other Pariwar's claim with or without the predicate's own binding; the tenant
// proof is the domain spec's, RLS bypassed — Trap 7); a DB failure → 500 with ⛔ member id in any log line. Plus `private, no-store`, and
// the route's `logLevel: 'warn'` WITH a positive control (Fastify never logs bodies — without a control the leg is vacuous).
//
// The claims are seeded through the SHARED fixture (`_death-report-fixture.ts`) — `fileClaim` bypasses the claim door: these are death
// reports the route under test READS.

import { randomUUID } from 'node:crypto';
import { Writable } from 'node:stream';

import { claim, ids } from '@twt/domain';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { signAccessToken } from '../../../src/modules/auth/member/tokens.js';
import { fileClaim, findInnocent, forceClaimState, inScope, seedMemberAt } from '../_death-report-fixture.js';
import { createTestApp, hasDatabase, teardown, type TestApp } from '../_setup.js';

const ACCESS_TTL_MS = 15 * 60 * 1000;
const URL_ = '/api/v1/member/vyawastha-shulk/home-cards';

describe.skipIf(!hasDatabase)('Story 3.19b — GET /api/v1/member/vyawastha-shulk/home-cards (HTTP)', { timeout: 60000 }, () => {
  let t: TestApp;
  const logLines: string[] = [];

  beforeAll(async () => {
    const logStream = new Writable({
      write(chunk: Buffer, _enc, done) {
        logLines.push(chunk.toString('utf-8'));
        done();
      },
    });
    t = await createTestApp({ logStream });
  });

  afterAll(async () => {
    await teardown(t);
  });

  const token = (memberId: string, pariwarId: string, app = t) =>
    signAccessToken(app.app, { memberId, pariwarId, deviceId: 'test-device' }, ACCESS_TTL_MS);

  async function get(tok?: string, app = t, url = URL_) {
    const res = await app.app.inject({ method: 'GET', url, headers: tok ? { authorization: `Bearer ${tok}` } : {} });
    return { status: res.statusCode, raw: res.body, headers: res.headers as Record<string, unknown> };
  }

  /** A joined (`active`) member in a FRESH Pariwar (or `pariwarId`), walked through real events. */
  const joined = (pariwarId?: string) => seedMemberAt(t, 'active', pariwarId === undefined ? {} : { pariwarId });

  async function answerFor(m: { memberId: string; pariwarId: string }): Promise<unknown> {
    const r = await get(token(m.memberId, m.pariwarId));
    expect(r.status).toBe(200);
    expect(r.headers['cache-control']).toBe('private, no-store');
    return JSON.parse(r.raw);
  }

  async function findGuilty(pariwarId: string, claimCaseId: string): Promise<void> {
    await inScope(t, pariwarId, (s) =>
      claim.recordMemberGuiltFinding(s.client, {
        claimCaseId: ids.claimId(claimCaseId),
        pariwarId: ids.pariwarId(pariwarId),
        findingId: ids.claimNomineeFindingId(randomUUID()),
        actorId: randomUUID(),
        actorDisplay: 'Investigating Trustee',
        actor: 'trustee',
      }),
    );
  }

  // ── AC1 — the per-outcome table ──────────────────────────────────────────────────────────────────────────────────────────────────

  it('no session → 401', async () => {
    expect((await get()).status).toBe(401);
  });

  it('no claim names the member → 200 { feeCards: true }, private, no-store', async () => {
    expect(await answerFor(await joined())).toEqual({ feeCards: true });
  });

  it.each(['intake_pending', 'denied', 'closed', 'settled'])('a claim names the member, state %s → 200 { feeCards: false }', async (state) => {
    const m = await joined();
    const cid = await fileClaim(t, m.pariwarId, m.memberId);
    if (state !== 'intake_pending') await forceClaimState(t, cid, state);
    expect(await answerFor(m)).toEqual({ feeCards: false });
  });

  it('the only claim has an innocent finding → 200 { feeCards: true } (the finding releases the report)', async () => {
    const m = await joined();
    const cid = await fileClaim(t, m.pariwarId, m.memberId);
    expect(await answerFor(m)).toEqual({ feeCards: false }); // standing first …
    await findInnocent(t, m.pariwarId, cid);
    expect(await answerFor(m)).toEqual({ feeCards: true }); // … released by the finding
  });

  it('two claims, ONE released by an innocent finding → 200 { feeCards: false }', async () => {
    const m = await joined();
    const released = await fileClaim(t, m.pariwarId, m.memberId);
    await fileClaim(t, m.pariwarId, m.memberId);
    await findInnocent(t, m.pariwarId, released);
    expect(await answerFor(m)).toEqual({ feeCards: false });
  });

  it('a GUILTY finding only → 200 { feeCards: false } (the predicate releases on the innocent kind only — ⛔ re-decided here)', async () => {
    const m = await joined();
    const cid = await fileClaim(t, m.pariwarId, m.memberId);
    await findGuilty(m.pariwarId, cid);
    expect(await answerFor(m)).toEqual({ feeCards: false });
  });

  it('SANITY (⛔ a tenant proof — RLS hides it either way): a claim naming the member id in ANOTHER Pariwar → 200 { feeCards: true }', async () => {
    const m = await joined();
    await fileClaim(t, randomUUID(), m.memberId);
    expect(await answerFor(m)).toEqual({ feeCards: true });
  });

  it('the answer is the SESSION member\'s: a claim naming a Pariwar peer leaves this member { feeCards: true }', async () => {
    const m = await joined();
    const peer = await joined(m.pariwarId);
    await fileClaim(t, m.pariwarId, peer.memberId);
    expect(await answerFor(peer)).toEqual({ feeCards: false });
    expect(await answerFor(m)).toEqual({ feeCards: true });
  });

  it('the per-member `read` ceiling → 429 on the third read at READ_RATE_MAX=2; another member is unaffected', async () => {
    const low = await createTestApp({ env: { READ_RATE_MAX: '2' } });
    try {
      const a = await joined();
      const b = await joined(a.pariwarId);
      const codes = [];
      for (let i = 0; i < 3; i += 1) codes.push((await get(token(a.memberId, a.pariwarId, low), low)).status);
      expect(codes).toEqual([200, 200, 429]);
      expect((await get(token(b.memberId, b.pariwarId, low), low)).status).toBe(200); // per MEMBER, ⛔ per IP
    } finally {
      await teardown(low);
    }
  });

  // ── AC1 — logging ────────────────────────────────────────────────────────────────────────────────────────────────────────────────

  it('logLevel warn: the capture works (`/status` logs its URL at info); the home-cards read logs ⛔ its URL, ⛔ the member id, ⛔ the answer', async () => {
    const m = await joined();
    await fileClaim(t, m.pariwarId, m.memberId);
    const tok = token(m.memberId, m.pariwarId);
    // Positive control — a fee route WITHOUT `logLevel: warn` logs its request line at info.
    logLines.length = 0;
    await get(tok, t, '/api/v1/member/vyawastha-shulk/status');
    expect(logLines.some((l) => l.includes('/api/v1/member/vyawastha-shulk/status'))).toBe(true);
    logLines.length = 0;
    expect(JSON.parse((await get(tok)).raw)).toEqual({ feeCards: false });
    expect(logLines.filter((l) => l.includes(m.memberId) || l.includes('home-cards') || l.includes('feeCards'))).toEqual([]);
  });

  it('a DB failure inside the predicate (a driver error whose message CARRIES the member id) → 500; ⛔ member id in the body or any log line', async () => {
    const m = await joined();
    const tok = token(m.memberId, m.pariwarId);
    type Q = (...a: unknown[]) => Promise<unknown>;
    type Client = { query: Q; release: (...a: unknown[]) => unknown };
    const pool = t.deps.pool as unknown as { connect: (...a: unknown[]) => Promise<Client> };
    const realConnect = pool.connect;
    pool.connect = async (...a: unknown[]) => {
      const c = await realConnect.apply(pool, a);
      const realQuery = c.query;
      const realRelease = c.release;
      c.query = function (this: unknown, ...q: unknown[]) {
        const first = q[0] as string | { text?: string };
        const text = typeof first === 'string' ? first : (first?.text ?? '');
        if (text.includes('claim_nominee_findings')) {
          // A pg driver error (SQLSTATE + severity) whose message names the member — the logger's serializer must drop it.
          return Promise.reject(Object.assign(new Error(`canceling statement for member ${m.memberId}`), { code: '57014', severity: 'ERROR' }));
        }
        return realQuery.apply(c, q);
      } as Q;
      c.release = (...r: unknown[]) => {
        c.query = realQuery;
        c.release = realRelease;
        return realRelease.apply(c, r);
      };
      return c;
    };
    logLines.length = 0;
    let boom: Awaited<ReturnType<typeof get>>;
    try {
      boom = await get(tok);
    } finally {
      pool.connect = realConnect;
    }
    expect(boom.status).toBe(500);
    expect(boom.raw).not.toContain(m.memberId);
    expect(boom.raw).not.toContain('feeCards');
    expect(logLines.some((l) => l.includes('57014'))).toBe(true); // the failure IS logged (its code) …
    expect(logLines.filter((l) => l.includes(m.memberId))).toEqual([]); // … with ⛔ member id in it
  });
});

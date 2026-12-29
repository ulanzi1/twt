// Story 3.17a (Task 4; AC6 — closes `3.19-D2`) — the JOINING Confirm (`POST …/confirm`, the route Home's "Pay the fee" button uses) returns
// a member in grace or lapsed to `active`. Live DB, through `app.inject` with real sessions; the race legs drive the handler object
// (`beforeRestoreAppend`). Members are seeded with a membership year (`seedMembershipYearMember`), one Pariwar each.
//
//   · fresh receipt, from grace and from lapse, the fee optional AND required ⇒ `member.vyawastha_shulk_paid` (kind renewal, the stored UTR);
//   · same `tr` again: after a lost append ⇒ restored AND COMMITTED; already `active` ⇒ ⛔ event;
//   · same UTR under a new `tr`: the member's own, from grace ⇒ restored; own while joining ⇒ a re-confirm; own OLD payment from `active`
//     past P ⇒ 409; somebody else's ⇒ 409;
//   · a real stream race ⇒ the second try lands; three races, or any other failure ⇒ the receipt is KEPT and only the member id is logged;
//   · `renewConfirm`: a failing append surfaces its own error (Task 4.3);
//   · a member who joined by Submit and pays from grace is still judged `submitted` by the claim's membership check.

import { randomUUID } from 'node:crypto';

import { claim as claimDomain, ids, member as memberDomain, withPariwarScope } from '@twt/domain';
import { seedMembershipYearMember, type MembershipYearSeedOptions } from '@twt/domain/src/test-utils/membership-year-seed.js';
import type { FastifyRequest } from 'fastify';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

import { signAccessToken } from '../../../src/modules/auth/member/tokens.js';
import { closeScopeTx, openScopeTx } from '../../../src/modules/multi-tenant/scope-tx.js';
import { createVyawasthaShulkHandlers } from '../../../src/modules/vyawastha-shulk/handlers.js';
import type { ScopeTx } from '../../../src/types.js';
import { requireJoiningFee } from '../_joining-fee-flag.js';
import { createTestApp, hasDatabase, teardown, type TestApp } from '../_setup.js';

type Json = Record<string, unknown>;
const DAY_MS = 24 * 60 * 60 * 1000;
const BASE = '/api/v1/member/vyawastha-shulk';
let utrSeq = Math.floor(Math.random() * 1e9);
const nextUtr = (): string => `7${String(utrSeq++).padStart(11, '0')}`;

describe.skipIf(!hasDatabase)('Story 3.17a — the joining Confirm restores a member in grace or lapsed (AC6)', { timeout: 60_000 }, () => {
  let t: TestApp;
  beforeAll(async () => {
    t = await createTestApp({ env: { VYAWASTHA_SHULK_VPA: 'twt-trust@upi' } });
  });
  afterAll(() => teardown(t));

  const daysAgo = (n: number): Date => new Date(Date.now() - n * DAY_MS);
  const yearAnd = (days: number): Date => memberDomain.addMembershipYears(daysAgo(days), -1);

  async function seed(o: Partial<MembershipYearSeedOptions> & { required?: boolean } = {}) {
    const { required, ...rest } = o;
    const pariwarId = rest.pariwarId ?? randomUUID();
    if (required) await requireJoiningFee(t.pool, pariwarId); // BEFORE the Pariwar's first read (TR13)
    const s = await seedMembershipYearMember(t.pool, { joinedAt: daysAgo(200), payments: [], state: 'active-in-grace', ...rest, pariwarId });
    return { memberId: s.memberId, pariwarId };
  }
  type M = { memberId: string; pariwarId: string };

  const post = async (m: M, path: string, payload: Json): Promise<{ status: number; body: Json; code: unknown }> => {
    const token = signAccessToken(t.app, { ...m, deviceId: 'test-device' }, 15 * 60 * 1000);
    const res = await t.app.inject({
      method: 'POST',
      url: `${BASE}${path}`,
      payload,
      headers: { origin: 'http://localhost:3001', authorization: `Bearer ${token}` },
    });
    const body = res.json<Json>();
    return { status: res.statusCode, body, code: (body['error'] as Json | undefined)?.['code'] };
  };
  const confirm = (m: M, tr: string, utr: string) => post(m, '/confirm', { tr, utr });
  const newTr = (m: M): string => `signup-${m.memberId}-${randomUUID()}`;

  const events = async (m: M) =>
    (
      await t.pool.query<{ event_type: string; payload: Json; actor_id: string | null }>(
        `SELECT event_type, payload, actor_id FROM events_log WHERE stream_id = $1 ORDER BY event_version`,
        [m.memberId],
      )
    ).rows;
  const renewals = async (m: M) => (await events(m)).filter((e) => e.event_type === 'member.vyawastha_shulk_paid' && e.payload['kind'] === 'renewal');
  const stateOf = async (m: M) =>
    (await t.pool.query<{ state: string }>(`SELECT state::text AS state FROM members WHERE member_id = $1`, [m.memberId])).rows[0]!.state;
  const receipts = async (m: M) =>
    (await t.pool.query<{ utr: string }>(`SELECT utr FROM vyawastha_shulk_receipts WHERE member_id = $1 ORDER BY paid_at`, [m.memberId])).rows.map((r) => r.utr);
  const paidAudits = (m: M) => t.auditSink.events.filter((e) => e.type === 'member_vyawastha_shulk.paid' && e.actorId === m.memberId);
  /** A stored payment whose event was lost. */
  const storeOnly = async (m: M, tr: string, utr: string, paidAt = new Date()): Promise<void> => {
    await t.pool.query(
      `INSERT INTO vyawastha_shulk_receipts (member_id, pariwar_id, tr, utr, amount_inr, payment_method, paid_at, valid_through)
       VALUES ($1, $2, $3, $4, 110, 'upi_intent', $5, $5::timestamptz + interval '1 year')`,
      [m.memberId, m.pariwarId, tr, utr, paidAt],
    );
  };

  for (const required of [false, true]) {
    for (const [who, o] of [
      ['never paid, in grace', {}],
      ['never paid, lapsed', { state: 'lapsed-unpaid' }],
      ['paid once, lapsed', { state: 'lapsed-unpaid', joinedAt: yearAnd(200), payments: [yearAnd(200)] }],
    ] as const) {
      it(`a fresh payment — ${who}, the fee ${required ? 'required' : 'optional'} ⇒ active, one renewal event with the stored UTR`, async () => {
        const m = await seed({ ...o, payments: 'payments' in o ? [...o.payments] : [], required });
        const from = await stateOf(m);
        const utr = nextUtr();
        const tr = newTr(m);
        const res = await confirm(m, tr, utr);
        expect(res.status).toBe(200);
        expect(res.body['lockInEntered']).toBe(true);
        expect(await stateOf(m)).toBe('active');
        const r = await renewals(m);
        expect(r).toHaveLength(1);
        expect(r[0]!.actor_id).toBe(m.memberId);
        expect(r[0]!.payload).toEqual({
          from_state: from,
          to_state: 'active',
          trigger: 'vyawastha_shulk_paid',
          actor: 'member',
          utr,
          amount_inr: 110,
          kind: 'renewal',
        });
        expect(paidAudits(m)).toHaveLength(1);
        expect(paidAudits(m)[0]!.context).toMatchObject({ kind: 'renewal' });
        // The same `tr` again, already `active`: ⛔ event, ⛔ second receipt.
        const again = await confirm(m, tr, utr);
        expect(again.status).toBe(200);
        expect(await renewals(m)).toHaveLength(1);
        expect(paidAudits(m)).toHaveLength(1);
      });
    }
  }

  it('from `active` the route is unchanged: the receipt, ⛔ event, the audit without a kind', async () => {
    const m = await seed({ state: 'active' });
    expect((await confirm(m, newTr(m), nextUtr())).status).toBe(200);
    expect(await renewals(m)).toHaveLength(0);
    expect(paidAudits(m)[0]!.context).not.toHaveProperty('kind');
  });

  it('⭐ the same `tr` after a LOST append ⇒ restored, and COMMITTED', async () => {
    const m = await seed({ state: 'lapsed-unpaid' });
    const [tr, utr] = [newTr(m), nextUtr()];
    await storeOnly(m, tr, utr);
    // The member corrects the UTR on the retry: the STORED one is what the event carries.
    expect((await confirm(m, tr, nextUtr())).status).toBe(200);
    expect(await stateOf(m)).toBe('active');
    expect((await renewals(m)).map((e) => e.payload['utr'])).toEqual([utr]);
    expect(await receipts(m)).toEqual([utr]);
    // ⭐ Code review — the move is audited, with the STORED reference (⛔ the one typed on the retry).
    expect(paidAudits(m)).toHaveLength(1);
    expect(paidAudits(m)[0]!.context).toEqual({ masked_utr: `****${utr.slice(-4)}`, amount_inr: 110, kind: 'renewal' });
  });

  it('the same `tr` of an OLD payment (P already past), lapsed ⇒ 200 as before, ⛔ restored', async () => {
    const joinedAt = yearAnd(200);
    const m = await seed({ state: 'lapsed-unpaid', joinedAt });
    const [tr, utr] = [newTr(m), nextUtr()];
    await storeOnly(m, tr, utr, joinedAt);
    expect((await confirm(m, tr, utr)).status).toBe(200);
    expect(await stateOf(m)).toBe('lapsed-unpaid');
  });

  // ⭐ Code review round 2 (CR2-P3) — TWO receipts: with one, "this payment pays ahead" and "some payment pays ahead" are the same thing.
  describe('an OLDER own payment, while a different one covers the member', () => {
    const twoPayments = async (state: 'active' | 'lapsed-unpaid') => {
      const joinedAt = yearAnd(200);
      const m = await seed({ state, joinedAt });
      const [oldTr, oldUtr, utr] = [newTr(m), nextUtr(), nextUtr()];
      await storeOnly(m, oldTr, oldUtr, joinedAt);
      await storeOnly(m, newTr(m), utr);
      return { m, oldTr, oldUtr, utr };
    };

    for (const state of ['active', 'lapsed-unpaid'] as const) {
      it(`the OLD UTR under a new \`tr\`, ${state} ⇒ 409, nothing written; the LATEST one ⇒ 200`, async () => {
        const { m, oldUtr, utr } = await twoPayments(state);
        const before = await events(m);
        const res = await confirm(m, newTr(m), oldUtr);
        expect([res.status, res.code]).toEqual([409, 'vyawastha_shulk.utr_already_used']);
        expect(await events(m)).toEqual(before);
        expect(await receipts(m)).toEqual([oldUtr, utr]);
        expect((await confirm(m, newTr(m), utr)).status).toBe(200);
        expect(await stateOf(m)).toBe('active');
      });
    }

    it('the OLD `tr` sent again, lapsed with the latest payment’s event lost ⇒ restored, the event and the audit naming the LATEST payment', async () => {
      const { m, oldTr, oldUtr, utr } = await twoPayments('lapsed-unpaid');
      expect((await confirm(m, oldTr, oldUtr)).status).toBe(200);
      expect(await stateOf(m)).toBe('active');
      expect((await renewals(m)).map((e) => e.payload['utr'])).toEqual([utr]);
      expect(paidAudits(m).map((a) => a.context)).toEqual([{ masked_utr: `****${utr.slice(-4)}`, amount_inr: 110, kind: 'renewal' }]);
    });
  });

  it('⭐ the second transaction FAILS after the first committed ⇒ the payment is audited all the same, once (`3.17a-D3`)', async () => {
    const m = await seed({ state: 'lapsed-unpaid' });
    const [tr, utr] = [newTr(m), nextUtr()];
    const boom = new Error('tx-2 failed (test)');
    let fail = true;
    const h = createVyawasthaShulkHandlers(t.deps, {
      afterJoiningStateRead: async () => {
        if (fail) throw boom;
      },
    });
    const noop = (): void => undefined;
    const req = {
      requestContext: { actorId: m.memberId, pariwarId: m.pariwarId, traceId: `trace-${randomUUID()}` },
      body: { tr, utr },
      log: { warn: noop, info: noop, error: noop, debug: noop, trace: noop, fatal: noop, child: () => ({}) },
    } as unknown as FastifyRequest;
    await expect(h.confirm(req)).rejects.toBe(boom);
    expect(await stateOf(m)).toBe('active');
    expect(await receipts(m)).toEqual([utr]);
    const wanted = [{ masked_utr: `****${utr.slice(-4)}`, amount_inr: 110, kind: 'renewal' }];
    expect(paidAudits(m).map((a) => a.context)).toEqual(wanted);
    // The retry finds both stored: 200, ⛔ a second audit.
    fail = false;
    await h.confirm(req);
    expect(paidAudits(m).map((a) => a.context)).toEqual(wanted);
  });

  describe('the same UTR under a NEW `tr`', () => {
    it('own, from grace, paying past now ⇒ restored, COMMITTED, ⛔ second receipt', async () => {
      const m = await seed();
      const utr = nextUtr();
      await storeOnly(m, newTr(m), utr);
      const res = await confirm(m, newTr(m), utr);
      expect(res.status).toBe(200);
      expect((res.body['receipt'] as Json)['utr']).toBe(utr);
      expect(await stateOf(m)).toBe('active');
      expect(await receipts(m)).toEqual([utr]);
      expect(paidAudits(m)).toHaveLength(1);
      expect(paidAudits(m)[0]!.context).toMatchObject({ kind: 'renewal' });
    });

    it('own, still `pending-kyc` (the first Confirm answered `outstanding`) ⇒ a re-confirm, ⛔ "already used"', async () => {
      const m: M = { memberId: randomUUID(), pariwarId: randomUUID() };
      await withPariwarScope(t.pool, m.pariwarId, async (_tx, client) => {
        await memberDomain.projectMemberState(client, {
          memberId: ids.memberId(m.memberId),
          pariwarId: ids.pariwarId(m.pariwarId),
          eventType: 'member.signup_initiated',
          actorId: m.memberId,
          payload: { from_state: null, to_state: 'pending-kyc', trigger: 'signup', actor: 'member' },
        });
      });
      const utr = nextUtr();
      const first = await confirm(m, newTr(m), utr);
      expect([first.status, first.body['outstanding']]).toEqual([200, expect.arrayContaining(['kyc'])]);
      expect(await stateOf(m)).toBe('pending-kyc');
      expect((await confirm(m, newTr(m), utr)).status).toBe(200);
      expect(await receipts(m)).toEqual([utr]);
    });

    it('own, already active and paid ahead ⇒ 200, ⛔ event', async () => {
      const m = await seed({ state: 'active' });
      const utr = nextUtr();
      await storeOnly(m, newTr(m), utr);
      expect((await confirm(m, newTr(m), utr)).status).toBe(200);
      expect(await renewals(m)).toHaveLength(0);
    });

    it('own, still in lock-in ⇒ a re-confirm, not an error', async () => {
      const m = await seed({ state: 'lock-in', identityVerifiedAt: null });
      const utr = nextUtr();
      await storeOnly(m, newTr(m), utr);
      const res = await confirm(m, newTr(m), utr);
      expect([res.status, res.body['lockInEntered']]).toEqual([200, true]);
      expect(await receipts(m)).toEqual([utr]);
    });

    for (const state of ['active', 'lapsed-unpaid'] as const) {
      it(`own OLD payment typed again, ${state} past P ⇒ 409, ⛔ a success that bought nothing`, async () => {
        const joinedAt = yearAnd(200);
        const m = await seed({ state, joinedAt });
        const utr = nextUtr();
        await storeOnly(m, newTr(m), utr, joinedAt);
        const before = await events(m);
        const res = await confirm(m, newTr(m), utr);
        expect([res.status, res.code]).toEqual([409, 'vyawastha_shulk.utr_already_used']);
        expect(await events(m)).toEqual(before);
        expect(await receipts(m)).toEqual([utr]);
      });
    }

    it('ANOTHER member’s payment ⇒ 409, nothing written, ⛔ restored', async () => {
      const other = await seed({ state: 'active' });
      const m = await seed({ pariwarId: other.pariwarId });
      const utr = nextUtr();
      await storeOnly(other, newTr(other), utr);
      const res = await confirm(m, newTr(m), utr);
      expect([res.status, res.code]).toEqual([409, 'vyawastha_shulk.utr_already_used']);
      expect(await stateOf(m)).toBe('active-in-grace');
      expect(await receipts(m)).toEqual([]);
    });

    it('Story 7.24 (AC3) — a 16-character number is stored in one form: ANOTHER member who types it in other letters ⇒ 409; its owner ⇒ a re-confirm', async () => {
      const owner = await seed({ state: 'active' });
      const m = await seed({ pariwarId: owner.pariwarId });
      expect((await confirm(owner, newTr(owner), ' sbin526010123456')).status).toBe(200);
      expect(await receipts(owner)).toEqual(['SBIN526010123456']);
      const res = await confirm(m, newTr(m), 'SbIn526010123456');
      expect([res.status, res.code]).toEqual([409, 'vyawastha_shulk.utr_already_used']);
      expect(await receipts(m)).toEqual([]);
      expect((await confirm(owner, newTr(owner), 'SBIN526010123456')).status).toBe(200);
      expect(await receipts(owner)).toEqual(['SBIN526010123456']);
      for (const wrong of ['1234567890123456', '123456XXXXXX1234']) expect((await confirm(m, newTr(m), wrong)).status).toBe(400);
    });

    it('ANOTHER member’s `tr` is still 409 `receipt_not_found`, ⛔ restored', async () => {
      const other = await seed({ state: 'active' });
      const m = await seed({ pariwarId: other.pariwarId });
      const tr = newTr(other);
      await storeOnly(other, tr, nextUtr());
      const res = await confirm(m, tr, nextUtr());
      expect([res.status, res.code]).toEqual([409, 'vyawastha_shulk.receipt_not_found']);
      expect(await stateOf(m)).toBe('active-in-grace');
    });
  });

  describe('the receipt is never lost to the append', () => {
    const request = (m: M, body: Json) => {
      const error = vi.fn();
      const noop = (): void => undefined;
      return {
        error,
        req: {
          requestContext: { actorId: m.memberId, pariwarId: m.pariwarId, traceId: `trace-${randomUUID()}` },
          body,
          log: { warn: noop, info: noop, error, debug: noop, trace: noop, fatal: noop, child: () => ({}) },
        } as unknown as FastifyRequest,
      };
    };

    it('⭐ a REAL stream race (another writer takes the version between the read and the insert) ⇒ the second try lands', async () => {
      const m = await seed();
      const utr = nextUtr();
      const attempts: number[] = [];
      const other = await t.pool.connect();
      let committed: Promise<void> | undefined;
      const h = createVyawasthaShulkHandlers(t.deps, {
        beforeRestoreAppend: async (attempt: number, scopeTx: ScopeTx) => {
          attempts.push(attempt);
          if (attempt !== 1) return;
          const pid = (await scopeTx.client.query<{ pid: number }>('SELECT pg_backend_pid() AS pid')).rows[0]!.pid;
          // Uncommitted, so the handler reads the OLD head and its insert waits on this row; committed once it waits.
          await other.query('BEGIN');
          await other.query(
            `INSERT INTO events_log (stream_id, event_type, payload, event_version, actor_id, pariwar_id)
             SELECT $1, 'member.valid_through_reached', '{"from_state":"active","to_state":"active","trigger":"valid_through_reached","actor":"system"}'::jsonb,
                    max(event_version) + 1, NULL, $2 FROM events_log WHERE stream_id = $1`,
            [m.memberId, m.pariwarId],
          );
          committed = (async () => {
            for (let i = 0; i < 400; i += 1) {
              const w = await t.pool.query<{ waiting: boolean }>(`SELECT cardinality(pg_blocking_pids($1)) > 0 AS waiting`, [pid]);
              if (w.rows[0]!.waiting) break;
              await new Promise((r) => setTimeout(r, 10));
            }
            await other.query('COMMIT');
          })();
        },
      });
      try {
        const { req, error } = request(m, { tr: newTr(m), utr });
        await h.confirm(req);
        await committed;
        expect(error).not.toHaveBeenCalled();
      } finally {
        await other.query('ROLLBACK').catch(() => undefined);
        other.release();
      }
      expect(attempts).toEqual([1, 2]);
      expect(await stateOf(m)).toBe('active');
      expect(await renewals(m)).toHaveLength(1);
      expect(await receipts(m)).toEqual([utr]);
    });

    it('⭐ a stream race whose winner MOVED the member out of grace ⇒ ⛔ a second renewal event, ⛔ an error line; the receipt kept', async () => {
      const m = await seed();
      const utr = nextUtr();
      const attempts: number[] = [];
      const other = await t.pool.connect();
      let committed: Promise<void> | undefined;
      const h = createVyawasthaShulkHandlers(t.deps, {
        beforeRestoreAppend: async (attempt: number, scopeTx: ScopeTx) => {
          attempts.push(attempt);
          if (attempt !== 1) return;
          const pid = (await scopeTx.client.query<{ pid: number }>('SELECT pg_backend_pid() AS pid')).rows[0]!.pid;
          await other.query('BEGIN');
          await other.query(
            `INSERT INTO events_log (stream_id, event_type, payload, event_version, actor_id, pariwar_id)
             SELECT $1, 'member.fee_requirement_lifted', '{"from_state":"active-in-grace","to_state":"active","trigger":"fee_requirement_lifted","actor":"system"}'::jsonb,
                    max(event_version) + 1, NULL, $2 FROM events_log WHERE stream_id = $1`,
            [m.memberId, m.pariwarId],
          );
          committed = (async () => {
            for (let i = 0; i < 400; i += 1) {
              const w = await t.pool.query<{ waiting: boolean }>(`SELECT cardinality(pg_blocking_pids($1)) > 0 AS waiting`, [pid]);
              if (w.rows[0]!.waiting) break;
              await new Promise((r) => setTimeout(r, 10));
            }
            await other.query('COMMIT');
          })();
        },
      });
      try {
        const { req, error } = request(m, { tr: newTr(m), utr });
        await h.confirm(req);
        await committed;
        expect(error).not.toHaveBeenCalled();
      } finally {
        await other.query('ROLLBACK').catch(() => undefined);
        other.release();
      }
      expect(attempts).toEqual([1]);
      expect(await renewals(m)).toEqual([]);
      expect(await receipts(m)).toEqual([utr]);
      expect(paidAudits(m)).toHaveLength(1);
      expect(paidAudits(m)[0]!.context).not.toHaveProperty('kind');
    });

    for (const [name, make, tries] of [
      ['three stream races', (m: M) => new memberDomain.MemberStreamConcurrencyError(m.memberId, 9), 3],
      ['any other failure', () => new Error('insert failed for UTR 799999999999 (test)'), 1],
    ] as const) {
      it(`⭐ ${name} ⇒ 200, the receipt COMMITTED, the member unchanged, one error line naming only the member`, async () => {
        const m = await seed({ state: 'lapsed-unpaid' });
        const utr = nextUtr();
        let seen = 0;
        const h = createVyawasthaShulkHandlers(t.deps, {
          beforeRestoreAppend: async () => {
            seen += 1;
            throw make(m);
          },
        });
        const { req, error } = request(m, { tr: newTr(m), utr });
        const res = await h.confirm(req);
        expect(res.receipt.utr).toBe(utr);
        expect(seen).toBe(tries);
        expect(await receipts(m)).toEqual([utr]);
        expect(await stateOf(m)).toBe('lapsed-unpaid');
        expect(error).toHaveBeenCalledTimes(1);
        expect(error.mock.calls[0]![0]).toEqual({ memberId: m.memberId });
        expect(paidAudits(m)[0]!.context).not.toHaveProperty('kind');
      });
    }

    it('Task 4.3 — renew/confirm: a failing append surfaces ITS error (⛔ "savepoint does not exist") and keeps nothing', async () => {
      const m = await seed();
      const boom = new Error('the append failed (test)');
      const spy = vi.spyOn(memberDomain, 'projectMemberState').mockRejectedValueOnce(boom);
      try {
        const { req } = request(m, { tr: newTr(m), utr: nextUtr() });
        await expect(createVyawasthaShulkHandlers(t.deps).renewConfirm(req)).rejects.toBe(boom);
      } finally {
        spy.mockRestore();
      }
      expect(await receipts(m)).toEqual([]);
      expect(await stateOf(m)).toBe('active-in-grace');
    });
  });

  it('a member who joined by Submit and pays from grace is still judged `submitted` by the claim’s membership check', async () => {
    const m = await seed({ joining: 'submitted' });
    const act = async () => {
      const scopeTx = await openScopeTx(t.deps, m.pariwarId);
      try {
        return await claimDomain.readJoiningAct(scopeTx.tx, ids.pariwarId(m.pariwarId), ids.memberId(m.memberId));
      } finally {
        await closeScopeTx(scopeTx, false);
      }
    };
    const before = await act();
    expect(before).toMatchObject({ kind: 'submitted' });
    expect((await confirm(m, newTr(m), nextUtr())).status).toBe(200);
    expect(await stateOf(m)).toBe('active');
    expect(await act()).toEqual(before);
  });
});

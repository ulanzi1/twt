// Story 6.39d (Task 5; AC5; DL7 A, DL9) — staff enter the payment reference the family gives for a yearly fee, while a lapse holds the claim. Real routes, live DB.
//   · it stores ONE payment and ONE member event, or neither, and changes nothing about the claim;
//   · who may, by the claim's state; what is refused, and that each refusal wrote nothing;
//   · the member's intake key first, then the claim row; the number in ⛔ log line, ⛔ audit line, ⛔ claim event.

import { randomUUID } from 'node:crypto';
import { Writable } from 'node:stream';

import { claim, ids } from '@twt/domain';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { inScope, sendWhileHolding } from '../_death-report-fixture.js';
import { hasDatabase } from '../_setup.js';
import { type LapsedFeeWorld, type LapsedWorld, digits, lapsedFeeWorld } from './_lapsed-fee-world.js';
import { createNomineeFindingHarness, errCode, errOf, type Harness, type Json, type Staff } from './_nominee-finding-world.js';

const WITHIN = { joined: 500, grace: 134, lapse: 44 } as const;

describe.skipIf(!hasDatabase)('Story 6.39d — the payment reference from the family (live DB)', { timeout: 90000 }, () => {
  let h: Harness;
  let W: LapsedFeeWorld;
  const logs: string[] = [];
  beforeAll(async () => {
    h = await createNomineeFindingHarness({
      logStream: new Writable({
        write(chunk, _enc, cb) {
          logs.push(String(chunk));
          cb();
        },
      }),
    });
    W = lapsedFeeWorld(h);
  });
  afterAll(async () => {
    await W.cleanUp();
    await h.close();
  });

  /** A claim in the review window whose live check says lapsed, and its District Admin. */
  async function held(pariwarId?: string): Promise<{ w: LapsedWorld; da: Staff }> {
    const w = await W.world(pariwarId === undefined ? WITHIN : { ...WITHIN, pariwarId });
    const da = await h.staff(w, ['district_admin']);
    await W.recordCheck(da, w);
    return { w, da };
  }
  /** Everything an entry could have written, and everything it must not touch. */
  const snapshot = async (w: LapsedWorld) => ({
    payments: (await W.paymentsOf(w)).length,
    memberEvents: (await h.td.pool.query<{ n: number }>('SELECT count(*)::int AS n FROM events_log WHERE stream_id = $1', [w.memberId])).rows[0]!.n,
    claimEvents: (await h.td.pool.query<{ n: number }>('SELECT count(*)::int AS n FROM events_log WHERE stream_id = $1', [w.claimCaseId])).rows[0]!.n,
    check: await W.liveCheckId(w),
    state: await h.stateOf(w),
  });
  const refused = async (a: Staff, w: LapsedWorld, reference: string, status: number, code: string, over: Json = {}) => {
    const was = await snapshot(w);
    const res = await W.enter(a, w, reference, over);
    expect([res.statusCode, errCode(res)], res.body).toEqual([status, code]);
    expect(await snapshot(w)).toEqual(was);
    return res;
  };

  it('⭐ AC5 — one payment row and one ordinary member event; the claim, its check, its gate answer and its events do not move; the audit has the last four only', async () => {
    const { w, da } = await held();
    const was = await snapshot(w);
    const reference = digits();
    const requestId = randomUUID();
    const res = await W.enter(da, w, reference, { request_id: requestId });
    expect(res.statusCode, res.body).toBe(201);
    expect(res.json()).toMatchObject({ new_entry: true, next: 'bank_check' });
    expect(await snapshot(w)).toEqual({ ...was, payments: was.payments + 1, memberEvents: was.memberEvents + 1 });
    expect(await W.gateReason(da, w)).toBe('lapsed_before_death');
    const stored = (await W.paymentsOf(w)).at(-1)!;
    expect(stored).toMatchObject({ tr: `claim-renewal-${requestId}`, utr: reference, payment_method: 'entered_by_staff' });
    expect(Date.now() - new Date(stored.paid_at).getTime()).toBeLessThan(60_000); // dated the moment it was entered
    expect((await W.paidEvents(w)).at(-1)).toEqual({
      actor_id: da.userId,
      payload: { from_state: 'lapsed-unpaid', to_state: 'active', trigger: 'vyawastha_shulk_paid', actor: 'trustee', utr: reference, amount_inr: 110, kind: 'renewal' },
    });
    const audits = h.audits('admin_claim.renewal_reference_entered', w);
    expect(audits.map((a) => a.context)).toEqual([{ claim_case_id: w.claimCaseId, reference_last4: reference.slice(-4), fee_receipt_id: stored.receipt_id, new_entry: true }]);
    expect(JSON.stringify(h.td.auditSink.events)).not.toContain(reference);
    expect(logs.join('')).not.toContain(reference);
  });

  it('⭐ the same request again answers with the first result; the same request id with another number, or on another member\'s claim, is `id_conflict`, ⛔ "saved"', async () => {
    const { w, da } = await held();
    const reference = 'SBINR52026120112345678';
    const request_id = randomUUID();
    expect((await W.enter(da, w, reference, { request_id })).statusCode).toBe(201);
    const was = await snapshot(w);
    for (const typed of [reference, reference.toLowerCase()]) {
      const again = await W.enter(da, w, typed, { request_id: request_id.toUpperCase() });
      expect([again.statusCode, (again.json() as Json).new_entry], again.body).toEqual([200, false]);
    }
    expect(await snapshot(w)).toEqual(was);
    await refused(da, w, digits(), 409, 'renewal_reference.id_conflict', { request_id });
    // Another member of the SAME Pariwar, held the same way.
    const other = await held(w.pariwarId);
    await refused(other.da, other.w, reference, 409, 'renewal_reference.id_conflict', { request_id });
    // Another Pariwar: its own rows show no such request, so the table's one-id-once rule answers.
    const abroad = await held();
    await refused(abroad.da, abroad.w, reference, 409, 'renewal_reference.id_conflict', { request_id });
    expect(h.audits('admin_claim.renewal_reference_rejected', w).map((a) => a.context)).toMatchObject([{ reason: 'id_conflict' }]);
  });

  it('⭐ this member\'s OWN number: entered after the lapse ⇒ saved, without a second row; before it ⇒ `already_counted` with its day; an old row in small letters is the same number', async () => {
    const { w, da } = await held();
    const was = await snapshot(w);
    await W.payment(w, 'abcd12345678efgh', new Date()); // as rows before Story 7.24 may be stored
    const res = await W.enter(da, w, 'ABCD12345678EFGH');
    expect([res.statusCode, (res.json() as Json).new_entry], res.body).toEqual([200, false]);
    expect(await snapshot(w)).toEqual({ ...was, payments: was.payments + 1 }); // the row this test wrote, and nothing else
    const joining = (await W.paymentsOf(w))[0]!;
    const counted = await refused(da, w, joining.utr, 409, 'renewal_reference.already_counted');
    expect(errOf(counted).details).toEqual({ entered_on: W.before(WITHIN.joined) });
    expect(errOf(counted).message).not.toMatch(/\d{4}-\d{2}-\d{2}/); // the day is in `details` only
    await W.payment(w, 'zzzz12345678efgh', W.at(W.before(60)));
    expect(errOf(await refused(da, w, 'ZZZZ12345678EFGH', 409, 'renewal_reference.already_counted')).details).toEqual({ entered_on: W.before(60) });
  });

  it("another member's number ⇒ `used_by_another_member`, ⛔ whose", async () => {
    const { w, da } = await held();
    const reference = digits();
    const { memberId } = await h.world(1).then((x) => ({ memberId: x.memberId }));
    await W.payment({ memberId, pariwarId: w.pariwarId }, reference, new Date());
    const res = await refused(da, w, reference, 409, 'renewal_reference.used_by_another_member');
    expect(errOf(res).message).toBe('This payment reference is already on record for another member. Check it with the family.');
    expect(res.body).not.toContain(memberId);
  });

  it('⭐ a failing event leaves NO payment row, and the 500 and its log line hold ⛔ the number', async () => {
    const { w, da } = await held();
    const was = await snapshot(w);
    const reference = digits();
    const config = h.deps.config as { vyawasthaShulkAmountInr: number };
    const amount = config.vyawasthaShulkAmountInr;
    config.vyawasthaShulkAmountInr = 0; // the event's schema wants a positive amount: the append fails AFTER the payment row was inserted
    logs.length = 0;
    try {
      const res = await W.enter(da, w, reference);
      expect(res.statusCode, res.body).toBe(500);
      expect(res.body).not.toContain(reference);
    } finally {
      config.vyawasthaShulkAmountInr = amount;
    }
    expect(await snapshot(w)).toEqual(was);
    expect(logs.join('')).toContain('RenewalReferenceWriteError'); // the control: the failure WAS logged, and this is the log it went to
    expect(logs.join('')).not.toContain(reference);
    expect((await W.enter(da, w, reference)).statusCode).toBe(201); // and the same form works afterwards
  });

  it("a DATABASE error of the insert is re-thrown without its parameters (Drizzle's own message would carry the number)", async () => {
    const { w, da } = await held();
    const reference = digits();
    const config = h.deps.config as { vyawasthaShulkAmountInr: number };
    const amount = config.vyawasthaShulkAmountInr;
    config.vyawasthaShulkAmountInr = 9e15; // out of range for the column: the INSERT itself fails
    logs.length = 0;
    try {
      expect((await W.enter(da, w, reference)).statusCode).toBe(500);
    } finally {
      config.vyawasthaShulkAmountInr = amount;
    }
    expect(logs.join('')).toMatch(/RenewalReferenceWriteError.*22003/s);
    expect(logs.join('')).not.toContain(reference);
  });

  it('⭐ DL9 — in the review window: the District Admin and a trustee may; the finance officer, a verifier, a Pariwar Admin, the helpline and another Pariwar may not', async () => {
    const { w, da } = await held();
    for (const role of ['finance_officer', 'verifier', 'pariwar_admin', 'helpline_operator'] as const) {
      await refused(await h.staff(w, [role]), w, digits(), 403, 'authz.forbidden');
    }
    await refused(await h.staff(w, ['district_admin'], 'D-elsewhere'), w, digits(), 403, 'authz.forbidden');
    const elsewhere = await h.world(1);
    const stranger = await h.staff(elsewhere, ['trustee_panel']);
    await refused(stranger, w, digits(), 404, 'pariwar.not_found');
    const body = await W.enterBody(w, digits());
    const entries = (await W.paymentsOf(w)).length;
    const byTheirOwnPath = await h.post(stranger, `/api/v1/p/${elsewhere.pariwarId}/admin/claims/${w.claimCaseId}/renewal-reference`, body);
    expect([byTheirOwnPath.statusCode, errCode(byTheirOwnPath)], byTheirOwnPath.body).toEqual([403, 'authz.forbidden']); // no claim there ⇒ no district ⇒ denied
    expect((await W.paymentsOf(w)).length).toBe(entries);
    expect((await W.enter(await h.staff(w, ['trustee_panel']), w, digits())).statusCode).toBe(201);
    expect((await W.enter(da, w, digits())).statusCode).toBe(201);
  });

  it('⭐ DL9 — while the appeal waits: ⛔ a District Admin, ⛔ a trustee who had a part, ⛔ before the appeal flow is live; refused and not appealed ⇒ `not_held`; sent back ⇒ the District Admin again', async () => {
    const { w, da } = await held();
    const op = await h.staff(w, ['helpline_operator']);
    const trustee = await h.staff(w, ['trustee_panel']);
    const both = await h.staff(w, ['district_admin', 'trustee_panel']);
    // `both` records the live membership check, so they had a part.
    await W.recordCheck(both, w);
    expect((await W.deny(da, w)).statusCode).toBe(201);
    await refused(da, w, digits(), 409, 'renewal_reference.not_held'); // denied: nobody
    await refused(trustee, w, digits(), 409, 'renewal_reference.not_held');
    expect((await W.appeal(op, w)).statusCode).toBe(201);
    await refused(trustee, w, digits(), 503, 'renewal_reference.appeal_not_live');
    expect(await W.openCase(trustee, w)).toMatchObject({ appeal_flow_live: false, can_enter_renewal_reference: false });
    await W.clearLegalReview(w);
    await refused(da, w, digits(), 403, 'renewal_reference.not_trustee');
    await refused(both, w, digits(), 403, 'renewal_reference.had_a_part');
    expect(await W.openCase(both, w)).toMatchObject({ viewer_had_a_part: true, can_enter_renewal_reference: false });
    expect((await W.openCase(trustee, w)).can_enter_renewal_reference).toBe(true);
    expect((await W.enter(trustee, w, digits())).json()).toMatchObject({ next: 'send_back' });
    await W.decide(trustee, w, 'check_again');
    expect((await W.enter(da, w, digits())).json()).toMatchObject({ next: 'bank_check' });
  });

  it('held on a LAPSE, by the check the page showed: no check, a check that says not lapsed, an allowed exception, a changed check', async () => {
    // The harness's own passing check says not lapsed.
    const w = await W.world(WITHIN);
    const { da, op, trustee } = await W.people(w);
    await refused(da, w, digits(), 409, 'renewal_reference.not_held');
    const free = await W.world({ joined: 500, grace: 300, lapse: 210, free: true }); // ⛔ any check
    await refused(await h.staff(free, ['district_admin']), free, digits(), 409, 'renewal_reference.not_held');
    await W.recordCheck(da, w);
    await refused(da, w, digits(), 409, 'renewal_reference.check_changed', { expected_live_check_id: randomUUID() });
    expect((await W.deny(da, w)).statusCode).toBe(201);
    expect((await W.appeal(op, w)).statusCode).toBe(201);
    await W.clearLegalReview(w);
    await W.decide(trustee, w, 'allowed');
    const res = await refused(da, w, digits(), 409, 'renewal_reference.not_held');
    expect(errOf(res).message).toBe('This claim is no longer held on a lapse. Reload the page.');
  });

  it('a number that is no payment number is a 400 that does not quote it', async () => {
    const { w, da } = await held();
    const res = await W.enter(da, w, '98765432109');
    expect(res.statusCode, res.body).toBe(400);
    expect(res.body).not.toContain('98765432109');
  });

  it('⭐ the locks: the member\'s intake key FIRST — as the app\'s own payment, the nightly run and a claim intake take it — and only then the claim row', async () => {
    const { w, da } = await held();
    const reference = digits();
    const body = await W.enterBody(w, reference);
    const race = await sendWhileHolding(
      h.td,
      claim.intakeAdvisoryLockKey(w.pariwarId, w.memberId),
      () => h.post(da, W.enterUrl(w), body),
      async () => {
        // While it waits for the key it holds nothing else: a check, a review or an approval of this claim is not blocked behind it.
        await h.td.pool.query('SELECT 1 FROM claims WHERE claim_case_id = $1 FOR UPDATE NOWAIT', [w.claimCaseId]);
      },
    );
    expect(race.waited, race.answeredWithoutWaiting).toBe(true);
    expect(race.response.statusCode, race.response.body).toBe(201);
    // Two presses at once of a number NOT yet stored: one stores it, the other answers with that result.
    const fresh = digits();
    const pressed = await W.enterBody(w, fresh);
    const two = await Promise.all([h.post(da, W.enterUrl(w), pressed), h.post(da, W.enterUrl(w), pressed)]);
    expect(two.map((r) => r.statusCode).sort()).toEqual([200, 201]);
    expect((await W.paymentsOf(w)).filter((p) => p.utr === fresh)).toHaveLength(1);
  });

  it('⭐ a race on the member\'s stream (a writer that does not take the key): the append loses, the whole try is undone, and the next one stores ONE payment and ONE event', async () => {
    const { w, da } = await held();
    const was = await snapshot(w);
    const reference = digits();
    const tries: number[] = [];
    let other: Promise<void> = Promise.resolve();
    /** On the first try, another connection holds the next version UNCOMMITTED; it commits once our append is seen waiting for it. */
    const beforeAppend = async (attempt: number) => {
      tries.push(attempt);
      if (attempt !== 1) return;
      const c = await h.td.pool.connect();
      await c.query('BEGIN');
      await c.query(
        `INSERT INTO events_log (stream_id, event_type, payload, event_version, pariwar_id)
         SELECT $1, 'member.address_updated', '{}'::jsonb, max(event_version) + 1, $2 FROM events_log WHERE stream_id = $1`,
        [w.memberId, w.pariwarId],
      );
      const { pid } = (await c.query<{ pid: number }>('SELECT pg_backend_pid() AS pid')).rows[0]!;
      other = (async () => {
        try {
          for (const end = Date.now() + 5_000; Date.now() < end; ) {
            const { rowCount } = await h.td.pool.query('SELECT 1 FROM pg_stat_activity WHERE $1 = ANY(pg_blocking_pids(pid))', [pid]);
            if ((rowCount ?? 0) > 0) break;
            await new Promise((resolve) => setTimeout(resolve, 20));
          }
          await c.query('COMMIT');
        } finally {
          c.release();
        }
      })();
    };
    const done = await inScope(h.td, w.pariwarId, async (s) =>
      claim.enterRenewalReference(s.client, {
        claimCaseId: ids.claimId(w.claimCaseId), pariwarId: ids.pariwarId(w.pariwarId), requestId: randomUUID(), paymentReference: reference,
        expectedLiveCheckId: (await W.liveCheckId(w))!, amountInr: 110, appealFlowLive: true, actorId: da.userId, now: new Date(), beforeAppend,
      }),
    );
    await other;
    expect(tries).toEqual([1, 2]);
    expect(done.newEntry).toBe(true);
    expect(await snapshot(w)).toMatchObject({ payments: was.payments + 1, memberEvents: was.memberEvents + 2 }); // ours, and the other writer's
    expect((await W.paidEvents(w)).filter((e) => e.payload.utr === reference)).toHaveLength(1);
  });
});

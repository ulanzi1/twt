// Story 6.41 — the helpline's code over HTTP (live DB): the reason after a refusal (AC1 to AC5, AC9 to AC11) and the check before a family files (AC6, AC7).
// Real refusals through the real writers; the nominee's number is a REAL envelope, so a leak can be seen. Off production the delivery only captures the code.

import { randomUUID } from 'node:crypto';
import { Writable } from 'node:stream';

import { claim, cycleCalendar, ids, nominee } from '@twt/domain';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

// Something that happens BETWEEN the first look at who the person is and the minting: the decrypt sits there.
const between = vi.hoisted(() => ({ run: null as null | (() => Promise<void>) }));
vi.mock('@twt/domain', async (importActual) => {
  const actual = await importActual<typeof import('@twt/domain')>();
  const resolveCorrectionMobile: typeof actual.claim.resolveCorrectionMobile = async (...args) => {
    const out = await actual.claim.resolveCorrectionMobile(...args);
    const run = between.run;
    between.run = null;
    if (run) await run();
    return out;
  };
  return { ...actual, claim: { ...actual.claim, resolveCorrectionMobile } };
});

import { HELPLINE_CODE_TTL_MS } from '../../../src/modules/claims/helpline-caller-code.js';
import { StepUpDeliveryError } from '../../../src/modules/auth/shared/step-up-delivery.js';
import { hashOtp, hmacOtpAuditCorrelation } from '../../../src/modules/auth/shared/otp.js';
import { signAccessToken } from '../../../src/modules/auth/member/tokens.js';
import { encryptClaimContactField } from '../../../src/modules/claims/claim-contact-crypto.js';
import { encryptNomineeField } from '../../../src/modules/nominee/nominee-crypto.js';
import { forceClaimState, inScope } from '../_death-report-fixture.js';
import { hasDatabase } from '../_setup.js';
import { lapsedFeeWorld, type LapsedFeeWorld } from './_lapsed-fee-world.js';
import { MOBILES, createNomineeFindingHarness, errCode, type Harness, type Json, type Staff, type World } from './_nominee-finding-world.js';

const CORRECTED = '+919876503333';
const LAPSED = { joined: 740, grace: 100, lapse: 10 } as const;

describe.skipIf(!hasDatabase)('Story 6.41 — the helpline code (live DB)', { timeout: 60_000 }, () => {
  let h: Harness;
  let l: LapsedFeeWorld;
  const log: string[] = [];
  let realClock: () => Date;
  let realDeliver: Harness['td']['stepUpDelivery']['deliver'];

  beforeAll(async () => {
    h = await createNomineeFindingHarness({ logStream: new Writable({ write: (chunk, _e, done) => { log.push(String(chunk)); done(); } }) });
    l = lapsedFeeWorld(h);
    realClock = h.deps.clock;
    realDeliver = h.td.stepUpDelivery.deliver;
  });
  afterEach(async () => {
    (h.deps as { clock: () => Date }).clock = realClock;
    h.td.stepUpDelivery.deliver = realDeliver;
    between.run = null;
    await giveBack();
  });
  afterAll(async () => {
    await l.cleanUp();
    await h.close();
  });

  const sent = () => h.td.stepUpDelivery.deliveries;
  const reasonUrl = (w: World, act: 'code' | 'verify', cid = w.claimCaseId) => `/api/v1/p/${w.pariwarId}/admin/claims/${cid}/refusal-reason/${act}`;
  const send = (op: Staff, w: World, locale: 'hi' | 'en' = 'hi') => h.post(op, reasonUrl(w, 'code'), { locale });
  const verify = (op: Staff, w: World, code: string) => h.post(op, reasonUrl(w, 'verify'), { code });
  const prefileUrl = (w: World, act: '' | '/code' | '/verify' = '') => `/api/v1/p/${w.pariwarId}/admin/members/${w.memberId}/prefile-check${act}`;
  const list = async (op: Staff, w: World) => (await h.get(op, `/api/v1/p/${w.pariwarId}/admin/members/${w.memberId}/appeals`)).json() as { claims: Json[] };
  const wrong = (code: string) => (code === '000000' ? '000001' : '000000');
  /** The limits count in fixed windows: hold the clock still, so a leg cannot straddle two. `afterEach` puts the real one back. */
  const stillClock = () => {
    const now = new Date();
    (h.deps as { clock: () => Date }).clock = () => now;
  };
  /**
   * Clear this file's throttle rows, and give what they counted back to the `__global__` counter. That is ONE row for every spec file on the database (1000 a
   * window): this file's sends and tries, on top of the others', took a whole-suite run over it — 429 in files that never heard of the helpline (2026-12-30,
   * 1081 in one window). A later window only this file opened (a leg that moves the clock forward) goes, so no other file's give-back lands in it.
   */
  const giveBack = async () => {
    await h.td.pool.query(
      `WITH mine AS (DELETE FROM otp_rate_buckets WHERE phone_key LIKE 'helpline-code%' RETURNING bucket_epoch, count),
            spent AS (SELECT bucket_epoch, sum(count)::int AS n FROM mine GROUP BY bucket_epoch)
       UPDATE otp_rate_buckets g SET count = g.count - spent.n FROM spent WHERE g.phone_key = '__global__' AND g.bucket_epoch = spent.bucket_epoch`,
    );
    await h.td.pool.query(`DELETE FROM otp_rate_buckets WHERE phone_key = '__global__' AND count <= 0 AND bucket_epoch > $1`, [Math.floor(Date.now() / h.deps.config.otpPerPhoneWindowMs)]);
  };
  const elevations = async (w: World) => (await h.td.pool.query('SELECT 1 FROM member_step_up_elevations WHERE member_id = $1', [w.memberId])).rowCount;
  const audits = (type: string, subject: string) => h.td.auditSink.ofType(`helpline_claim.${type}`).filter((e) => e.resourceLocator === subject);
  async function ok<T = Json>(res: Promise<{ statusCode: number; body: string; json(): unknown }>): Promise<T> {
    const r = await res;
    expect(r.statusCode, r.body).toBe(200);
    return r.json() as T;
  }

  /** A claim refused by the District Admin for `reason`, through the real check and decision. */
  async function refused(reason: 'lapse' | 'fee' | 'wait' | 'other' = 'lapse') {
    const w = await l.world(reason === 'fee' ? { joined: -1, grace: -1, lapse: -2 } : reason === 'wait' ? { joined: 10, grace: 5, lapse: 2 } : LAPSED);
    const da = await h.staff(w, ['district_admin']);
    const op = await h.staff(w, ['helpline_operator']);
    await l.recordCheck(da, w);
    const code = { lapse: 'lapsed_before_death', fee: 'fee_paid_after_death', wait: 'died_within_joining_wait', other: 'concealment_flag_uphold' }[reason];
    const res = await l.deny(da, w, code);
    expect(res.statusCode, res.body).toBe(201);
    return { w, da, op };
  }
  /** Correct the rank-1 entry: the same person, another version and number. */
  async function correctEntry(w: World, mobile = CORRECTED): Promise<void> {
    await h.td.pool.query(
      `INSERT INTO member_nominee_versions (member_id, pariwar_id, rank, version_no, declaration_id, kind, source, name_ciphertext, relationship, mobile_ciphertext, split_pct, recorded_at, effective_at, corrects_version_id)
       SELECT member_id, pariwar_id, rank, version_no + 1, gen_random_uuid(), kind, 'correction', name_ciphertext, relationship, $2, split_pct, now(), effective_at, version_id
         FROM member_nominee_versions WHERE version_id = $1`,
      [w.versions[0], await encryptNomineeField(mobile, w.pariwarId, h.deps.encryption)],
    );
  }

  describe('AC1 to AC3 — the reason after the claimant’s code', () => {
    it.each([
      ['lapse', 'membership_had_lapsed_within_90'],
      ['fee', 'not_a_member_when_died'],
      ['wait', 'not_through_joining_wait'],
      ['other', null],
    ] as const)('%s ⇒ a code to the claimant’s own number, then %s', async (reason, told) => {
      const { w, op } = await refused(reason);
      const n = sent().length;
      expect(await ok(send(op, w))).toEqual({ sent: true, mobile_masked: expect.stringMatching(/1111$/) });
      expect(sent().length).toBe(n + 1);
      expect(sent().at(-1)).toMatchObject({ intent: 'login', template: 'helpline_hi', resolvedMobile: MOBILES[0], actionContext: 'helpline_reason' });
      expect(await ok(verify(op, w, sent().at(-1)!.code))).toEqual({ verified: true, refusal_reason: told, claim_state: 'denied' });
      expect(await elevations(w)).toBe(0);
    });

    it('⭐ before the code a membership refusal and any other look the same: the list and the send differ only in ids and dates', async () => {
      const seen = [];
      for (const reason of ['lapse', 'other'] as const) {
        const { w, op } = await refused(reason);
        const [row] = (await list(op, w)).claims;
        seen.push({ row: { ...row, claim_case_id: 'any', created_at: 'any' }, send: await ok(send(op, w)), refused: await ok(verify(op, w, wrong(sent().at(-1)!.code))) });
      }
      expect(seen[0]).toEqual(seen[1]);
      expect(seen[0]!.refused).toEqual({ verified: false });
      expect(JSON.stringify(seen)).not.toMatch(/lapse|member_when|joining|reason/);
    });

    it('refused by the special panel (R9) ⇒ a code like any other, and ⛔ reason told', async () => {
      const w = await l.world(LAPSED);
      const op = await h.staff(w, ['helpline_operator']);
      await inScope(h.td, w.pariwarId, (s) =>
        claim.projectClaimState(s.client, {
          claimCaseId: ids.claimId(w.claimCaseId), pariwarId: ids.pariwarId(w.pariwarId), deceasedMemberId: ids.memberId(w.memberId), intakeChannels: ['helpline'], claimantActorId: null,
          eventType: 'claim.r9_outcome', payload: { from_state: 'verification_in_progress', to_state: 'denied', trigger: 'seed', actor: 'trustee', outcome: 'denied', clause_id: 'niy.special-death.r9', clause_version_id: randomUUID(), voting_requirement: 'majority', approve_count: 0, deny_count: 2 } as never, actorId: null,
        }),
      );
      await ok(send(op, w));
      expect(await ok(verify(op, w, sent().at(-1)!.code))).toEqual({ verified: true, refusal_reason: null, claim_state: 'denied' });
    });

    it('the operator picks the language', async () => {
      const { w, op } = await refused();
      await ok(send(op, w, 'en'));
      expect(sent().at(-1)).toMatchObject({ template: 'helpline_en' });
    });

    it('a wrong code; a used one; one replaced by a second send', async () => {
      const { w, op } = await refused();
      await ok(send(op, w));
      const first = sent().at(-1)!.code;
      expect(await ok(verify(op, w, wrong(first)))).toEqual({ verified: false });
      await ok(send(op, w));
      const second = sent().at(-1)!.code;
      if (first !== second) expect(await ok(verify(op, w, first))).toEqual({ verified: false });
      expect(await ok(verify(op, w, second))).toMatchObject({ verified: true });
      expect(await ok(verify(op, w, second))).toEqual({ verified: false });
    });

    it('five wrong tries end the code', async () => {
      const { w, op } = await refused();
      await ok(send(op, w));
      const code = sent().at(-1)!.code;
      for (let i = 0; i < 5; i += 1) expect(await ok(verify(op, w, wrong(code)))).toEqual({ verified: false });
      await giveBack(); // the throttle would answer 429 first: it is the code itself that is asked here
      expect(await ok(verify(op, w, code))).toEqual({ verified: false });
    });

    it('DL4 — good just before five minutes, ⛔ after', async () => {
      expect(HELPLINE_CODE_TTL_MS).toBe(300_000);
      const { w, op } = await refused();
      for (const [later, verified] of [[299_000, true], [301_000, false]] as const) {
        const start = new Date();
        (h.deps as { clock: () => Date }).clock = () => start;
        await ok(send(op, w));
        (h.deps as { clock: () => Date }).clock = () => new Date(start.getTime() + later);
        expect((await ok(verify(op, w, sent().at(-1)!.code))).verified, `${later} ms`).toBe(verified);
      }
    });

    it('DL2 — the agreement to be contacted is ⛔ asked: withdrawn ⇒ the code still goes', async () => {
      const { w, op } = await refused();
      await h.td.pool.query(`UPDATE consent_records SET revoked_at = now() WHERE consent_artifact_ref = $1 AND consent_type = 'claim_contact_agreement'`, [w.claimCaseId]);
      expect(await ok(send(op, w))).toMatchObject({ sent: true });
    });

    it('⛔ contact record, and an unsendable number ⇒ `sent: false`, ⛔ text, the SAME answer', async () => {
      const a = await refused();
      await h.td.pool.query('DELETE FROM claim_contacts WHERE claim_case_id = $1', [a.w.claimCaseId]);
      const b = await refused();
      await correctEntry(b.w, '+14155550100');
      const n = sent().length;
      for (const { w, op } of [a, b]) {
        expect(await ok(send(op, w))).toEqual({ sent: false, mobile_masked: null });
        expect(audits('caller_code_not_sent', `claim:${w.claimCaseId}`)).toHaveLength(1);
      }
      expect(sent().length).toBe(n);
    });
  });

  describe('⭐ DL3 — a code is good for ONE person', () => {
    it('their entry is corrected after the send ⇒ ⛔ the reason; a new code goes to the corrected number and works', async () => {
      const { w, op } = await refused();
      await ok(send(op, w));
      const code = sent().at(-1)!.code;
      await correctEntry(w);
      expect(await ok(verify(op, w, code))).toEqual({ verified: false });
      await ok(send(op, w));
      expect(sent().at(-1)).toMatchObject({ resolvedMobile: CORRECTED });
      expect(await ok(verify(op, w, sent().at(-1)!.code))).toMatchObject({ verified: true });
    });

    it('⭐ the entry changes BETWEEN the first look and the minting ⇒ ⛔ code, ⛔ text (the second look, under the hold)', async () => {
      const { w, op } = await refused();
      const n = sent().length;
      between.run = () => correctEntry(w);
      expect(await ok(send(op, w))).toEqual({ sent: false, mobile_masked: null });
      expect(sent().length).toBe(n);
    });

    it('a claimant who is ⛔ a nominee: the number on the request; another claimant on the record ⇒ the code is dead', async () => {
      const { w, op } = await refused();
      const own = await encryptClaimContactField('+919876504444', w.pariwarId, h.deps.encryption);
      await h.td.pool.query(
        `UPDATE claim_contacts SET claimant_nominee_version_id = NULL, claimant_name_ciphertext = 'enc:v1:n', claimant_address_ciphertext = 'enc:v1:a', claimant_mobile_ciphertext = $2
          WHERE claim_case_id = $1`,
        [w.claimCaseId, own],
      );
      await ok(send(op, w));
      expect(sent().at(-1)).toMatchObject({ resolvedMobile: '+919876504444' });
      const code = sent().at(-1)!.code;
      await h.td.pool.query('UPDATE claim_contacts SET claimant_generation = claimant_generation + 1 WHERE claim_case_id = $1', [w.claimCaseId]);
      expect(await ok(verify(op, w, code))).toEqual({ verified: false });
    });

    it('⭐ PQ1 A — found to have taken part (on another request for the death): the code sent before is dead, and ⛔ new one goes out', async () => {
      const w = await h.world(2);
      const people = { op: await h.staff(w, ['helpline_operator']), da: await h.staff(w, ['district_admin']), trustee: await h.staff(w, ['trustee_panel']) };
      expect((await l.deny(people.da, w, 'concealment_flag_uphold')).statusCode).toBe(201);
      await ok(send(people.op, w));
      const code = sent().at(-1)!.code;
      const other: World = { ...w, claimCaseId: await h.anotherClaim(w) };
      await h.foundAndUpheld(other, people, 1);
      const n = sent().length;
      expect(await ok(verify(people.op, w, code))).toEqual({ verified: false });
      expect(await ok(send(people.op, w))).toEqual({ sent: false, mobile_masked: null });
      expect(sent().length).toBe(n);
    });

    it('a code for one claim opens ⛔ another claim of the same death', async () => {
      const { w, da, op } = await refused();
      const second: World = { ...w, claimCaseId: await h.anotherClaim(w, { deathDate: l.DEATH }) };
      expect((await l.deny(da, second, 'concealment_flag_uphold')).statusCode).toBe(201);
      await ok(send(op, w));
      const code = sent().at(-1)!.code;
      expect(await ok(verify(op, second, code))).toEqual({ verified: false });
      expect(await ok(verify(op, w, code))).toMatchObject({ verified: true });
    });
  });

  describe('AC4, AC5 — which claims, and during a review', () => {
    it('⭐ under appeal: the reason after a code, and the app shows it too; a won review ⇒ ⛔ any more', async () => {
      const { w, op } = await refused();
      expect((await l.appeal(op, w)).statusCode).toBe(201);
      expect(await l.family(w)).toMatchObject({ appeal_status: 'open', current_stage: '1', refusal_reason: 'membership_had_lapsed_within_90' });
      await ok(send(op, w));
      expect(await ok(verify(op, w, sent().at(-1)!.code))).toEqual({ verified: true, refusal_reason: 'membership_had_lapsed_within_90', claim_state: 'appeal_stage_1' });
      await l.clearLegalReview(w);
      await l.decide(await h.staff(w, ['trustee_panel']), w, 'allowed');
      expect(await l.family(w)).toMatchObject({ appeal_status: 'reversed', refusal_reason: null });
      expect(errCode(await send(op, w))).toBe('helpline_code.nothing_to_tell');
    });

    it('under appeal, a refusal with ⛔ told reason: the app shows none', async () => {
      const { w, op } = await refused('other');
      expect((await l.appeal(op, w)).statusCode).toBe(201);
      expect(await l.family(w)).toMatchObject({ appeal_status: 'open', refusal_reason: null });
    });

    it('409 for a claim still being checked, for a refusal on suspicion (⛔ under appeal either), and after a final no', async () => {
      const checking = await l.world(LAPSED);
      const op = await h.staff(checking, ['helpline_operator']);
      const nothing = async (o: Staff, w: World) => {
        const n = sent().length;
        for (const res of [await send(o, w), await verify(o, w, '123456')]) {
          expect(res.statusCode, res.body).toBe(409);
          expect(errCode(res)).toBe('helpline_code.nothing_to_tell');
        }
        expect(sent().length).toBe(n);
        await giveBack();
      };
      await nothing(op, checking);

      const suspicion = await refused('other');
      // The live decision is on suspicion: the list then carries a date, and the reason is ⛔ told.
      await h.td.pool.query(`UPDATE claim_verifier_decisions SET reason_code = 'post_death_nominee_change' WHERE claim_case_id = $1 AND superseded_at IS NULL`, [suspicion.w.claimCaseId]);
      expect((await list(suspicion.op, suspicion.w)).claims[0]).toMatchObject({ eligibility: 'can_appeal', appeal_until: expect.any(String) });
      await nothing(suspicion.op, suspicion.w);
      expect((await l.appeal(suspicion.op, suspicion.w)).statusCode).toBe(201);
      expect((await list(suspicion.op, suspicion.w)).claims[0]).toMatchObject({ eligibility: 'under_appeal' });
      await nothing(suspicion.op, suspicion.w);

      const final = await refused();
      expect((await l.appeal(final.op, final.w)).statusCode).toBe(201);
      await l.clearLegalReview(final.w);
      await l.decide(await h.staff(final.w, ['trustee_panel']), final.w, 'refused');
      expect((await list(final.op, final.w)).claims[0]).toMatchObject({ eligibility: 'already_appealed' });
      await nothing(final.op, final.w);
    });
  });

  describe('⭐ AC9 — the code opens nothing else', () => {
    const member = (w: World, url: string, payload: Json) =>
      h.app.inject({
        method: 'POST', url: `/api/v1/member/claims/${url}`, payload,
        headers: { origin: 'http://localhost:3001', authorization: `Bearer ${signAccessToken(h.app, { memberId: w.memberId, pariwarId: w.pariwarId, deviceId: 'test-device' }, 900_000)}` },
      });

    it('⛔ in the app, and the app’s code ⛔ here; both stay good where they belong', async () => {
      const { w, op } = await refused();
      await ok(send(op, w));
      const ours = sent().at(-1)!.code;
      expect((await member(w, 'handover-otp/verify', { code: ours })).json()).toEqual({ verified: false });
      expect(await elevations(w)).toBe(0);
      expect((await member(w, 'handover-otp', {})).statusCode).toBe(200);
      const apps = sent().at(-1)!.code;
      expect(sent().at(-1)).toMatchObject({ template: 'step_up' });
      if (apps !== ours) expect(await ok(verify(op, w, apps))).toEqual({ verified: false });
      expect(await ok(verify(op, w, ours))).toMatchObject({ verified: true });
      expect(await elevations(w)).toBe(0);
      expect((await member(w, 'handover-otp/verify', { code: apps })).json()).toEqual({ verified: true });
    });
  });

  describe('AC6, AC7 — before filing', () => {
    /** A lapsed member with a nominee and ⛔ request that counts: the harness's claim is closed. */
    async function unfiled(opts: Parameters<LapsedFeeWorld['world']>[0] = LAPSED) {
      const w = await l.world(opts);
      await forceClaimState(h.td, w.claimCaseId, 'closed');
      return { w, op: await h.staff(w, ['helpline_operator']) };
    }
    const check = (op: Staff, w: World, date_of_death = l.DEATH) => h.post(op, prefileUrl(w), { date_of_death });
    const code = (op: Staff, w: World, date_of_death = l.DEATH) => h.post(op, prefileUrl(w, '/code'), { date_of_death, locale: 'hi' });
    const check2 = (op: Staff, w: World, c: string, date_of_death = l.DEATH) => h.post(op, prefileUrl(w, '/verify'), { date_of_death, code: c });

    it('⭐ a lapse ⇒ something needs checking, ⛔ what; after the NOMINEE’s code, which', async () => {
      const { w, op } = await unfiled();
      expect(await ok(check(op, w))).toEqual({ needs_checking: true, code_useful: true });
      expect(await ok(code(op, w))).toEqual({ sent: true, mobile_masked: expect.stringMatching(/1111$/) });
      expect(sent().at(-1)).toMatchObject({ template: 'helpline_hi', resolvedMobile: MOBILES[0], actionContext: 'helpline_prefile' });
      const c = sent().at(-1)!.code;
      expect(await ok(check2(op, w, wrong(c)))).toEqual({ verified: false });
      expect(await ok(check2(op, w, c))).toEqual({ verified: true, problem: 'lapse' });
      expect(await elevations(w)).toBe(0);
      expect(audits('prefile_records_checked', `member:${w.memberId}`)).toHaveLength(1);
      expect(audits('caller_code_accepted', `member:${w.memberId}`)).toHaveLength(1);
    });

    it('no problem on that day, and ⭐ a death with a REFUSED request ⇒ the same answer; ⛔ code can be sent', async () => {
      const fine = await unfiled();
      const again = await refused();
      for (const [op, w, day] of [[fine.op, fine.w, l.before(20)], [again.op, again.w, l.DEATH]] as const) {
        expect(await ok(check(op, w, day))).toEqual({ needs_checking: false, code_useful: false });
        const n = sent().length;
        expect(errCode(await code(op, w, day))).toBe('helpline_code.nothing_to_tell');
        expect(await ok(check2(op, w, '123456', day))).toEqual({ verified: false });
        expect(sent().length).toBe(n);
      }
    });

    it('⭐ before a correct code, verify says the SAME for a date with a problem and one without; after it, "nothing to tell"', async () => {
      const { w, op } = await unfiled();
      await ok(code(op, w));
      const c = sent().at(-1)!.code;
      for (const day of [l.DEATH, l.before(20)]) expect(await ok(check2(op, w, wrong(c), day))).toEqual({ verified: false });
      expect(errCode(await check2(op, w, c, l.before(20)))).toBe('helpline_code.nothing_to_tell');
    });

    it('DL11 — joined by Submit after the day of death ⇒ the general line only, ⛔ code', async () => {
      const { w, op } = await unfiled({ joined: -1, grace: -1, lapse: -2, free: true });
      expect(await ok(check(op, w))).toEqual({ needs_checking: true, code_useful: false });
      expect(errCode(await code(op, w))).toBe('helpline_code.nothing_to_tell');
    });

    it('⭐ F15 — the nominee is declared again after the send ⇒ the code is dead', async () => {
      const { w, op } = await unfiled();
      await ok(code(op, w));
      const c = sent().at(-1)!.code;
      const [mobileCiphertext, nameCiphertext] = await Promise.all([CORRECTED, 'New Nominee'].map((v) => encryptNomineeField(v, w.pariwarId, h.deps.encryption)));
      await inScope(h.td, w.pariwarId, async (s) => {
        const pid = ids.pariwarId(w.pariwarId);
        const mid = ids.memberId(w.memberId);
        const rows = [{ rank: 1 as const, splitPct: 100 as const, relationship: 'son', nameCiphertext: nameCiphertext!, mobileCiphertext: mobileCiphertext!, addressCiphertext: null }];
        await nominee.replaceMemberNominees(s.tx, { memberId: mid, pariwarId: pid, nominees: rows });
        await nominee.appendMemberDeclarationVersions(s.tx, {
          memberId: mid, pariwarId: pid, plan: nominee.planDeclarationVersions(await nominee.getNomineeVersionHeads(s.tx, pid, mid), [1]), nominees: rows, recordedAt: new Date(), eventVersion: null,
        });
      });
      expect(await ok(check2(op, w, c))).toEqual({ verified: false });
      await ok(code(op, w));
      expect(sent().at(-1)).toMatchObject({ resolvedMobile: CORRECTED });
    });

    it('DL14 before filing — five sends and five tries for one member', async () => {
      stillClock();
      const { w, op } = await unfiled();
      for (let i = 0; i < 5; i += 1) await ok(code(op, w));
      expect((await code(op, w)).statusCode).toBe(429);
      const c = sent().at(-1)!.code;
      for (let i = 0; i < 4; i += 1) await ok(check2(op, w, wrong(c)));
      expect(await ok(check2(op, w, c))).toMatchObject({ verified: true });
      expect((await check2(op, w, c)).statusCode).toBe(429);
    });

    it('⭐ five checks of the records for one member, then 429; ⛔ counted in the budget the logins share', async () => {
      stillClock();
      const { w, op } = await unfiled();
      // ⛔ The shared row's VALUE: every spec file on the database writes it. What THIS app writes while checking.
      const queries = vi.spyOn(h.deps.pool, 'query');
      const counted = () => queries.mock.calls.map((call) => String((call as unknown[])[1] instanceof Array ? ((call as unknown[])[1] as unknown[])[0] : ''));
      try {
        for (const day of [l.DEATH, l.before(1), l.before(2), l.before(3), l.before(4)]) await ok(check(op, w, day));
        expect((await check(op, w, l.before(5))).statusCode).toBe(429);
        expect(counted().filter((key) => key.startsWith('helpline-check:'))).toHaveLength(6);
        expect(counted()).not.toContain('__global__');
      } finally {
        queries.mockRestore();
      }
      const another = await unfiled();
      await ok(check(another.op, another.w));
    });

    it('the date: ⛔ after today in India, ⛔ an unreal one, ⛔ missing; today is allowed', async () => {
      const { w, op } = await unfiled();
      const today = cycleCalendar.istDateOf(new Date());
      expect((await check(op, w, today)).statusCode).toBe(200);
      const future = await check(op, w, cycleCalendar.addCalendarDays(today, 1));
      expect([future.statusCode, errCode(future)]).toEqual([400, 'helpline_code.date_in_future']);
      expect((await check(op, w, '2026-02-30')).statusCode).toBe(400);
      expect((await h.post(op, prefileUrl(w), {})).statusCode).toBe(400);
    });
  });

  describe('the death’s hold: a finding takes the same key exclusively', () => {
    it.each(['send', 'verify'] as const)('⭐ %s waits until the holder lets go', async (act) => {
      const { w, op } = await refused();
      await ok(send(op, w));
      const code = sent().at(-1)!.code;
      const n = sent().length;
      const key = claim.intakeAdvisoryLockKey(w.pariwarId, w.memberId).toString();
      const holder = await h.td.pool.connect();
      let held = false;
      try {
        const pid = (await holder.query<{ pid: number }>('SELECT pg_backend_pid() AS pid')).rows[0]!.pid;
        await holder.query('SELECT pg_advisory_lock($1)', [key]);
        held = true;
        let answered = false;
        const pending = (act === 'send' ? send(op, w) : verify(op, w, code)).then((res) => {
          answered = true;
          return res;
        });
        // Scoped to OUR holder: another spec's lock waiters do not count.
        await vi.waitFor(
          async () => {
            const waiting = await h.td.pool.query('SELECT 1 FROM pg_stat_activity WHERE $1 = ANY(pg_blocking_pids(pid))', [pid]);
            expect(waiting.rowCount).toBeGreaterThan(0);
          },
          { timeout: 10_000, interval: 50 },
        );
        expect(answered).toBe(false);
        expect(sent().length).toBe(n);
        await holder.query('SELECT pg_advisory_unlock($1)', [key]);
        held = false;
        expect(await ok(pending)).toMatchObject(act === 'send' ? { sent: true } : { verified: true });
      } finally {
        if (held) await holder.query('SELECT pg_advisory_unlock($1)', [key]);
        holder.release();
      }
    });
  });

  describe('who may, how often, and what fails', () => {
    it('another Pariwar’s claim or member ⇒ 404; staff without `claim.file` ⇒ 403', async () => {
      const { w } = await refused();
      const elsewhere = await l.world(LAPSED);
      const op = await h.staff(elsewhere, ['helpline_operator']);
      const mixed: World = { ...w, pariwarId: elsewhere.pariwarId };
      // All five routes.
      const all = async (who: Staff, at: World) => [
        await send(who, at),
        await verify(who, at, '123456'),
        await h.post(who, prefileUrl(at), { date_of_death: l.DEATH }),
        await h.post(who, prefileUrl(at, '/code'), { date_of_death: l.DEATH, locale: 'hi' }),
        await h.post(who, prefileUrl(at, '/verify'), { date_of_death: l.DEATH, code: '123456' }),
      ];
      for (const res of await all(op, mixed)) expect(res.statusCode, res.body).toBe(404);
      const fo = await h.staff(w, ['finance_officer']);
      for (const res of await all(fo, w)) expect(res.statusCode, res.body).toBe(403);
    });

    it('⭐ another Pariwar’s staff, asking with this claim’s id, use up ⛔ none of its five', async () => {
      stillClock();
      const { w, op } = await refused();
      const elsewhere = await l.world(LAPSED);
      const other = await h.staff(elsewhere, ['helpline_operator']);
      for (let i = 0; i < 5; i += 1) expect((await send(other, { ...w, pariwarId: elsewhere.pariwarId })).statusCode).toBe(404);
      expect(await ok(send(op, w))).toMatchObject({ sent: true });
    });

    it('DL14 — five sends, five tries, each on its own count; another spelling of the id is the same claim', async () => {
      stillClock();
      const { w, op } = await refused();
      for (let i = 0; i < 5; i += 1) await ok(send(op, w));
      expect((await send(op, w)).statusCode).toBe(429);
      expect((await h.post(op, reasonUrl(w, 'code', w.claimCaseId.toUpperCase()), { locale: 'hi' })).statusCode).toBe(429);
      const code = sent().at(-1)!.code;
      for (let i = 0; i < 4; i += 1) await ok(verify(op, w, wrong(code)));
      expect(await ok(verify(op, w, code))).toMatchObject({ verified: true });
      expect((await verify(op, w, code)).statusCode).toBe(429);
    });

    it.each([
      ['the template id is ⛔ set', () => new StepUpDeliveryError('no_delivery_target'), 'helpline_code.not_available'],
      ['the gateway is down', () => new StepUpDeliveryError('api_unavailable'), 'helpline_code.send_failed'],
      ['anything else', () => new Error('boom'), 'helpline_code.send_failed'],
    ] as const)('AC11 — %s ⇒ 503, ⛔ 500, with the "not sent" line', async (_l, fault, code) => {
      const { w, op } = await refused();
      h.td.stepUpDelivery.deliver = () => Promise.reject(fault());
      const res = await send(op, w);
      expect([res.statusCode, errCode(res)]).toEqual([503, code]);
      expect(audits('caller_code_not_sent', `claim:${w.claimCaseId}`)).toHaveLength(1);
      expect(audits('caller_code_sent', `claim:${w.claimCaseId}`)).toHaveLength(0);
      h.td.stepUpDelivery.deliver = realDeliver;
      expect(await ok(send(op, w))).toMatchObject({ sent: true });
    });

    it('⭐ AC10 — ⛔ the code, the number, the date of death or the reason in any log or audit line', async () => {
      const { w, op } = await refused();
      const from = h.td.auditSink.events.length;
      const logged = log.length;
      await ok(send(op, w));
      const code = sent().at(-1)!.code;
      await ok(verify(op, w, wrong(code)));
      await ok(verify(op, w, code));
      const p = await l.world(LAPSED);
      await forceClaimState(h.td, p.claimCaseId, 'closed');
      const op2 = await h.staff(p, ['helpline_operator']);
      await ok(h.post(op2, prefileUrl(p), { date_of_death: l.DEATH }));
      await ok(h.post(op2, prefileUrl(p, '/code'), { date_of_death: l.DEATH, locale: 'hi' }));
      const second = sent().at(-1)!.code;
      await ok(h.post(op2, prefileUrl(p, '/verify'), { date_of_death: l.DEATH, code: second }));
      const events = h.td.auditSink.events.slice(from).filter((e) => e.type.startsWith('helpline_claim.'));
      // AC10 — every code line carries the keyed tag of the code it is about.
      const tag = (c: string) => hmacOtpAuditCorrelation(hashOtp(c), h.deps.config.auditOtpCorrelationKey);
      expect(events.filter((e) => e.type.includes('caller_code')).map((e) => [e.type.split('.')[1], (e.context as { otp_audit_tag?: string }).otp_audit_tag])).toEqual([
        ['caller_code_sent', tag(code)],
        ['caller_code_refused', tag(code)],
        ['caller_code_accepted', tag(code)],
        ['caller_code_sent', tag(second)],
        ['caller_code_accepted', tag(second)],
      ]);
      expect(events.map((e) => e.type)).toEqual(expect.arrayContaining(['caller_code_sent', 'caller_code_refused', 'caller_code_accepted', 'prefile_records_checked'].map((t) => `helpline_claim.${t}`)));
      for (const text of [JSON.stringify(events), log.slice(logged).join('')]) {
        for (const secret of [code, second]) expect(text).not.toMatch(new RegExp(`(?<![0-9a-f])${secret}(?![0-9a-f])`));
        expect(text).not.toContain(MOBILES[0].slice(3));
        expect(text).not.toContain(l.DEATH);
        expect(text).not.toMatch(/lapse|joining_fee|joining_wait|not_a_member/);
      }
      expect(events.every((e) => e.actorId === op.userId || e.actorId === op2.userId)).toBe(true);
    });
  });
});

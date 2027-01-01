// Story 6.46 — an answer that is ⛔ a refusal, told by phone, over HTTP (live DB): AC1 to AC4, AC6, AC7, AC9. What each answer IS, row by row, is the domain's
// `helpline-answer.spec.ts`; the code itself is 6.41's `helpline-caller-code.spec.ts`. A claim is put in an approved state by hand: the way there is ⛔ the subject.

import { randomUUID } from 'node:crypto';
import { Writable } from 'node:stream';

import { claim, ids, pool as poolDomain } from '@twt/domain';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';

import { StepUpDeliveryError } from '../../../src/modules/auth/shared/step-up-delivery.js';
import { encryptNomineeField } from '../../../src/modules/nominee/nominee-crypto.js';
import { forceClaimState, inScope } from '../_death-report-fixture.js';
import { hasDatabase } from '../_setup.js';
import { MOBILES, createNomineeFindingHarness, errCode, type Harness, type Json, type Staff, type World } from './_nominee-finding-world.js';

const CORRECTED = '+919876503333';
const RELATIVE = { name: 'Zzrelative Prasad', mobile: '+919812309999', address: 'ZZ-Ward 4, Patna', relationship: 'brother' };
const TOLD = ['approved', 'collection_open', 'collection_closed', 'closed_paid_elsewhere', 'closed_other_goes_ahead', 'closed_can_file_again', 'review_won'] as const;
type Told = (typeof TOLD)[number];

describe.skipIf(!hasDatabase)('Story 6.46 — the helpline tells an answer that is ⛔ a refusal (live DB)', { timeout: 60_000 }, () => {
  let h: Harness;
  const log: string[] = [];
  let realClock: () => Date;
  let realDeliver: Harness['td']['stepUpDelivery']['deliver'];

  beforeAll(async () => {
    h = await createNomineeFindingHarness({ logStream: new Writable({ write: (chunk, _e, done) => { log.push(String(chunk)); done(); } }) });
    realClock = h.deps.clock;
    realDeliver = h.td.stepUpDelivery.deliver;
  });
  afterEach(async () => {
    (h.deps as { clock: () => Date }).clock = realClock;
    h.td.stepUpDelivery.deliver = realDeliver;
    await giveBack();
  });
  afterAll(async () => {
    await h.close();
  });

  /**
   * Clear THIS file's throttle rows, and give what they counted back to the shared `__global__` counter (Trap 6; the reason stands in
   * `helpline-caller-code.spec.ts`). ⭐ By its own Pariwars, ⛔ every `helpline-code%` row: spec files run side by side on one database, and a row taken from
   * another file in the middle of its "five sends" leg lets a sixth through.
   */
  const pariwars: string[] = [];
  const giveBack = async () => {
    await h.td.pool.query(
      `WITH mine AS (DELETE FROM otp_rate_buckets WHERE phone_key LIKE 'helpline-code%' AND split_part(phone_key, ':', 2) = ANY($1) RETURNING bucket_epoch, count),
            spent AS (SELECT bucket_epoch, sum(count)::int AS n FROM mine GROUP BY bucket_epoch)
       UPDATE otp_rate_buckets g SET count = g.count - spent.n FROM spent WHERE g.phone_key = '__global__' AND g.bucket_epoch = spent.bucket_epoch`,
      [pariwars],
    );
    await h.td.pool.query(`DELETE FROM otp_rate_buckets WHERE phone_key = '__global__' AND count <= 0 AND bucket_epoch > $1`, [Math.floor(Date.now() / h.deps.config.otpPerPhoneWindowMs)]);
  };
  /** The harness's world, in a Pariwar of its own. */
  const world = async (nominees: 1 | 2 = 2): Promise<World> => {
    const w = await h.world(nominees);
    pariwars.push(w.pariwarId.toLowerCase());
    return w;
  };
  const stillClock = () => {
    const now = new Date();
    (h.deps as { clock: () => Date }).clock = () => now;
  };
  const sent = () => h.td.stepUpDelivery.deliveries;
  const last = () => sent().at(-1)!;
  const base = (w: World) => `/api/v1/p/${w.pariwarId}/admin`;
  const url = (w: World, act: 'code' | 'verify', cid = w.claimCaseId) => `${base(w)}/claims/${cid}/request-answer/${act}`;
  const send = (op: Staff, w: World, locale: 'hi' | 'en' = 'hi') => h.post(op, url(w, 'code'), { locale });
  const verify = (op: Staff, w: World, code: string) => h.post(op, url(w, 'verify'), { code });
  const list = (op: Staff, w: World, memberId = w.memberId) => h.get(op, `${base(w)}/members/${memberId}/request-answers`);
  const requests = async (op: Staff, w: World) => (await ok<{ requests: Json[] }>(list(op, w))).requests;
  const wrong = (code: string) => (code === '000000' ? '000001' : '000000');
  const audits = (type: string, subject: string) => h.td.auditSink.ofType(`helpline_claim.${type}`).filter((e) => e.resourceLocator === subject);
  async function ok<T = Json>(res: Promise<{ statusCode: number; body: string; json(): unknown }>): Promise<T> {
    const r = await res;
    expect(r.statusCode, r.body).toBe(200);
    return r.json() as T;
  }
  async function nothingToTell(op: Staff, w: World, code = '123456'): Promise<void> {
    const n = sent().length;
    for (const res of [await send(op, w), await verify(op, w, code)]) expect([res.statusCode, errCode(res)], res.body).toEqual([409, 'helpline_code.nothing_to_tell']);
    expect(sent().length).toBe(n);
  }

  const force = (w: World, state: string) => forceClaimState(h.td, w.claimCaseId, state);
  /** A pool row for the claim: how a drive opens is ⛔ the subject. */
  const openPool = (w: World, state: 'live' | 'closed' = 'live') =>
    inScope(h.td, w.pariwarId, async (s) => {
      await s.client.query("SET LOCAL app.pool_state_writer = 'on'");
      await s.client.query(
        `INSERT INTO pools (pool_id, pariwar_id, cycle_id, claim_case_id, pool_index, pool_canonical_identifier, support_category, benefit_mechanism, fixed_amount, current_state, state_event_version, public_token)
         VALUES ($1, $2, $3, $4, 0, $5, 'death_support', 'pool', 100, $7, 1, $6)`,
        [randomUUID(), w.pariwarId, randomUUID(), w.claimCaseId, `P-2026-12-${randomUUID()}`, poolDomain.mintPoolPublicToken(), state],
      );
      await s.client.query("SET LOCAL app.pool_state_writer = 'off'");
    });
  /** Another request of the death; `w`'s is closed because that one goes ahead. */
  async function closeFor(w: World): Promise<World> {
    const holder: World = { ...w, claimCaseId: await h.anotherClaim(w) };
    await inScope(h.td, w.pariwarId, (s) =>
      claim.projectClaimState(s.client, {
        claimCaseId: ids.claimId(w.claimCaseId), pariwarId: ids.pariwarId(w.pariwarId), deceasedMemberId: ids.memberId(w.memberId), intakeChannels: ['helpline'], claimantActorId: null,
        eventType: 'claim.closed',
        payload: { from_state: 'verification_in_progress', to_state: 'closed', trigger: 'suspicion_appeal_allowed', actor: 'system', held_by_claim_case_id: holder.claimCaseId, deceased_member_id: w.memberId } as never,
        actorId: null,
      }),
    );
    return holder;
  }
  const appeal = (w: World, status: 'open' | 'reversed') =>
    h.td.pool.query(
      `INSERT INTO claim_appeals (claim_case_id, pariwar_id, current_stage, initiated_by_actor, status) VALUES ($1, $2, '1', $3, $4)
       ON CONFLICT (claim_case_id) DO UPDATE SET status = excluded.status`,
      [w.claimCaseId, w.pariwarId, randomUUID(), status],
    );
  /** A request with this answer, and an operator. */
  async function answered(told: Told): Promise<{ w: World; op: Staff }> {
    const w = await world(1);
    const op = await h.staff(w, ['helpline_operator']);
    if (told === 'approved') await force(w, 'state_trustee_approved');
    if (told === 'collection_open' || told === 'collection_closed') {
      await force(w, 'approved');
      await openPool(w, told === 'collection_open' ? 'live' : 'closed');
    }
    if (told === 'review_won') {
      await force(w, 'reversed');
      await appeal(w, 'reversed');
    }
    if (told.startsWith('closed')) {
      const holder = await closeFor(w);
      if (told === 'closed_paid_elsewhere') await force(holder, 'approved');
      if (told === 'closed_can_file_again') await force(holder, 'denied');
    }
    return { w, op };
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

  describe('AC1 to AC3 — send, check, and the answer', () => {
    it.each(TOLD.map((t) => [t]))('⭐ %s: ⛔ before the code; after the claimant’s own, that', async (told) => {
      const { w, op } = await answered(told);
      expect((await requests(op, w)).find((r) => r.claim_case_id === w.claimCaseId)).toEqual({ claim_case_id: w.claimCaseId, created_at: expect.any(String), needs_code: true });
      const n = sent().length;
      expect(await ok(send(op, w))).toEqual({ sent: true, mobile_masked: expect.stringMatching(/1111$/) });
      expect(sent().length).toBe(n + 1);
      expect(last()).toMatchObject({ intent: 'login', template: 'helpline_hi', resolvedMobile: MOBILES[0], actionContext: 'helpline_answer' });
      const { code } = last();
      expect(await ok(verify(op, w, wrong(code)))).toEqual({ verified: false });
      expect(await ok(verify(op, w, code))).toEqual({ verified: true, answer: told });
      expect(await ok(verify(op, w, code))).toEqual({ verified: false });
      expect((await h.td.pool.query('SELECT 1 FROM member_step_up_elevations WHERE member_id = $1', [w.memberId])).rowCount).toBe(0);
    });

    it('⭐ uniform before the code: approved, won and closed differ only in id and date — the list, the send and a wrong try', async () => {
      const seen = [];
      for (const told of TOLD) {
        const { w, op } = await answered(told);
        const row = (await requests(op, w)).find((r) => r.claim_case_id === w.claimCaseId);
        seen.push({ row: { ...row, claim_case_id: 'any', created_at: 'any' }, send: await ok(send(op, w)), refused: await ok(verify(op, w, wrong(last().code))) });
      }
      for (const one of seen) expect(one).toEqual(seen[0]);
      expect(seen[0]!.row).toEqual({ claim_case_id: 'any', created_at: 'any', needs_code: true });
    });

    it('the operator picks the language; a second send ends the first code; five wrong tries end a code', async () => {
      const { w, op } = await answered('approved');
      await ok(send(op, w, 'en'));
      expect(last()).toMatchObject({ template: 'helpline_en' });
      const first = last().code;
      await ok(send(op, w));
      const second = last().code;
      if (first !== second) expect(await ok(verify(op, w, first))).toEqual({ verified: false });
      await giveBack();
      for (let i = 0; i < 5; i += 1) await ok(verify(op, w, wrong(second)));
      await giveBack();
      expect(await ok(verify(op, w, second))).toEqual({ verified: false });
    });

    it('a request still being checked, a refused one, one under appeal, and one whose collection has closed ⇒ ⛔ on the list, 409 on both', async () => {
      const w = await world(1);
      const op = await h.staff(w, ['helpline_operator']);
      for (const state of ['verification_in_progress', 'denied', 'appeal_stage_1', 'settled']) {
        await force(w, state);
        expect(await requests(op, w), state).toEqual([]);
        await nothingToTell(op, w);
        await giveBack();
      }
    });

    it('DL6 — a won review still being looked at: on the list with ⛔ code needed, and ⛔ code can be sent', async () => {
      const { w, op } = await answered('review_won');
      // The live check says the membership had lapsed (`isWonAppealStillUnderReview`).
      const c = await h.td.pool.connect();
      try {
        await c.query(`SET session_replication_role = 'replica'`);
        const changed = await c.query(`UPDATE claim_membership_checks SET lapse_outcome = 'lapsed_over_90_days', grace_expired_event_id = gen_random_uuid() WHERE claim_case_id = $1 AND superseded_at IS NULL`, [w.claimCaseId]);
        expect(changed.rowCount).toBe(1);
      } finally {
        await c.query(`SET session_replication_role = 'origin'`);
        c.release();
      }
      expect(await requests(op, w)).toEqual([{ claim_case_id: w.claimCaseId, created_at: expect.any(String), needs_code: false }]);
      await nothingToTell(op, w);
    });
  });

  describe('⭐ AC2 — the claimant now on file, and nobody else', () => {
    it('their entry is corrected: before the send ⇒ the new number; between send and check ⇒ the code is dead', async () => {
      const { w, op } = await answered('approved');
      await ok(send(op, w));
      const { code } = last();
      await correctEntry(w);
      expect(await ok(verify(op, w, code))).toEqual({ verified: false });
      await ok(send(op, w));
      expect(last()).toMatchObject({ resolvedMobile: CORRECTED });
      expect(await ok(verify(op, w, last().code))).toEqual({ verified: true, answer: 'approved' });
    });

    it('⭐ found to have taken part, and then a relative takes their place: a code sent before dies each time; ⛔ text to the person found; the relative hears the answer', async () => {
      const w = await world(1);
      const [op, da, trustee, other] = [await h.staff(w, ['helpline_operator']), await h.staff(w, ['district_admin']), await h.staff(w, ['trustee_panel']), await h.staff(w, ['trustee_panel'])];
      const during = async (state: string, act: () => Promise<void>) => {
        await force(w, 'verification_in_progress');
        await act();
        await force(w, state);
      };
      await force(w, 'state_trustee_approved');
      await ok(send(op, w));
      const before = last().code;
      await during('state_trustee_approved', async () => void (await h.foundAndUpheld(w, { op, da, trustee })));
      const n = sent().length;
      expect(await ok(verify(op, w, before))).toEqual({ verified: false });
      expect(await ok(send(op, w))).toEqual({ sent: false, mobile_masked: null });
      expect(sent().length).toBe(n);
      expect(audits('caller_code_not_sent', `claim:${w.claimCaseId}`)).toHaveLength(1);
      // The request is still on the list: any caller hears the short line (`2026-12-31-767` Q1 A).
      expect(await requests(op, w)).toHaveLength(1);

      const sid = randomUUID();
      await during('state_trustee_approved', async () => {
        const s = `${h.claimUrl(w)}/succession`;
        expect((await h.post(op, s, { succession_claim_id: sid, ...RELATIVE, not_a_person_found: true })).statusCode).toBe(201);
        const boundary = `----twt${randomUUID().replace(/-/g, '')}`;
        const paper = await op.client.inject({
          method: 'POST', url: `${s}/${sid}/papers?proof_id=${randomUUID()}`, headers: { 'content-type': `multipart/form-data; boundary=${boundary}` },
          payload: Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="file"; filename="paper.pdf"\r\nContent-Type: application/pdf\r\n\r\n%PDF-1.4 one\r\n--${boundary}--\r\n`),
        });
        expect(paper.statusCode, paper.body).toBe(201);
        await h.stepUp(other, h.CONTEXTS.succession);
        const yes = await h.post(other, `${s}/${sid}/authorise`, { note: 'ZZ-DECISION-NOTE' });
        expect(yes.statusCode, yes.body).toBe(201);
      });
      // Agreed to, ⛔ yet on the request's record: nobody.
      expect(await ok(send(op, w))).toEqual({ sent: false, mobile_masked: null });
      await during('state_trustee_approved', async () => {
        await h.stepUp(op, 'claim_file');
        const contact = await h.post(op, `${h.claimUrl(w)}/contact`, { locale: 'hi', claimantIsAuthorisedPerson: true, agreed: true });
        expect(contact.statusCode, contact.body).toBe(201);
      });
      await ok(send(op, w));
      expect(last()).toMatchObject({ resolvedMobile: RELATIVE.mobile });
      expect(await ok(verify(op, w, last().code))).toEqual({ verified: true, answer: 'approved' });
    });

    it('⭐ a relative takes their place BETWEEN send and check: the code sent to the person who asked is dead', async () => {
      const w = await world(1);
      const [op, da, trustee, other] = [await h.staff(w, ['helpline_operator']), await h.staff(w, ['district_admin']), await h.staff(w, ['trustee_panel']), await h.staff(w, ['trustee_panel'])];
      const during = async (state: string, act: () => Promise<void>) => {
        await force(w, 'verification_in_progress');
        await act();
        await force(w, state);
      };
      await force(w, 'state_trustee_approved');
      await ok(send(op, w));
      const before = last().code;
      await during('state_trustee_approved', async () => void (await h.foundAndUpheld(w, { op, da, trustee })));
      const sid = randomUUID();
      await during('state_trustee_approved', async () => {
        const s = `${h.claimUrl(w)}/succession`;
        expect((await h.post(op, s, { succession_claim_id: sid, ...RELATIVE, not_a_person_found: true })).statusCode).toBe(201);
        const boundary = `----twt${randomUUID().replace(/-/g, '')}`;
        const paper = await op.client.inject({
          method: 'POST', url: `${s}/${sid}/papers?proof_id=${randomUUID()}`, headers: { 'content-type': `multipart/form-data; boundary=${boundary}` },
          payload: Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="file"; filename="paper.pdf"\r\nContent-Type: application/pdf\r\n\r\n%PDF-1.4 one\r\n--${boundary}--\r\n`),
        });
        expect(paper.statusCode, paper.body).toBe(201);
        await h.stepUp(other, h.CONTEXTS.succession);
        const yes = await h.post(other, `${s}/${sid}/authorise`, { note: 'ZZ-DECISION-NOTE' });
        expect(yes.statusCode, yes.body).toBe(201);
      });
      await during('state_trustee_approved', async () => {
        await h.stepUp(op, 'claim_file');
        const contact = await h.post(op, `${h.claimUrl(w)}/contact`, { locale: 'hi', claimantIsAuthorisedPerson: true, agreed: true });
        expect(contact.statusCode, contact.body).toBe(201);
      });
      // ⛔ A newer send in between: the code is dead because the claimant changed.
      expect(await ok(verify(op, w, before))).toEqual({ verified: false });
      await ok(send(op, w));
      expect(last()).toMatchObject({ resolvedMobile: RELATIVE.mobile });
      expect(await ok(verify(op, w, last().code))).toEqual({ verified: true, answer: 'approved' });
    });

    it('⭐ ⛔ yet cleared ⇒ ⛔ code; a District Admin says they are a different person ⇒ the code goes', async () => {
      const w = await world();
      const raiser = await h.staff(w, ['district_admin']);
      const da = await h.staff(w, ['district_admin']);
      const op = await h.staff(w, ['helpline_operator']);
      const investigationId = ((await h.raise(raiser, w)).json() as Json).investigation_id as string;
      await h.stepUp(da, h.CONTEXTS.finding);
      expect((await h.find(da, w, investigationId)).statusCode).toBe(201);
      const later = await h.declareAgain(w);
      const second: World = { ...w, claimCaseId: await h.anotherClaim(w, { accountsOnly: true }) };
      await force(second, 'state_trustee_approved');
      expect(await requests(op, second)).toHaveLength(1);
      expect(await ok(send(op, second))).toEqual({ sent: false, mobile_masked: null });
      await force(second, 'denied');
      await h.stepUp(da, h.CONTEXTS.finding);
      const cleared = await h.inv(da, second, 'answer', { investigation_id: investigationId, nominee_version_id: later, answer: 'different_person', note: 'ZZ-ANSWER-NOTE' });
      expect(cleared.statusCode, cleared.body).toBe(201);
      await force(second, 'state_trustee_approved');
      expect(await ok(send(op, second))).toMatchObject({ sent: true });
    });

    it('⭐ …and one who becomes "⛔ yet cleared" BETWEEN send and check: a finding on another request of the death, about a later entry ⇒ the code is dead', async () => {
      const w = await world(1);
      const raiser = await h.staff(w, ['district_admin']);
      const da = await h.staff(w, ['district_admin']);
      const op = await h.staff(w, ['helpline_operator']);
      const kind = () => inScope(h.td, w.pariwarId, async (s) => (await claim.readClaimantOnFile(s.tx, ids.pariwarId(w.pariwarId), ids.claimId(w.claimCaseId), ids.memberId(w.memberId))).kind);
      await force(w, 'state_trustee_approved');
      await ok(send(op, w));
      const { code } = last();
      expect(await kind()).toBe('claimant');
      const later = await h.declareAgain(w);
      const other: World = { ...w, claimCaseId: await h.anotherClaim(w, { accountsOnly: true }), versions: [later] };
      const raised = await h.raise(raiser, other);
      expect(raised.statusCode, raised.body).toBe(201);
      await h.stepUp(da, h.CONTEXTS.finding);
      const found = await h.find(da, other, (raised.json() as Json).investigation_id as string);
      expect(found.statusCode, found.body).toBe(201);
      expect(await kind()).toBe('wait');
      // The finding took the approval back: nothing to tell. Approved again, the same code is asked for.
      await nothingToTell(op, w, code);
      await force(w, 'state_trustee_approved');
      const n = sent().length;
      expect(await ok(verify(op, w, code))).toEqual({ verified: false });
      expect(await ok(send(op, w))).toEqual({ sent: false, mobile_masked: null });
      expect(sent().length).toBe(n);
    });

    it('⛔ contact record ⇒ `sent: false`, ⛔ text', async () => {
      const { w, op } = await answered('review_won');
      await h.td.pool.query('DELETE FROM claim_contacts WHERE claim_case_id = $1', [w.claimCaseId]);
      const n = sent().length;
      expect(await ok(send(op, w))).toEqual({ sent: false, mobile_masked: null });
      expect(sent().length).toBe(n);
    });
  });

  describe('⭐ AC4 — true at that moment', () => {
    it('the collection opens between send and check ⇒ the caller hears THAT', async () => {
      const { w, op } = await answered('approved');
      await force(w, 'approved');
      await ok(send(op, w));
      await openPool(w);
      expect(await ok(verify(op, w, last().code))).toEqual({ verified: true, answer: 'collection_open' });
    });

    it('the approval is taken back between them ⇒ 409, ⛔ answer; given again ⇒ the same code still works', async () => {
      const { w, op } = await answered('approved');
      await ok(send(op, w));
      const { code } = last();
      await force(w, 'verifier_approved');
      await nothingToTell(op, w, code);
      expect(await requests(op, w)).toEqual([]);
      await force(w, 'state_trustee_approved');
      expect(await ok(verify(op, w, code))).toEqual({ verified: true, answer: 'approved' });
    });

    it('⭐ the member is found alive WHILE the code is being checked ⇒ 409, ⛔ answer', async () => {
      const w = await world(1);
      const [op, flagger, finder] = [await h.staff(w, ['helpline_operator']), await h.staff(w, ['district_admin']), await h.staff(w, ['district_admin'])];
      // The finding is another person's than the flag (the finder is ⛔ the flagger).
      const step = (by: Staff) => ({
        claimCaseId: ids.claimId(w.claimCaseId), pariwarId: ids.pariwarId(w.pariwarId), stepId: ids.claimFraudInvestigationStepId(randomUUID()),
        noteCiphertext: 'enc:v1:n', actorId: by.userId, actorDisplay: 'Asha', actor: 'operator' as const,
      });
      await inScope(h.td, w.pariwarId, (s) => claim.flagClaimForFraudInvestigation(s.client, step(flagger)));
      // AFTER the flag: its event works the state out again from the stream, which a state set by hand is not on.
      await force(w, 'approved');
      await ok(send(op, w));
      const { code } = last();
      let checking!: ReturnType<typeof verify>;
      // The finding holds the death's key, uncommitted: the check reads "approved", then waits on that key.
      await inScope(h.td, w.pariwarId, async (s) => {
        await claim.recordFraudFinding(s.client, { ...step(finder), outcome: 'innocent', aliveConfirmation: 'in_person', findingId: ids.claimNomineeFindingId(randomUUID()) });
        const { rows } = await s.client.query<{ pid: number }>('SELECT pg_backend_pid() AS pid');
        checking = verify(op, w, code);
        void checking.then(() => {}); // `inject` starts only when it is awaited or chained.
        await expect
          .poll(async () => (await h.td.pool.query('SELECT 1 FROM pg_stat_activity WHERE $1 = ANY(pg_blocking_pids(pid))', [rows[0]!.pid])).rowCount, { timeout: 15_000 })
          .toBeGreaterThan(0);
      });
      const res = await checking;
      expect([res.statusCode, errCode(res)], res.body).toEqual([409, 'helpline_code.nothing_to_tell']);
    });

    it('the other request is paid between them ⇒ "being given", ⛔ "going ahead"', async () => {
      const w = await world(1);
      const op = await h.staff(w, ['helpline_operator']);
      const holder = await closeFor(w);
      await ok(send(op, w));
      await force(holder, 'approved');
      expect(await ok(verify(op, w, last().code))).toEqual({ verified: true, answer: 'closed_paid_elsewhere' });
    });
  });

  describe('⭐ AC6 — the code opens nothing else, and nothing else opens it', () => {
    const reason = (op: Staff, w: World, act: 'code' | 'verify', body: Json) => h.post(op, `${base(w)}/claims/${w.claimCaseId}/refusal-reason/${act}`, body);
    const words = (op: Staff, w: World, code: string) => h.post(op, `${base(w)}/claims/${w.claimCaseId}/appeal/family/words`, { statement_id: randomUUID(), text: 'What the family says.', code });

    it('⛔ the reason after a refusal, ⛔ the family’s words', async () => {
      const { w, op } = await answered('approved');
      await ok(send(op, w));
      const { code } = last();
      // The same request, now under appeal: both other codes are asked for here.
      await force(w, 'appeal_stage_1');
      await appeal(w, 'open');
      expect(await ok(reason(op, w, 'verify', { code }))).toEqual({ verified: false });
      expect(await ok(words(op, w, code))).toEqual({ verified: false });
      expect((await h.td.pool.query('SELECT 1 FROM claim_appeal_statements WHERE claim_case_id = $1', [w.claimCaseId])).rowCount).toBe(0);
      await force(w, 'state_trustee_approved');
      expect(await ok(verify(op, w, code))).toEqual({ verified: true, answer: 'approved' });
    });

    it('…and their codes are refused here', async () => {
      const w = await world(1);
      const op = await h.staff(w, ['helpline_operator']);
      await force(w, 'appeal_stage_1');
      await appeal(w, 'open');
      await ok(reason(op, w, 'code', { locale: 'hi' }));
      const forReason = last().code;
      await ok(h.post(op, `${base(w)}/claims/${w.claimCaseId}/appeal/family/words/code`, { locale: 'hi' }));
      const forWords = last().code;
      await force(w, 'reversed');
      await appeal(w, 'reversed');
      for (const code of [forReason, forWords]) expect(await ok(verify(op, w, code))).toEqual({ verified: false });
      // With a code of its own waiting, too.
      await ok(send(op, w));
      const own = last().code;
      for (const code of [forReason, forWords]) if (code !== own) expect(await ok(verify(op, w, code))).toEqual({ verified: false });
      expect(await ok(verify(op, w, own))).toEqual({ verified: true, answer: 'review_won' });
    });

    it('⛔ another request of the same death', async () => {
      const w = await world(1);
      const op = await h.staff(w, ['helpline_operator']);
      const holder = await closeFor(w);
      await force(holder, 'state_trustee_approved');
      await ok(send(op, w));
      const { code } = last();
      expect(await ok(verify(op, holder, code))).toEqual({ verified: false });
      expect(await ok(verify(op, w, code))).toEqual({ verified: true, answer: 'closed_other_goes_ahead' });
    });
  });

  describe('AC7, AC9 — who may, how often, what fails, and what is written down', () => {
    it('another Pariwar’s member or request ⇒ 404; staff without `claim.file` ⇒ 403; ⛔ such member ⇒ 404', async () => {
      const { w, op } = await answered('approved');
      const elsewhere = await world(1);
      const stranger = await h.staff(elsewhere, ['helpline_operator']);
      const all = async (who: Staff, at: World) => [await list(who, at), await send(who, at), await verify(who, at, '123456')];
      const mixed = await all(stranger, { ...w, pariwarId: elsewhere.pariwarId });
      expect(mixed.map((r) => [r.statusCode, errCode(r)])).toEqual([[404, 'member.not_found'], [404, 'claim.not_found'], [404, 'claim.not_found']]);
      const fo = await h.staff(w, ['finance_officer']);
      for (const res of await all(fo, w)) expect(res.statusCode, res.body).toBe(403);
      expect((await list(op, w, randomUUID())).statusCode).toBe(404);
    });

    // `retry`: two older spec files still clear EVERY `helpline-code%` row after each of their tests, so one may take this leg's count away while it runs.
    it('five sends, five tries, each on its own count; another spelling of the id is the same request', { retry: 2 }, async () => {
      stillClock();
      const { w, op } = await answered('approved');
      for (let i = 0; i < 5; i += 1) await ok(send(op, w));
      expect((await send(op, w)).statusCode).toBe(429);
      expect((await h.post(op, url(w, 'code', w.claimCaseId.toUpperCase()), { locale: 'hi' })).statusCode).toBe(429);
      const { code } = last();
      for (let i = 0; i < 4; i += 1) await ok(verify(op, w, wrong(code)));
      expect(await ok(verify(op, w, code))).toMatchObject({ verified: true });
      expect((await verify(op, w, code)).statusCode).toBe(429);
    });

    it.each([
      ['the template id is ⛔ set', 'no_delivery_target', 'helpline_code.not_available'],
      ['the gateway is down', 'api_unavailable', 'helpline_code.send_failed'],
    ] as const)('%s ⇒ 503 with its own code, and the "not sent" line', async (_l, fault, code) => {
      const { w, op } = await answered('approved');
      h.td.stepUpDelivery.deliver = () => Promise.reject(new StepUpDeliveryError(fault));
      const res = await send(op, w);
      expect([res.statusCode, errCode(res)]).toEqual([503, code]);
      expect(audits('caller_code_not_sent', `claim:${w.claimCaseId}`)).toHaveLength(1);
    });

    it('⭐ ⛔ the code, the number or the answer in any log or audit line; the list’s line names the member, with a count', async () => {
      const { w, op } = await answered('closed_paid_elsewhere');
      const from = h.td.auditSink.events.length;
      const logged = log.length;
      const listedCount = (await requests(op, w)).length;
      await ok(send(op, w));
      const { code } = last();
      await ok(verify(op, w, wrong(code)));
      await ok(verify(op, w, code));
      const events = h.td.auditSink.events.slice(from).filter((e) => e.type.startsWith('helpline_claim.'));
      expect(events.map((e) => e.type.split('.')[1])).toEqual(['answers_read', 'caller_code_sent', 'caller_code_refused', 'caller_code_accepted']);
      expect(events[0]).toMatchObject({ resourceLocator: `member:${w.memberId.toLowerCase()}`, actorId: op.userId, context: { subject: `member:${w.memberId.toLowerCase()}`, count: listedCount } });
      expect(listedCount).toBe(2);
      for (const text of [JSON.stringify(events), log.slice(logged).join('')]) {
        expect(text.length).toBeGreaterThan(0);
        expect(text).not.toMatch(new RegExp(`(?<![0-9a-f])${code}(?![0-9a-f])`));
        expect(text).not.toContain(MOBILES[0].slice(3));
        for (const told of TOLD) expect(text).not.toContain(told);
      }
    });
  });
});

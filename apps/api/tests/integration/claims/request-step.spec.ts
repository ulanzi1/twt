// Story 6.44 (AC1, AC4, AC7; Task 2.4) — the step a family reads, over HTTP: from filing to the end of its collection, through the REAL writers up to the monthly commit.
// The rule itself is `request-step.test.ts` (pure) and `request-step.spec.ts` (packages/domain). The closure for no response is `correction-closure.spec.ts`'s real one.
// ⚠ The pool rows are written directly: what opens, closes and settles a collection is ⛔ the subject.

import { randomUUID } from 'node:crypto';

import type { MemberClaimStatusResponse } from '@twt/contracts';
import { claim, ids } from '@twt/domain';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { signAccessToken } from '../../../src/modules/auth/member/tokens.js';
import { fileClaim, inScope, seedLifecycleMember } from '../_death-report-fixture.js';
import { hasDatabase } from '../_setup.js';
import { lapsedFeeWorld } from './_lapsed-fee-world.js';
import { createNomineeFindingHarness, errCode, type Harness, type World } from './_nominee-finding-world.js';

describe.skipIf(!hasDatabase)('Story 6.44 — the step of a request, over HTTP (live DB)', { timeout: 90_000 }, () => {
  let h: Harness;
  let l: ReturnType<typeof lapsedFeeWorld>;
  beforeAll(async () => {
    h = await createNomineeFindingHarness();
    l = lapsedFeeWorld(h);
  });
  afterAll(async () => {
    await l.cleanUp();
    await h.close();
  });

  type Whose = Pick<World, 'pariwarId' | 'memberId' | 'claimCaseId'>;
  const ask = (w: Whose, memberId = w.memberId) =>
    h.app.inject({
      method: 'GET', url: `/api/v1/member/claims/${w.claimCaseId}/status`,
      headers: { authorization: `Bearer ${signAccessToken(h.app, { memberId, pariwarId: w.pariwarId, deviceId: 'test-device' }, 900_000)}` },
    });
  const status = async (w: Whose): Promise<MemberClaimStatusResponse> => {
    const res = await ask(w);
    expect(res.statusCode, res.body).toBe(200);
    return res.json() as MemberClaimStatusResponse;
  };
  const step = async (w: Whose) => (await status(w)).request_step;
  const ok = async (res: Promise<{ statusCode: number; body: string }>) => {
    const r = await res;
    expect(r.statusCode, r.body).toBe(201);
  };

  async function poolIn(state: string, w: World, poolId?: string): Promise<string> {
    const id = poolId ?? randomUUID();
    const c = await h.td.pool.connect();
    try {
      await c.query('BEGIN');
      await c.query("SET LOCAL app.pool_state_writer = 'on'");
      await (poolId === undefined
        ? c.query(
            `INSERT INTO pools (pool_id, pariwar_id, cycle_id, claim_case_id, pool_index, pool_canonical_identifier, support_category, benefit_mechanism, fixed_amount, current_state,
                                state_event_version, public_token)
             VALUES ($1::uuid, $2, $3, $4, 0, 'P-644-' || $1, 'death_support', 'pool', 500, $5, 1, 't644-' || $1)`,
            [id, w.pariwarId, randomUUID(), w.claimCaseId, state],
          )
        : c.query('UPDATE pools SET current_state = $2 WHERE pool_id = $1', [id, state]));
      await c.query('COMMIT');
    } catch (err) {
      await c.query('ROLLBACK').catch(() => undefined);
      throw err;
    } finally {
      c.release();
    }
    return id;
  }

  it('⭐ from filing to completed: each step in its turn, and "completed" only once a payment is confirmed', async () => {
    const seeded = await seedLifecycleMember(h.td);
    const filed = { ...seeded, claimCaseId: await fileClaim(h.td, seeded.pariwarId, seeded.memberId) };
    expect(await status(filed)).toMatchObject({ claim_state: 'intake_pending', request_step: 'received' });

    const w = await h.world(1);
    const [da, pa] = [await h.staff(w, ['district_admin']), await h.staff(w, ['pariwar_admin'])];
    expect(await status(w)).toMatchObject({ claim_state: 'verification_in_progress', request_step: 'being_checked' });
    await ok(h.approve(da, w));
    expect(await status(w)).toMatchObject({ claim_state: 'verifier_approved', request_step: 'being_checked' });
    await ok(h.vote(pa, w));
    expect(await status(w)).toMatchObject({ claim_state: 'state_trustee_approved', request_step: 'approved' });
    expect(await l.commit(pa, w)).toContain(w.claimCaseId);
    expect(await status(w)).toMatchObject({ claim_state: 'approved', request_step: 'approved' });

    const poolId = await poolIn('spawned', w);
    expect(await step(w)).toBe('approved');
    for (const [state, expected] of [['live', 'collection_open'], ['closed', 'collection_closed'], ['settled', null]] as const) {
      await poolIn(state, w, poolId);
      expect(await status(w), state).toMatchObject({ claim_state: 'approved', request_step: expected });
    }
    await h.td.pool.query(
      `INSERT INTO events_log (stream_id, event_type, payload, event_version, pariwar_id) VALUES (gen_random_uuid(), 'contribution.confirmed', jsonb_build_object('poolId', $1::text, 'memberId', gen_random_uuid()::text), 1, $2)`,
      [poolId, w.pariwarId],
    );
    expect(await step(w)).toBe('completed');
  });

  it('refused ⇒ ⛔ step; under review ⇒ ⛔ step; the review won ⇒ being checked again', async () => {
    const w = await h.world(1);
    await l.clearLegalReview(w);
    const [da, da2, op] = [await h.staff(w, ['district_admin']), await h.staff(w, ['district_admin']), await h.staff(w, ['helpline_operator'])];
    await ok(l.deny(da, w, 'concealment_flag_uphold'));
    expect(await status(w)).toMatchObject({ claim_state: 'denied', request_step: null });
    await ok(l.appeal(op, w));
    expect(await status(w)).toMatchObject({ appeal_status: 'open', request_step: null });
    await ok(h.post(da2, `${h.claimUrl(w)}/appeal/stage1`, { decision: 'reversed', rationale: 'ZZ-S1', disposition_category: 'procedural_correction' }));
    expect(await status(w)).toMatchObject({ appeal_status: 'reversed', request_step: 'being_checked' });
  });

  it('closed because another request went ahead ⇒ closed, and ⛔ why', async () => {
    const w = await h.world(1);
    await inScope(h.td, w.pariwarId, (s) =>
      claim.projectClaimState(s.client, {
        claimCaseId: ids.claimId(w.claimCaseId), pariwarId: ids.pariwarId(w.pariwarId), deceasedMemberId: ids.memberId(w.memberId), intakeChannels: ['helpline'], claimantActorId: null,
        eventType: 'claim.closed',
        payload: { from_state: 'verification_in_progress', to_state: 'closed', trigger: 'suspicion_appeal_allowed', actor: 'system', held_by_claim_case_id: randomUUID(), deceased_member_id: w.memberId } as never,
        actorId: null,
      }),
    );
    const res = await ask(w);
    expect(res.json()).toMatchObject({ claim_state: 'closed', request_step: 'closed', closed_no_response: false });
    expect(res.body).not.toMatch(/suspicion|held_by|trigger/);
  });

  /** The family's whole answer, but for the id. */
  const answerOf = async (w: World) => {
    const { claim_case_id, ...rest } = await status(w);
    expect(claim_case_id).toBe(w.claimCaseId);
    return rest;
  };

  it('⭐ AC7 — one waits for a correction, one has an open doubt, one for a visit about the death, one simply waits: the whole answer is the same but for the id', async () => {
    const worlds = [await h.world(1), await h.world(1), await h.world(1), await h.world(1)] as const;
    for (const w of worlds) await ok(h.approve(await h.staff(w, ['district_admin']), w));
    const [correction, doubt, plain, visit] = worlds;
    await ok(
      h.post(await h.staff(correction, ['pariwar_admin']), `/api/v1/p/${correction.pariwarId}/admin/cycle-freeze/decision`, {
        claim_case_id: correction.claimCaseId, action: 'return_to_district_admin', reason_code: 'other', rationale: 'ZZ-CORRECTION', must_act: 'family',
      }),
    );
    await ok(h.raise(await h.staff(doubt, ['helpline_operator']), doubt));
    await h.td.pool.query(
      `INSERT INTO claim_ground_inspections (claim_case_id, pariwar_id, district, inspection_stage, inspection_site_type, inspector_actor_id, scheduled_at, status)
       VALUES ($1, $2, 'ZZ-VISIT', 'corroboration', 'family_residence', $3, now(), 'scheduled')`,
      [visit.claimCaseId, visit.pariwarId, randomUUID()],
    );
    const answers = [];
    for (const w of worlds) answers.push(await answerOf(w));
    expect(answers[2]).toMatchObject({ claim_state: 'verifier_approved', request_step: 'being_checked' });
    expect(answers[0]).toEqual(answers[2]);
    expect(answers[1]).toEqual(answers[2]);
    expect(answers[3]).toEqual(answers[2]);
    // They are really waiting for something: the claim is under correction, and the doubt is open.
    const count = async (sql: string, id: string) => (await h.td.pool.query(sql, [id])).rowCount;
    const returned = `SELECT 1 FROM claim_state_trustee_decisions WHERE claim_case_id = $1 AND outcome = 'returned_for_correction' AND superseded_at IS NULL`;
    expect([await count(returned, correction.claimCaseId), await count(returned, plain.claimCaseId)]).toEqual([1, 0]);
    expect((await h.view(await h.staff(doubt, ['district_admin']), doubt)).investigations).toHaveLength(1);
  });

  it('⭐ AC7 — after the vote: one was sent on to the nine trustees, one simply waits for its collection: the same whole answer', async () => {
    const [nine, plain] = [await h.world(1), await h.world(1)];
    for (const w of [nine, plain]) {
      await ok(h.approve(await h.staff(w, ['district_admin']), w));
      await ok(h.vote(await h.staff(w, ['pariwar_admin']), w));
    }
    const routed = await h.td.pool.query(
      `INSERT INTO claim_state_trustee_decisions (claim_case_id, pariwar_id, phase, outcome, reason_code, actor_id, actor_display)
       VALUES ($1, $2, 'routing', 'routed_to_r9', 'r9_special_case', $3, 'ZZ-ROUTER')`,
      [nine.claimCaseId, nine.pariwarId, randomUUID()],
    );
    expect(routed.rowCount).toBe(1);
    const waits = await answerOf(plain);
    expect(waits).toMatchObject({ claim_state: 'state_trustee_approved', request_step: 'approved' });
    expect(await answerOf(nine)).toEqual(waits);
  });

  it('another member’s request answers 404 `claim.not_found`, the same as one that is not there', async () => {
    const w = await h.world(1);
    const neighbour = await seedLifecycleMember(h.td, { pariwarId: w.pariwarId });
    for (const res of [await ask(w, neighbour.memberId), await ask({ ...w, claimCaseId: randomUUID() })]) {
      expect([res.statusCode, errCode(res)]).toEqual([404, 'claim.not_found']);
    }
  });
});

// Story 6.44 (AC1, AC4; Tasks 1.2, 1.3) — the step of a family's request, read from the database: the pool, the confirmed payment, the member found alive. Live DB, per-test
// ROLLBACK, in app scope. Each "nothing" stands beside a control that differs only in that fact.

import { randomUUID } from 'node:crypto';

import { drizzle } from 'drizzle-orm/node-postgres';
import { describe, expect, it } from 'vitest';

import { flagClaimForFraudInvestigation, getClaimCase, readRequestStep, recordFraudFinding } from '../../../src/claim/index.js';
import { CONFIRMED_EVENT_TYPE, listConfirmedContributorsForPool, poolHasLiveConfirmation } from '../../../src/contribution/read.js';
import {
  claimFraudInvestigationStepId,
  claimNomineeFindingId,
  cycleFreezeCommitId,
  pariwarId as toPariwarId,
  poolId as toPoolId,
  type ClaimId,
} from '../../../src/ids/index.js';
import { RECONCILIATION_CONFIRMATION_REVERSED_EVENT_TYPE, RECONCILIATION_CONTRIBUTION_REJECTED_EVENT_TYPE } from '../../../src/reconciliation/events.js';
import type { PoolLifecycleState } from '../../../src/schema/pools.js';
import { getTx, hasDatabase, setupLiveDb } from '../../../src/test-utils/integration-setup.js';
import { PARIWAR_A, PARIWAR_B, enterAppScope, seedOpenMemberStream, seedPool } from '../_helpers.js';
import { claimAt, type FixtureState } from './_one-payment-fixtures.js';

const A = toPariwarId(PARIWAR_A);

describe.skipIf(!hasDatabase)('Story 6.44 — the step of a request (live DB)', { timeout: 60_000 }, () => {
  setupLiveDb();

  /** As the superuser, then back in app scope. */
  async function owner<T>(fn: () => Promise<T>): Promise<T> {
    const { client } = getTx();
    await client.query('RESET ROLE');
    const out = await fn();
    await enterAppScope(client, PARIWAR_A);
    return out;
  }
  const death = () => owner(() => seedOpenMemberStream(getTx().tx, PARIWAR_A));
  const at = (mid: string, state: FixtureState): Promise<ClaimId> => claimAt(getTx().client, PARIWAR_A, mid, state, { bare: true });
  const pool = (cid: string, currentState: PoolLifecycleState) => owner(() => seedPool(getTx().tx, PARIWAR_A, { claimCaseId: cid, currentState }));
  const step = async (cid: ClaimId, closedNoResponse = false) => {
    const row = await getClaimCase(getTx().tx, A, cid);
    return readRequestStep(getTx().tx, A, row!, closedNoResponse);
  };

  const event = (pariwarId: string, eventType: string, payload: Record<string, unknown>) =>
    owner(async () => {
      const eventId = randomUUID();
      await getTx().client.query(`INSERT INTO events_log (event_id, stream_id, event_type, payload, event_version, pariwar_id) VALUES ($1, $2, $3, $4, 1, $5)`, [
        eventId, randomUUID(), eventType, payload, pariwarId,
      ]);
      return eventId;
    });
  const pay = (poolId: string, memberId: string = randomUUID(), pariwarId: string = PARIWAR_A) => event(pariwarId, CONFIRMED_EVENT_TYPE, { poolId, memberId });
  const reverse = (poolId: string, reversedConfirmedEventId: string, pariwarId: string = PARIWAR_A) =>
    event(pariwarId, RECONCILIATION_CONFIRMATION_REVERSED_EVENT_TYPE, { poolId, memberId: randomUUID(), reversedConfirmedEventId });

  const finding = (cid: ClaimId) => ({
    claimCaseId: cid, pariwarId: A, stepId: claimFraudInvestigationStepId(randomUUID()), noteCiphertext: 'enc:v1:n', actorId: randomUUID(), actorDisplay: 'Asha', actor: 'operator' as const,
  });
  async function foundAlive(cid: ClaimId, outcome: 'innocent' | 'guilty' = 'innocent'): Promise<void> {
    await flagClaimForFraudInvestigation(getTx().client, finding(cid));
    await recordFraudFinding(getTx().client, { ...finding(cid), outcome, aliveConfirmation: 'in_person', findingId: claimNomineeFindingId(randomUUID()) });
  }

  it('before the vote ⇒ being checked; voted ⇒ approved; committed with ⛔ pool ⇒ approved; refused ⇒ nothing; closed ⇒ closed', async () => {
    for (const [state, expected] of [
      ['verifier_review', 'being_checked'],
      ['reversed', 'being_checked'],
      ['state_trustee_approved', 'approved'],
      ['approved', 'approved'],
      ['denied', null],
      ['appeal_stage_1', null],
      ['closed', 'closed'],
    ] as const) {
      expect(await step(await at(await death(), state)), state).toBe(expected);
    }
    expect(await step(await at(await death(), 'denied'), true)).toBe('closed');
  });

  it('⭐ approved: spawned, live, closed, settled; a settled one says "completed" only with a confirmed payment', async () => {
    for (const [state, unpaid, paid] of [
      ['spawned', 'approved', 'approved'],
      ['live', 'collection_open', 'collection_open'],
      ['closed', 'collection_closed', 'collection_closed'],
      ['settled', null, 'completed'],
    ] as const) {
      const cid = await at(await death(), 'approved');
      const pid = await pool(cid, state);
      expect(await step(cid), state).toBe(unpaid);
      await pay(pid);
      expect(await step(cid), `${state}, paid`).toBe(paid);
    }
  });

  it('a claim that is itself `settled` reads the settled pool’s payments', async () => {
    const cid = await at(await death(), 'settled');
    expect(await step(cid)).toBeNull();
    const pid = await pool(cid, 'settled');
    expect(await step(cid)).toBeNull();
    await pay(pid);
    expect(await step(cid)).toBe('completed');
  });

  it('⭐ two pools for one claim: live, then closed, then settled, then spawned; with two settled ones a payment in either is enough', async () => {
    for (const [pair, expected] of [
      [['spawned', 'live'], 'collection_open'],
      [['closed', 'live'], 'collection_open'],
      [['settled', 'live'], 'collection_open'],
      [['spawned', 'closed'], 'collection_closed'],
      [['settled', 'closed'], 'collection_closed'],
      [['spawned', 'settled'], 'completed'],
    ] as const) {
      const cid = await at(await death(), 'approved');
      for (const state of pair) await pay(await pool(cid, state));
      expect(await step(cid), pair.join()).toBe(expected);
    }
    const cid = await at(await death(), 'approved');
    await pool(cid, 'settled');
    const second = await pool(cid, 'settled');
    expect(await step(cid)).toBeNull();
    await pay(second);
    expect(await step(cid)).toBe('completed');
  });

  it('a payment into a pool that is ⛔ settled does ⛔ make the settled one paid', async () => {
    const cid = await at(await death(), 'approved');
    await pool(cid, 'settled');
    await pay(await pool(cid, 'spawned'));
    expect(await step(cid)).toBeNull();
  });

  it('a pool of ANOTHER claim, or of another Pariwar, says ⛔ about this one', async () => {
    const cid = await at(await death(), 'approved');
    await pool(randomUUID(), 'live');
    await owner(() => seedPool(getTx().tx, PARIWAR_B, { claimCaseId: cid, currentState: 'live' }));
    expect(await step(cid)).toBe('approved');
    // The filter itself, ⛔ only the row rule of the database: the same read as the superuser.
    await getTx().client.query('RESET ROLE');
    expect(await step(cid)).toBe('approved');
  });

  it('⭐ found alive ⇒ nothing from "Approved" on: on the claim itself, and on another claim of the member', async () => {
    for (const state of ['state_trustee_approved', 'approved', 'settled'] as const) {
      const mid = await death();
      const cid = await at(mid, state);
      const other = await at(mid, 'verifier_review');
      if (state === 'settled') await pay(await pool(cid, 'settled'));
      expect(await step(cid), state).toBe(state === 'settled' ? 'completed' : 'approved');
      await foundAlive(other);
      expect(await step(cid), state).toBeNull();
    }
    const own = await at(await death(), 'approved');
    expect(await step(own)).toBe('approved');
    await foundAlive(own, 'guilty');
    expect((await getClaimCase(getTx().tx, A, own))!.currentState).toBe('approved');
    expect(await step(own)).toBeNull();
  });

  it('a finding OLDER than the claim ⇒ the ordinary step; a finding about another member ⇒ the ordinary step', async () => {
    const mid = await death();
    await foundAlive(await at(mid, 'verifier_review'));
    const cid = await at(mid, 'approved');
    expect(await step(cid), 'the same instant or later counts as later').toBeNull();
    await owner(() => getTx().client.query(`UPDATE claims SET created_at = now() + interval '1 hour' WHERE claim_case_id = $1`, [cid]));
    expect(await step(cid)).toBe('approved');

    const unrelated = await at(await death(), 'approved');
    await foundAlive(await at(await death(), 'verifier_review'));
    expect(await step(unrelated)).toBe('approved');
  });

  describe('is there a confirmed payment?', () => {
    const live = (poolId: string) => poolHasLiveConfirmation(getTx().tx, { pariwarId: A, poolIds: [toPoolId(poolId)] });
    /** ⭐ The answer is the contributors list's: "somebody is on it". */
    async function check(poolId: string, expected: boolean, why: string): Promise<void> {
      expect(await live(poolId), why).toBe(expected);
      const list = await listConfirmedContributorsForPool(getTx().tx, { pariwarId: A, cycleId: cycleFreezeCommitId(randomUUID()), poolId: toPoolId(poolId) });
      expect(list.length > 0, `${why}: the contributors list`).toBe(expected);
    }

    it('⭐ none; entered; entered and rejected; confirmed; reversed; confirmed again; one reversed beside one that stands', async () => {
      const p = randomUUID();
      await check(p, false, 'nobody paid');
      const member = randomUUID();
      await event(PARIWAR_A, 'contribution.utr-attested', { poolId: p, memberId: member });
      await check(p, false, 'a number entered, ⛔ confirmed');
      await event(PARIWAR_A, RECONCILIATION_CONTRIBUTION_REJECTED_EVENT_TYPE, { poolId: p, memberId: member });
      await check(p, false, 'the same number, rejected');
      const first = await pay(p, member);
      await check(p, true, 'confirmed');
      await reverse(p, first);
      await check(p, false, 'reversed');
      await pay(p, member);
      await check(p, true, 'confirmed again');

      const q = randomUUID();
      const gone = await pay(q);
      await reverse(q, gone);
      await check(q, false, 'the only one reversed');
      await pay(q);
      await check(q, true, 'another member’s stands');
    });

    it('a reversal of another payment, of another pool or of another Pariwar takes ⛔ back; a payment without a member is ⛔ one', async () => {
      const p = randomUUID();
      const paid = await pay(p);
      await reverse(p, randomUUID());
      await reverse(randomUUID(), paid);
      await reverse(p, paid, PARIWAR_B);
      await check(p, true, 'none of the three names it here');

      const q = randomUUID();
      await pay(q, undefined, PARIWAR_B);
      await event(PARIWAR_A, CONFIRMED_EVENT_TYPE, { poolId: q });
      await event(PARIWAR_A, CONFIRMED_EVENT_TYPE, { poolId: q, memberId: '' });
      await check(q, false, 'another Pariwar’s, and two without a member');
      await getTx().client.query('RESET ROLE');
      expect(await live(q), 'the filter itself, as the superuser').toBe(false);
    });

    it('⛔ pool ⇒ no, and ⛔ question to the database', async () => {
      const asked: string[] = [];
      const db = drizzle(getTx().client, { logger: { logQuery: (q) => void asked.push(q) } });
      expect(await poolHasLiveConfirmation(db as never, { pariwarId: A, poolIds: [] })).toBe(false);
      expect(asked).toEqual([]);
    });

    it('⭐ as the app role both indexes of migration 0185 carry the read, with the reference as a key', async () => {
      const { client } = getTx();
      const p = randomUUID();
      // The pool is one of forty: with nothing but its own events in the table any index would do, and the plan would say ⛔ anything.
      await owner(async () => {
        await client.query(
          `INSERT INTO events_log (stream_id, event_type, payload, event_version, pariwar_id)
           SELECT gen_random_uuid(), 'contribution.confirmed',
                  jsonb_build_object('poolId', CASE WHEN n % 40 = 0 THEN $1::text ELSE '00000000-0000-4000-8000-0000000000' || lpad((n % 40)::text, 2, '0') END, 'memberId', gen_random_uuid()::text),
                  1, $2
             FROM generate_series(1, 20000) AS n`,
          [p, PARIWAR_A],
        );
        await client.query('ANALYZE events_log');
      });
      const statements: { query: string; params: unknown[] }[] = [];
      const db = drizzle(client, { logger: { logQuery: (query, params) => void statements.push({ query, params }) } });
      expect(await poolHasLiveConfirmation(db as never, { pariwarId: A, poolIds: [toPoolId(p)] })).toBe(true);
      expect(statements).toHaveLength(1);
      expect((await client.query<{ r: string }>('SELECT current_user::text AS r')).rows[0]!.r).toBe('twt_app');
      const plan = JSON.stringify((await client.query(`EXPLAIN (FORMAT JSON) ${statements[0]!.query}`, statements[0]!.params)).rows);
      expect(plan).toContain('contribution_acted_pool_member_idx');
      expect(plan).toContain('contribution_reversed_pool_reference_idx');
      expect(plan).toMatch(/"Index Cond":"[^"]*contribution_pool_id/);
      expect(plan).toMatch(/"Index Cond":"[^"]*contribution_reversed_event_id/);
    });
  });
});

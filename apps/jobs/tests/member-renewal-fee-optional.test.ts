// Story 3.17 (DL7; AC 10) — renewal while the joining fee is OPTIONAL (the default). Live DB (:5433), SEEDED streams
// (grace is unreachable in production — row `3-14` makes `active` reachable).
//
//   · fee optional (no version row): an `active` candidate past `valid_through` gets the Day-0 marker but ⛔ `grace_entered`
//     and ⛔ reminder; an `active-in-grace` candidate past +91 days gets ⛔ `grace_expired`;
//   · a switch read ERROR skips that Pariwar's candidates (grace, expiry, reminders) and the next Pariwar's are processed;
//   · the switch is read ONCE per Pariwar per tick (⛔ a per-member read);
//   · a Pariwar where the fee is required does not change a candidate of another Pariwar.
// Every tick runs with the cron wrapper's own reader (`createJoiningFeeRequiredReader`); `resolve` is wrapped only to
// count or to throw for ONE Pariwar.

import { randomUUID } from 'node:crypto';

import { featureFlags, ids, member, withPariwarScope, createDb, type CreatedDb } from '@twt/domain';
import type pg from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { createJoiningFeeRequiredReader, JOINING_FEE_REQUIRED_FLAG } from '../src/member-renewal-lifecycle.js';

const DATABASE_URL = process.env['DATABASE_URL'];
const hasDatabase = Boolean(DATABASE_URL);
const DAY_MS = 24 * 60 * 60 * 1000;
type Json = Record<string, unknown>;

function sequenceFor(target: 'active' | 'active-in-grace'): Array<[string, Json]> {
  const seq: Array<[string, Json]> = [
    ['member.signup_initiated', { from_state: null, to_state: 'pending-kyc', trigger: 'signup', actor: 'member' }],
    ['member.kyc_manual_fallback', { from_state: 'pending-kyc', to_state: 'pending-fee', trigger: 'kyc_manual', actor: 'member', reason: 'm' }],
    ['member.joining_submitted', { from_state: 'pending-fee', to_state: 'lock-in', trigger: 'joining_submitted', actor: 'member' }],
    ['member.lock_in_expired', { from_state: 'lock-in', to_state: 'active', trigger: 'expiry', actor: 'system', kyc_verified: true }],
  ];
  if (target === 'active-in-grace') {
    seq.push(['member.grace_entered', { from_state: 'active', to_state: 'active-in-grace', trigger: 'grace', actor: 'system' }]);
  }
  return seq;
}

describe.skipIf(!hasDatabase)('Story 3.17 — renewal while the fee is optional (:5433)', { timeout: 30000 }, () => {
  let pool: pg.Pool;
  let created: CreatedDb;

  beforeAll(() => {
    created = createDb(DATABASE_URL!, { max: 4, ssl: false });
    pool = created.pool;
  });
  afterAll(() => pool.end());

  /** A member at `target` with a (voluntary) payment whose horizon is `validThrough` — the scan is receipt-keyed (F12). */
  async function seed(target: 'active' | 'active-in-grace', validThrough: Date, pariwarId: string = randomUUID()) {
    const memberId = randomUUID();
    await withPariwarScope(pool, pariwarId, async (_tx, client) => {
      for (const [eventType, payload] of sequenceFor(target)) {
        await member.projectMemberState(client, {
          memberId: ids.memberId(memberId), pariwarId: ids.pariwarId(pariwarId), eventType: eventType as never, actorId: memberId, payload,
        });
      }
    });
    await pool.query(
      `INSERT INTO vyawastha_shulk_receipts (member_id, pariwar_id, tr, utr, amount_inr, payment_method, valid_through)
       VALUES ($1, $2, $3, $4, 110, 'upi_intent', $5)`,
      [memberId, pariwarId, `seed-${randomUUID()}`, `${Math.floor(1e11 + Math.random() * 9e11)}`, validThrough.toISOString()],
    );
    return { memberId, pariwarId };
  }

  async function requireFee(pariwarId: string): Promise<void> {
    await pool.query(
      `INSERT INTO feature_flag_versions
         (flag_key, pariwar_id, version, cohort_definition, state, fallback_default, owner, dead_by, effective_from, effective_until, rationale)
       VALUES ($1, $2, 2, '{"clauses":[]}'::jsonb, 'full', false, 'solo-builder', '2027-12-31', '2020-01-01T00:00:00Z', NULL, 'Story 3.17 test: fee required')`,
      [JOINING_FEE_REQUIRED_FLAG, pariwarId],
    );
  }

  async function types(memberId: string): Promise<string[]> {
    const r = await pool.query<{ event_type: string }>(`SELECT event_type FROM events_log WHERE stream_id = $1 ORDER BY event_version`, [memberId]);
    return r.rows.map((x) => x.event_type);
  }

  const tick = (at: Date, opts: Parameters<typeof createJoiningFeeRequiredReader>[1] = {}) =>
    member.runRenewalLifecycleTick(pool, at, { isFeeRequired: createJoiningFeeRequiredReader(at, opts) });

  it('AC 10: fee optional (the default) — the Day-0 marker, but ⛔ grace_entered and ⛔ reminder; ⛔ grace_expired after +91 days', async () => {
    const active = await seed('active', new Date(Date.now() - 30 * DAY_MS)); // +30: a reminder day, past +1
    const inGrace = await seed('active-in-grace', new Date(Date.now() - 92 * DAY_MS)); // past +91
    const result = await tick(new Date());

    const a = await types(active.memberId);
    expect(a).toContain('member.valid_through_reached');
    expect(a).not.toContain('member.grace_entered');
    expect(result.remindersDue.filter((r) => r.memberId === active.memberId)).toHaveLength(0);
    expect(await types(inGrace.memberId)).not.toContain('member.grace_expired');
    expect(result.remindersDue.filter((r) => r.memberId === inGrace.memberId)).toHaveLength(0);
  });

  it('AC 10: a switch read ERROR skips that Pariwar’s candidates, and the next Pariwar’s are processed', async () => {
    const broken = await seed('active', new Date(Date.now() - 30 * DAY_MS));
    const fine = await seed('active', new Date(Date.now() - 30 * DAY_MS));
    await requireFee(broken.pariwarId); // required — so only the ERROR can explain a skip
    await requireFee(fine.pariwarId);
    const errors: string[] = [];
    const result = await tick(new Date(), {
      resolve: (async (...args: Parameters<typeof featureFlags.resolveFlagAudited>) => {
        if (String(args[2]) === broken.pariwarId) throw new Error('flag store unreachable (test)');
        return featureFlags.resolveFlagAudited(...args);
      }) as typeof featureFlags.resolveFlagAudited,
      onError: (p) => errors.push(p),
    });
    expect(errors).toEqual([broken.pariwarId]);
    expect(await types(broken.memberId)).not.toContain('member.grace_entered');
    expect(result.remindersDue.filter((r) => r.memberId === broken.memberId)).toHaveLength(0);
    expect(await types(fine.memberId)).toContain('member.grace_entered');
    expect(result.remindersDue.filter((r) => r.memberId === fine.memberId)).toHaveLength(1);
  });

  it('AC 10: the switch is read ONCE per Pariwar per tick', async () => {
    const p = randomUUID();
    await seed('active', new Date(Date.now() - 2 * DAY_MS), p);
    await seed('active', new Date(Date.now() - 2 * DAY_MS), p);
    await seed('active-in-grace', new Date(Date.now() - 92 * DAY_MS), p);
    await requireFee(p);
    let readsForP = 0;
    await tick(new Date(), {
      resolve: (async (...args: Parameters<typeof featureFlags.resolveFlagAudited>) => {
        if (String(args[2]) === p) readsForP += 1;
        return featureFlags.resolveFlagAudited(...args);
      }) as typeof featureFlags.resolveFlagAudited,
    });
    expect(readsForP).toBe(1);
  });

  it('AC 10: a Pariwar where the fee is required does not change a candidate of another Pariwar', async () => {
    const required = await seed('active', new Date(Date.now() - 2 * DAY_MS));
    const optional = await seed('active', new Date(Date.now() - 2 * DAY_MS));
    await requireFee(required.pariwarId);
    await tick(new Date());
    expect(await types(required.memberId)).toContain('member.grace_entered');
    expect(await types(optional.memberId)).not.toContain('member.grace_entered');
    expect(await types(optional.memberId)).toContain('member.valid_through_reached');
  });
});

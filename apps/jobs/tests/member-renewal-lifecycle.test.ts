// Renewal-lifecycle cron — Story 3.8 (Task 5; AC1/AC3). Live DB (:5433).
//
// Exercises the @twt/domain tick core (`runRenewalLifecycleTick`) directly with a controlled `now`
// (the cron's worker body is a thin wrapper that just publishes the returned reminders). Asserts:
//   · grace_entered fires on the on-time night, P + 1 d to P + 2 d (active → active-in-grace) + the Day-0 valid_through_reached marker
//     (⭐ Story 3.17a — a member first graced later gets 90 days from that night: `renewal-required-grace.spec.ts`);
//   · grace_expired fires at +91d (active-in-grace → lapsed-unpaid);
//   · re-running the tick emits NO duplicate events (monotonic + idempotent, Decision 4);
//   · the reminder cadence surfaces a nudge at each of +30/60/75/89 and NOT at an off-cadence day.
//
// ⭐ Story 3.19 — the tick scans MEMBERS keyed on the membership year's P (⛔ a receipt's own `valid_through`): every member is
// seeded WITH an anchor (`seedMembershipYearMember`), and each tick is scoped to the member's own Pariwar (`pariwarIds`).
//
// Members are SEEDED committed (own-committing writers accumulate rows) — assert MEMBERSHIP not counts,
// and scope every assertion to a FRESH member's stream so per-stream counts stay deterministic. The tick
// processes ALL candidates in the window; we only inspect the member we seeded.
//
// Story 3.17 (AC 13 (vii)) — the joining fee is OPTIONAL by default, and while it is the tick produces ⛔ grace and ⛔
// reminders. So every Pariwar seeded here has the fee REQUIRED (a Pariwar-scoped `joining_fee_required` at `full`) and
// the tick runs with the production reader — today's path, its assertions unchanged. The optional default is
// `member-renewal-fee-optional.test.ts`'s.

import { member, type CreatedDb } from '@twt/domain';
import { createDb } from '@twt/domain';
import { seedMembershipYearMember } from '@twt/domain/src/test-utils/membership-year-seed.js';
import type pg from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { createJoiningFeeRequiredReader, JOINING_FEE_REQUIRED_FLAG } from '../src/member-renewal-lifecycle.js';

const DATABASE_URL = process.env['DATABASE_URL'];
const hasDatabase = Boolean(DATABASE_URL);
const DAY_MS = 24 * 60 * 60 * 1000;

type SeedState = 'active' | 'active-in-grace';

/** One calendar year (UTC) before `d` — the joining day whose first anniversary is ≈ `d`. */
function yearBefore(d: Date): Date {
  const x = new Date(d);
  x.setUTCFullYear(x.getUTCFullYear() - 1);
  return x;
}

describe.skipIf(!hasDatabase)('member-renewal-lifecycle tick — live DB (:5433)', () => {
  let pool: pg.Pool;
  let created: CreatedDb;

  beforeAll(() => {
    created = createDb(DATABASE_URL!, { max: 4, ssl: false });
    pool = created.pool;
  });
  afterAll(() => pool.end());

  /**
   * ⭐ Story 3.19 — seed a member at `target` whose membership year is paid through ≈ `paidThrough` (P): a DigiLocker joiner
   * (V before L ⇒ A = L) who paid at joining, L one year before; P = G_1 (returned exactly). Fee REQUIRED in their Pariwar.
   */
  async function seed(
    target: SeedState,
    paidThrough: Date,
  ): Promise<{ memberId: string; pariwarId: string; paidThrough: Date }> {
    const joinedAt = yearBefore(paidThrough);
    const s = await seedMembershipYearMember(pool, { state: target, joinedAt, payments: [joinedAt] });
    expect(s.state).toBe(target);
    // Story 3.17 AC 13 (vii) — the fee REQUIRED in this Pariwar (today's renewal). Seeded before the first read (TR13).
    await pool.query(
      `INSERT INTO feature_flag_versions
         (flag_key, pariwar_id, version, cohort_definition, state, fallback_default, owner, dead_by, effective_from, effective_until, rationale)
       VALUES ($1, $2, 2, '{"clauses":[]}'::jsonb, 'full', false, 'solo-builder', '2027-12-31', '2020-01-01T00:00:00Z', NULL, 'Story 3.17 test: fee required')`,
      [JOINING_FEE_REQUIRED_FLAG, s.pariwarId],
    );
    return { memberId: s.memberId, pariwarId: s.pariwarId, paidThrough: member.addMembershipYears(joinedAt, 1) };
  }

  /** Story 3.17 — one tick with the PRODUCTION switch reader (the cron wrapper's). */
  const tick = (at: Date, pariwarIds: readonly string[]) =>
    member.runRenewalLifecycleTick(pool, at, { isFeeRequired: createJoiningFeeRequiredReader(at), pariwarIds });

  async function eventTypes(memberId: string): Promise<string[]> {
    const r = await pool.query<{ event_type: string }>(
      `SELECT event_type FROM events_log WHERE stream_id = $1 ORDER BY event_version`,
      [memberId],
    );
    return r.rows.map((x) => x.event_type);
  }

  async function memberState(memberId: string): Promise<string | undefined> {
    const r = await pool.query<{ state: string }>(`SELECT state FROM members WHERE member_id = $1`, [memberId]);
    return r.rows[0]?.state;
  }

  it('grace_entered at P + 1d (+ Day-0 marker), grace_expired at P + 91d, idempotent re-run', async () => {
    // P 36 hours ago → "now" is the on-time night (P + 1 d ≤ now < P + 2 d) → grace_entered should fire, ending at P + 91 d.
    // (⭐ Story 3.17a: seeded at P + 2 d before — now a LATE grace, 90 days from the tick.)
    const { memberId, pariwarId, paidThrough } = await seed('active', new Date(Date.now() - 1.5 * DAY_MS));

    // Tick 1 (now): active + now >= P+1d → valid_through_reached + grace_entered.
    await tick(new Date(), [pariwarId]);
    expect(await memberState(memberId)).toBe('active-in-grace');
    let types = await eventTypes(memberId);
    expect(types.filter((e) => e === 'member.valid_through_reached')).toHaveLength(1);
    expect(types.filter((e) => e === 'member.grace_entered')).toHaveLength(1);
    expect(types).not.toContain('member.grace_expired');

    // Tick 2 at P + 91d → active-in-grace + past +91d → grace_expired.
    const at91 = member.addUtcDays(paidThrough, 91);
    await tick(at91, [pariwarId]);
    expect(await memberState(memberId)).toBe('lapsed-unpaid');
    types = await eventTypes(memberId);
    expect(types.filter((e) => e === 'member.grace_expired')).toHaveLength(1);

    // Tick 3 (re-run, same now) → no duplicate events (monotonic + idempotent).
    const before = (await eventTypes(memberId)).length;
    await tick(at91, [pariwarId]);
    const after = await eventTypes(memberId);
    expect(after).toHaveLength(before);
    expect(after.filter((e) => e === 'member.valid_through_reached')).toHaveLength(1);
    expect(after.filter((e) => e === 'member.grace_entered')).toHaveLength(1);
    expect(after.filter((e) => e === 'member.grace_expired')).toHaveLength(1);
  });

  it('reminder cadence: a nudge surfaces at P + 30/60/75/89 (keyed on P), and NOT on an off-cadence day', async () => {
    for (const offset of member.RENEWAL_REMINDER_OFFSETS) {
      const { memberId, pariwarId, paidThrough } = await seed('active-in-grace', new Date(Date.now() - offset * DAY_MS));
      const result = await tick(new Date(), [pariwarId]);
      const mine = result.remindersDue.filter((r) => r.memberId === memberId);
      expect(mine).toHaveLength(1);
      expect(mine[0]?.reminderOffsetDays).toBe(offset);
      expect(mine[0]?.validThrough).toEqual(paidThrough);
      expect(mine[0]?.graceRemainingDays).toBeGreaterThan(0);
    }

    // Off-cadence day (+31) → no nudge for this member.
    const { memberId: quietMember, pariwarId } = await seed('active-in-grace', new Date(Date.now() - 31 * DAY_MS));
    const result = await tick(new Date(), [pariwarId]);
    expect(result.remindersDue.filter((r) => r.memberId === quietMember)).toHaveLength(0);
  });
});

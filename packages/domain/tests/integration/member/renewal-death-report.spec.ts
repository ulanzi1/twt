// Story 3.14a (AC3; `2026-12-13-589` DL1 A, `-590`) — the renewal tick sends NO reminder for a member whose death report
// STANDS, and its lifecycle carries on (the Day-0 marker, grace and lapse run as for anyone).
//
// "A death report stands" = the claim module's ONE predicate (`claim/death-report.ts`), read by the tick UNDER the claim-intake
// key (`lockAndReadDeathReport`, step (b)) — the tick keeps that answer and, in step (3)'s offset loop, records the member in
// `deathReported` instead of pushing a `RenewalReminder`. ⛔ A second read.
//
// Own-committing (the tick commits per candidate — the rollback helpers do not apply): fresh Pariwars, every tick scoped with
// `pariwarIds: [p]`, assertions on THIS run's member ids only (`3.19-CR3-W3`). The fee is REQUIRED only by injection
// (`isFeeRequired`) — ⛔ a `joining_fee_required` flag row (other specs' unscoped ticks would read it). Each member's whole
// history is shifted so the tick runs at the REAL `now` (story-validate footgun #82 (b)). ⛔ An assertion on the Day-0 marker:
// other specs run UNSCOPED ticks that write it on these members too. Each leg asserts its fixture's pre-check BEFORE the tick
// (an inert fixture cannot fail — 3.14 R2-P2), and that none of its members was skipped for a lock timeout, a race or a
// failure (a skip must not make "no reminder" pass).

import { randomUUID } from 'node:crypto';

import type pg from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { isDeathReportStanding } from '../../../src/claim/death-report.js';
import { createDb, withPariwarScope } from '../../../src/db.js';
import { memberId as toMemberId, pariwarId as toPariwarId } from '../../../src/ids/index.js';
import {
  runRenewalLifecycleTick,
  type FeeRequiredReader,
  type RenewalTickResult,
} from '../../../src/member/renewal-scheduler.js';
import { seedMembershipYearMember } from '../../../src/test-utils/membership-year-seed.js';

const DATABASE_URL = process.env['DATABASE_URL'];
const hasDatabase = Boolean(DATABASE_URL);
const DAY_MS = 24 * 60 * 60 * 1000;

const required: FeeRequiredReader = async () => true;
const optional: FeeRequiredReader = async () => false;

describe.skipIf(!hasDatabase)('Story 3.14a — the renewal tick withholds reminders for a standing death report (AC3)', { timeout: 30000 }, () => {
  let pool: pg.Pool;
  beforeAll(() => {
    pool = createDb(DATABASE_URL!, { ssl: false, max: 4 }).pool;
  });
  afterAll(() => pool.end());

  /** The joining day for a membership year paid through ≈ `paidThrough` (P) — `renewal-fee-switch.spec.ts`'s helper. */
  function yearBefore(paidThrough: Date): Date {
    const d = new Date(paidThrough);
    d.setUTCFullYear(d.getUTCFullYear() - 1);
    return d;
  }

  /** An `active` member whose membership year is paid through ≈ `paidThrough` — `renewal-fee-switch.spec.ts`'s helper. */
  async function activeMember(pariwarId: string, paidThrough: Date): Promise<string> {
    const joinedAt = yearBefore(paidThrough);
    const s = await seedMembershipYearMember(pool, { pariwarId, state: 'active', joinedAt, payments: [joinedAt], joining: 'submitted' });
    expect(s.state).toBe('active');
    return s.memberId;
  }

  /**
   * ⭐ Story 3.17a — a member graced ON TIME and still in grace: an `active` member first seen at P + 30 d now gets 90 days from that night
   * and no reminder on it (AC1, AC5), so the reminder legs seed the grace itself.
   */
  async function memberInGrace(pariwarId: string, paidThrough: Date): Promise<string> {
    const joinedAt = yearBefore(paidThrough);
    const s = await seedMembershipYearMember(pool, { pariwarId, state: 'active-in-grace', joinedAt, payments: [joinedAt], joining: 'submitted' });
    expect(s.state).toBe('active-in-grace');
    return s.memberId;
  }

  const types = async (memberId: string) =>
    (await pool.query<{ event_type: string }>(`SELECT event_type FROM events_log WHERE stream_id = $1 ORDER BY event_version`, [memberId])).rows.map(
      (r) => r.event_type,
    );

  /** Commit a claim naming `memberId` as the deceased (the lock-in spec's DL4 leg shape). Returns its id. */
  async function fileClaim(pariwarId: string, memberId: string): Promise<string> {
    const claimCaseId = randomUUID();
    const c = await pool.connect();
    try {
      await c.query('BEGIN');
      await c.query(`SET LOCAL app.claim_state_writer = 'on'`);
      await c.query(
        `INSERT INTO claims (claim_case_id, pariwar_id, deceased_member_id, intake_channels, current_state, state_event_version)
         VALUES ($1, $2, $3, ARRAY['member_app']::claim_intake_channel[], 'intake_pending', 1)`,
        [claimCaseId, pariwarId, memberId],
      );
      await c.query(`SET LOCAL app.claim_state_writer = 'off'`);
      await c.query('COMMIT');
    } catch (err) {
      await c.query('ROLLBACK').catch(() => undefined);
      throw err;
    } finally {
      c.release();
    }
    return claimCaseId;
  }

  /** Commit a `member_found_innocent` finding on the claim — the release — in its OWN transaction. */
  async function findInnocent(pariwarId: string, claimCaseId: string): Promise<void> {
    await pool.query(
      `INSERT INTO claim_nominee_findings (finding_id, claim_case_id, pariwar_id, kind, rank, recorded_by_actor_id, recorded_by_display)
       VALUES ($1, $2, $3, 'member_found_innocent', NULL, 'investigator', 'Investigator')`,
      [randomUUID(), claimCaseId, pariwarId],
    );
  }

  const standing = (pariwarId: string, memberId: string) =>
    withPariwarScope(pool, pariwarId, (tx) => isDeathReportStanding(tx, toPariwarId(pariwarId), toMemberId(memberId)));

  /** None of THIS run's members was skipped — a lock-timeout skip, a race or a failure must not make "no reminder" pass. */
  function expectNoneSkipped(r: RenewalTickResult, mine: readonly string[]) {
    for (const m of mine) {
      expect(r.skippedLockTimeout).not.toContain(m);
      expect(r.skippedRaced).not.toContain(m);
      expect(r.failed.map((f) => f.memberId)).not.toContain(m);
      expect(r.unprocessed).not.toContain(m);
    }
  }

  const remindersFor = (r: RenewalTickResult, m: string) => r.remindersDue.filter((x) => x.memberId === m);

  it('AC3 a — P + 30, the fee required: the reported member in grace gets NO reminder and is listed; the control gets one', async () => {
    const p = randomUUID();
    const P = new Date(Date.now() - 30 * DAY_MS);
    const reported = await memberInGrace(p, P);
    const control = await memberInGrace(p, P);
    await fileClaim(p, reported);
    expect(await standing(p, reported)).toBe(true);
    expect(await standing(p, control)).toBe(false);

    const r = await runRenewalLifecycleTick(pool, new Date(), { isFeeRequired: required, pariwarIds: [p] });
    expectNoneSkipped(r, [reported, control]);
    expect(remindersFor(r, reported)).toHaveLength(0);
    expect(r.deathReported).toContain(reported);
    // The control: exactly one reminder, in the same tick (`renewal-fee-switch.spec.ts`'s pin).
    expect(remindersFor(r, control)).toHaveLength(1);
    expect(r.deathReported).not.toContain(control);
  });

  it('AC3 b — the on-time night, P + 36 h (not a reminder day): the lifecycle carries on — the reported member is graced — and is NOT listed — the list counts withheld reminders only', async () => {
    const p = randomUUID();
    const reported = await activeMember(p, new Date(Date.now() - 1.5 * DAY_MS));
    await fileClaim(p, reported);
    expect(await standing(p, reported)).toBe(true);

    const r = await runRenewalLifecycleTick(pool, new Date(), { isFeeRequired: required, pariwarIds: [p] });
    expectNoneSkipped(r, [reported]);
    expect(await types(reported)).toContain('member.grace_entered');
    expect(r.deathReported).not.toContain(reported);
    expect(remindersFor(r, reported)).toHaveLength(0); // a CONTROL here — no reminder is due on P + 36 h for anyone
  });

  it('AC3 c — a report RELEASED by a member_found_innocent finding: the reminder is pushed, nothing listed', async () => {
    const p = randomUUID();
    const released = await memberInGrace(p, new Date(Date.now() - 30 * DAY_MS));
    const claimCaseId = await fileClaim(p, released);
    expect(await standing(p, released)).toBe(true); // the claim alone stands…
    await findInnocent(p, claimCaseId); // …a SECOND transaction…
    expect(await standing(p, released)).toBe(false); // …releases it.

    const r = await runRenewalLifecycleTick(pool, new Date(), { isFeeRequired: required, pariwarIds: [p] });
    expectNoneSkipped(r, [released]);
    expect(remindersFor(r, released)).toHaveLength(1);
    expect(r.deathReported).not.toContain(released);
  });

  it('AC3 d — the fee OPTIONAL, P + 30: no reminder, NOT listed, no grace (the switch returns before step (3))', async () => {
    const p = randomUUID();
    const reported = await activeMember(p, new Date(Date.now() - 30 * DAY_MS));
    await fileClaim(p, reported);
    expect(await standing(p, reported)).toBe(true);

    const r = await runRenewalLifecycleTick(pool, new Date(), { isFeeRequired: optional, pariwarIds: [p] });
    expectNoneSkipped(r, [reported]);
    expect(remindersFor(r, reported)).toHaveLength(0);
    expect(r.deathReported).not.toContain(reported);
    expect(await types(reported)).not.toContain('member.grace_entered');
  });
});

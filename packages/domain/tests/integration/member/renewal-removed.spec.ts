// Story 3.14b (AC4; `2026-12-19-613` DL5 A, confirmed by `2026-12-19-618` Q1 A) — the renewal tick sends NO reminder to a
// REMOVED member, and its lifecycle carries on (the Day-0 marker, grace and lapse run as for anyone).
//
// "Removed" = the ONE predicate (`member/moderation/removed.ts`): the latest moderation ACTION event on the member's own stream,
// in the same Pariwar, is `member.moderation.terminated`. The tick reads it (`isMemberRemoved`, unlocked) only on a MATCHING
// reminder offset and only AFTER 3.14a's death guard, and records the member in `removed` instead of pushing a reminder.
//
// The 3.14a harness (`renewal-death-report.spec.ts`): own-committing (the tick commits per candidate), fresh Pariwars, every
// tick scoped with `pariwarIds: [p]`, assertions on THIS run's ids only (`3.19-CR3-W3`), the fee REQUIRED only by injection,
// each member's whole history shifted so the tick runs at the real `now`. ⚠ `3.14a-CR2-W1`: the clock is read ONCE per leg
// (`now` → P and the tick's instant), so P and the tick cannot straddle an IST midnight; `yearBefore` keeps the calendar-year
// shift because P itself is computed by calendar years (`membership-year.ts` — a 365-day shift would move the reminder day
// whenever a 29 February falls inside the year). Moderation is seeded as LEGAL raw events (suspend THEN terminate — 3.14 R2-P2),
// committed. Each leg asserts its pre-check before the tick and that none of its members was skipped (a skip must not make "no
// reminder" pass).

import { randomUUID } from 'node:crypto';

import type pg from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { createDb, withPariwarScope } from '../../../src/db.js';
import { memberId as toMemberId, pariwarId as toPariwarId } from '../../../src/ids/index.js';
import { isMemberRemoved } from '../../../src/member/moderation/removed.js';
import { runRenewalLifecycleTick, type FeeRequiredReader, type RenewalTickResult } from '../../../src/member/renewal-scheduler.js';
import { seedMembershipYearMember } from '../../../src/test-utils/membership-year-seed.js';

const DATABASE_URL = process.env['DATABASE_URL'];
const hasDatabase = Boolean(DATABASE_URL);
const DAY_MS = 24 * 60 * 60 * 1000;

const required: FeeRequiredReader = async () => true;

const SUSPEND = 'member.moderation.suspended';
const TERMINATE = 'member.moderation.terminated';
const RESTORE = 'member.moderation.restored';

describe.skipIf(!hasDatabase)('Story 3.14b — the renewal tick withholds reminders from a REMOVED member (AC4)', { timeout: 30000 }, () => {
  let pool: pg.Pool;
  beforeAll(() => {
    pool = createDb(DATABASE_URL!, { ssl: false, max: 4 }).pool;
  });
  afterAll(() => pool.end());

  /** The joining day for a membership year paid through ≈ `paidThrough` (P) — the calendar-year shift P itself uses. */
  function yearBefore(paidThrough: Date): Date {
    const d = new Date(paidThrough);
    d.setUTCFullYear(d.getUTCFullYear() - 1);
    return d;
  }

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

  /** Commit moderation events on the member's own stream at the next versions, tagged `pariwarId` (superuser). */
  async function moderate(pariwarId: string, memberId: string, eventTypes: readonly string[]): Promise<void> {
    for (const eventType of eventTypes) {
      await pool.query(
        `INSERT INTO events_log (stream_id, event_type, payload, event_version, actor_id, pariwar_id)
         SELECT $1, $2, $3::jsonb, COALESCE(max(event_version), 0) + 1, NULL, $4 FROM events_log WHERE stream_id = $1`,
        [memberId, eventType, JSON.stringify({ reason_code: 'conduct' }), pariwarId],
      );
    }
  }

  const removedIn = (pariwarId: string, memberId: string) =>
    withPariwarScope(pool, pariwarId, (tx) => isMemberRemoved(tx, toPariwarId(pariwarId), toMemberId(memberId)));

  /** A claim naming `memberId` as the deceased, committed (the 3.14a harness's `fileClaim`). */
  async function fileClaim(pariwarId: string, memberId: string): Promise<void> {
    const c = await pool.connect();
    try {
      await c.query('BEGIN');
      await c.query(`SET LOCAL app.claim_state_writer = 'on'`);
      await c.query(
        `INSERT INTO claims (claim_case_id, pariwar_id, deceased_member_id, intake_channels, current_state, state_event_version)
         VALUES ($1, $2, $3, ARRAY['member_app']::claim_intake_channel[], 'intake_pending', 1)`,
        [randomUUID(), pariwarId, memberId],
      );
      await c.query(`SET LOCAL app.claim_state_writer = 'off'`);
      await c.query('COMMIT');
    } catch (err) {
      await c.query('ROLLBACK').catch(() => undefined);
      throw err;
    } finally {
      c.release();
    }
  }

  function expectNoneSkipped(r: RenewalTickResult, mine: readonly string[]) {
    for (const m of mine) {
      expect(r.skippedLockTimeout).not.toContain(m);
      expect(r.skippedRaced).not.toContain(m);
      expect(r.failed.map((f) => f.memberId)).not.toContain(m);
      expect(r.unprocessed).not.toContain(m);
    }
  }

  const remindersFor = (r: RenewalTickResult, m: string) => r.remindersDue.filter((x) => x.memberId === m);

  it('AC4 a — P + 30, the fee required: the removed member in grace gets NO reminder and is listed; the control gets one', async () => {
    const now = new Date();
    const p = randomUUID();
    const P = new Date(now.getTime() - 30 * DAY_MS);
    const removed = await memberInGrace(p, P);
    const control = await memberInGrace(p, P);
    await moderate(p, removed, [SUSPEND, TERMINATE]);
    expect(await removedIn(p, removed)).toBe(true);
    expect(await removedIn(p, control)).toBe(false);

    const r = await runRenewalLifecycleTick(pool, now, { isFeeRequired: required, pariwarIds: [p] });
    expectNoneSkipped(r, [removed, control]);
    expect(remindersFor(r, removed)).toHaveLength(0);
    expect(r.removed).toContain(removed);
    expect(r.deathReported).not.toContain(removed);
    expect(remindersFor(r, control)).toHaveLength(1);
    expect(r.removed).not.toContain(control);
  });

  it('AC4 b — a SUSPENDED member at P + 30: the reminder is pushed, nothing listed', async () => {
    const now = new Date();
    const p = randomUUID();
    const suspended = await memberInGrace(p, new Date(now.getTime() - 30 * DAY_MS));
    await moderate(p, suspended, [SUSPEND]);
    expect(await removedIn(p, suspended)).toBe(false);

    const r = await runRenewalLifecycleTick(pool, now, { isFeeRequired: required, pariwarIds: [p] });
    expectNoneSkipped(r, [suspended]);
    expect(remindersFor(r, suspended)).toHaveLength(1);
    expect(r.removed).not.toContain(suspended);
  });

  it('AC4 c — the on-time night, P + 36 h (not a reminder day): the lifecycle carries on — the removed member is GRACED like the control — and is NOT listed', async () => {
    const now = new Date();
    const p = randomUUID();
    const removed = await activeMember(p, new Date(now.getTime() - 1.5 * DAY_MS));
    const control = await activeMember(p, new Date(now.getTime() - 1.5 * DAY_MS));
    await moderate(p, removed, [SUSPEND, TERMINATE]);
    expect(await removedIn(p, removed)).toBe(true);

    const r = await runRenewalLifecycleTick(pool, now, { isFeeRequired: required, pariwarIds: [p] });
    expectNoneSkipped(r, [removed, control]);
    // Proof the member reached step (5) — a never-paid / no-anchor fixture would pass doing nothing.
    expect(await types(removed)).toContain('member.grace_entered');
    expect(await types(control)).toContain('member.grace_entered');
    expect(r.neverPaid).not.toContain(removed);
    expect(r.noAnchor).not.toContain(removed);
    expect(r.restoredPaid).not.toContain(removed);
    // The list counts WITHHELD reminders only (the guard sits inside the offset match).
    expect(r.removed).not.toContain(removed);
    expect(remindersFor(r, removed)).toHaveLength(0);
  });

  it('AC4 d — removed AND a standing death report at P + 30: listed in `deathReported` ONLY, no reminder', async () => {
    const now = new Date();
    const p = randomUUID();
    const both = await memberInGrace(p, new Date(now.getTime() - 30 * DAY_MS));
    await moderate(p, both, [SUSPEND, TERMINATE]);
    await fileClaim(p, both);
    expect(await removedIn(p, both)).toBe(true);

    const r = await runRenewalLifecycleTick(pool, now, { isFeeRequired: required, pariwarIds: [p] });
    expectNoneSkipped(r, [both]);
    expect(remindersFor(r, both)).toHaveLength(0);
    expect(r.deathReported).toContain(both);
    expect(r.removed).not.toContain(both);
  });

  it('AC4 e — terminated, then RESTORED, at P + 30: the reminder is pushed, nothing listed', async () => {
    const now = new Date();
    const p = randomUUID();
    const restored = await memberInGrace(p, new Date(now.getTime() - 30 * DAY_MS));
    await moderate(p, restored, [SUSPEND, TERMINATE]);
    expect(await removedIn(p, restored)).toBe(true);
    await moderate(p, restored, [RESTORE]);
    expect(await removedIn(p, restored)).toBe(false);

    const r = await runRenewalLifecycleTick(pool, now, { isFeeRequired: required, pariwarIds: [p] });
    expectNoneSkipped(r, [restored]);
    expect(remindersFor(r, restored)).toHaveLength(1);
    expect(r.removed).not.toContain(restored);
  });

  it('AC4 f — a suspend + terminate pair tagged ANOTHER Pariwar: the reminder IS pushed (superuser — the BYPASSRLS posture)', async () => {
    const now = new Date();
    const a = randomUUID();
    const b = randomUUID();
    const subject = await memberInGrace(a, new Date(now.getTime() - 30 * DAY_MS));
    await moderate(b, subject, [SUSPEND, TERMINATE]);
    // The pool's login is the superuser (RLS bypassed — the jobs posture; `withPariwarScope` sets only `app.pariwar_id`): B's
    // events are visible to the tick's read for A, so only the predicate's Pariwar binding can keep them out.
    expect(await removedIn(b, subject)).toBe(true);
    expect(await removedIn(a, subject)).toBe(false);

    const r = await runRenewalLifecycleTick(pool, now, { isFeeRequired: required, pariwarIds: [a] });
    expectNoneSkipped(r, [subject]);
    expect(remindersFor(r, subject)).toHaveLength(1);
    expect(r.removed).not.toContain(subject);
  });
});

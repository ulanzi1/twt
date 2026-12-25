// Story 3.17 (DL7; AC 10) — the renewal tick's INJECTED `isFeeRequired`, in the domain suite: the tick itself, with
// in-memory readers (the `apps/jobs` reader that reads the real switch has its own legs). Two Pariwars, one tick:
//   · `true` (the fee required) ⇒ today's grace; `false` (optional — the default) ⇒ the Day-0 marker only;
//   · a THROW ⇒ that candidate's grace / reminders skipped this tick, the other Pariwar's still processed;
//   · R18: a member in a state the tick can do nothing for (`lock-in`) is not scanned and never reaches the reader. ⭐ Story 3.17a: a
//     `lapsed-unpaid` one IS scanned and its Pariwar IS asked (a lost payment event, or the fee optional again).
// ⭐ Story 3.17a (Task 1.0) — every tick here is SCOPED (`pariwarIds`): the widened scan, the restore and the lift would otherwise move
// other suites' members.
// Seeded streams, own-committing (the tick commits per candidate) — fresh Pariwars, assertions on THIS run's members.
// ⭐ Story 3.19 — every member is seeded WITH a membership year (`seedMembershipYearMember`): the scan is MEMBER-keyed on P.

import { randomUUID } from 'node:crypto';

import type pg from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { createDb } from '../../../src/db.js';
import {
  runRenewalLifecycleTick,
  selectRenewalCandidates,
  type FeeRequiredReader,
} from '../../../src/member/renewal-scheduler.js';
import { seedMembershipYearMember } from '../../../src/test-utils/membership-year-seed.js';

const DATABASE_URL = process.env['DATABASE_URL'];
const hasDatabase = Boolean(DATABASE_URL);
const DAY_MS = 24 * 60 * 60 * 1000;

describe.skipIf(!hasDatabase)('Story 3.17 — runRenewalLifecycleTick’s injected isFeeRequired (DL7)', { timeout: 30000 }, () => {
  let pool: pg.Pool;
  beforeAll(() => {
    pool = createDb(DATABASE_URL!, { ssl: false, max: 4 }).pool;
  });
  afterAll(() => pool.end());

  /** ⭐ Story 3.19 — a P one year after `joinedAt`: the joining day for a membership year paid through ≈ `paidThrough`. */
  function yearBefore(paidThrough: Date): Date {
    const d = new Date(paidThrough);
    d.setUTCFullYear(d.getUTCFullYear() - 1);
    return d;
  }

  /** An `active` member whose membership year is paid through ≈ `validThrough` (P) — ⭐ Story 3.19: the scan is MEMBER-keyed. */
  async function activeMember(pariwarId: string, validThrough: Date): Promise<string> {
    const joinedAt = yearBefore(validThrough);
    const s = await seedMembershipYearMember(pool, { pariwarId, state: 'active', joinedAt, payments: [joinedAt], joining: 'submitted' });
    expect(s.state).toBe('active');
    return s.memberId;
  }
  const types = async (memberId: string) =>
    (await pool.query<{ event_type: string }>(`SELECT event_type FROM events_log WHERE stream_id = $1 ORDER BY event_version`, [memberId])).rows.map((r) => r.event_type);

  /** A member at `target`, past P all the same. */
  async function memberInState(pariwarId: string, target: 'lock-in' | 'active-in-grace' | 'lapsed-unpaid', validThrough: Date): Promise<string> {
    const joinedAt = yearBefore(validThrough);
    const s = await seedMembershipYearMember(pool, { pariwarId, state: target, joinedAt, payments: [joinedAt], joining: 'submitted' });
    expect(s.state).toBe(target);
    return s.memberId;
  }

  it('two Pariwars: the fee required ⇒ grace and the reminder; optional ⇒ the marker only (⛔ grace, ⛔ reminder)', async () => {
    const pRequired = randomUUID();
    const pOptional = randomUUID();
    // ⭐ Story 3.17a CHANGED this leg deliberately (AC1, AC5): an `active` member first graced 30 days late gets 90 days from tonight and
    // ⛔ reminder tonight (their +30 is 29 days away). The reminder half is shown by a member graced ON TIME, 30 days ago.
    const now = new Date();
    const vt = new Date(now.getTime() - 30 * DAY_MS);
    const mRequired = await activeMember(pRequired, vt);
    const mInGrace = await memberInState(pRequired, 'active-in-grace', vt);
    const mOptional = await activeMember(pOptional, vt);
    const reader: FeeRequiredReader = async (_tx, _client, pariwarId) => String(pariwarId) === pRequired;
    const result = await runRenewalLifecycleTick(pool, now, { isFeeRequired: reader, pariwarIds: [pRequired, pOptional] });

    expect(await types(mRequired)).toContain('member.grace_entered');
    expect(result.remindersDue.filter((r) => r.memberId === mRequired)).toHaveLength(0);
    expect(result.remindersDue.filter((r) => r.memberId === mInGrace)).toHaveLength(1);
    expect(await types(mOptional)).toContain('member.valid_through_reached');
    expect(await types(mOptional)).not.toContain('member.grace_entered');
    expect(result.remindersDue.filter((r) => r.memberId === mOptional)).toHaveLength(0);
  });

  it('a reader that THROWS skips that candidate (marker kept) and the other Pariwar is still processed', async () => {
    const pBroken = randomUUID();
    const pFine = randomUUID();
    const vt = new Date(Date.now() - 2 * DAY_MS);
    const mBroken = await activeMember(pBroken, vt);
    const mFine = await activeMember(pFine, vt);
    const reader: FeeRequiredReader = async (_tx, _client, pariwarId) => {
      if (String(pariwarId) === pBroken) throw new Error('switch unreadable (test)');
      return String(pariwarId) === pFine;
    };
    await runRenewalLifecycleTick(pool, new Date(), { isFeeRequired: reader, pariwarIds: [pBroken, pFine] });
    expect(await types(mBroken)).toContain('member.valid_through_reached');
    expect(await types(mBroken)).not.toContain('member.grace_entered');
    expect(await types(mFine)).toContain('member.grace_entered');
  });

  // R18, ⭐ CHANGED deliberately by Story 3.17a (AC4) — a `lapsed-unpaid` member IS scanned and their Pariwar IS asked: only this tick can
  // find a payment whose event was lost, or a Pariwar that stopped requiring the fee. A `lock-in` member still is neither (so a
  // flag-store outage neither alarms nor logs for a Pariwar whose members are all still joining).
  it('R18: a lock-in member is not scanned and never reaches the reader; a lapsed one and an active one do', async () => {
    const pLockIn = randomUUID();
    const pLapsed = randomUUID();
    const pActive = randomUUID();
    await memberInState(pLockIn, 'lock-in', new Date(Date.now() - 100 * DAY_MS));
    await memberInState(pLapsed, 'lapsed-unpaid', new Date(Date.now() - 200 * DAY_MS));
    await activeMember(pActive, new Date(Date.now() - 30 * DAY_MS));
    const asked = new Set<string>();
    const reader: FeeRequiredReader = async (_tx, _client, pariwarId) => {
      asked.add(String(pariwarId));
      return true; // required: a lapsed, unpaid member stays lapsed
    };
    // The scan: the lock-in member is filtered out by their state.
    const scanned = new Set(
      (await selectRenewalCandidates(pool, new Date(Date.now() + DAY_MS), { pariwarIds: [pLockIn, pLapsed, pActive] })).map((c) => c.pariwarId),
    );
    expect(scanned.has(pActive), 'control: the active member is scanned').toBe(true);
    expect(scanned.has(pLockIn), 'lock-in is not scanned').toBe(false);
    expect(scanned.has(pLapsed), 'lapsed-unpaid is scanned (3.17a)').toBe(true);
    const r = await runRenewalLifecycleTick(pool, new Date(), { isFeeRequired: reader, pariwarIds: [pLockIn, pLapsed, pActive] });
    expect(r.candidates, 'a lapsed, unpaid member of a fee-required Pariwar opens no transaction').toBe(1);
    expect(asked.has(pActive), 'control: the active member’s Pariwar is asked').toBe(true);
    expect(asked.has(pLockIn), 'lock-in is never asked').toBe(false);
    expect(asked.has(pLapsed), 'lapsed-unpaid is asked (3.17a)').toBe(true);
  });
});

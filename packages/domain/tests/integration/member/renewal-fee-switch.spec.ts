// Story 3.17 (DL7; AC 10) — the renewal tick's INJECTED `isFeeRequired`, in the domain suite: the tick itself, with
// in-memory readers (the `apps/jobs` reader that reads the real switch has its own legs). Two Pariwars, one tick:
//   · `true` (the fee required) ⇒ today's grace; `false` (optional — the default) ⇒ the Day-0 marker only;
//   · a THROW ⇒ that candidate's grace / reminders skipped this tick, the other Pariwar's still processed;
//   · R18: a candidate in a state that can NEVER be graced or reminded (`lock-in`, `lapsed-unpaid`, …) never reaches the reader.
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

  /** A member at `target` (a state the scheduler cannot grace or remind), past P all the same. */
  async function memberInState(pariwarId: string, target: 'lock-in' | 'lapsed-unpaid', validThrough: Date): Promise<string> {
    const joinedAt = yearBefore(validThrough);
    const s = await seedMembershipYearMember(pool, { pariwarId, state: target, joinedAt, payments: [joinedAt], joining: 'submitted' });
    expect(s.state).toBe(target);
    return s.memberId;
  }

  it('two Pariwars: the fee required ⇒ grace and the reminder; optional ⇒ the marker only (⛔ grace, ⛔ reminder)', async () => {
    const pRequired = randomUUID();
    const pOptional = randomUUID();
    const vt = new Date(Date.now() - 30 * DAY_MS);
    const mRequired = await activeMember(pRequired, vt);
    const mOptional = await activeMember(pOptional, vt);
    // R19 — the tick scans ALL tenants: a Pariwar that is not this test's own gets the NEUTRAL answer `false` (optional — the
    // default; no grace, no reminder), so a member another suite committed is never graced by THIS reader.
    const reader: FeeRequiredReader = async (_tx, _client, pariwarId) => String(pariwarId) === pRequired;
    const result = await runRenewalLifecycleTick(pool, new Date(), { isFeeRequired: reader });

    expect(await types(mRequired)).toContain('member.grace_entered');
    expect(result.remindersDue.filter((r) => r.memberId === mRequired)).toHaveLength(1);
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
    // R19 — `true` ONLY for this test's own healthy Pariwar; a throw ONLY for its own broken one; any OTHER Pariwar (a member
    // another suite committed — the tick scans all tenants) gets the neutral `false` (optional): never graced by this reader.
    const reader: FeeRequiredReader = async (_tx, _client, pariwarId) => {
      if (String(pariwarId) === pBroken) throw new Error('switch unreadable (test)');
      return String(pariwarId) === pFine;
    };
    await runRenewalLifecycleTick(pool, new Date(), { isFeeRequired: reader });
    expect(await types(mBroken)).toContain('member.valid_through_reached');
    expect(await types(mBroken)).not.toContain('member.grace_entered');
    expect(await types(mFine)).toContain('member.grace_entered');
  });

  // R18 — the reader is asked ONLY for the states the scheduler can act on (`active`, `active-in-grace`). A `lock-in` member and a
  // `lapsed-unpaid` member past their P can never be graced or reminded, so a flag-store outage must neither alarm nor log for their
  // Pariwars. ⭐ Story 3.19 (DL6; closes 3.8 W5 at landing) — the MEMBER scan's state pre-filter now keeps them out of the scan
  // itself; the per-candidate state re-read under the key is the second gate. The control: an `active` member's Pariwar IS asked.
  it('R18: a member that can never be graced or reminded (lock-in, lapsed-unpaid) is not scanned and never reaches the reader; an active one does', async () => {
    const pLockIn = randomUUID();
    const pLapsed = randomUUID();
    const pActive = randomUUID();
    await memberInState(pLockIn, 'lock-in', new Date(Date.now() - 100 * DAY_MS));
    await memberInState(pLapsed, 'lapsed-unpaid', new Date(Date.now() - 200 * DAY_MS));
    await activeMember(pActive, new Date(Date.now() - 30 * DAY_MS));
    const asked = new Set<string>();
    const reader: FeeRequiredReader = async (_tx, _client, pariwarId) => {
      asked.add(String(pariwarId));
      return false; // neutral for every Pariwar (R19)
    };
    // The scan (DL6): the active member IS a candidate; the other two are filtered out by their state.
    const scanned = new Set(
      (await selectRenewalCandidates(pool, new Date(Date.now() + DAY_MS), { pariwarIds: [pLockIn, pLapsed, pActive] })).map((c) => c.pariwarId),
    );
    expect(scanned.has(pActive), 'control: the active member is scanned').toBe(true);
    expect(scanned.has(pLockIn), 'lock-in is not scanned').toBe(false);
    expect(scanned.has(pLapsed), 'lapsed-unpaid is not scanned').toBe(false);
    await runRenewalLifecycleTick(pool, new Date(), { isFeeRequired: reader });
    expect(asked.has(pActive), 'control: the active member’s Pariwar is asked').toBe(true);
    expect(asked.has(pLockIn), 'lock-in is never asked').toBe(false);
    expect(asked.has(pLapsed), 'lapsed-unpaid is never asked').toBe(false);
  });
});

// Story 3.17 (DL7; AC 10) — the renewal tick's INJECTED `isFeeRequired`, in the domain suite: the tick itself, with
// in-memory readers (the `apps/jobs` reader that reads the real switch has its own legs). Two Pariwars, one tick:
//   · `true` (the fee required) ⇒ today's grace; `false` (optional — the default) ⇒ the Day-0 marker only;
//   · a THROW ⇒ that candidate's grace / reminders skipped this tick, the other Pariwar's still processed;
//   · R18: a candidate in a state that can NEVER be graced or reminded (`lock-in`, `lapsed-unpaid`, …) never reaches the reader.
// Seeded streams, own-committing (the tick commits per candidate) — fresh Pariwars, assertions on THIS run's members.

import { randomUUID } from 'node:crypto';

import type pg from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { createDb, withPariwarScope } from '../../../src/db.js';
import { memberId as toMemberId, pariwarId as toPariwarId } from '../../../src/ids/index.js';
import { projectMemberState } from '../../../src/member/index.js';
import {
  runRenewalLifecycleTick,
  selectRenewalCandidates,
  type FeeRequiredReader,
} from '../../../src/member/renewal-scheduler.js';

const DATABASE_URL = process.env['DATABASE_URL'];
const hasDatabase = Boolean(DATABASE_URL);
const DAY_MS = 24 * 60 * 60 * 1000;

describe.skipIf(!hasDatabase)('Story 3.17 — runRenewalLifecycleTick’s injected isFeeRequired (DL7)', { timeout: 30000 }, () => {
  let pool: pg.Pool;
  beforeAll(() => {
    pool = createDb(DATABASE_URL!, { ssl: false, max: 4 }).pool;
  });
  afterAll(() => pool.end());

  async function activeMember(pariwarId: string, validThrough: Date): Promise<string> {
    const memberId = randomUUID();
    await withPariwarScope(pool, pariwarId, async (_tx, client) => {
      const seq: Array<[string, Record<string, unknown>]> = [
        ['member.signup_initiated', { from_state: null, to_state: 'pending-kyc', trigger: 'signup', actor: 'member' }],
        ['member.kyc_manual_fallback', { from_state: 'pending-kyc', to_state: 'pending-fee', trigger: 'kyc_manual', actor: 'member', reason: 'm' }],
        ['member.joining_submitted', { from_state: 'pending-fee', to_state: 'lock-in', trigger: 'joining_submitted', actor: 'member' }],
        ['member.lock_in_expired', { from_state: 'lock-in', to_state: 'active', trigger: 'expiry', actor: 'system', kyc_verified: true }],
      ];
      for (const [eventType, payload] of seq) {
        await projectMemberState(client, { memberId: toMemberId(memberId), pariwarId: toPariwarId(pariwarId), eventType: eventType as never, actorId: memberId, payload });
      }
    });
    await pool.query(
      `INSERT INTO vyawastha_shulk_receipts (member_id, pariwar_id, tr, utr, amount_inr, payment_method, valid_through)
       VALUES ($1, $2, $3, $4, 110, 'upi_intent', $5)`,
      [memberId, pariwarId, `seed-${randomUUID()}`, `${Math.floor(1e11 + Math.random() * 9e11)}`, validThrough.toISOString()],
    );
    return memberId;
  }
  const types = async (memberId: string) =>
    (await pool.query<{ event_type: string }>(`SELECT event_type FROM events_log WHERE stream_id = $1 ORDER BY event_version`, [memberId])).rows.map((r) => r.event_type);

  /** A member at `target` (a state the scheduler cannot grace or remind) + a receipt whose horizon is `validThrough` — a CANDIDATE all the same. */
  async function memberInState(pariwarId: string, target: 'lock-in' | 'lapsed-unpaid', validThrough: Date): Promise<string> {
    const memberId = randomUUID();
    const seq: Array<[string, Record<string, unknown>]> = [
      ['member.signup_initiated', { from_state: null, to_state: 'pending-kyc', trigger: 'signup', actor: 'member' }],
      ['member.kyc_manual_fallback', { from_state: 'pending-kyc', to_state: 'pending-fee', trigger: 'kyc_manual', actor: 'member', reason: 'm' }],
      ['member.joining_submitted', { from_state: 'pending-fee', to_state: 'lock-in', trigger: 'joining_submitted', actor: 'member' }],
    ];
    if (target === 'lapsed-unpaid') {
      seq.push(
        ['member.lock_in_expired', { from_state: 'lock-in', to_state: 'active', trigger: 'expiry', actor: 'system', kyc_verified: true }],
        ['member.grace_entered', { from_state: 'active', to_state: 'active-in-grace', trigger: 'grace', actor: 'system' }],
        ['member.grace_expired', { from_state: 'active-in-grace', to_state: 'lapsed-unpaid', trigger: 'grace_expired', actor: 'system' }],
      );
    }
    await withPariwarScope(pool, pariwarId, async (_tx, client) => {
      for (const [eventType, payload] of seq) {
        await projectMemberState(client, { memberId: toMemberId(memberId), pariwarId: toPariwarId(pariwarId), eventType: eventType as never, actorId: memberId, payload });
      }
    });
    await pool.query(
      `INSERT INTO vyawastha_shulk_receipts (member_id, pariwar_id, tr, utr, amount_inr, payment_method, valid_through)
       VALUES ($1, $2, $3, $4, 110, 'upi_intent', $5)`,
      [memberId, pariwarId, `seed-${randomUUID()}`, `${Math.floor(1e11 + Math.random() * 9e11)}`, validThrough.toISOString()],
    );
    return memberId;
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

  // R18 — the reader is asked ONLY for the states the scheduler can act on (`active`, `active-in-grace`). A `lock-in` payer past
  // their receipt horizon and a `lapsed-unpaid` member are CANDIDATES (the scan is receipt-keyed) but nothing can happen to
  // them, so a flag-store outage must neither alarm nor log for their Pariwars. The control: an `active` member's Pariwar IS asked.
  it('R18: a candidate that can never be graced or reminded (lock-in, lapsed-unpaid) never reaches the reader; an active one does', async () => {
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
    // Positive control (fix-diff review): the two never-asked Pariwars really ARE scan candidates (the scan is keyed on the
    // receipt's `valid_through`, not the state) — otherwise "never asked" would hold whether or not the state gate exists.
    const cutoff = new Date(Date.now() + 91 * DAY_MS);
    const candidatePariwars = new Set((await selectRenewalCandidates(pool, cutoff)).map((c) => c.pariwarId));
    expect(candidatePariwars.has(pLockIn), 'control: the lock-in member is a scan candidate').toBe(true);
    expect(candidatePariwars.has(pLapsed), 'control: the lapsed-unpaid member is a scan candidate').toBe(true);
    await runRenewalLifecycleTick(pool, new Date(), { isFeeRequired: reader });
    expect(asked.has(pActive), 'control: the active member’s Pariwar is asked').toBe(true);
    expect(asked.has(pLockIn), 'lock-in is never asked').toBe(false);
    expect(asked.has(pLapsed), 'lapsed-unpaid is never asked').toBe(false);
  });
});

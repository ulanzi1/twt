// Story 3.17 (DL7; AC 10) — the renewal tick's INJECTED `isFeeRequired`, in the domain suite: the tick itself, with
// in-memory readers (the `apps/jobs` reader that reads the real switch has its own legs). Two Pariwars, one tick:
//   · `true` (the fee required) ⇒ today's grace; `false` (optional — the default) ⇒ the Day-0 marker only;
//   · a THROW ⇒ that candidate's grace / reminders skipped this tick, the other Pariwar's still processed.
// Seeded streams, own-committing (the tick commits per candidate) — fresh Pariwars, assertions on THIS run's members.

import { randomUUID } from 'node:crypto';

import type pg from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { createDb, withPariwarScope } from '../../../src/db.js';
import { memberId as toMemberId, pariwarId as toPariwarId } from '../../../src/ids/index.js';
import { projectMemberState } from '../../../src/member/index.js';
import { runRenewalLifecycleTick, type FeeRequiredReader } from '../../../src/member/renewal-scheduler.js';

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

  it('two Pariwars: the fee required ⇒ grace and the reminder; optional ⇒ the marker only (⛔ grace, ⛔ reminder)', async () => {
    const pRequired = randomUUID();
    const pOptional = randomUUID();
    const vt = new Date(Date.now() - 30 * DAY_MS);
    const mRequired = await activeMember(pRequired, vt);
    const mOptional = await activeMember(pOptional, vt);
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
    const reader: FeeRequiredReader = async (_tx, _client, pariwarId) => {
      if (String(pariwarId) === pBroken) throw new Error('switch unreadable (test)');
      return true;
    };
    await runRenewalLifecycleTick(pool, new Date(), { isFeeRequired: reader });
    expect(await types(mBroken)).toContain('member.valid_through_reached');
    expect(await types(mBroken)).not.toContain('member.grace_entered');
    expect(await types(mFine)).toContain('member.grace_entered');
  });
});

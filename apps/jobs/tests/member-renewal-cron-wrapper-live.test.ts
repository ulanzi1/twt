// Story 3.17 (R20; DL7) — the CRON WRAPPER `runMemberRenewalLifecycleTick(boss, deps)` itself, against the live DB (:5433).
//
// `member-renewal-lifecycle.test.ts` and `member-renewal-fee-optional.test.ts` both compose the DOMAIN tick with their own
// `createJoiningFeeRequiredReader(...)`, so the wrapper's own wiring ran under no test: `isFeeRequired: async () => true` (or
// `() => false`), a dropped `onError` → alarm, or a reader built without the `now` the tick uses would pass every leg while
// the test headers said "the production reader". This file calls the REAL wrapper with a FAKE `QueueClient` (it records
// `send`) and a controlled `now` + `onAlarm`, over THREE Pariwars in one tick:
//   · FINE      — the fee REQUIRED, the flag read works  ⇒ `grace_entered` + the +30 reminder is PUBLISHED to RENEWAL_REMINDER;
//   · OPTIONAL  — no flag row (the default), read works  ⇒ the Day-0 marker only; ⛔ grace, ⛔ publish (a wrapper whose reader
//                 were `async () => true` would grace this member);
//   · BROKEN    — the flag READ FAILS (the fee is required there — only the error can explain a skip) ⇒ the Day-0 marker
//                 stays, ⛔ grace, ⛔ publish, and the alarm fires ONCE with the Pariwar id (a wrapper without the alarm
//                 wiring would say nothing).
// The failing read is injected the way `field-worker-notice-emails-live.test.ts` injects its selector fault: `@twt/domain` is
// mocked to wrap `featureFlags.resolveFlagAudited` — a fault ONLY for the Pariwar the leg names; every other read is the REAL
// one. (`createJoiningFeeRequiredReader` takes `resolve` for the live-DB legs of the other file; the wrapper takes no such seam
// — and gains none for a test.)

import { randomUUID } from 'node:crypto';

import { createDb, ids, member, withPariwarScope, type CreatedDb } from '@twt/domain';
import { QUEUE_NAMES, type QueueClient } from '@twt/queue';
import type pg from 'pg';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

import { JOINING_FEE_REQUIRED_FLAG, runMemberRenewalLifecycleTick } from '../src/member-renewal-lifecycle.js';

const DATABASE_URL = process.env['DATABASE_URL'];
const hasDatabase = Boolean(DATABASE_URL);
const DAY_MS = 24 * 60 * 60 * 1000;

// The REAL flag read, unless a leg arms a fault for ONE Pariwar.
const hook = vi.hoisted(() => ({ failFor: null as string | null }));
vi.mock('@twt/domain', async (importActual) => {
  const actual = await importActual<typeof import('@twt/domain')>();
  return {
    ...actual,
    featureFlags: {
      ...actual.featureFlags,
      resolveFlagAudited: (...a: Parameters<typeof actual.featureFlags.resolveFlagAudited>) =>
        hook.failFor !== null && String(a[2]) === hook.failFor
          ? Promise.reject(new Error('flag store unreachable (test)'))
          : actual.featureFlags.resolveFlagAudited(...a),
    },
  };
});

/** A fake queue client that records `send` (the only call the tick's publish step makes) instead of enqueuing. */
function fakeBoss(): { boss: QueueClient; sends: Array<{ name: string; data: Record<string, unknown>; options: Record<string, unknown> }> } {
  const sends: Array<{ name: string; data: Record<string, unknown>; options: Record<string, unknown> }> = [];
  const boss = {
    async send(name: string, data: Record<string, unknown>, options: Record<string, unknown>) {
      sends.push({ name, data, options });
      return 'fake-job-id';
    },
  } as unknown as QueueClient;
  return { boss, sends };
}

describe.skipIf(!hasDatabase)('Story 3.17 — the cron wrapper runMemberRenewalLifecycleTick (R20; live DB :5433)', { timeout: 30000 }, () => {
  let pool: pg.Pool;
  let created: CreatedDb;

  beforeAll(() => {
    created = createDb(DATABASE_URL!, { max: 4, ssl: false });
    pool = created.pool;
  });
  afterAll(() => pool.end());

  /** An `active` member with a (voluntary) payment whose horizon is `validThrough` — the scan is receipt-keyed. */
  async function seedActive(validThrough: Date): Promise<{ memberId: string; pariwarId: string }> {
    const memberId = randomUUID();
    const pariwarId = randomUUID();
    const seq: Array<[string, Record<string, unknown>]> = [
      ['member.signup_initiated', { from_state: null, to_state: 'pending-kyc', trigger: 'signup', actor: 'member' }],
      ['member.kyc_manual_fallback', { from_state: 'pending-kyc', to_state: 'pending-fee', trigger: 'kyc_manual', actor: 'member', reason: 'm' }],
      ['member.joining_submitted', { from_state: 'pending-fee', to_state: 'lock-in', trigger: 'joining_submitted', actor: 'member' }],
      ['member.lock_in_expired', { from_state: 'lock-in', to_state: 'active', trigger: 'expiry', actor: 'system', kyc_verified: true }],
    ];
    await withPariwarScope(pool, pariwarId, async (_tx, client) => {
      for (const [eventType, payload] of seq) {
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

  it('R20: the wrapper — the fee-required Pariwar is graced and its reminder PUBLISHED; the optional one is not; a Pariwar whose flag read FAILS alarms ONCE and is skipped', async () => {
    const validThrough = new Date(Date.now() - 30 * DAY_MS); // +30: a reminder day, past +1
    const fine = await seedActive(validThrough);
    const optional = await seedActive(validThrough);
    const broken = await seedActive(validThrough);
    await requireFee(fine.pariwarId);
    await requireFee(broken.pariwarId); // required — so only the READ ERROR can explain the skip
    const { boss, sends } = fakeBoss();
    const alarms: string[] = [];
    const at = new Date(); // AFTER the seeds (the replay is bounded by `now`)

    hook.failFor = broken.pariwarId;
    let result: member.RenewalTickResult;
    try {
      result = await runMemberRenewalLifecycleTick(boss, { pool, now: () => at, onAlarm: (m) => alarms.push(m) });
    } finally {
      hook.failFor = null;
    }

    // The alarm: once, naming the Pariwar and the cause; honest about what is lost (R18 (b)); and no OTHER Pariwar alarmed.
    const brokenAlarms = alarms.filter((a) => a.includes(broken.pariwarId));
    expect(brokenAlarms).toHaveLength(1);
    expect(brokenAlarms[0]).toContain('joining_fee_required unreadable');
    expect(brokenAlarms[0]).toContain('flag store unreachable (test)');
    expect(brokenAlarms[0]).toContain('not retried');
    expect(alarms.filter((a) => a.includes('joining_fee_required unreadable') && !a.includes(broken.pariwarId))).toEqual([]);

    // FINE — the fee required: today's renewal, through the wrapper's own reader and publish step.
    expect(await types(fine.memberId)).toContain('member.valid_through_reached');
    expect(await types(fine.memberId)).toContain('member.grace_entered');
    expect(result.remindersDue.filter((r) => r.memberId === fine.memberId)).toHaveLength(1);
    const published = sends.filter((s) => s.data['member_id'] === fine.memberId);
    expect(published).toHaveLength(1);
    expect(published[0]?.name).toBe(QUEUE_NAMES.RENEWAL_REMINDER);
    expect(published[0]?.data['reminder_offset_days']).toBe(30);
    expect(published[0]?.options['singletonKey']).toBe(`${fine.memberId}-${validThrough.toISOString().slice(0, 10)}-30`);

    // OPTIONAL — no flag row: the Day-0 marker only (a wrapper whose reader were `async () => true` would grace this member).
    expect(await types(optional.memberId)).toContain('member.valid_through_reached');
    expect(await types(optional.memberId)).not.toContain('member.grace_entered');
    expect(sends.filter((s) => s.data['member_id'] === optional.memberId)).toHaveLength(0);

    // BROKEN — the Day-0 marker stays (a fact); ⛔ grace, ⛔ reminder.
    expect(await types(broken.memberId)).toContain('member.valid_through_reached');
    expect(await types(broken.memberId)).not.toContain('member.grace_entered');
    expect(result.remindersDue.filter((r) => r.memberId === broken.memberId)).toHaveLength(0);
    expect(sends.filter((s) => s.data['member_id'] === broken.memberId)).toHaveLength(0);
  });
});

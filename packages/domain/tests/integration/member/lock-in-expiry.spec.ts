// Story 3.14 (AC1, AC3, AC4, AC6, AC7, AC8; Task 5.2) — the lock-in expiry tick against the live DB.
//
// Own-committing (the tick commits per candidate), so every leg seeds FRESH Pariwars and runs the tick scoped to them
// (`pariwarIds` — the test seam; the live suites run files in parallel and a cross-tenant tick would expire other files'
// fixtures). Every assertion is on THIS run's member ids — never a count across the DB. Seeds go through the projector
// where the schema allows; a malformed marker is a raw insert (the projector would refuse it — that is the point).
// The marker is back-dated as the superuser with triggers off (`session_replication_role = 'replica'`, the
// `correction-closure.spec.ts` precedent) — `occurred_at` is otherwise the seeding transaction's `now()`.

import { randomUUID } from 'node:crypto';

import type pg from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { isDeathReportStanding } from '../../../src/claim/death-report.js';
import { intakeAdvisoryLockKey } from '../../../src/claim/icp-lock.js';
import { createDb, withPariwarScope } from '../../../src/db.js';
import { memberId as toMemberId, pariwarId as toPariwarId } from '../../../src/ids/index.js';
import {
  LockInExpiredPayloadSchema,
  getCurrentMemberState,
  getMemberAccountOverlay,
  lockInUnlockAt,
  projectMemberState,
  runLockInExpiryTick,
  moderation,
  selectLockInExpiryCandidates,
} from '../../../src/member/index.js';

const DATABASE_URL = process.env['DATABASE_URL'];
const hasDatabase = Boolean(DATABASE_URL);
const DAY_MS = 24 * 60 * 60 * 1000;
const POLICY_VERSION = '0e1c0006-0000-4000-8000-000000000006';

type Kyc = { strength: 'aadhaar_kyc' | 'self_declared' | 'documents_uploaded'; trusteeVerified: boolean } | null;
type Marker = 'ok' | 'none' | 'days-15.5' | 'days-1e12' | 'days-huge';

describe.skipIf(!hasDatabase)('Story 3.14 — runLockInExpiryTick (live DB)', { timeout: 60_000 }, () => {
  let pool: pg.Pool;
  beforeAll(() => {
    pool = createDb(DATABASE_URL!, { ssl: false, max: 8 }).pool;
  });
  afterAll(() => pool.end());

  const P = (eventType: string, payload: Record<string, unknown>) => [eventType, payload] as const;

  /**
   * A member in `lock-in` (the Submit path: `joining_submitted`, then the `lock_in_entered` marker, as `enterLockIn` writes
   * them), a KYC row, and the marker back-dated to `enteredAt`.
   */
  async function lockInMember(
    pariwarId: string,
    opts: { enteredAt: Date; days?: number; kyc?: Kyc; marker?: Marker; memberId?: string },
  ): Promise<string> {
    const memberId = opts.memberId ?? randomUUID();
    const days = opts.days ?? 15;
    const marker = opts.marker ?? 'ok';
    const kyc: Kyc = opts.kyc === undefined ? { strength: 'self_declared', trusteeVerified: false } : opts.kyc;
    await withPariwarScope(pool, pariwarId, async (_tx, client) => {
      const seq = [
        P('member.signup_initiated', { from_state: null, to_state: 'pending-kyc', trigger: 'signup', actor: 'member' }),
        P('member.kyc_manual_fallback', { from_state: 'pending-kyc', to_state: 'pending-fee', trigger: 'kyc_manual', actor: 'member', reason: 'm' }),
        P('member.joining_submitted', { from_state: 'pending-fee', to_state: 'lock-in', trigger: 'joining_submitted', actor: 'member' }),
      ];
      if (marker === 'ok') {
        seq.push(
          P('member.lock_in_entered', {
            from_state: 'lock-in', to_state: 'lock-in', trigger: 'lock_in_entered', actor: 'member',
            lock_in_days_at_join: days, lock_in_policy_version: POLICY_VERSION,
          }),
        );
      }
      for (const [eventType, payload] of seq) {
        await projectMemberState(client, {
          memberId: toMemberId(memberId), pariwarId: toPariwarId(pariwarId), eventType: eventType as never, actorId: memberId, payload,
        });
      }
      if (marker === 'days-huge') {
        // R2-P3 — a FULL-SHAPE marker (every audit field, so the strict schema ACCEPTS it) whose day count is an integer too
        // large for a Date: `getLockInClock` returns a clock, `lockInUnlockAt` an Invalid Date. The two raw fixtures below lack
        // the audit fields, so Zod rejects THEM whatever the days value — they exercise the scan's cast guard only.
        await client.query(
          `INSERT INTO events_log (stream_id, event_type, payload, event_version, actor_id, pariwar_id)
           VALUES ($1, 'member.lock_in_entered', $2::jsonb, 4, $1, $3)`,
          [
            memberId,
            JSON.stringify({
              from_state: 'lock-in', to_state: 'lock-in', trigger: 'lock_in_entered', actor: 'member',
              lock_in_days_at_join: 1_000_000_000, lock_in_policy_version: POLICY_VERSION,
            }),
            pariwarId,
          ],
        );
      }
      if (marker === 'days-15.5' || marker === 'days-1e12') {
        // Raw — the projector's strict schema would refuse it. The scan's regex guard must keep it from aborting the scan.
        await client.query(
          `INSERT INTO events_log (stream_id, event_type, payload, event_version, actor_id, pariwar_id)
           VALUES ($1, 'member.lock_in_entered', $2::jsonb, 4, $1, $3)`,
          [memberId, marker === 'days-15.5' ? '{"lock_in_days_at_join": 15.5}' : '{"lock_in_days_at_join": 1e12}', pariwarId],
        );
      }
      if (kyc !== null) {
        await client.query(
          `INSERT INTO member_kyc_profiles
             (member_id, pariwar_id, name_ciphertext, dob_ciphertext, photo_ciphertext, aadhaar_masked_id, verification_strength, source, trustee_verified)
           VALUES ($1, $2, 'enc:v1:name', 'enc:v1:dob', 'enc:v1:photo', NULL, $3, $4, $5)`,
          [memberId, pariwarId, kyc.strength, kyc.strength === 'aadhaar_kyc' ? 'digilocker' : 'manual', kyc.trusteeVerified],
        );
      }
    });
    if (marker !== 'none') await backdateMarker(memberId, opts.enteredAt);
    return memberId;
  }

  async function backdateMarker(memberId: string, at: Date): Promise<void> {
    const c = await pool.connect();
    try {
      await c.query('BEGIN');
      await c.query("SET LOCAL session_replication_role = 'replica'");
      await c.query(`UPDATE events_log SET occurred_at = $2 WHERE stream_id = $1 AND event_type = 'member.lock_in_entered'`, [memberId, at]);
      await c.query('COMMIT');
    } catch (err) {
      await c.query('ROLLBACK').catch(() => undefined);
      throw err;
    } finally {
      c.release();
    }
  }

  async function events(memberId: string) {
    const r = await pool.query<{ event_type: string; payload: Record<string, unknown>; occurred_at: Date; event_version: number }>(
      `SELECT event_type, payload, occurred_at, event_version FROM events_log WHERE stream_id = $1 ORDER BY event_version`,
      [memberId],
    );
    return r.rows;
  }
  const expiries = async (memberId: string) => (await events(memberId)).filter((e) => e.event_type === 'member.lock_in_expired');

  /** The replayed state (unbounded) AND the `members.state` cache — both must agree. */
  async function stateOf(pariwarId: string, memberId: string): Promise<{ replayed: string; cached: string }> {
    return withPariwarScope(pool, pariwarId, async (tx, client) => {
      const replayed = await getCurrentMemberState(tx, toMemberId(memberId));
      const r = await client.query<{ state: string }>(`SELECT state FROM members WHERE member_id = $1`, [memberId]);
      return { replayed, cached: r.rows[0]!.state };
    });
  }

  /**
   * The budget's clock, in ms as the tick reads it: 0 at the start, then 10 s on every later read — so with a 5 s budget the
   * first candidate starts and every later check finds the budget spent. (The budget also caps the SCAN's bounds in REAL ms
   * — R1-P1 — so a fake budget of 1 would time the scan out.)
   */
  const jumpingClock = (): (() => number) => {
    let n = 0;
    return () => (n++ === 0 ? 0 : 10_000);
  };
  const BUDGET_MS = 5_000;

  const dbNow = async (): Promise<Date> => (await pool.query<{ t: Date }>('SELECT clock_timestamp() AS t')).rows[0]!.t;

  it('AC1 / AC3 — verified (DigiLocker, or staff-checked) → active; typed in and unchecked, or no KYC row → pending-valid; payload to_state = the replayed state', async () => {
    const p = randomUUID();
    const entered = new Date(Date.now() - 20 * DAY_MS);
    const digilocker = await lockInMember(p, { enteredAt: entered, kyc: { strength: 'aadhaar_kyc', trusteeVerified: false } });
    const staffChecked = await lockInMember(p, { enteredAt: entered, kyc: { strength: 'self_declared', trusteeVerified: true } });
    const typedIn = await lockInMember(p, { enteredAt: entered, kyc: { strength: 'self_declared', trusteeVerified: false } });
    const uploaded = await lockInMember(p, { enteredAt: entered, kyc: { strength: 'documents_uploaded', trusteeVerified: false } });
    const noKyc = await lockInMember(p, { enteredAt: entered, kyc: null });

    const before = await dbNow();
    const r = await runLockInExpiryTick(pool, new Date(), { pariwarIds: [p] });
    const after = await dbNow();

    expect(r.expiredActive.sort()).toEqual([digilocker, staffChecked].sort());
    expect(r.expiredPendingValid.sort()).toEqual([typedIn, uploaded, noKyc].sort());
    expect(r.failed).toEqual([]);
    for (const [m, want, kycVerified] of [
      [digilocker, 'active', true], [staffChecked, 'active', true],
      [typedIn, 'pending-valid', false], [uploaded, 'pending-valid', false], [noKyc, 'pending-valid', false],
    ] as const) {
      const ev = await expiries(m);
      expect(ev).toHaveLength(1);
      const payload = LockInExpiredPayloadSchema.parse(ev[0]!.payload);
      expect(payload).toEqual({ from_state: 'lock-in', to_state: want, trigger: 'lock_in_expired', actor: 'system', kyc_verified: kycVerified });
      expect(await stateOf(p, m)).toEqual({ replayed: want, cached: want });
      // AC4 — stamped at the real emission time (DB `now()` of the candidate's tx), never a fabricated earlier instant.
      expect(ev[0]!.occurred_at.getTime()).toBeGreaterThanOrEqual(before.getTime() - 5);
      expect(ev[0]!.occurred_at.getTime()).toBeLessThanOrEqual(after.getTime() + 5);
    }
  });

  it('AC2 / AC4 — not early: one ms before the unlock instant nothing happens; at the instant it ends', async () => {
    const p = randomUUID();
    const entered = new Date('2026-11-01T10:15:30.123Z');
    const m = await lockInMember(p, { enteredAt: entered, days: 15 });
    const unlock = lockInUnlockAt(entered, 15);

    // The SQL pre-filter's one-day margin SELECTS it (a DST hour must never exclude a due member) …
    const scanned = await selectLockInExpiryCandidates(pool, new Date(unlock.getTime() - 1 + DAY_MS), { pariwarIds: [p] });
    expect(scanned.map((c) => c.memberId)).toEqual([m]);
    // … and the shared function declines it BEFORE the candidate's transaction (R2-P4): `candidates` counts only members the
    // tick works on — a mutant that drops the in-TypeScript pre-skip makes it 1 and takes the intake key for a 'not due'.
    const early = await runLockInExpiryTick(pool, new Date(unlock.getTime() - 1), { pariwarIds: [p] });
    expect(early.candidates).toBe(0);
    expect([...early.expiredActive, ...early.expiredPendingValid, ...early.skippedNoClock, ...early.skippedRaced]).toEqual([]);
    expect(await expiries(m)).toHaveLength(0);

    const onTime = await runLockInExpiryTick(pool, unlock, { pariwarIds: [p] });
    expect(onTime.candidates).toBe(1);
    expect(onTime.expiredPendingValid).toEqual([m]);
    expect(await expiries(m)).toHaveLength(1);
  });

  it('AC7 — no lower bound: a member overdue for months (a cron outage) is still selected and gets ONE event', async () => {
    const p = randomUUID();
    const m = await lockInMember(p, { enteredAt: new Date(Date.now() - 200 * DAY_MS) });
    const r = await runLockInExpiryTick(pool, new Date(), { pariwarIds: [p] });
    expect(r.expiredPendingValid).toEqual([m]);
    expect(await expiries(m)).toHaveLength(1);
  });

  it('AC4 — not twice: a second tick appends nothing (the scan no longer selects the member)', async () => {
    const p = randomUUID();
    const m = await lockInMember(p, { enteredAt: new Date(Date.now() - 20 * DAY_MS) });
    await runLockInExpiryTick(pool, new Date(), { pariwarIds: [p] });
    const again = await runLockInExpiryTick(pool, new Date(), { pariwarIds: [p] });
    expect(again.candidates).toBe(0);
    expect(await expiries(m)).toHaveLength(1);
  });

  it('AC4 / AC5 (a) — two CONCURRENT ticks on one due member append exactly ONE event (the state guard under the intake key)', async () => {
    const p = randomUUID();
    const m = await lockInMember(p, { enteredAt: new Date(Date.now() - 20 * DAY_MS), kyc: { strength: 'aadhaar_kyc', trusteeVerified: false } });
    // Deterministic: a holder takes the member's intake key FIRST, so BOTH ticks scan (both see the member in `lock-in`)
    // and queue on the key; only when both are seen waiting in `pg_locks` is the holder released. Without this the second
    // tick's scan could run after the first commits and select nothing — the guard would then never be exercised.
    const key = intakeAdvisoryLockKey(toPariwarId(p), toMemberId(m));
    const u = BigInt.asUintN(64, key);
    const classid = Number((u >> 32n) & 0xffffffffn);
    const objid = Number(u & 0xffffffffn);
    const holder = await pool.connect();
    let a: Awaited<ReturnType<typeof runLockInExpiryTick>>;
    let b: Awaited<ReturnType<typeof runLockInExpiryTick>>;
    try {
      await holder.query('BEGIN');
      await holder.query('SELECT pg_advisory_xact_lock($1)', [key.toString()]);
      const both = Promise.all([
        runLockInExpiryTick(pool, new Date(), { pariwarIds: [p], lockTimeoutMs: 20_000 }),
        runLockInExpiryTick(pool, new Date(), { pariwarIds: [p], lockTimeoutMs: 20_000 }),
      ]);
      for (let i = 0; ; i += 1) {
        const w = await pool.query<{ n: string }>(
          `SELECT count(*) AS n FROM pg_locks WHERE locktype = 'advisory' AND NOT granted AND classid = $1::oid AND objid = $2::oid AND objsubid = 1`,
          [classid, objid],
        );
        if (Number(w.rows[0]!.n) === 2) break;
        if (i > 400) throw new Error('both ticks never queued on the intake key');
        await new Promise((r) => setTimeout(r, 25));
      }
      await holder.query('COMMIT');
      [a, b] = await both;
    } finally {
      await holder.query('ROLLBACK').catch(() => undefined);
      holder.release();
    }
    expect(await expiries(m)).toHaveLength(1);
    const won = [...a.expiredActive, ...b.expiredActive];
    const lost = [...a.skippedRaced, ...b.skippedRaced];
    expect(won).toEqual([m]);
    expect(lost).toEqual([m]);
    expect(await stateOf(p, m)).toEqual({ replayed: 'active', cached: 'active' });
  });

  it('DL7 / AC7 — a member with NO marker, and members with malformed days (15.5, 1e12), are skipped + counted and never abort the scan', async () => {
    const p = randomUUID();
    const entered = new Date(Date.now() - 20 * DAY_MS);
    const noMarker = await lockInMember(p, { enteredAt: entered, marker: 'none' });
    const fractional = await lockInMember(p, { enteredAt: entered, marker: 'days-15.5' });
    const huge = await lockInMember(p, { enteredAt: entered, marker: 'days-1e12' });
    const fine = await lockInMember(p, { enteredAt: entered });

    const scanned = await selectLockInExpiryCandidates(pool, new Date(Date.now() + DAY_MS), { pariwarIds: [p] });
    expect(scanned.map((c) => c.memberId).sort()).toEqual([noMarker, fractional, huge, fine].sort()); // the LEFT JOIN returns them
    expect(scanned.find((c) => c.memberId === fractional)?.lockInDays).toBeNull();
    expect(scanned.find((c) => c.memberId === huge)?.lockInDays).toBeNull();

    const r = await runLockInExpiryTick(pool, new Date(), { pariwarIds: [p] });
    expect(r.skippedNoClock.sort()).toEqual([noMarker, fractional, huge].sort());
    expect(r.expiredPendingValid).toEqual([fine]);
    for (const m of [noMarker, fractional, huge]) {
      expect(await expiries(m)).toHaveLength(0);
      expect((await stateOf(p, m)).replayed).toBe('lock-in');
    }
  });

  it('R2-P3 — a Zod-valid marker whose day count is too large for a Date is a counted DL7 skip, never a silent "not due" for ever', async () => {
    const p = randomUUID();
    const entered = new Date(Date.now() - 20 * DAY_MS);
    const huge = await lockInMember(p, { enteredAt: entered, marker: 'days-huge' });
    const fine = await lockInMember(p, { enteredAt: entered });

    // The scan cannot read 10 digits (its regex caps at 6) — it RETURNS the member with a null clock — while the strict schema
    // accepts the payload: the tick's own read gets a clock, and the Invalid Date is what must be caught.
    const scanned = await selectLockInExpiryCandidates(pool, new Date(Date.now() + DAY_MS), { pariwarIds: [p] });
    expect(scanned.find((c) => c.memberId === huge)?.lockInDays).toBeNull();

    const r = await runLockInExpiryTick(pool, new Date(), { pariwarIds: [p] });
    expect(r.skippedNoClock).toEqual([huge]);
    expect(r.expiredPendingValid).toEqual([fine]);
    expect(r.failed).toEqual([]);
    expect((await stateOf(p, huge)).replayed).toBe('lock-in');
  });

  it('DL4 A — a death report, a suspension, a termination or a frozen account does NOT stop the expiry', async () => {
    const p = randomUUID();
    const entered = new Date(Date.now() - 20 * DAY_MS);
    const reported = await lockInMember(p, { enteredAt: entered });
    const suspended = await lockInMember(p, { enteredAt: entered });
    const terminated = await lockInMember(p, { enteredAt: entered });
    const frozen = await lockInMember(p, { enteredAt: entered });
    const c = await pool.connect();
    try {
      await c.query('BEGIN');
      await c.query(`SET LOCAL app.claim_state_writer = 'on'`);
      await c.query(
        `INSERT INTO claims (claim_case_id, pariwar_id, deceased_member_id, intake_channels, current_state, state_event_version)
         VALUES ($1, $2, $3, ARRAY['member_app']::claim_intake_channel[], 'intake_pending', 1)`,
        [randomUUID(), p, reported],
      );
      await c.query(`SET LOCAL app.claim_state_writer = 'off'`);
      // ⚠ `terminate` is only legal FROM `suspended` (`nextModerationStatus('none', 'terminate')` is null, and the overlay fold skips an
      // illegal event as identity) — a lone `terminated` event would leave the member UNMODERATED and this leg could never fail
      // (code review R2-P2). So a terminated member is suspended THEN terminated.
      for (const [m, type] of [
        [suspended, 'member.moderation.suspended'],
        [terminated, 'member.moderation.suspended'],
        [terminated, 'member.moderation.terminated'],
      ] as const) {
        await c.query(
          `INSERT INTO events_log (stream_id, event_type, payload, event_version, actor_id, pariwar_id)
           VALUES ($1, $2, '{}'::jsonb, (SELECT max(event_version) + 1 FROM events_log WHERE stream_id = $1), NULL, $3)`,
          [m, type, p],
        );
      }
      await c.query(
        `INSERT INTO events_log (stream_id, event_type, payload, event_version, actor_id, pariwar_id)
         VALUES ($1, 'claim.member_found_guilty', $2::jsonb, 1, NULL, $3)`,
        [randomUUID(), JSON.stringify({ deceased_member_id: frozen }), p],
      );
      await c.query('COMMIT');
    } catch (err) {
      await c.query('ROLLBACK').catch(() => undefined);
      throw err;
    } finally {
      c.release();
    }
    // Each overlay must READ as set BEFORE the tick — otherwise "does not stop the expiry" proves nothing (R2-P2).
    await withPariwarScope(pool, p, async (tx) => {
      expect(await isDeathReportStanding(tx, toPariwarId(p), toMemberId(reported))).toBe(true);
      expect((await moderation.getCurrentMemberModerationOverlay(tx, toMemberId(suspended))).status).toBe('suspended');
      expect((await moderation.getCurrentMemberModerationOverlay(tx, toMemberId(terminated))).status).toBe('terminated');
      expect((await getMemberAccountOverlay(tx, toMemberId(frozen), new Date(Date.now() + 60_000))).accountFrozen).toBe(true);
    });
    const r = await runLockInExpiryTick(pool, new Date(), { pariwarIds: [p] });
    expect(r.expiredPendingValid.sort()).toEqual([reported, suspended, terminated, frozen].sort());
    expect(r.failed).toEqual([]);
  });

  it('a member not in lock-in is never a candidate; two Pariwars in one tick; a Pariwar outside the list is untouched', async () => {
    const pA = randomUUID();
    const pB = randomUUID();
    const pOther = randomUUID();
    const entered = new Date(Date.now() - 20 * DAY_MS);
    const a = await lockInMember(pA, { enteredAt: entered });
    const b = await lockInMember(pB, { enteredAt: entered });
    const other = await lockInMember(pOther, { enteredAt: entered });
    const r = await runLockInExpiryTick(pool, new Date(), { pariwarIds: [pA, pB] });
    expect(r.expiredPendingValid.sort()).toEqual([a, b].sort());
    expect(await expiries(other)).toHaveLength(0);
    // Now `a` is pending-valid: with a marker long past, it is still never a candidate again.
    const again = await selectLockInExpiryCandidates(pool, new Date(Date.now() + DAY_MS), { pariwarIds: [pA] });
    expect(again).toEqual([]);
  });

  it('AC8 — one failing candidate is reported and does not abort the others; it is retried (and ends) on the next tick', async () => {
    const p = randomUUID();
    const entered = new Date(Date.now() - 20 * DAY_MS);
    const poisoned = await lockInMember(p, { enteredAt: entered });
    const ok1 = await lockInMember(p, { enteredAt: entered });
    const ok2 = await lockInMember(p, { enteredAt: entered });
    const r = await runLockInExpiryTick(pool, new Date(), {
      pariwarIds: [p],
      onAfterKycRead: async (id) => {
        if (id === poisoned) throw new Error('poisoned (test)');
      },
    });
    expect(r.failed).toEqual([{ memberId: poisoned, error: 'poisoned (test)' }]);
    expect(r.expiredPendingValid.sort()).toEqual([ok1, ok2].sort());
    expect(await expiries(poisoned)).toHaveLength(0); // rolled back whole
    const next = await runLockInExpiryTick(pool, new Date(), { pariwarIds: [p] });
    expect(next.expiredPendingValid).toEqual([poisoned]);
  });

  it('AC8 — a candidate whose intake key is held past lock_timeout is skipped + counted, the rest proceed; the next tick ends it', async () => {
    const p = randomUUID();
    const entered = new Date(Date.now() - 20 * DAY_MS);
    const held = await lockInMember(p, { enteredAt: entered });
    const free = await lockInMember(p, { enteredAt: entered });
    const holder = await pool.connect();
    try {
      await holder.query('BEGIN');
      await holder.query('SELECT pg_advisory_xact_lock($1)', [intakeAdvisoryLockKey(toPariwarId(p), toMemberId(held)).toString()]);
      const r = await runLockInExpiryTick(pool, new Date(), { pariwarIds: [p], lockTimeoutMs: 200 });
      expect(r.skippedLockTimeout).toEqual([held]);
      expect(r.expiredPendingValid).toEqual([free]);
      expect(r.failed).toEqual([]);
    } finally {
      await holder.query('ROLLBACK').catch(() => undefined);
      holder.release();
    }
    const next = await runLockInExpiryTick(pool, new Date(), { pariwarIds: [p] });
    expect(next.expiredPendingValid).toEqual([held]);
  });

  it('AC8 — the budget: once spent, the remaining candidates are left (unprocessed) for the next tick; the FIRST candidate always starts (R1-P2)', async () => {
    const p = randomUUID();
    const entered = new Date(Date.now() - 20 * DAY_MS);
    const [m1, m2] = [await lockInMember(p, { enteredAt: entered }), await lockInMember(p, { enteredAt: entered })].sort() as [string, string];
    const r = await runLockInExpiryTick(pool, new Date(), { pariwarIds: [p], budgetMs: BUDGET_MS, elapsedClock: jumpingClock() });
    // elapsed: start 0; the first candidate starts unchecked (progress is guaranteed); the next check reads 10 s ≥ 5 s ⇒ stop.
    expect(r.expiredPendingValid).toEqual([m1]);
    expect(r.unprocessed).toEqual([m2]);
    expect(r.resumeAfter).toBe(m1);
    expect(await expiries(m2)).toHaveLength(0);
    const next = await runLockInExpiryTick(pool, new Date(), { pariwarIds: [p] });
    expect(next.expiredPendingValid).toEqual([m2]);
    expect(next.resumeAfter).toBeNull(); // a full pass — the next tick starts from the beginning
  });

  // ⭐ Story 3.14a (AC7; DL2 A — `3.19-CR2-W1`): R2-P6 used to exempt the FIRST candidate from the abort ("the ring advances"),
  // so an already-cancelled job still expired one member. The first-candidate exemption belongs to the TIME budget only — the
  // fix Story 3.19 round 1 (R1) made in the renewal tick (`renewal-membership-year.spec.ts`, the shape copied here).
  it('R2-P6 — an already-aborted job starts NO candidate: every due member is left unprocessed, nothing appended, resumeAfter null', async () => {
    const p = randomUUID();
    const entered = new Date(Date.now() - 20 * DAY_MS);
    const [m1, m2, m3] = (await Promise.all([lockInMember(p, { enteredAt: entered }), lockInMember(p, { enteredAt: entered }), lockInMember(p, { enteredAt: entered })])).sort() as [string, string, string];
    const aborted = AbortSignal.abort();
    const r = await runLockInExpiryTick(pool, new Date(), { pariwarIds: [p], signal: aborted });
    expect(r.candidates).toBe(3); // FOUND — this tick's `candidates` counts the scan; that none STARTED is asserted below
    expect(r.expiredPendingValid).toEqual([]);
    expect(r.unprocessed).toEqual([m1, m2, m3]);
    expect(r.resumeAfter).toBeNull(); // no `startAfter` was given — nothing to hand back
    for (const m of [m1, m2, m3]) expect(await expiries(m)).toHaveLength(0);
    // Not aborted: ALL THREE finish on the next tick.
    const next = await runLockInExpiryTick(pool, new Date(), { pariwarIds: [p], signal: new AbortController().signal });
    expect(next.expiredPendingValid.sort()).toEqual([m1, m2, m3].sort());
  });

  // ⭐ Story 3.14a (AC7) — the renewal tick's R6: a tick that started NOTHING keeps the ring position it was GIVEN; `null` would
  // reset the caller's ring (the jobs wrapper assigns `progress.startAfter = resumeAfter`) to the lowest id.
  it('R2-P6 — an already-aborted tick GIVEN a ring position hands it back: resumeAfter = startAfter (⛔ null)', async () => {
    const p = randomUUID();
    const entered = new Date(Date.now() - 20 * DAY_MS);
    const [m1, m2, m3] = (await Promise.all([lockInMember(p, { enteredAt: entered }), lockInMember(p, { enteredAt: entered }), lockInMember(p, { enteredAt: entered })])).sort() as [string, string, string];
    const r = await runLockInExpiryTick(pool, new Date(), { pariwarIds: [p], signal: AbortSignal.abort(), startAfter: m1 });
    expect(r.candidates).toBe(3); // FOUND — this tick's `candidates` counts the scan; that none STARTED is asserted below
    expect(r.unprocessed).toEqual([m2, m3, m1]); // the ring order from `startAfter`
    expect(r.resumeAfter).toBe(m1);
    for (const m of [m1, m2, m3]) expect(await expiries(m)).toHaveLength(0);
  });

  // Code review R1-P2: every tick used to start at the lowest member id, so an UNCHANGED prefix of members that never leave
  // (no clock, a persistent failure, a held key) could spend the budget every hour and starve every healthy member after it.
  it('⭐ R1-P2 — budget-limited ticks ADVANCE past an unchanged bad prefix: the SAME bounded budget on the second tick reaches the healthy member', async () => {
    const p = randomUUID();
    const entered = new Date(Date.now() - 20 * DAY_MS);
    const bad = await lockInMember(p, { enteredAt: entered, marker: 'none', memberId: `00000000${randomUUID().slice(8)}` });
    const good = await lockInMember(p, { enteredAt: entered, memberId: `ffffffff${randomUUID().slice(8)}` });
    const tickOnce = async (startAfter?: string) =>
      runLockInExpiryTick(pool, new Date(), {
        pariwarIds: [p],
        budgetMs: BUDGET_MS,
        elapsedClock: jumpingClock(),
        ...(startAfter ? { startAfter } : {}),
      });
    const first = await tickOnce();
    expect(first.skippedNoClock).toEqual([bad]);
    expect(first.unprocessed).toEqual([good]);
    expect(first.resumeAfter).toBe(bad);
    // The control: WITHOUT the resume point the same budget starves `good` again (the defect's shape).
    const control = await tickOnce();
    expect(control.unprocessed).toEqual([good]);
    expect(await expiries(good)).toHaveLength(0);
    // With it, the ring continues AFTER `bad`: `good` starts first and ends.
    const second = await tickOnce(first.resumeAfter!);
    expect(second.expiredPendingValid).toEqual([good]);
    expect(second.unprocessed).toEqual([bad]); // wrapped round, left for the next tick
    expect(second.resumeAfter).toBe(good);
    expect(await stateOf(p, good)).toEqual({ replayed: 'pending-valid', cached: 'pending-valid' });
  });

  // Code review R1-P1: the scan ran on `pool.query` with NO lock / statement bound, before the per-candidate timeouts and the
  // first budget check — a scan blocked on `members` outlived the budget and the job's expiry. ⚠ Holds ACCESS EXCLUSIVE on the
  // shared `members` table for at most ~1 s (parallel files wait, ⛔ fail); ⛔ DDL.
  async function withMembersLocked<T>(body: () => Promise<T>): Promise<T> {
    const holder = await pool.connect();
    try {
      await holder.query('BEGIN');
      await holder.query("SET LOCAL lock_timeout = '5s'");
      await holder.query('LOCK TABLE members IN ACCESS EXCLUSIVE MODE');
      return await body();
    } finally {
      await holder.query('ROLLBACK').catch(() => undefined);
      holder.release();
    }
  }
  /** Run the tick against a held `members` lock; what it did within `windowMs` (⛔ hangs the test when unbounded). */
  async function tickAgainstHeldScan(tickPool: pg.Pool, opts: Parameters<typeof runLockInExpiryTick>[2], windowMs: number) {
    return withMembersLocked(async () => {
      // From HERE: waiting for the table behind a parallel file's transaction is ⛔ the tick's time (it failed CI twice at 6.16a, whose files hold `members` longer).
      const started = Date.now();
      const tick = runLockInExpiryTick(tickPool, new Date(), opts).then(
        () => ({ kind: 'resolved' as const, ms: Date.now() - started }),
        (err: { code?: string }) => ({ kind: 'rejected' as const, code: err.code, ms: Date.now() - started }),
      );
      const timer = new Promise<{ kind: 'pending' }>((r) => setTimeout(() => r({ kind: 'pending' }), windowMs));
      const outcome = await Promise.race([tick, timer]);
      return { outcome, tick };
    });
  }

  it('⭐ R1-P1 — a scan blocked on `members` ends within its own lock / statement bounds and RELEASES its connection', async () => {
    const own = createDb(DATABASE_URL!, { ssl: false, max: 2 }).pool;
    try {
      const { outcome, tick } = await tickAgainstHeldScan(
        own,
        { pariwarIds: [randomUUID()], budgetMs: 60_000, lockTimeoutMs: 100, statementTimeoutMs: 100 },
        1_500,
      );
      await tick; // settles once the holder lets go, whatever happened
      expect(outcome.kind).toBe('rejected');
      expect(['55P03', '57014']).toContain((outcome as { code?: string }).code);
      expect((outcome as { ms: number }).ms).toBeLessThan(1_500);
      // ⭐ released: nothing checked out, nothing waiting — and the pool serves the next tick.
      expect(own.totalCount - own.idleCount).toBe(0);
      expect(own.waitingCount).toBe(0);
      await expect(runLockInExpiryTick(own, new Date(), { pariwarIds: [randomUUID()] })).resolves.toMatchObject({ candidates: 0 });
    } finally {
      await own.end();
    }
  });

  it('⭐ R1-P1 — the tick BUDGET bounds the scan too: generous per-statement bounds, a 150 ms budget ⇒ the scan ends inside it', async () => {
    const own = createDb(DATABASE_URL!, { ssl: false, max: 2 }).pool;
    try {
      const { outcome, tick } = await tickAgainstHeldScan(
        own,
        { pariwarIds: [randomUUID()], budgetMs: 150, lockTimeoutMs: 30_000, statementTimeoutMs: 30_000 },
        1_500,
      );
      await tick;
      expect(outcome.kind).toBe('rejected');
      expect(['55P03', '57014']).toContain((outcome as { code?: string }).code);
      expect(own.totalCount - own.idleCount).toBe(0);
    } finally {
      await own.end();
    }
  });
});

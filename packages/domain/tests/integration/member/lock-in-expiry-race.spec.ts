// Story 3.14 (AC5; Task 5.3) — a staff confirmation can never be lost to the lock-in expiry tick. Deterministic, ⛔ sleeps
// as ordering: every step waits on an observed DATABASE fact (`pg_blocking_pids`, a settled promise), never on time.
//
// The stranding interleave: the tick reads `trustee_verified = false`, staff then flip it and (seeing `lock-in`) emit no
// `member.kyc_completed`, and the tick appends `lock_in_expired` with `kyc_verified = false` ⇒ a VERIFIED member stuck in
// `pending-valid` for ever (staff get `already_verified`; DigiLocker cannot help).
//   (a) THE DEFENCE — the tick takes the member's claim-intake advisory key FIRST (`lockAndReadDeathReport`), the key staff's
//       `recordIdentityValidation` takes first: the two serialise.
//   (b) THE BACKSTOP — `recordIdentityValidation` decides `kyc_completed` from the state REPLAYED after its marker, so a writer
//       that does NOT take the key (stood in for by the test itself — ⛔ the producer, which under (a) would block) cannot strand.
// Each defence has its OWN leg, because the "natural" interleave (leg 1) stays green with either one alone.
//
// Fresh Pariwars, own-committing; the tick is scoped with `pariwarIds` (the live suites run in parallel).

import { randomUUID } from 'node:crypto';

import type pg from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { createDb, setPariwarScope, withPariwarScope } from '../../../src/db.js';
import { memberId as toMemberId, pariwarId as toPariwarId } from '../../../src/ids/index.js';
import {
  getCurrentMemberState,
  projectMemberState,
  recordIdentityValidation,
  runLockInExpiryTick,
  type LockInExpiryTickResult,
  type RecordOtherRouteIdentityValidationInput,
} from '../../../src/member/index.js';

const DATABASE_URL = process.env['DATABASE_URL'];
const hasDatabase = Boolean(DATABASE_URL);
const DAY_MS = 24 * 60 * 60 * 1000;
const TICK_APP = `lie-race-tick-${randomUUID().slice(0, 8)}`;

const CONFIRM: Omit<RecordOtherRouteIdentityValidationInput, 'memberId' | 'pariwarId'> = {
  outcome: 'confirmed',
  evidenceKind: 'photo_id_in_person',
  documentKind: 'voter_id',
  notConfirmedReason: null,
  noteCiphertext: null,
  actorId: randomUUID(),
  actorDisplay: 'Asha District Admin',
  route: 'in_person',
};

function withAppName(url: string, name: string): string {
  return `${url}${url.includes('?') ? '&' : '?'}application_name=${name}`;
}

describe.skipIf(!hasDatabase)('Story 3.14 — AC5: a staff confirmation is never lost to the tick (live DB)', { timeout: 60_000 }, () => {
  let pool: pg.Pool;
  let tickPool: pg.Pool;
  beforeAll(() => {
    pool = createDb(DATABASE_URL!, { ssl: false, max: 8 }).pool;
    tickPool = createDb(withAppName(DATABASE_URL!, TICK_APP), { ssl: false, max: 2 }).pool;
  });
  afterAll(async () => {
    await pool.end();
    await tickPool.end();
  });

  /** A typed-in, unchecked member in `lock-in` whose lock-in ran out 5 days ago (Submit path + back-dated marker). */
  async function dueTypedInMember(pariwarId: string): Promise<string> {
    const memberId = randomUUID();
    await withPariwarScope(pool, pariwarId, async (_tx, client) => {
      const seq: Array<[string, Record<string, unknown>]> = [
        ['member.signup_initiated', { from_state: null, to_state: 'pending-kyc', trigger: 'signup', actor: 'member' }],
        ['member.kyc_manual_fallback', { from_state: 'pending-kyc', to_state: 'pending-fee', trigger: 'kyc_manual', actor: 'member', reason: 'm' }],
        ['member.joining_submitted', { from_state: 'pending-fee', to_state: 'lock-in', trigger: 'joining_submitted', actor: 'member' }],
        ['member.lock_in_entered', { from_state: 'lock-in', to_state: 'lock-in', trigger: 'lock_in_entered', actor: 'member', lock_in_days_at_join: 15, lock_in_policy_version: 'v1' }],
      ];
      for (const [eventType, payload] of seq) {
        await projectMemberState(client, { memberId: toMemberId(memberId), pariwarId: toPariwarId(pariwarId), eventType: eventType as never, actorId: memberId, payload });
      }
      await client.query(
        `INSERT INTO member_kyc_profiles
           (member_id, pariwar_id, name_ciphertext, dob_ciphertext, photo_ciphertext, aadhaar_masked_id, verification_strength, source, trustee_verified)
         VALUES ($1, $2, 'enc:v1:name', 'enc:v1:dob', 'enc:v1:photo', NULL, 'self_declared', 'manual', false)`,
        [memberId, pariwarId],
      );
      await client.query(`INSERT INTO member_postings (member_id, pariwar_id, district, is_retirement) VALUES ($1, $2, 'district-north', false)`, [memberId, pariwarId]);
    });
    const c = await pool.connect();
    try {
      await c.query('BEGIN');
      await c.query("SET LOCAL session_replication_role = 'replica'");
      await c.query(`UPDATE events_log SET occurred_at = $2 WHERE stream_id = $1 AND event_type = 'member.lock_in_entered'`, [memberId, new Date(Date.now() - 20 * DAY_MS)]);
      await c.query('COMMIT');
    } finally {
      c.release();
    }
    return memberId;
  }

  /** The outcome that matters: the replayed state, the flag, and the stream's event types. */
  async function outcome(pariwarId: string, memberId: string) {
    return withPariwarScope(pool, pariwarId, async (tx, client) => {
      const state = await getCurrentMemberState(tx, toMemberId(memberId));
      const k = await client.query<{ trustee_verified: boolean }>(`SELECT trustee_verified FROM member_kyc_profiles WHERE member_id = $1`, [memberId]);
      const ev = await client.query<{ event_type: string }>(`SELECT event_type FROM events_log WHERE stream_id = $1 ORDER BY event_version`, [memberId]);
      return { state, trusteeVerified: k.rows[0]!.trustee_verified, types: ev.rows.map((r) => r.event_type) };
    });
  }

  /** Staff confirm on a dedicated connection, in its own scope transaction. Returns its pid and the settling promise. */
  async function startStaffConfirm(pariwarId: string, memberId: string): Promise<{ pid: number; settled: Promise<unknown>; done: () => boolean }> {
    const s = await pool.connect();
    const pid = (await s.query<{ pid: number }>('SELECT pg_backend_pid() AS pid')).rows[0]!.pid;
    let finished = false;
    const settled = (async () => {
      try {
        await s.query('BEGIN');
        await setPariwarScope(s, pariwarId);
        const r = await recordIdentityValidation(s, { ...CONFIRM, memberId: toMemberId(memberId), pariwarId: toPariwarId(pariwarId) });
        await s.query('COMMIT');
        return r;
      } catch (err) {
        await s.query('ROLLBACK').catch(() => undefined);
        throw err;
      } finally {
        finished = true;
        s.release();
      }
    })();
    settled.catch(() => undefined);
    return { pid, settled, done: () => finished };
  }

  async function blockers(pid: number): Promise<number[]> {
    const r = await pool.query<{ b: number[] }>('SELECT pg_blocking_pids($1) AS b', [pid]);
    return r.rows[0]!.b;
  }
  async function tickPid(): Promise<number | null> {
    const r = await pool.query<{ pid: number }>(`SELECT pid FROM pg_stat_activity WHERE application_name = $1 AND state <> 'idle' LIMIT 1`, [TICK_APP]);
    return r.rows[0]?.pid ?? null;
  }
  async function until(what: string, cond: () => Promise<boolean>): Promise<void> {
    for (let i = 0; i < 800; i += 1) {
      if (await cond()) return;
      await new Promise((r) => setTimeout(r, 10)); // a poll interval — the ORDER comes from `cond`, never from time
    }
    throw new Error(`timed out waiting for: ${what}`);
  }

  it('leg 1 — the natural interleave: staff hold the key and wait on the KYC row; the tick queues behind staff and reads the flipped flag ⇒ active', async () => {
    const p = randomUUID();
    const m = await dueTypedInMember(p);
    // (1) C holds the KYC row.
    const c = await pool.connect();
    const cPid = (await c.query<{ pid: number }>('SELECT pg_backend_pid() AS pid')).rows[0]!.pid;
    await c.query('BEGIN');
    await c.query('SELECT 1 FROM member_kyc_profiles WHERE member_id = $1 FOR UPDATE', [m]);
    let tick: Promise<LockInExpiryTickResult> | null = null;
    try {
      // (2)-(3) S takes the intake key, reads `lock-in`, and blocks at `markKycTrusteeVerified` (on C's row lock).
      const s = await startStaffConfirm(p, m);
      await until('staff blocked on the KYC row', async () => (await blockers(s.pid)).includes(cPid));
      // (4)-(5) the tick starts and queues on the intake key S holds (or settles — it must not).
      tick = runLockInExpiryTick(tickPool, new Date(), { pariwarIds: [p], lockTimeoutMs: 20_000 });
      await until('the tick waits on staff', async () => {
        const t = await tickPid();
        return t !== null && (await blockers(t)).includes(s.pid);
      });
      // (6) release C: S flips, appends its marker (`lock-in`), commits; the tick then reads `trustee_verified = true`.
      await c.query('COMMIT');
      await s.settled;
    } finally {
      await c.query('ROLLBACK').catch(() => undefined);
      c.release();
    }
    const r = await tick!;
    expect(r.expiredActive).toEqual([m]);
    const o = await outcome(p, m);
    expect(o).toMatchObject({ state: 'active', trusteeVerified: true });
    expect(o.types.slice(-2)).toEqual(['member.identity_validation_recorded', 'member.lock_in_expired']);
  });

  it('leg (a) — the DEFENCE: the tick has read the flag as false and holds the key; staff must WAIT, then see `pending-valid` and complete ⇒ active', async () => {
    const p = randomUUID();
    const m = await dueTypedInMember(p);
    let release!: () => void;
    const gate = new Promise<void>((r) => (release = r));
    let parked!: () => void;
    const isParked = new Promise<void>((r) => (parked = r));
    const tick = runLockInExpiryTick(tickPool, new Date(), {
      pariwarIds: [p],
      onAfterKycRead: async () => {
        parked();
        await gate; // the tick has read `trustee_verified = false` and still holds the intake key
      },
    });
    await isParked;
    const s = await startStaffConfirm(p, m);
    // Correct code: S queues on the key the tick holds. With (a) dropped: S runs to completion (flip, marker on `lock-in`, ⛔
    // kyc_completed). Either way, proceed only once one of those is OBSERVED. (⛔ await S's commit here — under correct code
    // that would deadlock: S waits for the tick, the tick waits for the gate.)
    await until('staff queued behind the tick, or staff finished', async () => {
      if (s.done()) return true;
      const t = await tickPid();
      return t !== null && (await blockers(s.pid)).includes(t);
    });
    release();
    const r = await tick;
    await s.settled;
    expect(r.expiredPendingValid).toEqual([m]); // the tick read `false` — correctly, at that moment
    const o = await outcome(p, m);
    // ⭐ The point: the member is NOT stranded. Staff, serialised behind the tick, saw `pending-valid` and completed.
    expect(o).toMatchObject({ state: 'active', trusteeVerified: true });
    expect(o.types.slice(-3)).toEqual(['member.lock_in_expired', 'member.identity_validation_recorded', 'member.kyc_completed']);
  });

  it('leg (b) — the BACKSTOP: a writer that skips the intake key commits `lock_in_expired` between staff’s state read and their marker ⇒ still active', async () => {
    const p = randomUUID();
    const m = await dueTypedInMember(p);
    // (1)-(3) as leg 1: C holds the KYC row; S holds the key, has read `lock-in`, and is blocked at the flag.
    const c = await pool.connect();
    const cPid = (await c.query<{ pid: number }>('SELECT pg_backend_pid() AS pid')).rows[0]!.pid;
    await c.query('BEGIN');
    await c.query('SELECT 1 FROM member_kyc_profiles WHERE member_id = $1 FOR UPDATE', [m]);
    try {
      const s = await startStaffConfirm(p, m);
      await until('staff blocked on the KYC row', async () => (await blockers(s.pid)).includes(cPid));
      // W — the TEST stands in for a future writer that takes no advisory key (⛔ the producer: under (a) it would block on S).
      const w = await pool.connect();
      try {
        await w.query('BEGIN');
        await setPariwarScope(w, p);
        await projectMemberState(w, {
          memberId: toMemberId(m),
          pariwarId: toPariwarId(p),
          eventType: 'member.lock_in_expired',
          payload: { from_state: 'lock-in', to_state: 'pending-valid', trigger: 'lock_in_expired', actor: 'system', kyc_verified: false },
          actorId: null,
        });
        await w.query('COMMIT');
      } finally {
        w.release();
      }
      await c.query('COMMIT');
      await s.settled;
    } finally {
      await c.query('ROLLBACK').catch(() => undefined);
      c.release();
    }
    const o = await outcome(p, m);
    // With (b): S's marker replays `pending-valid` ⇒ `kyc_completed` ⇒ active. Without it: S decides from its `lock-in` read ⇒ stuck.
    expect(o).toMatchObject({ state: 'active', trusteeVerified: true });
    expect(o.types.slice(-3)).toEqual(['member.lock_in_expired', 'member.identity_validation_recorded', 'member.kyc_completed']);
  });
});

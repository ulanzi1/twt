// ⭐ Story 3.19 (Task 6.2) — ONE shared test helper that seeds a member WITH a membership year: the joining stream (through the real
// projector, so `members.state` is the projector's), a `member.lock_in_entered` back-dated to `joinedAt`, a VERIFIED KYC profile with an
// explicit `identity_verified_at` (the 0237 trigger honours an explicit value on INSERT) and one receipt per `payments` instant.
//
// The renewal tick scans MEMBERS keyed on the membership year (`member/membership-year.ts`): a receipt alone is no longer a candidate,
// so every renewal fixture seeds the anchor here. ⚠ A seed without `kyc_verified: true` on `lock_in_expired` leaves the member in
// `pending-valid` (10.19) — this helper always passes it, and returns the state it reached so the caller can assert it.
//
// Runs on a pool whose login may run `SET LOCAL session_replication_role = 'replica'` (the superuser in tests) — the events_log
// append-only guard is a BEFORE UPDATE trigger (0001), and back-dating `occurred_at` is a test-only act. Commits its writes.

import { randomUUID } from 'node:crypto';

import type pg from 'pg';

import { withPariwarScope } from '../db.js';
import * as ids from '../ids/index.js';
import { projectMemberState } from '../member/project.js';

export type MembershipYearSeedState = 'lock-in' | 'active' | 'active-in-grace' | 'lapsed-unpaid';

export interface MembershipYearSeedOptions {
  readonly pariwarId?: string;
  readonly memberId?: string;
  /** The state to reach (default `active`). */
  readonly state?: MembershipYearSeedState;
  /** L — the `lock_in_entered` instant. */
  readonly joinedAt: Date;
  /** V — the profile's `identity_verified_at`; `null` ⇒ an UNVERIFIED typed-in profile (no year). Default: `joinedAt` − 1 day (DigiLocker). */
  readonly identityVerifiedAt?: Date | null;
  /** One receipt per instant (`paid_at`); the receipt's own `valid_through` is `paid_at + 1 year` (DL4 — never read for the year). */
  readonly payments?: readonly Date[];
  /**
   * ⭐ Story 3.17a — `grace_ends_at` on the seeded `member.grace_entered`. Omitted ⇒ the event carries none: an event written before 3.17a
   * (its end reads P + 91 d; for a never-paid seed there is NO known end).
   */
  readonly graceEndsAt?: Date;
  /** The joining event: paid (default when `payments` is non-empty) or submitted. */
  readonly joining?: 'paid' | 'submitted';
}

export interface MembershipYearSeed {
  readonly memberId: string;
  readonly pariwarId: string;
  readonly state: string;
}

type Json = Record<string, unknown>;

/** Seed a member with a membership year — see the header. Committed. */
export async function seedMembershipYearMember(pool: pg.Pool, opts: MembershipYearSeedOptions): Promise<MembershipYearSeed> {
  const memberId = opts.memberId ?? randomUUID();
  const pariwarId = opts.pariwarId ?? randomUUID();
  const target = opts.state ?? 'active';
  const payments = opts.payments ?? [];
  const verifiedAt = opts.identityVerifiedAt === undefined ? new Date(opts.joinedAt.getTime() - 24 * 60 * 60 * 1000) : opts.identityVerifiedAt;
  const joining = opts.joining ?? (payments.length > 0 ? 'paid' : 'submitted');

  const seq: Array<[string, Json]> = [
    ['member.signup_initiated', { from_state: null, to_state: 'pending-kyc', trigger: 'signup', actor: 'member' }],
    ['member.kyc_manual_fallback', { from_state: 'pending-kyc', to_state: 'pending-fee', trigger: 'kyc_manual', actor: 'member', reason: 'm' }],
    joining === 'paid'
      ? ['member.vyawastha_shulk_paid', { from_state: 'pending-fee', to_state: 'lock-in', trigger: 'pay', actor: 'member', utr: 'SEED-UTR-0001', amount_inr: 110, kind: 'signup' }]
      : ['member.joining_submitted', { from_state: 'pending-fee', to_state: 'lock-in', trigger: 'joining_submitted', actor: 'member' }],
    ['member.lock_in_entered', { from_state: 'lock-in', to_state: 'lock-in', trigger: 'lock_in_entered', actor: 'member', lock_in_days_at_join: 15, lock_in_policy_version: 'seed-v1' }],
  ];
  if (target !== 'lock-in') {
    seq.push(['member.lock_in_expired', { from_state: 'lock-in', to_state: 'active', trigger: 'expiry', actor: 'system', kyc_verified: true }]);
  }
  if (target === 'active-in-grace' || target === 'lapsed-unpaid') {
    seq.push(['member.grace_entered', { from_state: 'active', to_state: 'active-in-grace', trigger: 'grace', actor: 'system', ...(opts.graceEndsAt ? { grace_ends_at: opts.graceEndsAt.toISOString() } : {}) }]);
  }
  if (target === 'lapsed-unpaid') {
    seq.push(['member.grace_expired', { from_state: 'active-in-grace', to_state: 'lapsed-unpaid', trigger: 'grace_expired', actor: 'system' }]);
  }

  let state = '';
  await withPariwarScope(pool, pariwarId, async (_tx, client) => {
    for (const [eventType, payload] of seq) {
      const r = await projectMemberState(client, {
        memberId: ids.memberId(memberId),
        pariwarId: ids.pariwarId(pariwarId),
        eventType: eventType as never,
        actorId: memberId,
        payload,
      });
      state = r.state;
    }
  });

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    // The whole joining history at `joinedAt` (the lock-in start, and the events before it) — triggers off for the events_log guard.
    await client.query(`SET LOCAL session_replication_role = 'replica'`);
    await client.query(
      `UPDATE events_log SET occurred_at = $2
        WHERE stream_id = $1
          AND event_type IN ('member.signup_initiated', 'member.kyc_manual_fallback', 'member.vyawastha_shulk_paid',
                             'member.joining_submitted', 'member.lock_in_entered')`,
      [memberId, opts.joinedAt],
    );
    await client.query(`SET LOCAL session_replication_role = 'origin'`);
    await client.query(
      `INSERT INTO member_kyc_profiles
         (member_id, pariwar_id, name_ciphertext, dob_ciphertext, verification_strength, source, trustee_verified, identity_verified_at)
       VALUES ($1, $2, 'enc:v1:name', 'enc:v1:dob', $3, $4, $5, $6)`,
      verifiedAt === null
        ? [memberId, pariwarId, 'self_declared', 'manual', false, null]
        : [memberId, pariwarId, 'aadhaar_kyc', 'digilocker', false, verifiedAt],
    );
    for (const paidAt of payments) {
      const validThrough = new Date(paidAt);
      validThrough.setUTCFullYear(validThrough.getUTCFullYear() + 1);
      await client.query(
        `INSERT INTO vyawastha_shulk_receipts (member_id, pariwar_id, tr, utr, amount_inr, payment_method, paid_at, valid_through)
         VALUES ($1, $2, $3, $4, 110, 'upi_intent', $5, $6)`,
        [memberId, pariwarId, `seed-${randomUUID()}`, `${Math.floor(1e11 + Math.random() * 9e11)}`, paidAt, validThrough],
      );
    }
    await client.query('COMMIT');
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
  return { memberId, pariwarId, state };
}

/**
 * ⭐ Story 3.19 (AC13) — shift a member's WHOLE history back by `days` (events, ⭐ Story 3.17a: a recorded `payload.grace_ends_at` — else a
 * shifted member never lapses —, the profile's `identity_verified_at`, every receipt's `paid_at`), triggers off. Moving only the anchor would leave the receipts' real `paid_at` in a later year. ⚠ Back-dating by UPDATE
 * does not fire `0036`'s validity-cache invalidation (INSERT only) — read validity only after the shift, or clear the cache.
 */
export async function shiftMemberHistory(pool: pg.Pool, memberId: string, days: number): Promise<void> {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query(`SET LOCAL session_replication_role = 'replica'`);
    const interval = `${days} days`;
    await client.query(`UPDATE events_log SET occurred_at = occurred_at - $2::interval WHERE stream_id = $1`, [memberId, interval]);
    // Written back in the `toISOString()` form the payload schema and the tick use.
    await client.query(
      `UPDATE events_log
          SET payload = jsonb_set(payload, '{grace_ends_at}', to_jsonb(to_char(
                ((payload->>'grace_ends_at')::timestamptz - $2::interval) AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')))
        WHERE stream_id = $1 AND payload ? 'grace_ends_at'`,
      [memberId, interval],
    );
    await client.query(
      `UPDATE member_kyc_profiles SET identity_verified_at = identity_verified_at - $2::interval WHERE member_id = $1 AND identity_verified_at IS NOT NULL`,
      [memberId, interval],
    );
    await client.query(`UPDATE vyawastha_shulk_receipts SET paid_at = paid_at - $2::interval WHERE member_id = $1`, [memberId, interval]);
    await client.query('COMMIT');
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

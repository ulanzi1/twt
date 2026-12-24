// Story 6.22d — "EVERY membership" (DL2 A, `-477` Q6 A: "The ban ends every membership"; `-623` Q2 A: the imposing trustee's
// one act ends every membership at once, the member's own Pariwar included).
//
// The membership set = every `member_identities` row sharing the subject's `mobile_blind_index` AT THE IMPOSITION — the only
// cross-Pariwar person key (G11). Read BEFORE the imposing transaction, on `servicePool` (BYPASSRLS — the origin scope cannot see
// the others), so each membership's texts can be encrypted under ITS Pariwar outside the tenant tx (G2, TR12). Inside the tx the
// orchestrator re-confirms each one in its own Pariwar (AC4 — a changed or missing membership aborts with `memberships_changed`).
// ⚠ A membership created in a NEW Pariwar between this read and the commit is ⛔ caught (`6.22d-D3`; G11: no production path makes
// a second membership today).
//
// Per state (DL2 A): `withdrawn` / `anonymized` (already ended) ⇒ key only; already `terminated` ⇒ key only; `suspended` ⇒ terminate;
// every other state ⇒ suspend, then terminate.

import { sql } from 'drizzle-orm';

import type { Db } from '../db.js';
import type { MemberId, PariwarId } from '../ids/index.js';
import { getProducingSuspensionActedAt, isDwellElapsed, resolveModerationDwellPolicy } from '../member/moderation/dwell.js';
import type { MemberLifecycleState } from '../schema/members.js';

/** One membership of the ban's subject, as read before the imposing transaction. */
export interface FraudBanSubjectMembership {
  readonly memberId: MemberId;
  readonly pariwarId: PariwarId;
  /** `members.state` — the lifecycle state. */
  readonly lifecycleState: MemberLifecycleState;
  /** The CURRENT moderation standing from the latest `member_moderation_actions` row (a `restore` ⇒ `none`). */
  readonly moderationStatus: 'none' | 'suspended' | 'terminated';
}

/** What the imposing act does to one membership (DL2 A). */
export type FraudBanMembershipPlan = 'key_only' | 'terminate' | 'suspend_then_terminate';

/** DL2 A's state table. */
export function planFraudBanMembership(m: Pick<FraudBanSubjectMembership, 'lifecycleState' | 'moderationStatus'>): FraudBanMembershipPlan {
  if (m.lifecycleState === 'withdrawn' || m.lifecycleState === 'anonymized') return 'key_only';
  if (m.moderationStatus === 'terminated') return 'key_only';
  if (m.moderationStatus === 'suspended') return 'terminate';
  return 'suspend_then_terminate';
}

/**
 * The subject's memberships by the person key — call with a `servicePool`-bound `Db` (BYPASSRLS; `twt_service` reads
 * `member_identities`, `members` and `member_moderation_actions` — the `resolveMembersByMobile` precedent). The latest moderation
 * act is ordered `acted_at DESC, created_at DESC, moderation_action_id DESC` (G4).
 */
export async function readFraudBanSubjectMemberships(serviceDb: Db, subjectMobileBlindIndex: string): Promise<FraudBanSubjectMembership[]> {
  const result = await serviceDb.execute<{ member_id: string; pariwar_id: string; state: MemberLifecycleState; action: string | null }>(sql`
    SELECT mi.member_id, mi.pariwar_id, m.state, mma.action
      FROM member_identities mi
      JOIN members m ON m.member_id = mi.member_id
      LEFT JOIN LATERAL (
             SELECT a.action
               FROM member_moderation_actions a
              WHERE a.member_id = mi.member_id
              ORDER BY a.acted_at DESC, a.created_at DESC, a.moderation_action_id DESC
              LIMIT 1
           ) mma ON true
     WHERE mi.mobile_blind_index = ${subjectMobileBlindIndex}
     ORDER BY mi.created_at ASC, mi.member_id ASC
  `);
  return (result.rows ?? []).map((r) => ({
    memberId: r.member_id.toLowerCase() as MemberId,
    pariwarId: r.pariwar_id.toLowerCase() as PariwarId,
    lifecycleState: r.state,
    moderationStatus: r.action === 'terminate' ? 'terminated' : r.action === 'suspend' ? 'suspended' : 'none',
  }));
}

/**
 * The IN-SCOPE re-confirmation (AC4): inside the imposing transaction, after the hop to the membership's Pariwar, its identity
 * row must still be visible with the same person key, and its lifecycle state + moderation standing unchanged. `false` ⇒ the
 * orchestrator aborts with `memberships_changed` (retry). ⚠ This read is what guards the HOP itself: a skipped `SET LOCAL` leaves
 * the other Pariwar's row invisible here.
 */
export async function reconfirmFraudBanMembership(
  db: Db,
  expected: FraudBanSubjectMembership,
  subjectMobileBlindIndex: string,
): Promise<boolean> {
  const result = await db.execute<{ state: MemberLifecycleState; action: string | null }>(sql`
    SELECT m.state, mma.action
      FROM member_identities mi
      JOIN members m ON m.member_id = mi.member_id
      LEFT JOIN LATERAL (
             SELECT a.action
               FROM member_moderation_actions a
              WHERE a.member_id = mi.member_id
              ORDER BY a.acted_at DESC, a.created_at DESC, a.moderation_action_id DESC
              LIMIT 1
           ) mma ON true
     WHERE mi.member_id = ${expected.memberId}
       AND mi.pariwar_id = ${expected.pariwarId}
       AND mi.mobile_blind_index = ${subjectMobileBlindIndex}
  `);
  const row = result.rows?.[0];
  if (!row) return false;
  const status = row.action === 'terminate' ? 'terminated' : row.action === 'suspend' ? 'suspended' : 'none';
  return row.state === expected.lifecycleState && status === expected.moderationStatus;
}

// ── The impose form's re-confirmation (AC4; `-099` Q4.2 / Q4.4) ──────────────────────────────────────────────────────────────────

/** What the impose form tells the trustee before they invoke the immediate route (AC4). */
export interface FraudBanImposeContext {
  /** The ORIGIN Pariwar's dwell (`dwell_days` of its moderation dwell policy) — `null` when unprovisioned (⛔ a hard-coded 7 — Q4.4). */
  readonly originDwellDays: number | null;
  /** Memberships ALREADY suspended past THEIR Pariwar's dwell — named separately (the immediate route waives nothing for them). */
  readonly pastDwell: readonly { readonly memberId: MemberId; readonly pariwarId: PariwarId }[];
}

/**
 * The impose form's facts, read on `servicePool` (the subject's memberships span Pariwars — the pre-read's reason): the origin's dwell
 * days and every membership already suspended whose suspension's dwell (under ITS Pariwar's policy) has elapsed at `now`. A read for
 * the form only — the imposing act re-reads everything itself (AC4), so a stale answer here changes no write.
 */
export async function readFraudBanImposeContext(
  serviceDb: Db,
  originPariwarId: PariwarId,
  subjectMobileBlindIndex: string,
  now: Date,
): Promise<FraudBanImposeContext> {
  const origin = await resolveModerationDwellPolicy(serviceDb, originPariwarId, now);
  const memberships = await readFraudBanSubjectMemberships(serviceDb, subjectMobileBlindIndex);
  const pastDwell: { memberId: MemberId; pariwarId: PariwarId }[] = [];
  for (const m of memberships) {
    if (planFraudBanMembership(m) !== 'terminate') continue; // suspended, not yet ended
    const policy = await resolveModerationDwellPolicy(serviceDb, m.pariwarId, now);
    const suspendedAt = await getProducingSuspensionActedAt(serviceDb, m.memberId);
    if (policy !== null && suspendedAt !== null && isDwellElapsed(suspendedAt, policy.dwellDays, now)) {
      pastDwell.push({ memberId: m.memberId, pariwarId: m.pariwarId });
    }
  }
  return { originDwellDays: origin?.dwellDays ?? null, pastDwell };
}

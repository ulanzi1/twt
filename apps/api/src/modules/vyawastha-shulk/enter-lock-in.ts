// ONE lock-in entry for the payer's Confirm and for Submit — Story 3.17 (DL3 / I3 / I5 / TR6 / TR7).
//
// Both callers run THIS on their scope transaction, so the two can never drift: the same four non-fee
// gate conditions (`evaluateLockInGate`), the same `niy.lock-in.policy` resolution (ONCE — TR7) and 503
// when unprovisioned, the same `member.lock_in_entered` payload and `setLockInDaysAtJoin`. Only the
// JOINING event differs:
//   · `paid`      — `member.vyawastha_shulk_paid` with the STORED receipt's UTR (`-475`) — today's event,
//                   emitted only where the fee is required (or the switch read errored at the Confirm, I8);
//   · `submitted` — `member.joining_submitted` (no payment fields) — every member who joins while the fee
//                   is optional, by "Continue without paying" OR by a payer's Confirm (DL2).
//
// ── ⭐ THE JOINING ACT IS SERIALISED, NOT MERELY DETECTED (I3, TR6) ─────────────────────────────────────
// The stream-version unique index catches only two appends that are uncommitted AT ONCE. A joining act
// that COMMITS while another is between its state read and its append is invisible to a bounded
// `getMemberStateAt(…, now)` read and visible to the append (the projector appends at the stream head),
// so the gate passes, a second joining event lands with no 23505, and `getLockInClock` restarts. So:
//   (1) `pg_advisory_xact_lock(hashtext('member_joining:' || memberId))` FIRST — a second joining act for
//       this member waits here until the first commits or rolls back (the `known-people-campaigns.ts`
//       precedent);
//   (2) then the UNBOUNDED state read (`getCurrentMemberState`) — it sees the first act's commit.
// The SAVEPOINT + `MemberStreamConcurrencyError` catch stays as a BACKSTOP only (a raw writer outside this
// path), answered by re-reading the state — never a 500 when the member did enter lock-in.
//
// ⚠ Fee-required output is byte-identical to `891f5529`'s confirm (I1): the lock and the unbounded read
// change no result — a terminal state is 409, `LOCK_IN_OR_PAST` returns `lockInEntered: true` with no
// event, an unmet gate returns `outstanding`.

import type { VyawasthaShulkConfirmResponse } from '@twt/contracts';
import { eq, sql } from 'drizzle-orm';
import { type ids, member as memberDomain, registrationDraft, schema } from '@twt/domain';
import { getLogger } from '@twt/logger';

import { ConflictError, ServiceUnavailableError } from '../../http-errors.js';
import type { ScopeTx } from '../../types.js';

type MemberId = ids.MemberId;
type PariwarId = ids.PariwarId;

/** Lifecycle states in which a joining act is refused (terminal — keep the local set; W-drift). */
export const TERMINAL_STATES = new Set(['withdrawn', 'anonymized']);

/** States that mean the member has ALREADY entered lock-in (so a joining act must not re-emit). */
export const LOCK_IN_OR_PAST = new Set(['lock-in', 'pending-valid', 'active', 'active-in-grace', 'lapsed-unpaid']);

/** Which event takes the member out of `pending-fee` (DL2). */
export type JoiningEvent = { kind: 'paid'; utr: string; amountInr: number } | { kind: 'submitted' };

export interface EnterLockInInput {
  memberId: MemberId;
  pariwarId: PariwarId;
  /** The member's uuid string — the `actor_id` column (R7; never `'system'`). */
  memberIdStr: string;
  /** The request's clock reading — the gate's reads (I5: as at a payer's confirm). */
  now: Date;
  joiningEvent: JoiningEvent;
  /**
   * TEST SEAM (DL13 — the race legs' deterministic barrier, and the failed-COMMIT leg's planted fault):
   * awaited AFTER the advisory lock and the unbounded state read, BEFORE any append. Production never
   * passes it.
   */
  afterStateRead?: (state: memberDomain.MemberLifecycleState, scopeTx: ScopeTx) => Promise<void>;
  /** TEST SEAM (Story 13.9, AC11) — a draft clean-up that fails. Production never passes it. */
  removeDrafts?: typeof registrationDraft.removeDraftsOfMember;
}

export interface EnterLockInResult {
  lockInEntered: boolean;
  lockInDaysAtJoin?: number;
  outstanding: VyawasthaShulkConfirmResponse['outstanding'];
  /** True iff THIS call appended the joining event + `member.lock_in_entered` (the audit axis). */
  emitted: boolean;
  lockInPolicyVersion?: string;
}

async function storedLockInDays(scopeTx: ScopeTx, memberId: MemberId): Promise<number | undefined> {
  const rows = await scopeTx.tx
    .select({ days: schema.members.lockInDaysAtJoin })
    .from(schema.members)
    .where(eq(schema.members.memberId, memberId))
    .limit(1);
  return rows[0]?.days ?? undefined;
}

/**
 * Story 13.9 (AC11) — the person has joined: a registration a field worker started for them goes, decided or not. ⭐ On EVERY path that answers
 * "entered", so a repeated Submit also clears one an earlier failure left. ⛔ A joining may never fail because of a draft: the clean-up is under its
 * own SAVEPOINT, a failure of it is rolled back alone and logged, and the hourly job deletes the draft on day 30 at the latest.
 */
async function clearRegistrationDraft(scopeTx: ScopeTx, input: EnterLockInInput): Promise<void> {
  await scopeTx.client.query('SAVEPOINT registration_draft_cleared');
  try {
    await (input.removeDrafts ?? registrationDraft.removeDraftsOfMember)(scopeTx.tx, { pariwarId: input.pariwarId, memberId: input.memberId });
    await scopeTx.client.query('RELEASE SAVEPOINT registration_draft_cleared');
  } catch (err) {
    await scopeTx.client.query('ROLLBACK TO SAVEPOINT registration_draft_cleared');
    // Ids only (I12): without them nobody can tell which draft stayed.
    getLogger().error(
      { component: 'enter-lock-in', error: err instanceof Error ? err.name : 'unknown', pariwarId: input.pariwarId, memberId: input.memberId },
      'a registration draft was not deleted at joining',
    );
  }
}

/**
 * Enter lock-in for a `pending-fee` member on `scopeTx` (the caller's open scope transaction, which it
 * commits). Throws 409 `vyawastha_shulk.member_terminal` for a terminal member and 503
 * `lock_in.policy_unavailable` when the Pariwar's clause is unprovisioned.
 */
export async function enterLockIn(scopeTx: ScopeTx, input: EnterLockInInput): Promise<EnterLockInResult> {
  const result = await enterLockInOnce(scopeTx, input);
  if (result.lockInEntered) await clearRegistrationDraft(scopeTx, input);
  return result;
}

async function enterLockInOnce(scopeTx: ScopeTx, input: EnterLockInInput): Promise<EnterLockInResult> {
  const { memberId, pariwarId, memberIdStr, now, joiningEvent } = input;

  // (1) Serialise every joining act of this member (I3).
  await scopeTx.tx.execute(sql`SELECT pg_advisory_xact_lock(hashtext(${`member_joining:${memberIdStr}`}))`);
  // (2) The UNBOUNDED read — sees a joining act that committed while we waited (TR6).
  const state = await memberDomain.getCurrentMemberState(scopeTx.tx, memberId);
  if (input.afterStateRead) await input.afterStateRead(state, scopeTx);

  if (TERMINAL_STATES.has(state)) {
    throw new ConflictError('Member is in a terminal state', 'vyawastha_shulk.member_terminal');
  }
  if (LOCK_IN_OR_PAST.has(state)) {
    // Already entered lock-in — do NOT re-emit (idempotent).
    const days = await storedLockInDays(scopeTx, memberId);
    return { lockInEntered: true, ...(days !== undefined ? { lockInDaysAtJoin: days } : {}), outstanding: [], emitted: false };
  }

  const gate = await memberDomain.evaluateLockInGate(scopeTx.tx, pariwarId, memberId, now);
  if (!gate.satisfied) {
    // NO lifecycle event — the member remains in pending-fee.
    return { lockInEntered: false, outstanding: gate.outstanding, emitted: false };
  }

  // The FR-8 lock-in policy — resolved ONCE and passed as a snapshot (TR7).
  const policy = await memberDomain.resolveLockInPolicy(scopeTx.tx, pariwarId);
  if (!policy) {
    throw new ServiceUnavailableError('The lock-in policy is not available', 'lock_in.policy_unavailable');
  }

  // The joining transition (pending-fee → lock-in) THEN the clock-start marker, in the SAME scope-tx,
  // under a SAVEPOINT so the backstop below can recover without aborting the caller's transaction.
  await scopeTx.client.query('SAVEPOINT member_joining_append');
  try {
    if (joiningEvent.kind === 'paid') {
      await memberDomain.projectMemberState(scopeTx.client, {
        memberId,
        pariwarId,
        eventType: 'member.vyawastha_shulk_paid',
        payload: {
          from_state: 'pending-fee',
          to_state: 'lock-in',
          trigger: 'vyawastha_shulk_paid',
          actor: 'member',
          // ⭐ Story 6.39 (`2026-11-21-475`) — the STORED receipt's UTR, ⛔ the request body's: on an idempotent
          // re-confirm the receipt keeps the UTR first typed, so a corrected UTR in the body would name ⛔ receipt
          // of this member and the claim's membership check could never find the joining fee.
          utr: joiningEvent.utr,
          amount_inr: joiningEvent.amountInr,
        },
        actorId: memberIdStr,
      });
    } else {
      await memberDomain.projectMemberState(scopeTx.client, {
        memberId,
        pariwarId,
        eventType: 'member.joining_submitted',
        payload: { from_state: 'pending-fee', to_state: 'lock-in', trigger: 'joining_submitted', actor: 'member' },
        actorId: memberIdStr,
      });
    }
    await memberDomain.projectMemberState(scopeTx.client, {
      memberId,
      pariwarId,
      eventType: 'member.lock_in_entered',
      payload: {
        from_state: 'lock-in',
        to_state: 'lock-in',
        trigger: 'lock_in_entered',
        actor: 'member',
        lock_in_days_at_join: policy.lockInDays,
        lock_in_policy_version: policy.lockInPolicyVersion,
      },
      actorId: memberIdStr,
    });
    // The derived read-cache column — same value, same scope-tx, AFTER the events (R3).
    await memberDomain.setLockInDaysAtJoin(scopeTx.tx, memberId, policy.lockInDays);
    await scopeTx.client.query('RELEASE SAVEPOINT member_joining_append');
  } catch (err) {
    await scopeTx.client.query('ROLLBACK TO SAVEPOINT member_joining_append');
    if (!(err instanceof memberDomain.MemberStreamConcurrencyError)) throw err;
    // BACKSTOP: another writer appended to this stream at the same moment. Re-read; if the member did
    // enter lock-in, answer as the idempotent path does — never a 500.
    const after = await memberDomain.getCurrentMemberState(scopeTx.tx, memberId);
    if (!LOCK_IN_OR_PAST.has(after)) throw err;
    const days = await storedLockInDays(scopeTx, memberId);
    return { lockInEntered: true, ...(days !== undefined ? { lockInDaysAtJoin: days } : {}), outstanding: [], emitted: false };
  }

  return {
    lockInEntered: true,
    lockInDaysAtJoin: policy.lockInDays,
    outstanding: [],
    emitted: true,
    lockInPolicyVersion: policy.lockInPolicyVersion,
  };
}

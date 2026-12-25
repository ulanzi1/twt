// "A death is reported" for a WRITE on the member's own record — Story 6.38 (N9, DL18, DL19; `2026-10-31-424` Q2 (a) / (b)).
//
// The 6.20 D3 shape (`nominee-lock.ts` `lockNomineeDeclarationForEdit`), for every other after-death lock: take the claim
// INTAKE key for `(pariwarId, memberId)` FIRST — the key every intake takes before it mints — and only then read the ONE
// predicate. A write and a first intake then serialise: an intake that wins makes the write see the claim and refuse; a write
// that wins lands legitimately "before the report". ⛔ Take ⛔ other advisory lock before this call (intake → anything else).
// Callers: withdrawal (`withdrawal.death_reported`), the Life Events guard (`life_events.death_reported`), the medical
// declaration (`medical.death_reported`), staff's identity check (`member/identity-validation.ts`, Story 3.13), and the
// lock-in expiry tick (`member/lock-in-expiry.ts`, Story 3.14 AC5 (a) — it takes the key FIRST and re-reads state and KYC
// under it, so a tick and staff's confirm serialise; it does NOT refuse on a standing report, DL4 A), and ⭐ Story 3.19 (DL7 (B)):
// the renewal tick (`member/renewal-scheduler.ts`) and BOTH receipt writers (`renewConfirm`, the joining Confirm's receipt insert —
// `apps/api/src/modules/vyawastha-shulk/handlers.ts`) — a payment and the tick serialise; none refuses on a standing report.
// ⭐ Story 13.7 (QE11 A): a member's FIRST invite link (`member/invite-link.ts`) — ⛔ link while a report stands, and the key makes a first
// use and an erasure serialise (`acquireErasureLocks` takes it too), so ⛔ a code is made after the erasure's scrub.
// ⭐ From Story 3.14a the renewal tick withholds the reminders (DL1 A, `2026-12-13-589` / `-590`): it KEEPS this answer and pushes
// no renewal reminder while a report stands — its Day-0 marker, grace and lapse still run (it still refuses nothing).
// ⭐ From Story 3.17a (`2026-12-25-643`) the same answer also holds back the return to `active` when the fee becomes optional again.

import type pg from 'pg';

import { bindScopedDb } from '../db.js';
import type { MemberId, PariwarId } from '../ids/index.js';
import { isDeathReportStanding } from './death-report.js';
import { intakeAdvisoryLockKey } from './icp-lock.js';

/** Take the intake key, then answer "does a death report stand for this member?" — in the caller's transaction. */
export async function lockAndReadDeathReport(
  client: pg.PoolClient,
  pariwarId: PariwarId,
  memberId: MemberId,
): Promise<boolean> {
  await client.query('SELECT pg_advisory_xact_lock($1)', [intakeAdvisoryLockKey(pariwarId, memberId).toString()]);
  return isDeathReportStanding(bindScopedDb(client), pariwarId, memberId);
}

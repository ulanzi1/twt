// Story 6.39b (Task 2.2; TR1) — the API twin of the domain's `seedLockInEntered`: append the member's
// `member.lock_in_entered` right after a seeded joining event, as `enterLockIn` (the ONE production emitter) does in the
// same transaction for a payer and a Submit-joiner alike.
//
// Through the PROJECTOR (`projectMemberState`): it appends at the stream's head + 1 and validates the payload against the
// event's own strict schema, so it pairs with a joining event written either by the projector or raw (the 3.17 Submit spec
// inserts its joining event raw). ⛔ `enterLockIn` itself for a DATED world — it appends its own joining event at the DB
// clock and needs a provisioned clause and the four gate facts (`joining-wait-length-real-path.spec.ts` drives it for real).
// ⚠ Call it right AFTER the joining event, so it is the first `lock_in_entered` after it — the pairing the check reads.

import { ids, member as memberDomain } from '@twt/domain';
import type pg from 'pg';

/** The length a dated claim world gives its member unless a leg says otherwise — every leg that asserts a length seeds it. */
export const FIXTURE_JOINING_WAIT_DAYS = 15;

export async function appendLockInEntered(
  client: pg.PoolClient,
  pariwarId: string,
  memberId: string,
  lengthDays: number,
): Promise<{ eventId: string; eventVersion: number }> {
  const r = await memberDomain.projectMemberState(client, {
    memberId: ids.memberId(memberId),
    pariwarId: ids.pariwarId(pariwarId),
    eventType: 'member.lock_in_entered',
    actorId: memberId,
    payload: {
      from_state: 'lock-in',
      to_state: 'lock-in',
      trigger: 'lock_in_entered',
      actor: 'member',
      lock_in_days_at_join: lengthDays,
      lock_in_policy_version: 'fixture-lock-in-clause-version',
    },
  });
  return { eventId: r.eventId, eventVersion: r.eventVersion };
}

// Story 6.22d — the ban's marker on a keyed membership's OWN stream (DL9 A): `member.fraud_ban.imposed` / `member.fraud_ban.lifted`,
// lifecycle NON-transitions (`from_state === to_state`). Written by the orchestrator DURING that membership's Pariwar hop (the
// caller's scope transaction is set to the membership's Pariwar — the stream is tenant-isolated).

import type pg from 'pg';

import { bindScopedDb } from '../db.js';
import type { FraudRegisterBanId, MemberId, PariwarId } from '../ids/index.js';
import { projectMemberState } from '../member/project.js';
import { getMemberStateAt } from '../member/read.js';

export interface RecordFraudBanMemberEventInput {
  readonly memberId: MemberId;
  /** The MEMBERSHIP's Pariwar (the scope the caller has hopped to). */
  readonly pariwarId: PariwarId;
  readonly kind: 'imposed' | 'lifted';
  readonly banId: FraudRegisterBanId;
  /** The trustee (impose) or the Super Admin (lift) — the event's `actor_id`. */
  readonly actorId: string;
  readonly now: Date;
}

/** Append the marker. Returns the event's version. */
export async function recordFraudBanMemberEvent(client: pg.PoolClient, input: RecordFraudBanMemberEventInput): Promise<{ eventId: string; eventVersion: number }> {
  const db = bindScopedDb(client);
  const state = await getMemberStateAt(db, input.memberId, input.now);
  const projected = await projectMemberState(client, {
    memberId: input.memberId,
    pariwarId: input.pariwarId,
    eventType: input.kind === 'imposed' ? 'member.fraud_ban.imposed' : 'member.fraud_ban.lifted',
    payload: {
      from_state: state,
      to_state: state,
      trigger: input.kind === 'imposed' ? 'fraud_ban_imposed' : 'fraud_ban_lifted',
      actor: 'trustee',
      ban_id: input.banId,
    },
    actorId: input.actorId,
  });
  return { eventId: projected.eventId, eventVersion: projected.eventVersion };
}

// Story 6.22d — shared live-DB fixtures for the fraud register's ban (Task 3). Not a `.spec.ts`.
//
// A PERSON = one membership per Pariwar sharing ONE mobile blind index (the cross-Pariwar person key, G11): a `members` row, a
// lifecycle stream that replays to `lock-in` (`seedOpenMemberStream`) and a `member_identities` row. Seeded as the superuser,
// BEFORE the test enters app scope. A GUILTY finding is reached through the real writers (`recordFraudFinding` — ⛔ a direct
// insert): a claim driven to `verifier_review`, flagged by the OPERATOR, found guilty by the DISTRICT ADMIN.

import { randomUUID } from 'node:crypto';

import { sql } from 'drizzle-orm';

import { flagClaimForFraudInvestigation, recordFraudFinding } from '../../../src/claim/index.js';
import type { Db } from '../../../src/db.js';
import {
  claimFraudInvestigationStepId as toStepId,
  claimId as toClaimId,
  claimNomineeFindingId as toFindingId,
  fraudRegisterBanId as toBanId,
  fraudRegisterBanStepId as toBanStepId,
  memberId as toMemberId,
  type ClaimId,
  type ClaimNomineeFindingId,
  type MemberId,
  type PariwarId,
} from '../../../src/ids/index.js';
import { moderateMember } from '../../../src/member/moderation/write.js';
import type { getTx } from '../../../src/test-utils/integration-setup.js';
import { seedGrant } from '../disaster-window/_fixtures.js';
import { driveClaimTo, seedMember, seedOpenMemberStream } from '../_helpers.js';

export type Client = ReturnType<typeof getTx>['client'];

export const OPERATOR = 'a6a6a6a6-0000-4000-8000-0000000000a1';
export const DA = 'd6d6d6d6-0000-4000-8000-0000000000d1';
export const PA = 'b1b1b1b1-0000-4000-8000-0000000000b1';
export const T1 = 'c1c1c1c1-0000-4000-8000-0000000000c1';
export const T2 = 'c2c2c2c2-0000-4000-8000-0000000000c2';
export const SUPER = 'e1e1e1e1-0000-4000-8000-0000000000e1';

/** As the superuser: one membership of a person in `pariwarId` (lock-in, with its stream and identity row). */
export async function seedMembership(tx: Db, pariwarId: string, blindIndex: string, memberId: string = randomUUID()): Promise<MemberId> {
  await seedMember(tx, pariwarId, { memberId, state: 'lock-in', stateEventVersion: 3 });
  await seedOpenMemberStream(tx, pariwarId, memberId);
  await tx.execute(sql`INSERT INTO member_identities (member_id, pariwar_id, mobile_ciphertext, mobile_blind_index)
    VALUES (${memberId}::uuid, ${pariwarId}::uuid, 'enc:v1:mobile', ${blindIndex})`);
  return toMemberId(memberId);
}

/** As the superuser: the grants the ban's actors hold at `pariwarId`. */
export async function seedBanActors(tx: Db, pariwarId: string): Promise<void> {
  await seedGrant(tx, pariwarId, PA, 'pariwar_admin');
  await seedGrant(tx, pariwarId, T1, 'trustee_panel');
  await seedGrant(tx, pariwarId, T2, 'trustee_panel');
  await seedGrant(tx, pariwarId, SUPER, 'super_admin');
}

/** In app scope `pariwarId`: a claim for `memberId`, flagged by OPERATOR, found GUILTY by DA. Returns the finding. */
export async function guiltyFinding(client: Client, pariwarId: string, memberId: string): Promise<{ cid: ClaimId; findingId: ClaimNomineeFindingId }> {
  const cid = toClaimId(randomUUID());
  const pid = pariwarId as PariwarId;
  await driveClaimTo(client, pid, cid, memberId, 'verifier_review');
  await flagClaimForFraudInvestigation(client, {
    claimCaseId: cid,
    pariwarId: pid,
    stepId: toStepId(randomUUID()),
    noteCiphertext: 'enc:v1:flag-note',
    actorId: OPERATOR,
    actorDisplay: 'Helpline Operator',
    actor: 'operator',
  });
  const findingId = toFindingId(randomUUID());
  await recordFraudFinding(client, {
    claimCaseId: cid,
    pariwarId: pid,
    outcome: 'guilty',
    aliveConfirmation: 'in_person',
    stepId: toStepId(randomUUID()),
    findingId,
    noteCiphertext: 'enc:v1:finding-note',
    actorId: DA,
    actorDisplay: 'District Admin',
    actor: 'operator',
  });
  return { cid, findingId };
}

export const newBanId = () => toBanId(randomUUID());
export const newStepId = () => toBanStepId(randomUUID());

/** End a membership the way the imposing act does (suspend at now, terminate at now + 1 ms — TR2), in the CURRENT scope. */
export async function suspendAndTerminate(client: Client, pariwarId: string, memberId: string, actorId: string = T1): Promise<void> {
  const now = new Date();
  const base = { memberId: toMemberId(memberId), pariwarId: pariwarId as PariwarId, reasonCode: 'financial-fraud', decisionNoteCiphertext: 'enc:v1:note', actorId, actorDisplay: 'Trustee One' };
  await moderateMember(client, { ...base, action: 'suspend', now });
  await moderateMember(client, {
    ...base,
    action: 'terminate',
    escalationInadequacyCiphertext: 'enc:v1:inadequacy',
    escalationProportionalityCiphertext: 'enc:v1:proportionality',
    immediateTerminationReasonCiphertext: 'enc:v1:immediate',
    now: new Date(now.getTime() + 1),
    rejoinPermittedAt: new Date(now.getTime() + 365 * 24 * 3600 * 1000),
  });
}

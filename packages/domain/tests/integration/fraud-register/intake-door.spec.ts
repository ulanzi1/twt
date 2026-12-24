// Story 6.22d (Task 4; AC8; DL8 A — 6.22 DL9 (c)) — the claim door for a BANNED member's later death report. Live, as `twt_app`.
//
// A guilty finding's report stands for ever (the six-copy release rule releases only on innocence — N8, untouched), so before this
// story a new report for a guilty member skipped the door. Now the door runs whenever ANY imposed ban keys the member:
//   · banned (terminated)                ⇒ refused `removed`;
//   · lifted, ⛔ restored (still terminated) ⇒ refused `removed`;
//   · lifted AND restored (overlay none)  ⇒ admitted (a claim is minted).
// And a guilty member with NO ban still skips the door (recorded: "⛔ addressed for a guilty member with no ban").
// TR6: the ban writers never take the intake lock (a NOWAIT probe from another session).

import { randomUUID } from 'node:crypto';

import { describe, expect, it } from 'vitest';

import { ClaimIntakeRefusedError, overrideIntakeAttempt, tryConverge } from '../../../src/claim/index.js';
import { intakeAdvisoryLockKey } from '../../../src/claim/icp-lock.js';
import { liftFraudBan, recordFraudBanImposed, referFraudBan } from '../../../src/fraud-register/index.js';
import {
  intakeAttemptId as toAttemptId,
  memberId as toMemberId,
  type MemberId,
  type PariwarId,
} from '../../../src/ids/index.js';
import { moderateMember } from '../../../src/member/moderation/write.js';
import { getTx, hasDatabase, setupLiveDb } from '../../../src/test-utils/integration-setup.js';
import { PARIWAR_A, enterAppScope } from '../_helpers.js';
import { OPERATOR, PA, SUPER, T1, T2, guiltyFinding, newBanId, newStepId, seedBanActors, seedMembership, suspendAndTerminate, type Client } from './_fixtures.js';

const PID = PARIWAR_A as PariwarId;

const report = (client: Client, mid: MemberId) =>
  tryConverge(client, {
    pariwarId: PID,
    deceasedMemberId: mid,
    intakeChannel: 'helpline',
    actor: 'operator',
    claimantActorId: null,
    trigger: 'test_intake',
    actorId: null,
    auditId: randomUUID(),
  });

async function refusalOf(client: Client, attempt: () => Promise<unknown>): Promise<unknown> {
  await client.query('SAVEPOINT door');
  const err = await attempt().then(
    () => undefined,
    (e: unknown) => e,
  );
  await client.query('ROLLBACK TO SAVEPOINT door');
  return err;
}

/** A person (one membership, A) found guilty; optionally referred, terminated and banned. In A's app scope on return. */
async function guiltyMember(opts: { ban: boolean }) {
  const { tx, client } = getTx();
  const memberA = await seedMembership(tx, PARIWAR_A, `blind-${randomUUID()}`);
  await seedBanActors(tx, PARIWAR_A);
  await enterAppScope(client, PARIWAR_A);
  const { findingId } = await guiltyFinding(client, PARIWAR_A, memberA);
  let banId: string | null = null;
  if (opts.ban) {
    const referred = await referFraudBan(client, {
      pariwarId: PID, findingId, banId: newBanId(), openBansForSubject: async () => [],
      stepId: newStepId(), rationaleCiphertext: 'enc:v1:r', actorId: PA, actorDisplay: 'Pariwar Admin',
    });
    banId = referred.banId;
    await recordFraudBanImposed(client, {
      pariwarId: PID, banId: referred.banId, memberships: [{ memberId: memberA, pariwarId: PID }],
      stepId: newStepId(), rationaleCiphertext: 'enc:v1:i', actorId: T1, actorDisplay: 'Trustee One',
    });
    await suspendAndTerminate(client, PARIWAR_A, memberA);
  }
  return { client, memberA, banId };
}

describe.skipIf(!hasDatabase)('Story 6.22d — AC8: the claim door for a banned member\'s later death report', { timeout: 30000 }, () => {
  setupLiveDb();

  it('a guilty member with NO ban still skips the door (6.22 DL9 (c) as recorded) — a new report mints', async () => {
    const { client, memberA } = await guiltyMember({ ban: false });
    const out = await report(client, memberA);
    expect(out.minted).toBe(true);
  });

  it('⭐ banned ⇒ refused `removed`; lifted, ⛔ restored ⇒ refused; lifted AND restored ⇒ admitted', async () => {
    const { client, memberA, banId } = await guiltyMember({ ban: true });

    const banned = await refusalOf(client, () => report(client, memberA));
    expect(banned).toBeInstanceOf(ClaimIntakeRefusedError);
    expect((banned as ClaimIntakeRefusedError).reason).toBe('removed');

    await liftFraudBan(client, { pariwarId: PID, banId: banId as never, stepId: newStepId(), rationaleCiphertext: 'enc:v1:l', actorId: SUPER, actorDisplay: 'Super Admin' });
    const lifted = await refusalOf(client, () => report(client, memberA));
    expect(lifted).toBeInstanceOf(ClaimIntakeRefusedError);
    expect((lifted as ClaimIntakeRefusedError).reason).toBe('removed');

    await moderateMember(client, {
      memberId: toMemberId(memberA), pariwarId: PID, action: 'restore', reasonCode: 'trustee-discretion',
      decisionNoteCiphertext: 'enc:v1:restore', actorId: T2, actorDisplay: 'Trustee Two', now: new Date(Date.now() + 5),
    });
    const admitted = await report(client, memberA);
    expect(admitted.minted).toBe(true);
  });

  it('⭐ CR2-P16 / T4 — AC8\'s SECOND mint path: `overrideIntakeAttempt` runs the door for a BANNED member (refused `removed`, nothing minted)', async () => {
    // Reachable only so: a member found guilty, NO ban yet (the door is skipped — recorded), a new report MINTS claim 2, a cross-channel
    // report parks `pending` beside it; THEN the ban is imposed and the operator overrides the parked attempt against claim 2.
    const { tx, client } = getTx();
    const memberA = await seedMembership(tx, PARIWAR_A, `blind-${randomUUID()}`);
    await seedBanActors(tx, PARIWAR_A);
    await enterAppScope(client, PARIWAR_A);
    const { findingId } = await guiltyFinding(client, PARIWAR_A, memberA);
    const second = await report(client, memberA);
    expect(second.minted).toBe(true);
    // A report on ANOTHER channel parks beside it (cross-channel convergence — a same-channel repeat would just merge).
    const parked = await tryConverge(client, {
      pariwarId: PID, deceasedMemberId: memberA, intakeChannel: 'member_app', actor: 'member',
      claimantActorId: memberA, trigger: 'test_intake', actorId: null, auditId: randomUUID(),
    });
    expect(parked).toMatchObject({ claimCaseId: second.claimCaseId, convergencePending: true, minted: false });
    const referred = await referFraudBan(client, {
      pariwarId: PID, findingId, banId: newBanId(), openBansForSubject: async () => [],
      stepId: newStepId(), rationaleCiphertext: 'enc:v1:r', actorId: PA, actorDisplay: 'Pariwar Admin',
    });
    await recordFraudBanImposed(client, {
      pariwarId: PID, banId: referred.banId, memberships: [{ memberId: memberA, pariwarId: PID }],
      stepId: newStepId(), rationaleCiphertext: 'enc:v1:i', actorId: T1, actorDisplay: 'Trustee One',
    });
    await suspendAndTerminate(client, PARIWAR_A, memberA);

    const before = (await client.query('SELECT 1 FROM claims WHERE deceased_member_id = $1', [memberA])).rowCount;
    const refused = await refusalOf(client, () =>
      overrideIntakeAttempt(client, {
        intakeAttemptId: toAttemptId(parked.intakeAttemptId!), pariwarId: PID, deceasedMemberId: memberA, intakeChannel: 'helpline',
        againstClaimCaseId: second.claimCaseId as never, reason: 'separate case', actor: 'operator', claimantActorId: null, decidedByActor: OPERATOR, auditId: randomUUID(),
      }),
    );
    expect(refused).toBeInstanceOf(ClaimIntakeRefusedError);
    expect((refused as ClaimIntakeRefusedError).reason).toBe('removed');
    expect((await client.query('SELECT 1 FROM claims WHERE deceased_member_id = $1', [memberA])).rowCount).toBe(before);
  });

  it('TR6 — the ban writers never take the intake lock: the advisory locks refer / impose / lift ADD are the subject lock alone', async () => {
    const { tx, client } = getTx();
    const memberA = await seedMembership(tx, PARIWAR_A, `blind-${randomUUID()}`);
    await seedBanActors(tx, PARIWAR_A);
    await enterAppScope(client, PARIWAR_A);
    const { findingId } = await guiltyFinding(client, PARIWAR_A, memberA); // the finding itself takes the intake key (6.22)
    const held = async () =>
      new Set(
        (
          await client.query<{ k: string }>(
            "SELECT classid::text || ':' || objid::text || ':' || objsubid::text AS k FROM pg_locks WHERE locktype = 'advisory' AND pid = pg_backend_pid()",
          )
        ).rows.map((r) => r.k),
      );
    const before = await held();
    const intake = intakeAdvisoryLockKey(PID, memberA);
    const intakeKey = `${(intake >> 32n).toString()}:${(intake & 0xffffffffn).toString()}:1`;
    expect(before.has(intakeKey)).toBe(true); // sanity: the key shape matches pg_locks

    const referred = await referFraudBan(client, {
      pariwarId: PID, findingId, banId: newBanId(), openBansForSubject: async () => [],
      stepId: newStepId(), rationaleCiphertext: 'enc:v1:r', actorId: PA, actorDisplay: 'Pariwar Admin',
    });
    await recordFraudBanImposed(client, {
      pariwarId: PID, banId: referred.banId, memberships: [{ memberId: memberA, pariwarId: PID }],
      stepId: newStepId(), rationaleCiphertext: 'enc:v1:i', actorId: T1, actorDisplay: 'Trustee One',
    });
    await liftFraudBan(client, { pariwarId: PID, banId: referred.banId, stepId: newStepId(), rationaleCiphertext: 'enc:v1:l', actorId: SUPER, actorDisplay: 'Super Admin' });
    const added = [...(await held())].filter((k) => !before.has(k));
    expect(added).toHaveLength(1); // the subject lock (hashtext ⇒ an int4 key, objsubid 1 on a single-arg lock)
    expect(added).not.toContain(intakeKey);
  });
});

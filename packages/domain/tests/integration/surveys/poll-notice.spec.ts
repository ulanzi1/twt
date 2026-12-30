// Who is told of a poll, and which polls still owe it — Story 7.29 (AC 1, 4, 5, 10; DL7).
//
// ⭐ One rule for the message and the pop-up: every leg of the pop-up asks the message's audience too.
// ⚠ The check reads every Pariwar: assert on the ids of this test, ⛔ never on counts. Live DB; per-test ROLLBACK.

import { randomUUID } from 'node:crypto';

import { describe, expect, it } from 'vitest';

import { isMemberRemoved } from '../../../src/member/moderation/removed.js';
import { type MemberId, claimId as toClaimId, memberId as toMemberId, userId as toUserId } from '../../../src/ids/index.js';
import * as schema from '../../../src/schema/index.js';
import {
  SURVEYS_OWED_NOTICE_MAX,
  listSurveysForMember,
  listSurveysOwedNotice,
  mayBeAskedToVote,
  resolveSurveyAudienceMemberIds,
  surveyNoticeDoneKey,
} from '../../../src/surveys/index.js';
import { getTx, hasDatabase, setupLiveDb } from '../../../src/test-utils/integration-setup.js';
import { PARIWAR_A, PARIWAR_B, enterAppScope, seedClaim, seedMember } from '../_helpers.js';
import { DAY, HOUR, from, ownPoll } from './_world.js';

const P = PARIWAR_A;

describe.skipIf(!hasDatabase)('may the app ask this member to vote? (AC 10)', { timeout: 20_000 }, () => {
  setupLiveDb();

  /** The pop-up's answer, having checked that the message's audience says the same. */
  async function asked(memberId: MemberId): Promise<boolean> {
    const { tx } = getTx();
    const may = await mayBeAskedToVote(tx, P, memberId);
    const told = await resolveSurveyAudienceMemberIds(tx, P, 'members-all', null, { tree: null, now: new Date() });
    expect(told.includes(memberId)).toBe(may);
    return may;
  }
  const moderate = (memberId: MemberId, version: number, eventType: string) =>
    getTx().client.query(
      `INSERT INTO events_log (event_id, stream_id, event_type, event_version, payload, pariwar_id, occurred_at) VALUES ($1, $2, $3, $4, '{}'::jsonb, $5, now())`,
      [randomUUID(), memberId, eventType, version, P],
    );

  it.each<[schema.MemberLifecycleState, boolean]>([
    ['active', true],
    ['lock-in', true],
    ['lapsed-unpaid', true],
    ['pending-fee', false],
    ['pending-kyc', false],
  ])('a member who is %s: %s', async (state, may) => {
    const { tx, client } = getTx();
    const m = toMemberId(await seedMember(tx, P, { state }));
    await enterAppScope(client, P);
    expect(await asked(m)).toBe(may);
  });

  it('⭐ death reported: no; found alive: yes again. The list of polls is the same either way', async () => {
    const { tx, client } = getTx();
    const m = toMemberId(await seedMember(tx, P, { state: 'active' }));
    const claim = await seedClaim(tx, P, { deceasedMemberId: m, currentState: 'intake_pending' });
    const { surveyId } = await ownPoll(tx, client, P);
    const inList = async () => (await listSurveysForMember(tx, P, m, new Date(), { limit: 199 })).items.some((i) => i.survey.surveyId === surveyId);
    expect(await asked(m)).toBe(false);
    expect(await inList()).toBe(true);

    await client.query('RESET ROLE');
    await tx.insert(schema.claimNomineeFindings).values({
      findingId: randomUUID() as never,
      claimCaseId: toClaimId(claim),
      pariwarId: P,
      kind: 'member_found_innocent',
      rank: null,
      recordedByActorId: 'investigator',
      recordedByDisplay: 'Investigator',
    });
    await enterAppScope(client, P);
    expect(await asked(m)).toBe(true);
    expect(await inList()).toBe(true);
  });

  it('removed: no; suspended: yes', async () => {
    const { tx, client } = getTx();
    const [removed, suspended] = [toMemberId(await seedMember(tx, P, { state: 'active' })), toMemberId(await seedMember(tx, P, { state: 'active' }))];
    await moderate(removed, 900, 'member.moderation.terminated');
    await moderate(suspended, 900, 'member.moderation.suspended');
    expect(await isMemberRemoved(tx, P, removed)).toBe(true); // the fixture does what it says
    await enterAppScope(client, P);
    expect(await asked(removed)).toBe(false);
    expect(await asked(suspended)).toBe(true);
  });

  it('a member of another Pariwar, on a login that sees every Pariwar: no', async () => {
    const { tx } = getTx();
    const other = toMemberId(await seedMember(tx, PARIWAR_B, { state: 'active' }));
    expect(await mayBeAskedToVote(tx, P, other)).toBe(false);
    expect(await mayBeAskedToVote(tx, PARIWAR_B, other)).toBe(true);
  });
});

describe.skipIf(!hasDatabase)('which polls still owe their notice? (AC 1, 4, 5)', { timeout: 20_000 }, () => {
  setupLiveDb();

  const mark = (surveyId: string, status: 'pending' | 'completed') =>
    getTx().client.query(`INSERT INTO idempotency_keys (key, status, created_at, expires_at) VALUES ($1, $2, now(), now() + interval '1 day')`, [surveyNoticeDoneKey(surveyId), status]);

  it('⭐ the open ones that are not finished, of every Pariwar; ⛔ no other', async () => {
    const { tx, client } = getTx();
    const poll = async (over: Parameters<typeof ownPoll>[3] = {}, p = P) => (await ownPoll(tx, client, p, over)).surveyId;
    const owed = [await poll(), await poll({}, PARIWAR_B), await poll()];
    const not = {
      finished: await poll(),
      unapproved: await poll({ approvedByDisplay: null }),
      stopped: await poll({ status: 'closed', closedAt: new Date(), closedNote: 'x', closedByActorId: toUserId(randomUUID()), closedByDisplay: 'T' }),
      ended: await poll({ validFrom: from(-DAY), validUntil: from(-HOUR) }),
      later: await poll({ validFrom: from(HOUR) }),
      state: await poll({ audienceScope: 'state', audienceScopeValue: 'Bihar' }),
    };
    await client.query('RESET ROLE');
    await mark(not.finished, 'completed');
    await mark(owed[2]!, 'pending'); // the job died between the two writes: not finished

    const found = await listSurveysOwedNotice(tx, new Date());
    const ids = found.map((f) => f.surveyId as string);
    for (const id of owed) expect(ids).toContain(id);
    for (const [why, id] of Object.entries(not)) expect(ids, why).not.toContain(id);
    expect(found.find((f) => f.surveyId === owed[1])?.pariwarId).toBe(PARIWAR_B);
  });

  it('the one that opened first is at the head, and a limit is kept', async () => {
    const { tx, client } = getTx();
    // Older than anything another test could have committed.
    const second = (await ownPoll(tx, client, P, { validFrom: from(-9000 * DAY) })).surveyId;
    const first = (await ownPoll(tx, client, P, { validFrom: from(-9001 * DAY) })).surveyId;
    await client.query('RESET ROLE');
    expect((await listSurveysOwedNotice(tx, new Date(), 2)).map((f) => f.surveyId)).toEqual([first, second]);
    expect(SURVEYS_OWED_NOTICE_MAX).toBe(500);
  });
});

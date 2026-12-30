// What a member sees of a poll, and when they may vote — Story 7.22 (AC 5 to 8, 11, 14's "stopped"; `2026-12-27-674` S4, S5, `-675`).
//
// ⭐ ONE TABLE drives the list, the single poll and the vote, for a member who voted and one who did not. ⚠ Every refusal says WHICH one.
// Live DB; per-test ROLLBACK.

import { randomUUID } from 'node:crypto';

import { sql } from 'drizzle-orm';
import { describe, expect, it } from 'vitest';

import { type MemberId, type SurveyId, memberId as toMemberId } from '../../../src/ids/index.js';
import * as schema from '../../../src/schema/index.js';
import {
  type MemberPollView,
  SURVEY_VOTER_STATES,
  SurveyAlreadyRespondedError,
  SurveyAnswerInvalidError,
  SurveyNotFoundError,
  SurveyStateError,
  approveDecision,
  close,
  countVotes,
  createDraft,
  enterDecision,
  getSurveyForMember,
  listSurveysForMember,
  recordResponse,
  sendForApproval,
  stop,
} from '../../../src/surveys/index.js';
import { getTx, hasDatabase, setupLiveDb } from '../../../src/test-utils/integration-setup.js';
import { PARIWAR_A, PARIWAR_B, enterAppScope, seedMember } from '../_helpers.js';
import { A, B, C, DAY, HOUR, QUESTION, approvedPoll, asOwner, draftInput, endNow, from, ownPoll, ownVotes, question, setWindow, world } from './_world.js';

const P = PARIWAR_A;
type Ctx = ReturnType<typeof getTx> & { w: Awaited<ReturnType<typeof world>> };
const start = async (): Promise<Ctx> => {
  const live = getTx();
  return { ...live, w: await world(live.tx, live.client, P) };
};
const join = (ctx: ReturnType<typeof getTx>, state: schema.MemberLifecycleState = 'active'): Promise<MemberId> =>
  asOwner(ctx.client, P, async () => toMemberId(await seedMember(ctx.tx, P, { state })));
const vote = (ctx: ReturnType<typeof getTx>, surveyId: SurveyId, memberId: MemberId, ...ticks: string[]) =>
  recordResponse(ctx.tx, { pariwarId: P, surveyId, memberId, answers: [{ question_id: QUESTION, selected_option_ids: ticks }] });
/** The view in the list, and on the poll itself (`null` = absent, and the 404). */
async function seen(ctx: ReturnType<typeof getTx>, memberId: MemberId, surveyId: SurveyId, at = new Date()) {
  const list = await listSurveysForMember(ctx.tx, P, memberId, at, { limit: 199 });
  const one = await getSurveyForMember(ctx.tx, P, memberId, surveyId, at).catch((e: unknown) => {
    expect(e).toBeInstanceOf(SurveyNotFoundError);
    return null;
  });
  return { list: list.items.find((i) => i.survey.surveyId === surveyId)?.view ?? null, one: one?.view ?? null, poll: one };
}
const ENDED = { validFrom: from(-DAY), validUntil: from(-HOUR) };
const act = (ctx: Ctx, who: 't1' | 't2', surveyId: SurveyId) => ({ pariwarId: P, surveyId, actorId: ctx.w[who], actorDisplay: who });
async function decide(ctx: Ctx, surveyId: SurveyId, optionIds: string[] | null, reason: { en: string; hi: string } | null = null) {
  const other = optionIds === null ? { en: 'We wait.', hi: 'हम रुकेंगे।' } : null;
  const d = await enterDecision(ctx.tx, { ...act(ctx, 't1', surveyId), optionIds, other, reason });
  return approveDecision(ctx.tx, { ...act(ctx, 't2', surveyId), decisionId: d.decisionId });
}

describe.skipIf(!hasDatabase)('what a member sees of a poll', { timeout: 20_000 }, () => {
  setupLiveDb();

  // ⭐ The story's table. `vote`: what a member who has not voted gets when they try.
  type Vote = 'counts' | 'not_found' | 'too_late';
  it.each<[string, (ctx: Ctx) => Promise<SurveyId>, MemberPollView | null, MemberPollView | null, Vote]>([
    ['a draft', async ({ tx, w }) => (await createDraft(tx, draftInput(P, w.writer))).surveyId, null, null, 'not_found'],
    [
      'waiting for a trustee',
      async ({ tx, w }) => {
        const d = await createDraft(tx, draftInput(P, w.writer));
        return (await sendForApproval(tx, P, d.surveyId, w.writer)).surveyId;
      },
      null, null, 'not_found',
    ],
    ['a discarded draft', async ({ tx, w }) => (await close(tx, P, (await createDraft(tx, draftInput(P, w.writer))).surveyId)).surveyId, null, null, 'not_found'],
    ['approved, opens later', async ({ tx, w }) => (await approvedPoll(tx, w, P, { validFrom: from(DAY) })).surveyId, null, null, 'not_found'],
    ['published before this story', async ({ tx, client }) => (await ownPoll(tx, client, P, { approvedByDisplay: null })).surveyId, null, null, 'not_found'],
    ['open', async ({ tx, w }) => (await approvedPoll(tx, w, P)).surveyId, 'voted', 'to_vote', 'counts'],
    ['ended, not decided', async ({ tx, client }) => (await ownPoll(tx, client, P, ENDED)).surveyId, 'ended', null, 'too_late'],
    [
      'ended, a decision waits',
      async (ctx) => {
        const { surveyId } = await ownPoll(ctx.tx, ctx.client, P, ENDED);
        await enterDecision(ctx.tx, { ...act(ctx, 't1', surveyId), optionIds: [A], other: null, reason: null });
        return surveyId;
      },
      'ended', null, 'too_late',
    ],
    [
      'decided',
      async (ctx) => {
        const { surveyId } = await ownPoll(ctx.tx, ctx.client, P, ENDED);
        await decide(ctx, surveyId, [A]);
        return surveyId;
      },
      'decided_voted', 'decided', 'too_late',
    ],
    [
      'stopped while open',
      async (ctx) => {
        const { surveyId } = await approvedPoll(ctx.tx, ctx.w, P);
        await stop(ctx.tx, { ...act(ctx, 't1', surveyId), note: 'x' });
        return surveyId;
      },
      'stopped', null, 'too_late',
    ],
    [
      'stopped before it opened',
      async (ctx) => {
        const { surveyId } = await approvedPoll(ctx.tx, ctx.w, P, { validFrom: from(DAY) });
        await stop(ctx.tx, { ...act(ctx, 't1', surveyId), note: 'x' });
        return surveyId;
      },
      'stopped', null, 'not_found',
    ],
  ])('⭐⭐ %s', async (_name, make, ifVoted, ifNot, tryToVote) => {
    const ctx = await start();
    const surveyId = await make(ctx);
    const [voter] = await ownVotes(ctx.tx, ctx.client, P, surveyId, [[A]]);
    const other = await join(ctx);
    // A vote on a poll members were never shown cannot exist; the row the owner wrote shows that it is the poll's state that hides it.
    expect(await seen(ctx, voter!, surveyId)).toMatchObject({ list: ifVoted, one: ifVoted });
    expect(await seen(ctx, other, surveyId)).toMatchObject({ list: ifNot, one: ifNot });
    const attempt = vote(ctx, surveyId, other, B);
    if (tryToVote === 'counts') expect((await attempt).optionIds).toEqual([B]);
    else await expect(attempt).rejects.toBeInstanceOf(tryToVote === 'not_found' ? SurveyNotFoundError : SurveyStateError);
  });

  it('⭐⭐ the edges: one millisecond before the end it is open, AT the end it is not; AT the start it is', async () => {
    const ctx = await start();
    const s = await ownPoll(ctx.tx, ctx.client, P, { validFrom: from(-HOUR), validUntil: from(HOUR) });
    const m = await join(ctx);
    const ms = (d: Date, by: number) => new Date(d.getTime() + by);
    expect((await seen(ctx, m, s.surveyId, ms(s.validUntil, -1))).one).toBe('to_vote');
    expect(await seen(ctx, m, s.surveyId, s.validUntil)).toMatchObject({ list: null, one: null });
    expect((await seen(ctx, m, s.surveyId, s.validFrom)).one).toBe('to_vote');
    expect(await seen(ctx, m, s.surveyId, ms(s.validFrom, -1))).toMatchObject({ list: null, one: null });
    // The vote reads the DATABASE's clock: just before the end it counts, and once the end is there it does not.
    await setWindow(ctx.client, P, s.surveyId, from(-HOUR), from(5_000));
    await vote(ctx, s.surveyId, m, A);
    await endNow(ctx.client, P, s.surveyId);
    await expect(vote(ctx, s.surveyId, await join(ctx), A)).rejects.toBeInstanceOf(SurveyStateError);
  });

  // AC 5 — from ONE table: every state of the member's life, for the list, the poll and the vote. (The notice: `surveys.spec.ts`.)
  it.each(schema.MEMBER_LIFECYCLE_STATES.map((state) => [state, (SURVEY_VOTER_STATES as readonly string[]).includes(state)] as const))(
    '⭐⭐ a member who is %s may see and vote: %s',
    async (state, may) => {
      const ctx = await start();
      const s = await approvedPoll(ctx.tx, ctx.w, P);
      const m = await join(ctx, state);
      expect(await seen(ctx, m, s.surveyId)).toMatchObject(may ? { list: 'to_vote', one: 'to_vote' } : { list: null, one: null });
      if (may) expect((await vote(ctx, s.surveyId, m, A)).memberId).toBe(m);
      else await expect(vote(ctx, s.surveyId, m, A)).rejects.toBeInstanceOf(SurveyNotFoundError);
    },
  );

  it('⭐ a SUSPENDED and a REMOVED member see and vote as before (reading 3; `2026-12-19-618` Q3 A)', async () => {
    const ctx = await start();
    const s = await approvedPoll(ctx.tx, ctx.w, P);
    for (const events of [['suspended'], ['suspended', 'terminated']]) {
      const m = await join(ctx);
      await asOwner(ctx.client, P, async () => {
        for (const [i, e] of events.entries()) {
          await ctx.tx.execute(sql`INSERT INTO events_log (stream_id, event_type, payload, event_version, actor_id, pariwar_id)
            VALUES (${m}::uuid, ${`member.moderation.${e}`}, '{"reason_code":"conduct"}'::jsonb, ${i + 2}, NULL, ${P}::uuid)`);
        }
      });
      expect((await seen(ctx, m, s.surveyId)).one).toBe('to_vote');
      await vote(ctx, s.surveyId, m, A);
    }
  });

  it('⭐ a member of another Pariwar, and a member nobody knows: nothing, and the 404', async () => {
    const ctx = await start();
    const s = await approvedPoll(ctx.tx, ctx.w, P);
    const theirs = await asOwner(ctx.client, P, async () => toMemberId(await seedMember(ctx.tx, PARIWAR_B, { state: 'active' })));
    for (const m of [theirs, toMemberId(randomUUID())]) {
      expect(await seen(ctx, m, s.surveyId)).toMatchObject({ list: null, one: null });
      await expect(vote(ctx, s.surveyId, m, A)).rejects.toBeInstanceOf(SurveyNotFoundError);
    }
    // And their poll is not there for a member of this one.
    const other = await ownPoll(ctx.tx, ctx.client, PARIWAR_B);
    await enterAppScope(ctx.client, P);
    expect(await seen(ctx, await join(ctx), other.surveyId)).toMatchObject({ list: null, one: null });
  });
});

describe.skipIf(!hasDatabase)('the result, and the decision', { timeout: 20_000 }, () => {
  setupLiveDb();

  it('⭐⭐ one member is one vote: three voters and five ticks are 3 votes, and shares of 3 (AC 6)', async () => {
    const ctx = await start();
    const s = await approvedPoll(ctx.tx, ctx.w, P, { questions: [question('multi_choice')] });
    const [m1, m2, m3] = [await join(ctx), await join(ctx), await join(ctx)];
    // The same two ticks in another order are the same group.
    expect((await vote(ctx, s.surveyId, m1, B, A)).optionIds).toEqual([A, B]);
    await vote(ctx, s.surveyId, m2, A, B);
    await vote(ctx, s.surveyId, m3, A);
    expect(await countVotes(ctx.tx, s)).toEqual({ votes: 3, choices: [{ optionId: A, count: 3 }, { optionId: B, count: 2 }, { optionId: C, count: 0 }] });
    expect((await seen(ctx, m1, s.surveyId)).poll?.result).toEqual({
      votes: 3,
      choices: [{ optionId: A, sharePct: 100 }, { optionId: B, sharePct: 67 }, { optionId: C, sharePct: 0 }],
    });
  });

  it('⭐⭐ before voting there is no number at all; the list never has one', async () => {
    const ctx = await start();
    const s = await approvedPoll(ctx.tx, ctx.w, P);
    await ownVotes(ctx.tx, ctx.client, P, s.surveyId, [[A], [B]]);
    const m = await join(ctx);
    expect((await seen(ctx, m, s.surveyId)).poll).toMatchObject({ view: 'to_vote', result: null, decision: null });
    const [item] = (await listSurveysForMember(ctx.tx, P, m, new Date())).items;
    expect(Object.keys(item!).sort()).toEqual(['survey', 'view']);
  });

  it('a single-choice poll takes one tick, and a second vote is refused', async () => {
    const ctx = await start();
    const s = await approvedPoll(ctx.tx, ctx.w, P);
    const m = await join(ctx);
    await expect(vote(ctx, s.surveyId, m, A, B)).rejects.toBeInstanceOf(SurveyAnswerInvalidError);
    await expect(vote(ctx, s.surveyId, m, randomUUID())).rejects.toMatchObject({ violation: 'unknown_option_id' });
    await vote(ctx, s.surveyId, m, A);
    await expect(vote(ctx, s.surveyId, m, B)).rejects.toBeInstanceOf(SurveyAlreadyRespondedError);
  });

  it('⭐⭐ a repeat of the SAME press says whether its ticks are the ones in, ⛔ never which; any other press says only that they voted (M18)', async () => {
    const ctx = await start();
    const s = await approvedPoll(ctx.tx, ctx.w, P, { questions: [question('multi_choice')] });
    const m = await join(ctx);
    const code = async (attempt: string | undefined, ...ticks: string[]) =>
      recordResponse(ctx.tx, { pariwarId: P, surveyId: s.surveyId, memberId: m, answers: [{ question_id: QUESTION, selected_option_ids: ticks }], ...(attempt === undefined ? {} : { attempt }) }).then(
        () => 'stored',
        (e: { code: string }) => e.code,
      );
    const ALREADY = 'survey.already_responded';
    const OTHER = 'survey.other_vote_recorded';
    expect(await code('one', B, A)).toBe('stored');
    // The same ticks in another order are the same vote. ⛔ Another key, or none, is told nothing about the ticks: nobody can guess how they voted.
    expect([await code('one', A, B), await code('one', A), await code('two', A), await code(undefined, C)]).toEqual([ALREADY, OTHER, ALREADY, ALREADY]);
    await endNow(ctx.client, P, s.surveyId);
    expect([await code('one', A, B), await code('one', C), await code('two', C)]).toEqual(['survey.invalid_state', OTHER, 'survey.invalid_state']);
    await stop(ctx.tx, { pariwarId: P, surveyId: s.surveyId, actorId: ctx.w.t1, actorDisplay: 'T', note: 'x' });
    expect([await code('one', C), await code('two', C)]).toEqual(['survey.invalid_state', 'survey.invalid_state']);
  });

  it('⭐⭐ decided: who voted sees the result and the decision; who did not, or joined later, the decision only (AC 11)', async () => {
    const ctx = await start();
    const s = await ownPoll(ctx.tx, ctx.client, P, ENDED);
    const [voter] = await ownVotes(ctx.tx, ctx.client, P, s.surveyId, [[A], [A], [B]]);
    const reason = { en: 'Two is too few.', hi: 'दो बहुत कम है।' };
    await decide(ctx, s.surveyId, [B], reason);
    const decision = { heading: 'plain', row: expect.objectContaining({ optionIds: [B], reason: reason.en, reasonHi: reason.hi }) };
    expect((await seen(ctx, voter!, s.surveyId)).poll).toMatchObject({ result: { votes: 3 }, decision });
    expect((await seen(ctx, await join(ctx, 'lock-in'), s.surveyId)).poll).toMatchObject({ view: 'decided', result: null, decision });
  });

  it.each<[string, string[][], 'single_choice' | 'multi_choice', string[] | null, 'most_votes' | 'plain']>([
    ['the choice with the most votes', [[A], [A], [B]], 'single_choice', [A], 'most_votes'],
    ['one of a tie', [[A], [B]], 'single_choice', [B], 'most_votes'],
    ['the leader AND another', [[A], [A], [B]], 'multi_choice', [A, B], 'plain'],
    ['nobody voted', [], 'single_choice', [A], 'plain'],
    ['nobody voted, something else', [], 'single_choice', null, 'plain'],
  ])('⭐ the heading, decided on %s', async (_name, ballots, type, optionIds, heading) => {
    const ctx = await start();
    const s = await ownPoll(ctx.tx, ctx.client, P, { ...ENDED, questions: [question(type)] });
    await ownVotes(ctx.tx, ctx.client, P, s.surveyId, ballots);
    await decide(ctx, s.surveyId, optionIds);
    expect((await seen(ctx, await join(ctx), s.surveyId)).poll?.decision?.heading).toBe(heading);
  });

  it('⭐ the list: open polls first, then the newest; no page repeats or skips one, also when the dates are the same', async () => {
    const ctx = await start();
    const m = await join(ctx);
    const day = (n: number) => new Date(from(0).getTime() - n * DAY);
    const same = day(2);
    const until = from(DAY);
    // Newest first would put the ended one in front.
    const ended = await ownPoll(ctx.tx, ctx.client, P, { validFrom: day(1), validUntil: from(-HOUR) });
    await decide(ctx, ended.surveyId, [A]);
    const open = new Set<string>();
    for (let i = 0; i < 4; i += 1) open.add((await ownPoll(ctx.tx, ctx.client, P, { validFrom: same, validUntil: until })).surveyId);
    // Hidden ones in between do not make a page short.
    for (let i = 0; i < 3; i += 1) await ownPoll(ctx.tx, ctx.client, P, { validFrom: day(0.5), validUntil: from(-HOUR) });
    const order: string[] = [];
    const more: boolean[] = [];
    const at = new Date();
    for (let offset = 0; offset < 6; offset += 2) {
      const page = await listSurveysForMember(ctx.tx, P, m, at, { limit: 2, offset });
      order.push(...page.items.map((i) => i.survey.surveyId));
      more.push(page.hasMore);
    }
    expect(more).toEqual([true, true, false]);
    expect(new Set(order.slice(0, 4))).toEqual(open);
    expect(order.slice(4)).toEqual([ended.surveyId]);
  });
});

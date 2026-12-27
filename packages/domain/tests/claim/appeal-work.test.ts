// Story 6.16a (Task 2; AC3, AC7, AC15; DL3, DL17) — "whose turn is it" and "is it late", the whole table. Pure.

import { describe, expect, it } from 'vitest';

import { type AppealWorkInput, type AppealWorkPanel, type AppealWorkViewer, appealStageLateAt, appealWork, isAppealStageLate } from '../../src/claim/appeal-work.js';

const ME = 'me';
const nobody: AppealWorkViewer = { actorId: ME, holdsReview: false, holdsVote: false, holdsFinal: false, tookPart: false };
const pa: AppealWorkViewer = { ...nobody, holdsVote: true, holdsFinal: true };
const da: AppealWorkViewer = { ...nobody, holdsReview: true };
const panel = (over: Partial<AppealWorkPanel> = {}): AppealWorkPanel => ({ panelActorIds: [ME, 'b', 'c'], quorumRequired: 2, closed: false, votedActorIds: [], ...over });
const work = (claimState: string, viewer: AppealWorkViewer, over: Partial<AppealWorkInput> = {}) =>
  appealWork({ claimState, trusteeDecides: false, panel: null, viewer, ...over });
/** The names of everything the answer says yes to. */
const yes = (w: ReturnType<typeof appealWork>) => Object.entries(w).filter(([, v]) => v === true).map(([k]) => k).sort();

describe('Story 6.16a — whose turn is it', () => {
  it('step 1: the holder of the review key who took no part; one who took part is told so; nobody else', () => {
    expect(work('appeal_stage_1', da).nextStep).toBe('review');
    expect(yes(work('appeal_stage_1', da))).toEqual(['forViewer', 'mayReview']);
    expect(yes(work('appeal_stage_1', { ...da, tookPart: true }))).toEqual(['barredFromReview']);
    expect(yes(work('appeal_stage_1', pa))).toEqual([]);
    // Having taken part is no "bar" to somebody who could not review anyway.
    expect(yes(work('appeal_stage_1', { ...pa, tookPart: true }))).toEqual([]);
  });

  it('step 1 of an appeal only a trustee decides: nobody here, whatever they hold', () => {
    const w = work('appeal_stage_1', { ...da, ...pa, holdsReview: true }, { trusteeDecides: true });
    expect(w.nextStep).toBe('trustee');
    expect(yes(w)).toEqual([]);
  });

  it('step 2 with no panel: any holder of the vote key, ⛔ stopped by having taken part (counsel’s question)', () => {
    expect(work('appeal_stage_2', pa).nextStep).toBe('open_panel');
    expect(yes(work('appeal_stage_2', { ...pa, tookPart: true }))).toEqual(['forViewer', 'mayOpenPanel']);
    expect(yes(work('appeal_stage_2', da))).toEqual([]);
  });

  it('the vote: a member who has not voted; after voting it is no longer their turn, but the vote can still be changed', () => {
    const fresh = work('appeal_stage_2', pa, { panel: panel() });
    expect(fresh.nextStep).toBe('vote');
    expect(yes(fresh)).toEqual(['forViewer', 'mayCancelPanel', 'mayVote', 'onPanel']);
    const voted = work('appeal_stage_2', pa, { panel: panel({ votedActorIds: [ME] }) });
    expect(voted.nextStep).toBe('vote');
    expect(yes(voted)).toEqual(['hasVoted', 'mayCancelPanel', 'mayVote', 'onPanel']);
  });

  it('somebody who holds every key but is not on the panel may do nothing while it votes', () => {
    for (const votedActorIds of [[], ['b', 'c']]) {
      expect(yes(work('appeal_stage_2', pa, { panel: panel({ panelActorIds: ['b', 'c', 'd'], votedActorIds }) }))).toEqual([]);
    }
  });

  it('a member of the panel who has since lost the vote key may do nothing: the route would refuse them', () => {
    expect(yes(work('appeal_stage_2', { ...pa, holdsVote: false }, { panel: panel({ votedActorIds: ['b', 'c'] }) }))).toEqual(['onPanel']);
  });

  it('once enough have voted: any member may close it, voted or not', () => {
    for (const votedActorIds of [['b', 'c'], [ME, 'b']]) {
      const w = work('appeal_stage_2', pa, { panel: panel({ votedActorIds }) });
      expect(w.nextStep).toBe('close_vote');
      expect(w).toMatchObject({ forViewer: true, mayCloseVote: true, mayVote: true });
    }
    expect(work('appeal_stage_2', pa, { panel: panel({ votedActorIds: ['b'] }) }).mayCloseVote).toBe(false);
  });

  it('cancelling: any member while nobody has voted; afterwards only a member with the final key', () => {
    const noFinal = { ...pa, holdsFinal: false };
    expect(work('appeal_stage_2', noFinal, { panel: panel() }).mayCancelPanel).toBe(true);
    expect(work('appeal_stage_2', noFinal, { panel: panel({ votedActorIds: ['b'] }) }).mayCancelPanel).toBe(false);
    expect(work('appeal_stage_2', pa, { panel: panel({ votedActorIds: ['b'] }) }).mayCancelPanel).toBe(true);
    expect(work('appeal_stage_2', pa, { panel: panel({ panelActorIds: ['b', 'c'] }) }).mayCancelPanel).toBe(false);
  });

  it('step 3: the holder of the final key, even one who took part or sat on the panel', () => {
    const w = work('appeal_stage_3', { ...pa, tookPart: true }, { panel: panel({ closed: true, votedActorIds: [ME, 'b'] }) });
    expect(w.nextStep).toBe('final_decision');
    expect(yes(w)).toEqual(['forViewer', 'hasVoted', 'mayDecideFinal', 'onPanel']);
    expect(yes(work('appeal_stage_3', { ...pa, holdsFinal: false }))).toEqual([]);
  });

  it('no open appeal, or a closed vote on a claim still at step 2: nothing to do', () => {
    for (const state of ['denied', 'reversed', 'closed', 'verifier_review']) {
      expect(work(state, { ...pa, holdsReview: true })).toMatchObject({ nextStep: null, forViewer: false });
    }
    const w = work('appeal_stage_2', pa, { panel: panel({ closed: true, votedActorIds: [ME, 'b'] }) });
    expect(w.nextStep).toBeNull();
    expect(yes(w)).toEqual(['hasVoted', 'onPanel']);
  });
});

describe('Story 6.16a (DL17) — late, from the moment the days have passed', () => {
  const began = new Date('2026-06-01T10:00:00.000Z');
  it('one second before N days it is not, at N days it is not yet, one second after it is', () => {
    const at = appealStageLateAt(began, 14);
    expect(at.toISOString()).toBe('2026-06-15T10:00:00.000Z');
    expect(isAppealStageLate(began, 14, new Date(at.getTime() - 1000))).toBe(false);
    expect(isAppealStageLate(began, 14, at)).toBe(false);
    expect(isAppealStageLate(began, 14, new Date(at.getTime() + 1000))).toBe(true);
  });
});

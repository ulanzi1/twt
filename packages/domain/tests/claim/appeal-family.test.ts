// Story 6.43 (Tasks 2.1, 2.6; AC4, AC5, AC7, AC11) — who may open what a family sent: the whole table and each row's near miss; and when a final no waits. Pure.

import { describe, expect, it } from 'vitest';

import { type FamilyAccessFacts, familyAccess, familyUnread, mayVoteAfterWonAppeal } from '../../src/claim/appeal-family.js';
import { hasInspectorVisited } from '../../src/claim/ground-inspection-approval.js';

const NOBODY: FamilyAccessFacts = {
  appealStatus: 'open', claimState: 'appeal_stage_1', trusteeDecides: false, work: { mayReview: false, mayVote: false, mayDecideFinal: false },
  lapseWay: null, lapseStanding: 'not_trustee', holdsFinalVote: false, routedToR9: false, onOpenR9Panel: false, refusedBefore: false, appealsSwitchedOn: true,
};
const work = (over: Partial<FamilyAccessFacts['work']>) => ({ ...NOBODY.work, ...over });

/** One reader per row of the story's table. */
const ROWS: Record<string, FamilyAccessFacts> = {
  'step 1': { ...NOBODY, work: work({ mayReview: true }) },
  'step 2': { ...NOBODY, claimState: 'appeal_stage_2', work: work({ mayVote: true }) },
  'step 3': { ...NOBODY, claimState: 'appeal_stage_3', work: work({ mayDecideFinal: true }) },
  'a trustee’s review': { ...NOBODY, trusteeDecides: true, lapseWay: 'appeal', lapseStanding: 'may_decide' },
  'the final vote, sent back': { ...NOBODY, appealStatus: 'reversed', claimState: 'reversed', holdsFinalVote: true },
  'the final vote, approved again': { ...NOBODY, appealStatus: 'reversed', claimState: 'verifier_approved', holdsFinalVote: true },
  'the final vote, open': { ...NOBODY, appealStatus: 'reversed', claimState: 'state_trustee_freeze', holdsFinalVote: true },
  'the R9 panel': { ...NOBODY, appealStatus: 'reversed', claimState: 'reversed', routedToR9: true, onOpenR9Panel: true },
  'a lapse after a won review': { ...NOBODY, appealStatus: 'reversed', claimState: 'reversed', lapseWay: 'after_appeal', lapseStanding: 'may_decide' },
};
const OPEN = ['step 1', 'step 2', 'step 3', 'a trustee’s review'];

describe('Story 6.43 — familyAccess', () => {
  it.each(Object.entries(ROWS))('%s: may open it; the person who refused the claim may ⛔, by the same sentence everywhere', (_, facts) => {
    expect(familyAccess(facts)).toBe('readable');
    expect(familyAccess({ ...facts, refusedBefore: true })).toBe('refused_before');
    // ⛔ S6 for a refuser: switched off or on, they hear one thing.
    expect(familyAccess({ ...facts, refusedBefore: true, appealsSwitchedOn: false })).toBe('refused_before');
  });

  it.each(Object.entries(ROWS))('%s: the switch is asked of an OPEN review only', (name, facts) => {
    expect(familyAccess({ ...facts, appealsSwitchedOn: false })).toBe(OPEN.includes(name) ? 'switched_off' : 'readable');
  });

  it.each<[string, FamilyAccessFacts]>([
    ['holds a key, and it is not their turn', NOBODY],
    ['the voter, while the review is still open', { ...ROWS['the final vote, sent back']!, appealStatus: 'open' }],
    ['the R9 member, while the review is still open', { ...ROWS['the R9 panel']!, appealStatus: 'open' }],
    ['a reviewer of step 1, on a trustee’s review', { ...ROWS['step 1']!, trusteeDecides: true }],
    ['a trustee who had a part', { ...ROWS['a trustee’s review']!, lapseStanding: 'had_a_part' }],
    ['a trustee whose lapse waits for something else than this review', { ...ROWS['a trustee’s review']!, lapseWay: 'after_appeal' }],
    ['a Super Admin on a trustee’s review', { ...ROWS['a trustee’s review']!, lapseStanding: 'not_trustee', work: work({ mayReview: true, mayVote: true, mayDecideFinal: true }) }],
    ['a voter without the key', { ...ROWS['the final vote, sent back']!, holdsFinalVote: false }],
    ['a voter whose claim went to R9', { ...ROWS['the final vote, sent back']!, routedToR9: true }],
    ['a voter once the claim is approved', { ...ROWS['the final vote, sent back']!, claimState: 'state_trustee_approved' }],
    ['a voter once it is refused again', { ...ROWS['the final vote, sent back']!, claimState: 'denied' }],
    ['a voter once it is closed', { ...ROWS['the final vote, sent back']!, claimState: 'closed' }],
    ['a trustee who had a part, after a won review', { ...ROWS['a lapse after a won review']!, lapseStanding: 'had_a_part' }],
    ['a trustee, when no lapse waits', { ...ROWS['a lapse after a won review']!, lapseWay: null }],
  ])('⛔ %s', (_, facts) => {
    expect(familyAccess(facts)).toBe('not_a_reader');
    // Said before the switch: S6 is only for somebody who would otherwise read.
    expect(familyAccess({ ...facts, appealsSwitchedOn: false })).toBe('not_a_reader');
  });

  it.each(['upheld_final', 'closed'] as const)('⛔ nobody once the review ended `%s`, whatever they hold', (appealStatus) => {
    for (const [name, facts] of Object.entries(ROWS)) expect(familyAccess({ ...facts, appealStatus }), name).toBe('not_a_reader');
  });

  it('a claim that never had a review says so before anything else', () => {
    for (const facts of Object.values(ROWS)) expect(familyAccess({ ...facts, appealStatus: null, refusedBefore: true })).toBe('no_appeal');
  });

  it('DL22 — "may vote now" is the final vote and the R9 panel, ⛔ the lapse trustee, and ⛔ asks who refused', () => {
    const yes = Object.entries(ROWS).filter(([, f]) => mayVoteAfterWonAppeal(f)).map(([n]) => n);
    expect(yes).toEqual(['the final vote, sent back', 'the final vote, approved again', 'the final vote, open', 'the R9 panel']);
    expect(mayVoteAfterWonAppeal({ ...ROWS['the final vote, open']!, appealStatus: 'open' })).toBe(false);
  });
});

describe('Story 6.43 — familyUnread (DL12)', () => {
  const A = 'aaaaaaaa-0000-4000-8000-000000000001';
  const B = 'bbbbbbbb-0000-4000-8000-000000000002';
  it.each<[string, Parameters<typeof familyUnread>[0], Parameters<typeof familyUnread>[1], boolean]>([
    ['nothing sent, a request that says nothing', { statements: 0, paperIds: [] }, null, false],
    ['nothing sent, the list opened', { statements: 0, paperIds: [] }, { statements: 0, openedPaperIds: [] }, false],
    ['a text, and nothing opened', { statements: 1, paperIds: [] }, null, true],
    ['a paper, and nothing opened', { statements: 0, paperIds: [A] }, null, true],
    ['the list opened, a paper in it ⛔', { statements: 1, paperIds: [A] }, { statements: 1, openedPaperIds: [] }, true],
    ['everything opened', { statements: 2, paperIds: [A, B] }, { statements: 2, openedPaperIds: [B, A] }, false],
    ['a text that came since', { statements: 2, paperIds: [A] }, { statements: 1, openedPaperIds: [A] }, true],
    ['a paper that came since', { statements: 1, paperIds: [A, B] }, { statements: 1, openedPaperIds: [A] }, true],
    ['an id in another case (a darkened paper keeps its id)', { statements: 0, paperIds: [A] }, { statements: 0, openedPaperIds: [A.toUpperCase()] }, false],
  ])('%s', (_, sent, seen, unread) => {
    expect(familyUnread(sent, seen)).toBe(unread);
  });
});

describe('Story 6.43 — "an inspector has visited" (DL23)', () => {
  const visit = { groundInspectionId: 'g', comparedCertificateUploadId: null };
  it.each([
    ['none', [], null, false],
    ['one arranged', [{ ...visit, status: 'scheduled', inspectionStage: 'initial' }], null, false],
    ['one refused', [{ ...visit, status: 'photo_refused', inspectionStage: 'initial' }], null, false],
    ['a certificate check alone', [{ ...visit, status: 'completed', inspectionStage: 'certificate_check' }], null, false],
    ['a full one', [{ ...visit, status: 'completed', inspectionStage: 'initial' }], null, true],
    ['one inherited', [], 'claim', true],
  ] as const)('%s', (_, ownAssignments, inherited, visited) => {
    expect(hasInspectorVisited({ ownAssignments, inheritedSourceClaimId: inherited as never })).toBe(visited);
  });
});

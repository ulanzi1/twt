// What members chose, and what that means for the decision — Story 7.22 (AC 6, 10, 11). Pure, DB-free. The count itself is in
// `../integration/surveys/`.

import { describe, expect, it } from 'vitest';

import { decisionHeading, isReasonOwed, leadingOptionIds, optionSharePct } from '../../src/surveys/votes.js';

const counts = (a: number, b: number, c: number) => [
  { optionId: 'a', count: a },
  { optionId: 'b', count: b },
  { optionId: 'c', count: c },
];

describe('optionSharePct', () => {
  it('is the part of the VOTERS, in whole percent, and 0 with no votes', () => {
    expect([optionSharePct(1, 3), optionSharePct(2, 3), optionSharePct(3, 3), optionSharePct(0, 3), optionSharePct(0, 0)]).toEqual([33, 67, 100, 0, 0]);
  });
});

describe('leadingOptionIds', () => {
  it('one leader · a tie · all equal · nobody voted · no choices', () => {
    expect(leadingOptionIds(counts(3, 2, 0))).toEqual(['a']);
    expect(leadingOptionIds(counts(2, 0, 2))).toEqual(['a', 'c']);
    expect(leadingOptionIds(counts(1, 1, 1))).toEqual(['a', 'b', 'c']);
    expect(leadingOptionIds(counts(0, 0, 0))).toEqual([]);
    expect(leadingOptionIds([])).toEqual([]);
  });
});

// AC 10 and AC 11 over the same cases, so that the two cannot drift apart.
describe('is a reason owed, and which heading', () => {
  it.each<[string, string[] | null, string[], boolean, 'most_votes' | 'plain']>([
    ['the leader', ['a'], ['a'], false, 'most_votes'],
    ['another choice', ['b'], ['a'], true, 'plain'],
    ['"something else", with votes', null, ['a'], true, 'plain'],
    ['one of a tie', ['c'], ['a', 'c'], false, 'most_votes'],
    ['both of a tie', ['a', 'c'], ['a', 'c'], false, 'most_votes'],
    ['none of a tie', ['b'], ['a', 'c'], true, 'plain'],
    // A multiple-choice decision that holds the leader AND others: no reason, but not all of it has the most votes (M7b).
    ['the leader and another', ['a', 'b'], ['a'], false, 'plain'],
    ['two others', ['b', 'c'], ['a'], true, 'plain'],
    ['a choice, nobody voted', ['a'], [], false, 'plain'],
    ['"something else", nobody voted', null, [], false, 'plain'],
  ])('%s', (_name, decided, leading, owed, heading) => {
    expect(isReasonOwed(decided, leading)).toBe(owed);
    expect(decisionHeading(decided, leading)).toBe(heading);
  });
});

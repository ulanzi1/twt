// Story 6.39c — what the trustee's page may offer (`lapseCaseOutcomes`, pure). The writer refuses the rest by name; these are the same rules, asked first.

import { describe, expect, it } from 'vitest';

import { type LapseCase, lapseCaseOutcomes } from '../../src/claim/lapse-exception-read.js';

const c = (way: LapseCase['way'], lapseOutcome: 'lapsed_within_90_days' | 'lapsed_over_90_days', counted: 'allowed' | 'refused' | null = null) =>
  lapseCaseOutcomes({
    way,
    liveCheck: { checkId: 'c' as never, lapseOutcome, graceExpiredEventId: 'g', feeBankDateId: null, decidedByActorId: 'a' },
    counted: counted === null ? null : ({ decision: counted } as LapseCase['counted']),
  });

describe('Story 6.39c — lapseCaseOutcomes', () => {
  it('on the family’s appeal, within 90 days: all three; an earlier "no" takes the exception away, an earlier "yes" takes the refusal away', () => {
    expect(c('appeal', 'lapsed_within_90_days')).toEqual(['allowed', 'refused', 'check_again']);
    expect(c('appeal', 'lapsed_within_90_days', 'refused')).toEqual(['refused', 'check_again']);
    expect(c('appeal', 'lapsed_within_90_days', 'allowed')).toEqual(['allowed', 'check_again']);
  });

  it('over 90 days: never an exception — an earlier "yes" does not reach this claim', () => {
    for (const counted of [null, 'refused', 'allowed'] as const) expect(c('appeal', 'lapsed_over_90_days', counted), String(counted)).toEqual(['refused', 'check_again']);
  });

  it('after the appeal was spent: ⛔ sending the check back; nothing waiting ⇒ nothing offered', () => {
    expect(c('after_appeal', 'lapsed_within_90_days')).toEqual(['allowed', 'refused']);
    expect(c(null, 'lapsed_within_90_days')).toEqual([]);
    expect(lapseCaseOutcomes({ way: 'appeal', liveCheck: null, counted: null })).toEqual([]);
  });
});

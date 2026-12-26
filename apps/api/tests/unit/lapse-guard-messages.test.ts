// Story 6.39c (S8, S9, S14, S15, S17, S18 — `2026-12-26-654` item 3) — the lapse's guards, ONE translator for the four approval mappers: the exact approved words and
// a stable code under each prefix. An unmapped domain error would be a 500.

import { claim } from '@twt/domain';
import { describe, expect, it } from 'vitest';

import { ApiError } from '../../src/http-errors.js';
import { translateClosureError } from '../../src/modules/claims/claims.correction-closure.handlers.js';
import { translateR9Error } from '../../src/modules/claims/claims.r9-voting.handlers.js';
import { translateLapseGuard } from '../../src/modules/claims/membership-check-required-message.js';

const caught = (err: unknown, prefix: Parameters<typeof translateLapseGuard>[1], opts?: Parameters<typeof translateLapseGuard>[2]) => {
  try {
    translateLapseGuard(err, prefix, opts);
  } catch (e) {
    expect(e).toBeInstanceOf(ApiError);
    const { statusCode, code, message } = e as ApiError;
    return [statusCode, code, message];
  }
  return undefined;
};

describe('Story 6.39c — translateLapseGuard', () => {
  const ID = '11111111-1111-4111-8111-111111111111';
  const guards = [
    [new claim.LapsedBeforeDeathNotShownError(ID), 'lapsed_before_death_not_shown', 'This reason can be used only while the membership check shows the membership had lapsed before the death.'],
    [new claim.LapseReasonRequiredError(ID), 'lapse_reason_required', 'The membership check shows the membership had lapsed before the death. Use the reason "Membership lapsed before the death".'],
    [new claim.LapseReasonAfterAppealError(ID), 'lapse_reason_after_appeal', 'The reason cannot be changed to this one after an appeal.'],
    [new claim.LapseRecheckPendingError(ID), 'lapse_recheck_pending', 'A trustee asked for a new membership check. The District Admin must record it first.'],
    [new claim.LapseExceptionUndecidedError(ID), 'lapse_exception_undecided', 'This family has already used its appeal. A trustee must first decide whether to make an exception.'],
    [new claim.RefusalNeedsMembershipCheckError(ID), 'membership_check_needed_to_refuse', 'The District Admin must record the membership check before this refusal. It shows whether the membership had lapsed before the death.'],
  ] as const;

  it('each guard is a 409 with its own code and the approved words, under every prefix', () => {
    for (const prefix of ['verifier_decision', 'cycle_freeze', 'closure', 'r9_voting'] as const) {
      for (const [err, code, words] of guards) expect(caught(err, prefix)).toEqual([409, `${prefix}.${code}`, words]);
    }
  });

  it('S15 — on an escalation the general-reason refusal says the way round, under its own code', () => {
    expect(caught(new claim.LapseReasonRequiredError(ID), 'cycle_freeze', { escalation: true })).toEqual([
      409,
      'cycle_freeze.lapse_reason_required_escalation',
      'The membership check shows the membership had lapsed before the death. Approve the escalation, then refuse the claim in the final vote with the reason "Membership lapsed before the death".',
    ]);
  });

  it('any other error passes through untouched', () => {
    expect(caught(new Error('x'), 'closure')).toBeUndefined();
    expect(caught(new claim.FeePaidAfterDeathNotShownError(ID), 'closure')).toBeUndefined();
  });
});

describe('Story 6.39c — the R9 and closure mappers reach the guards', () => {
  const ID = '11111111-1111-4111-8111-111111111111';
  const thrown = (map: (e: unknown) => never, err: unknown) => {
    try {
      map(err);
    } catch (e) {
      return e instanceof ApiError ? [e.statusCode, e.code] : [(e as Error).name];
    }
    return undefined;
  };

  it('each refusal that can come from those two acts is a 409 under its own prefix, ⛔ a 500', () => {
    for (const [err, code] of [
      [new claim.LapseExceptionUndecidedError(ID), 'lapse_exception_undecided'],
      [new claim.LapseRecheckPendingError(ID), 'lapse_recheck_pending'],
      [new claim.RefusalNeedsMembershipCheckError(ID), 'membership_check_needed_to_refuse'],
    ] as const) {
      expect(thrown(translateR9Error, err)).toEqual([409, `r9_voting.${code}`]);
      expect(thrown(translateClosureError, err)).toEqual([409, `closure.${code}`]);
    }
  });
});

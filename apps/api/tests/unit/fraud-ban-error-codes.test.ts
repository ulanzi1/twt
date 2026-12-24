// Story 6.22d (AC9) — the fraud-ban routes' WIRE CODES are exactly the contract's list (the 6.22 RB6 shape), and the FIXED texts a
// ban's acts carry in another Pariwar pass the moderation route's own termination guards (AC4 — "a unit leg proves it").
//
// Every domain refusal reason — a compile-time EXHAUSTIVE map, so a NEW reason fails to compile until it is listed — and the member-
// stream concurrency error are turned into their wire code by the handlers' own `translateFraudBanRefusal`, and the list must equal
// that set. Status classes are pinned: 404 for a missing finding / ban, 422 for blank reasons, 409 for the rest.

import { FRAUD_BAN_ERROR_CODES } from '@twt/contracts';
import { fraudRegister, member } from '@twt/domain';
import { describe, expect, it } from 'vitest';

import { OTHER_PARIWAR_BAN_TEXTS, translateFraudBanRefusal } from '../../src/modules/fraud-register/handlers.js';

/** EXHAUSTIVE over the domain's reasons: adding one to `FraudBanRefusalReason` is a compile error here until it is listed. */
const ALL_REASONS = {
  finding_not_found: 404,
  ban_not_found: 404,
  already_referred: 409,
  subject_has_open_ban: 409,
  already_decided: 409,
  not_imposed: 409,
  already_lifted: 409,
  actor_excluded: 409,
  memberships_changed: 409,
  step_conflict: 409,
  missing_reasons: 422,
  missing_display: 409,
} as const satisfies Record<fraudRegister.FraudBanRefusalReason, 404 | 409 | 422>;

function wire(err: unknown): { code: string; statusCode: number; details?: unknown } {
  try {
    translateFraudBanRefusal(err);
  } catch (thrown) {
    const e = thrown as { code: string; statusCode: number; details?: unknown };
    return { code: e.code, statusCode: e.statusCode, ...(e.details !== undefined ? { details: e.details } : {}) };
  }
  throw new Error('translateFraudBanRefusal returned');
}

describe('Story 6.22d — the fraud-ban wire codes are the contract\'s closed list (AC9)', () => {
  it('every domain reason maps to `fraud_ban.<reason>` with the right status class', () => {
    for (const [reason, status] of Object.entries(ALL_REASONS)) {
      const out = wire(new fraudRegister.FraudBanRefusedError('b', reason as fraudRegister.FraudBanRefusalReason, 'x'));
      expect({ code: out.code, statusCode: out.statusCode }, reason).toEqual({ code: `fraud_ban.${reason}`, statusCode: status });
    }
  });

  it('an excluded actor is a 409 that says WHICH part they took (⛔ a 403 — the 10.22 precedent)', () => {
    for (const role of fraudRegister.FRAUD_BAN_ROLES_IN_CASE) {
      expect(wire(new fraudRegister.FraudBanRefusedError('b', 'actor_excluded', 'x', role))).toEqual({
        code: 'fraud_ban.actor_excluded',
        statusCode: 409,
        details: { role_in_case: role },
      });
    }
  });

  it('a member-stream concurrency conflict is the retriable 409 `fraud_ban.concurrent`', () => {
    expect(wire(new member.MemberStreamConcurrencyError('m', 7))).toEqual({ code: 'fraud_ban.concurrent', statusCode: 409 });
  });

  it('⭐ FRAUD_BAN_ERROR_CODES equals exactly the set the handlers can emit (no extra, none missing)', () => {
    const emitted = [
      ...Object.keys(ALL_REASONS).map((r) => wire(new fraudRegister.FraudBanRefusedError('b', r as fraudRegister.FraudBanRefusalReason, 'x')).code),
      wire(new member.MemberStreamConcurrencyError('m', 1)).code,
    ].sort();
    expect([...FRAUD_BAN_ERROR_CODES].sort()).toEqual(emitted);
  });

  it('anything else is rethrown untouched (⛔ swallowed into a fraud-ban code)', () => {
    const boom = new Error('boom');
    expect(() => translateFraudBanRefusal(boom)).toThrow(boom);
  });
});

describe('Story 6.22d (AC4, PQ6 A) — the FIXED texts a ban\'s acts carry in another Pariwar', () => {
  it('pass the moderation route\'s own termination guards (rationale, both escalation parts, the immediate reason)', () => {
    expect(member.moderation.assertRationalePresent(OTHER_PARIWAR_BAN_TEXTS.rationale, 'terminate')).toBe(OTHER_PARIWAR_BAN_TEXTS.rationale);
    expect(
      member.moderation.assertEscalationJustification('terminate', {
        inadequacy: OTHER_PARIWAR_BAN_TEXTS.escalationInadequacy,
        proportionality: OTHER_PARIWAR_BAN_TEXTS.escalationProportionality,
      }),
    ).toEqual({ inadequacy: OTHER_PARIWAR_BAN_TEXTS.escalationInadequacy, proportionality: OTHER_PARIWAR_BAN_TEXTS.escalationProportionality });
    expect(member.moderation.assertImmediateTerminationReason('terminate', OTHER_PARIWAR_BAN_TEXTS.immediateReason)).toBe(
      OTHER_PARIWAR_BAN_TEXTS.immediateReason,
    );
  });
});

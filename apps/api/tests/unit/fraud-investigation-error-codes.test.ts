// Story 6.22 — the fraud-investigation routes' WIRE CODES are exactly the contract's list (code review 2026-11-02, RB6), and a note
// with no visible character is not a note (RB11).
//
// `FRAUD_INVESTIGATION_ERROR_CODES` was documented as "closed (the admin maps each to copy)" yet referenced by nothing, and it missed
// `concurrent` (a retriable 409). Here every domain refusal reason — a compile-time EXHAUSTIVE map, so a NEW reason fails to compile
// until it is listed — and the concurrency error are turned into their wire code by the handlers' own `translate`, and the list must
// equal that set. Status classes are pinned too: 404 for the missing claim, 400 for an incomplete step, 409 for the rest.

import { FRAUD_INVESTIGATION_ERROR_CODES } from '@twt/contracts';
import { claim } from '@twt/domain';
import { describe, expect, it } from 'vitest';

import { hasVisibleText, translateFraudRefusal } from '../../src/modules/claims/claims.fraud-investigation.handlers.js';
import { fraudFlagClosureRequiredDetails, fraudFlagClosureRequiredMessage } from '../../src/modules/claims/fraud-flag-closure-required-message.js';

/** EXHAUSTIVE over the domain's reasons: adding one to `FraudInvestigationRefusalReason` is a compile error here until it is listed. */
const ALL_REASONS = {
  claim_not_found: 404,
  already_flagged: 409,
  not_flagged: 409,
  already_found: 409,
  finder_is_flagger: 409,
  step_conflict: 409,
  missing_note: 400,
  missing_alive_confirmation: 400,
  missing_display: 409,
  // Story 6.22f — every one a 409: the claim's own state, or who is acting, refuses the step.
  already_closed: 409,
  certificate_not_accepted: 409,
  inspection_not_complete: 409,
  closer_is_flagger: 409,
  closer_is_reopener: 409,
  district_admin_available: 409,
  no_longer_yours: 409,
  finder_is_closer: 409,
  not_closed_as_real: 409,
  already_reopened: 409,
  reopener_is_closer: 409,
  claim_not_awaiting_approval: 409,
} as const satisfies Record<claim.FraudInvestigationRefusalReason, 400 | 404 | 409>;

function wire(err: unknown): { code: string; statusCode: number } {
  try {
    translateFraudRefusal(err);
  } catch (thrown) {
    const e = thrown as { code: string; statusCode: number };
    return { code: e.code, statusCode: e.statusCode };
  }
  throw new Error('translateFraudRefusal returned');
}

describe('Story 6.22 — the wire codes are the contract\'s closed list (RB6)', () => {
  it('every domain reason maps to `fraud_investigation.<reason>` with the right status class', () => {
    for (const [reason, status] of Object.entries(ALL_REASONS)) {
      const out = wire(new claim.FraudInvestigationRefusedError('c', reason as claim.FraudInvestigationRefusalReason, 'x'));
      expect(out, reason).toEqual({ code: `fraud_investigation.${reason}`, statusCode: status });
    }
  });

  it('a claim-stream concurrency conflict is the retriable 409 `fraud_investigation.concurrent`', () => {
    expect(wire(new claim.ClaimStreamConcurrencyError('c', 7))).toEqual({ code: 'fraud_investigation.concurrent', statusCode: 409 });
  });

  it('⭐ FRAUD_INVESTIGATION_ERROR_CODES equals exactly the set the handlers can emit (no extra, none missing)', () => {
    const emitted = [
      ...Object.keys(ALL_REASONS).map((r) => wire(new claim.FraudInvestigationRefusedError('c', r as claim.FraudInvestigationRefusalReason, 'x')).code),
      wire(new claim.ClaimStreamConcurrencyError('c', 1)).code,
    ].sort();
    expect([...FRAUD_INVESTIGATION_ERROR_CODES].sort()).toEqual(emitted);
  });

  it('anything else is rethrown untouched (⛔ swallowed into a fraud code)', () => {
    const boom = new Error('boom');
    expect(() => translateFraudRefusal(boom)).toThrow(boom);
  });
});

describe('Story 6.22 — a note needs a visible character (RB11)', () => {
  it.each([
    ['ordinary text', 'Spoke to the member by video.', true],
    ['a Devanagari note', 'सदस्य से वीडियो पर बात हुई', true],
    ['a single digit', '7', true],
    ['empty', '', false],
    ['ordinary whitespace', '   \n\t ', false],
    ['zero-width spaces (U+200B / U+200C / U+200D)', '\u200B\u200C\u200D', false],
    ['a word joiner (U+2060) and a BOM (U+FEFF)', '\u2060\uFEFF', false],
    ['braille blanks (U+2800)', '\u2800\u2800', false],
    ['a Hangul filler (U+3164)', '\u3164', false],
    ['a Hangul halfwidth filler (U+FFA0) and a soft hyphen (U+00AD)', '\uFFA0\u00AD', false],
    ['punctuation counts as visible, as everywhere else in the repo (the rule is about what DRAWS, ⛔ what is meaningful)', '—', true],
  ] as const)('%s', (_label, note, visible) => {
    expect(hasVisibleText(note)).toBe(visible);
  });
});

// Story 6.22f, review round 2 (CR2-D1) — the approval WAIT's words: one of FOUR approved sentences, by who can end the wait and
// whether the doubt was opened again. The closure surfaces show the message as written, so it is pinned word for word; the date is
// the admin's own format on the Indian calendar.
describe('the approval wait for an open fraud flag — its words and its details', () => {
  const REOPENED = new Date('2026-10-04T20:30:00.000Z'); // 5 Oct in India, 4 Oct in UTC

  it('⭐ each reason, before and after a re-open, is its approved sentence — the date on the INDIAN calendar', () => {
    expect(fraudFlagClosureRequiredMessage('flag_open')).toBe('Waiting — a District Admin must record a finding or confirm the death is real.');
    expect(fraudFlagClosureRequiredMessage('flag_open', REOPENED)).toBe(
      'Waiting — the doubt was opened again on 5 Oct 2026. A District Admin must record a finding, or the death must be confirmed again.',
    );
    expect(fraudFlagClosureRequiredMessage('flag_open_no_district_admin')).toBe(
      'Waiting — the only District Admin for this district raised the doubt. The Pariwar Admin or the Super Admin must confirm the death is real, or the Super Admin must record a finding.',
    );
    expect(fraudFlagClosureRequiredMessage('flag_open_no_district_admin', REOPENED)).toBe(
      'Waiting — the doubt was opened again on 5 Oct 2026. This district’s only District Admin cannot confirm the death, so the Pariwar Admin or the Super Admin must confirm it again, or a finding must be recorded.',
    );
  });

  it('every reason the domain can give has words (⛔ `undefined` on a 409)', () => {
    for (const reason of claim.FRAUD_FLAG_WAIT_REASONS) {
      expect(fraudFlagClosureRequiredMessage(reason)).toMatch(/^Waiting — /);
      expect(fraudFlagClosureRequiredMessage(reason, REOPENED)).toMatch(/^Waiting — the doubt was opened again on 5 Oct 2026\./);
    }
    expect(claim.FRAUD_FLAG_WAIT_REASONS).toEqual(['flag_open', 'flag_open_no_district_admin', 'flag_open_super_admin_only']);
    expect(fraudFlagClosureRequiredMessage('flag_open_super_admin_only')).toBe(
      'Waiting — this district has no District Admin. The Super Admin must record a finding or confirm the death is real.',
    );
    expect(fraudFlagClosureRequiredMessage('flag_open_super_admin_only', REOPENED)).toBe(
      'Waiting — the doubt was opened again on 5 Oct 2026. This district has no District Admin, so the Super Admin must record a finding or confirm the death again.',
    );
  });

  it('the details carry the reason, and the re-open\'s moment ONLY after a re-open', () => {
    expect(fraudFlagClosureRequiredDetails(new claim.FraudFlagOpenError('c', 'flag_open'))).toEqual({ reason: 'flag_open' });
    expect(fraudFlagClosureRequiredDetails(new claim.FraudFlagOpenError('c', 'flag_open_no_district_admin', REOPENED))).toEqual({
      reason: 'flag_open_no_district_admin',
      reopened_at: '2026-10-04T20:30:00.000Z',
    });
  });
});

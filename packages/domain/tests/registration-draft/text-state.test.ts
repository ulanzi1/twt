// Story 13.9 (AC5, QE6, QE16) — what became of the text, for every outcome, and which of them let Stop delete the draft outright.

import { describe, expect, it } from 'vitest';

import { registrationDraftTextState, type RegistrationDraftTextFacts, textCertainlyNotSent } from '../../src/registration-draft/text-state.js';
import { REGISTRATION_DRAFT_SMS_OUTCOMES } from '../../src/schema/registration_draft_sms_sends.js';

const now = new Date('2026-12-29T12:00:00Z');
const hoursAgo = (h: number): Date => new Date(now.getTime() - h * 3_600_000);
const facts = (f: Partial<RegistrationDraftTextFacts> & Pick<RegistrationDraftTextFacts, 'outcome'>): RegistrationDraftTextFacts => ({ detail: null, report: null, updatedAt: hoursAgo(1), ...f });

describe('the text of a registration draft', () => {
  it.each([
    [facts({ outcome: 'due' }), 'waiting', true],
    [facts({ outcome: 'attempting' }), 'waiting', false],
    [facts({ outcome: 'accepted' }), 'sent', false],
    [facts({ outcome: 'accepted', updatedAt: hoursAgo(47) }), 'sent', false],
    [facts({ outcome: 'accepted', updatedAt: hoursAgo(48) }), 'unsure', false],
    [facts({ outcome: 'accepted', report: 'delivered', updatedAt: hoursAgo(500) }), 'sent', false],
    [facts({ outcome: 'accepted', report: 'undelivered' }), 'unsure', false],
    [facts({ outcome: 'rejected_invalid_number' }), 'not_sent', true],
    [facts({ outcome: 'rejected_unreachable' }), 'not_sent', true],
    [facts({ outcome: 'skipped_draft_gone' }), 'not_sent', true],
    [facts({ outcome: 'error', detail: 'exhausted:expired' }), 'not_sent', true],
    [facts({ outcome: 'error', detail: 'name_too_long' }), 'not_sent', true],
    [facts({ outcome: 'error', detail: 'exhausted:outcome_unknown' }), 'unsure', false],
    [facts({ outcome: 'error', detail: 'exhausted:outcome_unknown:unknown:timeout' }), 'unsure', false],
  ] as const)('%o is %s; certainly not sent: %s', (f, state, never) => {
    expect(registrationDraftTextState(f, now)).toBe(state);
    expect(textCertainlyNotSent(f, now)).toBe(never);
  });

  it('a missing row reads as unsure, and Stop keeps the bare row', () => {
    expect(registrationDraftTextState(null, now)).toBe('unsure');
    expect(textCertainlyNotSent(null, now)).toBe(false);
  });

  it('every outcome has a state', () => {
    for (const outcome of REGISTRATION_DRAFT_SMS_OUTCOMES) expect(registrationDraftTextState(facts({ outcome }), now)).toMatch(/^(waiting|sent|not_sent|unsure)$/);
  });
});

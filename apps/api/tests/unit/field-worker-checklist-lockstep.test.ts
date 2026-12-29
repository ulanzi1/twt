// Story 13.3f (DL7; Task 0.4 (e)) — the wire's identity words and the domain rule's are ONE list, in ONE order, and the countdown's window
// is ONE number (contracts cannot import @twt/domain, so this file holds them together). A word the domain could return that the
// `.strict()` response refused would be a 500 on `/me/members` (`serializerCompiler` parses responses).

import { FIELD_WORKER_SELF_FEE_WINDOW_DAYS, FIELD_WORKER_SELF_IDENTITY_STEPS, FieldWorkerSelfPersonLine } from '@twt/contracts';
import { memberAttribution } from '@twt/domain';
import { describe, expect, it } from 'vitest';

const LINE = {
  attributionId: '0b6f6f3e-1c1d-4d3a-9a51-4f6c3b0e9a01',
  name: null,
  joinedOn: '2026-12-01',
  termsAccepted: true,
  identity: 'not_yet',
  workplaceGiven: false,
  designationGiven: false,
  nomineesGiven: true,
  healthFormFilled: true,
  fee: 'not_paid_optional',
  feeDaysLeft: 0,
  removed: false,
  reach: { state: 'none', askedOn: null, mayAsk: true },
} as const;

describe('Story 13.3f — the checklist: contracts ⇔ domain lockstep', () => {
  it('the same identity words in the same order', () => {
    expect([...FIELD_WORKER_SELF_IDENTITY_STEPS]).toEqual([...memberAttribution.ATTRIBUTED_IDENTITY_STEPS]);
  });

  it('every domain identity word parses on the wire; a word outside them is refused', () => {
    for (const identity of memberAttribution.ATTRIBUTED_IDENTITY_STEPS) {
      expect(FieldWorkerSelfPersonLine.parse({ ...LINE, identity }).identity).toBe(identity);
    }
    expect(FieldWorkerSelfPersonLine.safeParse({ ...LINE, identity: 'verified' }).success).toBe(false);
  });

  it('the countdown window is the domain\'s FEE_WINDOW_DAYS: its top value parses, one more is refused', () => {
    expect(FIELD_WORKER_SELF_FEE_WINDOW_DAYS).toBe(memberAttribution.FEE_WINDOW_DAYS);
    expect(FieldWorkerSelfPersonLine.parse({ ...LINE, feeDaysLeft: memberAttribution.FEE_WINDOW_DAYS }).feeDaysLeft).toBe(30);
    expect(FieldWorkerSelfPersonLine.safeParse({ ...LINE, feeDaysLeft: memberAttribution.FEE_WINDOW_DAYS + 1 }).success).toBe(false);
  });

  it('the domain line\'s keys, renamed `nameCiphertext` → `name`, are exactly the wire line\'s keys', () => {
    const domainKeys: Array<keyof memberAttribution.AttributedLine> = [
      'attributionId',
      'nameCiphertext',
      'joinedOn',
      'termsAccepted',
      'identity',
      'workplaceGiven',
      'designationGiven',
      'nomineesGiven',
      'healthFormFilled',
      'fee',
      'feeDaysLeft',
      'removed',
      'reach', // Story 13.6a
    ];
    const wire = Object.keys(FieldWorkerSelfPersonLine.shape).sort();
    expect(domainKeys.map((k) => (k === 'nameCiphertext' ? 'name' : k)).sort()).toEqual(wire);
  });
});

// Story 3.17 (DL2; R22) — `JoiningSubmittedPayloadSchema` is STRICT and PAYMENT-FIELD-FREE. Pure, DB-free.
//
// The receipts table is the truth of payment; the `member.joining_submitted` event records only that the member FINISHED
// JOINING (its `occurred_at` is "the day of Submit" — the date a claim's membership check compares with the death). So the
// payload is the audit shape with four literals and NOTHING else. `.strict()` is what carries "no `utr`, no `amount_inr`":
// a mutant that dropped it (or widened the shape with a payment field) would let the event carry a payment claim the
// receipts table never made — and every other leg of the story would stay green.
//
// Every rejection leg is paired with the accepted shape ON THE SAME base (a control): a schema that rejected everything
// would otherwise pass the "rejects" legs.

import { describe, expect, it } from 'vitest';

import { JoiningSubmittedPayloadSchema, MEMBER_EVENT_PAYLOAD_SCHEMAS } from '../../src/member/events.js';

/** The documented shape, exactly — what the Submit route and the payer's Confirm append. */
const DOCUMENTED = {
  from_state: 'pending-fee',
  to_state: 'lock-in',
  trigger: 'joining_submitted',
  actor: 'member',
} as const;

describe('Story 3.17 — JoiningSubmittedPayloadSchema (strict, payment-field-free)', () => {
  it('accepts exactly the documented shape (the control for every rejection below)', () => {
    const parsed = JoiningSubmittedPayloadSchema.safeParse(DOCUMENTED);
    expect(parsed.success).toBe(true);
    if (parsed.success) expect(parsed.data).toEqual(DOCUMENTED);
  });

  it.each([
    ['utr', { utr: '123456789012' }],
    ['amount_inr', { amount_inr: 110 }],
    ['kind', { kind: 'signup' }],
    ['a receipt id', { receipt_id: '00000000-0000-4000-8000-000000000001' }],
    ['an arbitrary extra key', { note: 'x' }],
  ])('REJECTS an unknown key — %s', (_label, extra) => {
    expect(JoiningSubmittedPayloadSchema.safeParse(DOCUMENTED).success).toBe(true); // control: the base is fine
    const parsed = JoiningSubmittedPayloadSchema.safeParse({ ...DOCUMENTED, ...extra });
    expect(parsed.success).toBe(false);
    if (!parsed.success) expect(parsed.error.issues.some((i) => i.code === 'unrecognized_keys')).toBe(true);
  });

  it('carries exactly the four audit-shape keys — no payment field is DECLARED either', () => {
    expect(Object.keys(JoiningSubmittedPayloadSchema.shape).sort()).toEqual(['actor', 'from_state', 'to_state', 'trigger']);
  });

  it.each([
    ['from_state', 'active'],
    ['to_state', 'active'],
    ['trigger', 'pay'],
    ['actor', 'system'],
  ])('REJECTS a different %s (each is a literal — pending-fee → lock-in, by the member, trigger joining_submitted)', (key, value) => {
    expect(JoiningSubmittedPayloadSchema.safeParse(DOCUMENTED).success).toBe(true); // control
    expect(JoiningSubmittedPayloadSchema.safeParse({ ...DOCUMENTED, [key]: value }).success).toBe(false);
  });

  it('REJECTS a payload missing any of the four keys', () => {
    expect(JoiningSubmittedPayloadSchema.safeParse(DOCUMENTED).success).toBe(true); // control
    for (const key of Object.keys(DOCUMENTED)) {
      const rest: Record<string, unknown> = { ...DOCUMENTED };
      delete rest[key];
      expect(JoiningSubmittedPayloadSchema.safeParse(rest).success, `missing ${key}`).toBe(false);
    }
  });

  it('is the schema the event type binds to (the map the projector parses against)', () => {
    expect(MEMBER_EVENT_PAYLOAD_SCHEMAS['member.joining_submitted']).toBe(JoiningSubmittedPayloadSchema);
  });
});

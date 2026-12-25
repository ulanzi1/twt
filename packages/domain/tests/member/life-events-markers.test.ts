// Story 3.9 Life Events markers — pure, DB-free unit tests (Task 1 / Task 9).
//
// The two NEW member events (member.address_updated + member.posting_updated) are
// NON-TRANSITION identity markers with NON-PII payloads. This covers:
//   · the payload schemas ACCEPT the non-PII marker shape and REJECT raw PII / unknown keys,
//   · the reducer leaves the lifecycle state UNCHANGED on both markers (R5 — identity).

import { describe, expect, it } from 'vitest';

import {
  AddressUpdatedPayloadSchema,
  MEMBER_EVENT_PAYLOAD_SCHEMAS,
  MEMBER_EVENT_TYPES,
  PostingUpdatedPayloadSchema,
} from '../../src/member/events.js';
import {
  type MemberEventInput,
  type MemberLifecycleState,
  memberStateMachine,
} from '../../src/member/state.js';

const ev = (type: string, payload: unknown = {}): MemberEventInput => ({ type, payload });
const fold = (events: MemberEventInput[]): MemberLifecycleState => memberStateMachine.fold(events);

/** Drive a member to `active` so we can assert the markers do not move it. */
const TO_ACTIVE: MemberEventInput[] = [
  ev('member.signup_initiated'),
  ev('member.kyc_completed'),
  ev('member.vyawastha_shulk_paid', { utr: 'X', amount_inr: 110 }),
  ev('member.lock_in_expired', { kyc_verified: true }),
];

describe('Story 3.9 — event vocabulary wiring', () => {
  it('extends the vocabulary to 25 types including the two Life Events markers', () => {
    // 14 (Story 3.1) + 2 (Story 3.9 Life Events markers, this story) + 3 (Story 10.10 moderation)
    // + 1 (Story 10.26 `member.personal_event_asserted`)
    // + 1 (Story 10.23 `member.restoration_discipline.imposed`).
    // ⚠ Story 10.10's three `member.moderation.*` events are ALSO non-transition markers — they move
    // an ORTHOGONAL moderation overlay, never `members.state` — so they belong to the same identity
    // family this file exercises, and the count moved 16 → 19 with them. Story 10.26's assertion is
    // a non-transition marker too (reducer identity, the `address_updated` precedent), so it joins
    // the same family and the count moved 19 → 20. Story 10.23's imposition is the SECOND overlay's
    // one event — same identity family, same reason — taking it 20 → 21. Story 10.20's
    // `moderation.ground-appended` is an ACTION-LESS marker on the same overlay (a later finding
    // ATTACHES to a decision; no status moves), so it joins the identity family too: 21 → 22.
    // ⭐ Story 10.22's two §8.8 APPEAL events take it 22 → 24. Both are ACTION-LESS on the same
    // overlay: no status moves on a filing (§8.8 has no suspensive effect), and — the load-bearing
    // half — none moves on an `allowed` outcome either, because §8.8 makes an allowed appeal DIRECT a
    // restore rather than perform one. Same identity family, same reason.
    // ⭐ Story 3.13's `member.identity_validation_recorded` takes it 24 → 25: a staff identity check in life, a
    // non-transition marker (the `pending-valid → active` move rides the EXISTING `member.kyc_completed` arm, N7).
    // ⚠ This is the SECOND of the repo's two count fixtures; the other is in
    // `personal-event-assertion.test.ts`, and BOTH must move together or the pair itself goes stale.
    // ⭐ Story 3.17's `member.joining_submitted` takes it 25 → 26: a TRANSITION (`pending-fee → lock-in`, joining
    // while the fee is optional) — NOT a member of the identity family; it has its own reducer arm.
    // ⭐ Story 6.22d's `member.fraud_ban.imposed` / `member.fraud_ban.lifted` take it 26 → 28: two non-transition markers on
    // every membership a ban keys (DL9 A) — the identity family.
    // ⭐ Story 3.17a's `member.fee_requirement_lifted` takes it 28 → 29: a TRANSITION (grace / lapsed → active, the fee optional again)
    // with its own reducer arm — ⛔ the identity family.
    expect(MEMBER_EVENT_TYPES).toHaveLength(29);
    expect(MEMBER_EVENT_TYPES).toContain('member.identity_validation_recorded');
    expect(MEMBER_EVENT_TYPES).toContain('member.address_updated');
    expect(MEMBER_EVENT_TYPES).toContain('member.posting_updated');
    expect(MEMBER_EVENT_TYPES).toContain('member.restoration_discipline.imposed');
    expect(MEMBER_EVENT_TYPES).toContain('member.moderation.ground-appended');
    expect(MEMBER_EVENT_TYPES).toContain('member.moderation.appeal-filed');
    expect(MEMBER_EVENT_TYPES).toContain('member.moderation.appeal-decided');
  });

  it('binds both new types to a payload schema (exhaustive registry)', () => {
    expect(MEMBER_EVENT_PAYLOAD_SCHEMAS['member.address_updated']).toBe(AddressUpdatedPayloadSchema);
    expect(MEMBER_EVENT_PAYLOAD_SCHEMAS['member.posting_updated']).toBe(PostingUpdatedPayloadSchema);
  });
});

describe('AddressUpdatedPayloadSchema — NON-PII marker (R1)', () => {
  const base = {
    from_state: 'active',
    to_state: 'active',
    trigger: 'address_update',
    actor: 'member',
  } as const;

  it('accepts the presence-only marker', () => {
    expect(AddressUpdatedPayloadSchema.parse({ ...base, address_present: true })).toMatchObject({
      address_present: true,
    });
  });

  it('rejects a raw address field (PII must never enter the payload)', () => {
    expect(() =>
      AddressUpdatedPayloadSchema.parse({
        ...base,
        address_present: true,
        address: '12 MG Road, Pune',
      }),
    ).toThrow();
  });

  it('rejects address_present other than literal true', () => {
    expect(() => AddressUpdatedPayloadSchema.parse({ ...base, address_present: false })).toThrow();
  });
});

describe('PostingUpdatedPayloadSchema — non-PII district + retirement flag', () => {
  const base = {
    from_state: 'active',
    to_state: 'active',
    trigger: 'posting_update',
    actor: 'member',
  } as const;

  it('accepts district + is_retirement (pariwar_ref and the four Story 6.36a fields are optional)', () => {
    expect(
      PostingUpdatedPayloadSchema.parse({ ...base, district: 'Pune', is_retirement: false }),
    ).toMatchObject({ district: 'Pune', is_retirement: false });
  });

  it('accepts pariwar_ref + is_retirement when present', () => {
    const parsed = PostingUpdatedPayloadSchema.parse({
      ...base,
      district: 'Nagpur',
      pariwar_ref: 'pariwar-abc',
      is_retirement: true,
    });
    expect(parsed.is_retirement).toBe(true);
    expect(parsed.pariwar_ref).toBe('pariwar-abc');
  });

  it('Story 6.36a — accepts the workplace id / kind, the start date and the not-listed flag, each nullish (a pre-6.36a event has none)', () => {
    const parsed = PostingUpdatedPayloadSchema.parse({
      ...base,
      district: 'Patna',
      is_retirement: false,
      workplace_id: '7c9e6679-7425-40de-944b-e07fc1f90ae7',
      workplace_kind: 'school',
      started_on: '2019-06-01',
      not_listed: false,
    });
    expect(parsed).toMatchObject({ workplace_kind: 'school', started_on: '2019-06-01', not_listed: false });
    expect(PostingUpdatedPayloadSchema.parse({ ...base, district: 'Patna', is_retirement: false, workplace_id: null, workplace_kind: null, started_on: null, not_listed: true }).not_listed).toBe(true);
    expect(() => PostingUpdatedPayloadSchema.parse({ ...base, district: 'Patna', is_retirement: false, workplace_kind: 'temple' })).toThrow();
    expect(() => PostingUpdatedPayloadSchema.parse({ ...base, district: 'Patna', is_retirement: false, started_on: '01-06-2019' })).toThrow();
    // ⛔ The typed name of an "isn't listed" answer is ⛔ a payload key (member free text never reaches an event).
    expect(() => PostingUpdatedPayloadSchema.parse({ ...base, district: 'Patna', is_retirement: false, typed_name: 'My School' })).toThrow();
  });

  it('rejects an empty district and unknown keys', () => {
    expect(() => PostingUpdatedPayloadSchema.parse({ ...base, district: '' })).toThrow();
    expect(() =>
      PostingUpdatedPayloadSchema.parse({ ...base, district: 'Pune', ehrms_id: 'E123' }),
    ).toThrow();
  });
});

describe('reducer — both Life Events markers are identity (NON-TRANSITION)', () => {
  it('address_updated leaves the state unchanged', () => {
    expect(fold(TO_ACTIVE)).toBe('active');
    expect(fold([...TO_ACTIVE, ev('member.address_updated', {})])).toBe('active');
  });

  it('posting_updated leaves the state unchanged', () => {
    expect(fold([...TO_ACTIVE, ev('member.posting_updated', {})])).toBe('active');
  });

  it('markers never advance a pre-active state either', () => {
    const pendingFee = [ev('member.signup_initiated'), ev('member.kyc_completed')];
    expect(fold(pendingFee)).toBe('pending-fee');
    expect(fold([...pendingFee, ev('member.address_updated'), ev('member.posting_updated')])).toBe(
      'pending-fee',
    );
  });
});

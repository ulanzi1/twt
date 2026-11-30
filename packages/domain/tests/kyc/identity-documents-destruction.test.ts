// Story 3.16 (code review R30) — was THIS act the one that destroyed the copy? The COMMIT read-back's pure judgement: the same
// reason AND the same actor, ⛔ "destroyed at all" (after a COMMIT that really rolled back, another staff member's destroy, a
// withdrawal, an erasure or the sweep may have marked the same copy first).

import { describe, expect, it } from 'vitest';

import { destructionIsByThisAct, type IdentityDocumentDestruction } from '../../src/kyc/identity-documents.js';

const ACT = { actorId: 'admin-a', reason: 'aadhaar_number_visible' } as const;
const gone = (over: Partial<IdentityDocumentDestruction> = {}): IdentityDocumentDestruction => ({
  destroyedAt: new Date('2026-11-30T10:00:00Z'),
  destroyedReason: 'aadhaar_number_visible',
  destroyedByActorId: 'admin-a',
  ...over,
});

describe('destructionIsByThisAct (R30)', () => {
  it('the same reason and the same actor — this act landed', () => {
    expect(destructionIsByThisAct(gone(), ACT)).toBe(true);
  });

  it('⭐ another staff member destroyed it first — NOT this act', () => {
    expect(destructionIsByThisAct(gone({ destroyedByActorId: 'admin-b' }), ACT)).toBe(false);
  });

  it('⭐ the SAME actor, another reason (their own earlier act, or a withdrawal they were party to) — NOT this act (the reason is pinned on its own)', () => {
    expect(destructionIsByThisAct(gone({ destroyedReason: 'member_withdrew' }), ACT)).toBe(false) // the actor id still matches
    expect(destructionIsByThisAct(gone({ destroyedReason: 'replaced_before_submit' }), ACT)).toBe(false)
  })

  it('⭐ a withdrawal, an erasure or the sweep marked it (another reason; the sweep has no actor) — NOT this act', () => {
    expect(destructionIsByThisAct(gone({ destroyedReason: 'member_withdrew', destroyedByActorId: null }), ACT)).toBe(false);
    expect(destructionIsByThisAct(gone({ destroyedReason: 'draft_abandoned', destroyedByActorId: null }), ACT)).toBe(false);
  });

  it('not destroyed at all, or no such row — NOT this act', () => {
    expect(destructionIsByThisAct(gone({ destroyedAt: null, destroyedReason: null, destroyedByActorId: null }), ACT)).toBe(false);
    expect(destructionIsByThisAct(null, ACT)).toBe(false);
  });
});

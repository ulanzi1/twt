// Appeal contract tests — Story 6.16 (Task 11). The wire DTOs' validation + the DRIFT LOCKSTEP pinning the
// re-declared wire enums against the @twt/domain canonical pgEnum tuples (contracts tests MAY import domain).

import { claim } from '@twt/domain';
import { describe, expect, it } from 'vitest';

import {
  AppealDispositionCategory,
  AppealFinalDecision,
  AppealNextStep,
  AppealPanelCancelReason,
  AppealPanelOutcome,
  AppealPanelVote,
  AppealReviewDecision,
  AppealStage,
  AppealStage1ReviewRequest,
  AppealRefusal,
  AppealStage2CancelRequest,
  AppealStage2FinalizeRequest,
  AppealStage2OpenRequest,
  AppealStage3DecideRequest,
  APPEAL_PANEL_MAX_MEMBERS,
  APPEAL_PANEL_MIN_MEMBERS,
} from '../src/claims/appeal.js';

describe('AppealStage1ReviewRequest — disposition required iff reversed (D-A)', () => {
  it('accepts reverse + disposition', () => {
    expect(AppealStage1ReviewRequest.safeParse({ decision: 'reversed', rationale: 'new docs', disposition_category: 'new_evidence_presented' }).success).toBe(true);
  });
  it('rejects reverse WITHOUT disposition', () => {
    expect(AppealStage1ReviewRequest.safeParse({ decision: 'reversed', rationale: 'x' }).success).toBe(false);
  });
  it('accepts advance without disposition', () => {
    expect(AppealStage1ReviewRequest.safeParse({ decision: 'advance', rationale: 'stands' }).success).toBe(true);
  });
  it('rejects advance WITH a disposition (only reversed carries one)', () => {
    expect(AppealStage1ReviewRequest.safeParse({ decision: 'advance', rationale: 'x', disposition_category: 'procedural_correction' }).success).toBe(false);
  });
  it('rejects an empty rationale + a >500-char rationale', () => {
    expect(AppealStage1ReviewRequest.safeParse({ decision: 'advance', rationale: '' }).success).toBe(false);
    expect(AppealStage1ReviewRequest.safeParse({ decision: 'advance', rationale: 'a'.repeat(501) }).success).toBe(false);
  });
});

describe('AppealStage3DecideRequest — upheld|reversed (no advance, D-C)', () => {
  it('rejects an `advance` decision (Stage 3 is final)', () => {
    expect(AppealStage3DecideRequest.safeParse({ decision: 'advance', rationale: 'x' }).success).toBe(false);
  });
  it('accepts uphold without disposition; reverse requires it', () => {
    expect(AppealStage3DecideRequest.safeParse({ decision: 'upheld', rationale: 'stands' }).success).toBe(true);
    expect(AppealStage3DecideRequest.safeParse({ decision: 'reversed', rationale: 'x' }).success).toBe(false);
  });
});

describe('AppealStage2OpenRequest — panel roster (≥2, de-dup, ≤max)', () => {
  const uuid = (n: number) => `00000000-0000-0000-0000-00000000000${n}`;
  it('rejects a single-member roster (D-B minimum 2)', () => {
    expect(AppealStage2OpenRequest.safeParse({ panel_actor_ids: [uuid(1)] }).success).toBe(false);
  });
  it('accepts a two-member roster', () => {
    expect(AppealStage2OpenRequest.safeParse({ panel_actor_ids: [uuid(1), uuid(2)] }).success).toBe(true);
  });
  it('rejects a duplicate roster', () => {
    expect(AppealStage2OpenRequest.safeParse({ panel_actor_ids: [uuid(1), uuid(1)] }).success).toBe(false);
  });
});

describe('AppealStage2FinalizeRequest — disposition optional (server computes the outcome)', () => {
  it('accepts finalize with just a rationale (disposition supplied only when it will reverse)', () => {
    expect(AppealStage2FinalizeRequest.safeParse({ rationale: 'panel decision' }).success).toBe(true);
  });
});

describe('Story 6.16a — cancelling a panel, whose turn it is, and the refusal under appeal', () => {
  it('DL8 — one of three reasons; ⛔ free text, ⛔ a written reason the server would throw away', () => {
    for (const reason_code of AppealPanelCancelReason.options) expect(AppealStage2CancelRequest.safeParse({ reason_code }).success).toBe(true);
    expect(AppealPanelCancelReason.options).toEqual(['wrong_members', 'member_cannot_act', 'other']);
    for (const bad of [{ reason_code: 'typed' }, { reason_code: 'other', rationale: 'typed' }, {}]) expect(AppealStage2CancelRequest.safeParse(bad).success).toBe(false);
  });
  it('LOCKSTEP — the next steps === the domain tuple', () => {
    expect([...AppealNextStep.options]).toEqual([...claim.APPEAL_NEXT_STEPS]);
  });
  it('AC6 — a withheld note ⛔ rides beside its words, in either kind of refusal', () => {
    const one = { kind: 'one_person', office: 'final_vote', by_display: 'A', at: '2026-12-20T05:30:00.000Z', reason_code: null, note: null, note_withheld: 'own_visit' };
    const panel = (note: string | null) => ({ kind: 'r9_panel', at: one.at, approve_count: 1, deny_count: 1, denials: [{ by_display: 'A', note, note_withheld: 'check_failed' }] });
    expect(AppealRefusal.safeParse(one).success).toBe(true);
    expect(AppealRefusal.safeParse({ ...one, note: 'words' }).success).toBe(false);
    expect(AppealRefusal.safeParse(panel(null)).success).toBe(true);
    expect(AppealRefusal.safeParse(panel('words')).success).toBe(false);
  });
});

describe('DRIFT LOCKSTEP — appeal wire vocabulary matches @twt/domain canonical sources', () => {
  it('AppealStage options === domain APPEAL_STAGES', () => {
    expect(AppealStage.options).toEqual([...claim.APPEAL_STAGES]);
  });
  it('AppealPanelVote options === domain APPEAL_PANEL_VOTES', () => {
    expect(AppealPanelVote.options).toEqual([...claim.APPEAL_PANEL_VOTES]);
  });
  it('AppealPanelOutcome options === domain APPEAL_PANEL_OUTCOMES', () => {
    expect(AppealPanelOutcome.options).toEqual([...claim.APPEAL_PANEL_OUTCOMES]);
  });
  it('AppealDispositionCategory options === domain APPEAL_DISPOSITION_CATEGORIES', () => {
    expect(AppealDispositionCategory.options).toEqual([...claim.APPEAL_DISPOSITION_CATEGORIES]);
  });
  it('the Stage-1/2 review-decision set is the reverse|advance subset of the domain APPEAL_DECISIONS', () => {
    expect(AppealReviewDecision.options).toEqual(['reversed', 'advance']);
    expect(AppealFinalDecision.options).toEqual(['reversed', 'upheld']);
    // Every wire literal is a member of the domain decision enum.
    for (const v of [...AppealReviewDecision.options, ...AppealFinalDecision.options]) {
      expect(claim.APPEAL_DECISIONS as readonly string[]).toContain(v);
    }
  });
  it('the panel bounds match the domain constants', () => {
    expect(APPEAL_PANEL_MIN_MEMBERS).toBe(claim.APPEAL_PANEL_MIN_MEMBERS);
    expect(APPEAL_PANEL_MAX_MEMBERS).toBe(claim.APPEAL_PANEL_MAX_MEMBERS);
  });
});

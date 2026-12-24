// Story 6.22d (AC12) — a reason code RESERVED to the fraud register's ban (`financial-fraud`, `reserved_to: 'fraud_ban'`) is never
// offered by the moderation strip's action dropdown (the ordinary route refuses it with a 422), while the history still reads it as its
// LABEL (a ban-ended membership's moderation history carries it). Kept apart from `moderation-strip.test.tsx`, which is unchanged.

import type { ModerationHistoryResponse, ReasonCodeMetaDto } from '@twt/contracts';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { ModerationHistory, ModerationStrip, reasonCodeLabel, reasonCodesFor } from '../src/modules/member-status/ModerationStrip.js';

const FINANCIAL_FRAUD_LABEL = 'Financial fraud — imposed by the fraud register (§8.5)';

const REASON_CODES: ReasonCodeMetaDto[] = [
  { code: 'r14-forgery', applies_to: ['suspend', 'terminate'], niyamavali_ref: 'R14', label: 'Forgery or falsified documents (R14)', ordinarily_results_in: 'suspend' },
  { code: 'financial-fraud', applies_to: ['suspend', 'terminate'], niyamavali_ref: '8.5', label: FINANCIAL_FRAUD_LABEL, ordinarily_results_in: 'suspend', reserved_to: 'fraud_ban' },
  { code: 'moderation-error', applies_to: ['restore'], niyamavali_ref: 'FR-56', label: 'Moderation recorded in error', ordinarily_results_in: null },
];

function moderation(over: Partial<ModerationHistoryResponse> = {}): ModerationHistoryResponse {
  return {
    member_id: '11111111-1111-4111-8111-111111111111',
    current_status: 'suspended',
    current_reason_code: 'r14-forgery',
    since: '2026-12-01T00:00:00.000Z',
    legal_actions: ['terminate', 'restore'],
    termination_available_at: null,
    entries: [],
    has_more: false,
    ...over,
  };
}

const noop = async (): Promise<void> => undefined;

describe('AC12 — a reason code reserved to the fraud ban', () => {
  it('reasonCodesFor omits it for every action; reasonCodeLabel still resolves it', () => {
    for (const action of ['suspend', 'terminate', 'restore'] as const) {
      expect(reasonCodesFor(action, REASON_CODES)).not.toContain('financial-fraud');
    }
    expect(reasonCodesFor('terminate', REASON_CODES)).toEqual(['r14-forgery']);
    expect(reasonCodeLabel('financial-fraud', REASON_CODES)).toBe(FINANCIAL_FRAUD_LABEL);
  });

  it('the rendered suspend dropdown does not offer it', () => {
    render(
      <ModerationStrip
        moderation={moderation({ current_status: 'none', current_reason_code: null, since: null, legal_actions: ['suspend'] })}
        reasonCodes={REASON_CODES}
        onSubmit={noop}
      />,
    );
    fireEvent.click(screen.getByTestId('moderation-action-suspend'));
    const values = within(screen.getByTestId('moderation-reason-code'))
      .getAllByRole('option')
      .map((o) => (o as HTMLOptionElement).value);
    expect(values).toEqual(['', 'r14-forgery']);
  });

  it('the terminate dropdown does not offer it either', () => {
    render(<ModerationStrip moderation={moderation()} reasonCodes={REASON_CODES} onSubmit={noop} />);
    fireEvent.click(screen.getByTestId('moderation-action-terminate'));
    expect(within(screen.getByTestId('moderation-reason-code')).queryByRole('option', { name: FINANCIAL_FRAUD_LABEL })).toBeNull();
  });

  it('the history reads it as its LABEL (⛔ a raw slug)', () => {
    const entry = {
      moderation_action_id: '22222222-2222-4222-8222-222222222222',
      action: 'terminate' as const,
      reason_code: 'financial-fraud' as const,
      actor_id: '33333333-3333-4333-8333-333333333333',
      actor_display: 'T. Trustee',
      rejoin_permitted_at: null,
      acted_at: '2026-12-20T00:00:00.000Z',
      grounds: [],
      evidence_refs: [],
      r7a_restorations_used_snapshot: null,
      dwell_policy_version: null,
    };
    render(<ModerationHistory entries={[entry]} reasonCodes={REASON_CODES} />);
    const list = screen.getByTestId('moderation-history');
    expect(list).toHaveTextContent(FINANCIAL_FRAUD_LABEL);
    expect(list).not.toHaveTextContent('financial-fraud');
  });
});

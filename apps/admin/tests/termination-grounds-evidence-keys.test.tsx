// Story 6.22d — review finding 6.22d-CR1-P8 (DL6's regression constraint): the extracted `TerminationGroundsFields` must keep its
// evidence rows' React keys UNIQUE across a remount. The strip unmounts the component when its action changes while the evidence
// state (the strip's) survives: Terminate → add a row → Restore → Terminate → add a row. A counter inside the component restarted
// at 0 and minted the retained row's key again (React: "Encountered two children with the same key").

import type { ModerationHistoryResponse, ReasonCodeMetaDto } from '@twt/contracts';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { ModerationStrip } from '../src/modules/member-status/ModerationStrip.js';
import { nextEvidenceRowKeyOf } from '../src/modules/member-status/TerminationGroundsFields.js';

const REASON_CODES: ReasonCodeMetaDto[] = [
  { code: 'r14-forgery', applies_to: ['suspend', 'terminate'], niyamavali_ref: 'R14', label: 'Forgery or falsified documents (R14)', ordinarily_results_in: 'suspend' },
  { code: 'trustee-discretion', applies_to: ['restore'], niyamavali_ref: 'R5(D)/R10(D)', label: 'Trustee discretion (R5(D)/R10(D))', ordinarily_results_in: null },
];

const suspended: ModerationHistoryResponse = {
  member_id: '11111111-1111-4111-8111-111111111111',
  current_status: 'suspended',
  current_reason_code: 'r14-forgery',
  since: null,
  legal_actions: ['terminate', 'restore'],
  termination_available_at: null,
  entries: [],
  has_more: false,
};

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('6.22d-CR1-P8 — evidence row keys stay unique across the component\'s remount', () => {
  it('Terminate → add → Restore → Terminate → add: both rows render, React reports NO duplicate key', () => {
    const errors = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    render(<ModerationStrip moderation={suspended} reasonCodes={REASON_CODES} onSubmit={async () => undefined} />);
    fireEvent.click(screen.getByTestId('moderation-action-terminate'));
    fireEvent.click(screen.getByTestId('moderation-evidence-add'));
    fireEvent.change(screen.getByTestId('moderation-evidence-ref-0'), { target: { value: 'TICKET-1' } });
    fireEvent.click(screen.getByTestId('moderation-action-restore')); // the grounds component unmounts; the strip keeps the row
    expect(screen.queryByTestId('moderation-evidence')).toBeNull();
    fireEvent.click(screen.getByTestId('moderation-action-terminate')); // remounted
    fireEvent.click(screen.getByTestId('moderation-evidence-add'));
    expect((screen.getByTestId('moderation-evidence-ref-0') as HTMLInputElement).value).toBe('TICKET-1');
    expect((screen.getByTestId('moderation-evidence-ref-1') as HTMLInputElement).value).toBe('');
    const duplicateKey = errors.mock.calls.some((args) => args.some((a) => typeof a === 'string' && a.includes('same key')));
    expect(duplicateKey).toBe(false);
  });

  it('nextEvidenceRowKeyOf — one more than the largest retained key (0 for none), whatever the order', () => {
    expect(nextEvidenceRowKeyOf([])).toBe(0);
    expect(nextEvidenceRowKeyOf([{ key: 0 }])).toBe(1);
    expect(nextEvidenceRowKeyOf([{ key: 5 }, { key: 2 }])).toBe(6);
  });
});

// The amount page's fixtures and moves — Story 7.21. The real page, hooks and query cache run; only the client functions are replaced
// (each test file mocks them, because `vi.mock` is per file).

import { focusManager } from '@tanstack/react-query';
import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, vi } from 'vitest';

import type { PoolFixedAmountLastClosedChange, PoolFixedAmountScheduleEntry, PoolFixedAmountView, PoolFixedAmountWaitingChange } from '@twt/contracts';

import { renderWithClient } from './_helpers.js';

export const PARIWAR = '11111111-1111-4111-8111-111111111111';
export const ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
export const OTHER_ID = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
export const CONFLICT = 'pool.fixed_amount_version_conflict';

export const WORDS = {
  sent: 'Sent. The amount changes only when another trustee approves it.',
  conflict:
    'The contribution amount has changed since you started, so your change was not saved. Reload the page to see the current amount and any scheduled change, then enter yours again if you still want it.',
  changed:
    'The contribution amount changed while you were editing. What you typed is still here, but it cannot be saved over the newer change. Reload the page to start from the current one.',
  saving: 'This change is already being saved. Wait a few seconds and try again. If this message stays, reload the page.',
  noConnection:
    'We could not reach the server, so we do not know whether your change was saved. Try again without changing anything: it will not be saved twice.',
  waiting: 'Another change is already waiting. Approve or withdraw it first.',
  notTrustee: 'Only a trustee of this Pariwar can enter, approve or withdraw a contribution amount.',
  samePerson: 'A different trustee must approve this change.',
  expired: 'This change was not approved within 7 days, so it can no longer be approved. Enter it again.',
  overtaken: 'The contribution amount has changed since this was entered, so it can no longer be approved. Enter it again.',
  settled: 'This change is no longer waiting. Reload the page to see what happened.',
  left: 'The person who entered this is no longer a trustee of this Pariwar. Withdraw it and enter it again.',
  unsureFirst: 'We do not know whether your entry was saved. An amount is now in force: the history below shows who entered and approved it.',
} as const;

/** Every refusal that means "the page is out of date", with the words for it (Task 7.6). */
export const STALE: readonly [string, number, string][] = [
  [CONFLICT, 409, WORDS.conflict],
  ['pool.fixed_amount_already_waiting', 409, WORDS.waiting],
  ['pool.fixed_amount_proposal_settled', 409, WORDS.settled],
  ['pool.fixed_amount_proposal_expired', 409, WORDS.expired],
  ['pool.fixed_amount_proposal_overtaken', 409, WORDS.overtaken],
  ['pool.fixed_amount_same_person', 409, WORDS.samePerson],
  ['pool.fixed_amount_first_trustee_left', 409, WORDS.left],
  ['pool.fixed_amount_not_trustee', 403, WORDS.notTrustee],
  ['authz.forbidden', 403, WORDS.notTrustee],
];

export const entry = (version: number, fixed_amount = 300 + version, over: Partial<PoolFixedAmountScheduleEntry> = {}): PoolFixedAmountScheduleEntry => ({
  version,
  fixed_amount,
  effective_from: '2026-08-16T00:00:00.000Z',
  effective_until: null,
  change_type: 'standard',
  created_by_actor: 'a',
  created_at: '2026-08-16T00:00:00.000Z',
  emergency_record: null,
  decided_by: null,
  ...over,
});
export const EMPTY: PoolFixedAmountView = {
  pariwar_id: PARIWAR, effective_amount: null, effective_version: null, upcoming: null, schedule: [], schedule_has_more: false, can_act: true, waiting: null, last_closed: null,
};
/** A schedule whose newest version is `newest`; `inForce` is lower when a change is planned ahead. */
export const viewAt = (newest: number, inForce = newest): PoolFixedAmountView => ({
  ...EMPTY,
  effective_amount: 300 + inForce,
  effective_version: inForce,
  schedule: Array.from({ length: newest }, (_, i) => entry(newest - i)),
});
export const waiting = (over: Partial<PoolFixedAmountWaitingChange> = {}): PoolFixedAmountWaitingChange => ({
  proposal_id: ID,
  kind: 'standard',
  fixed_amount: 350,
  reason: 'Reserve adequacy',
  entered_by_display: 'Asha Trustee',
  entered_at: '2026-12-29T05:00:00.000Z',
  expires_at: '2027-01-05T05:00:00.000Z',
  start_rule: 'notice',
  starts_at: '2027-03-29T05:00:00.000Z',
  cancels: [],
  approve_block: null,
  ...over,
});
export const closed = (over: Partial<PoolFixedAmountLastClosedChange> = {}): PoolFixedAmountLastClosedChange => ({
  proposal_id: ID, fixed_amount: 350, outcome: 'withdrawn', entered_by_display: 'Asha Trustee', withdrawn_by_display: 'Bharat Trustee', ...over,
});

export type Kind = 'first' | 'standard' | 'emergency';
const REGION: Record<Kind, string> = { first: 'Set the first amount', standard: 'Standard change', emergency: 'Emergency override' };

/** Everything a test does on the page. `mocks`: that file's client functions. */
export function amountPage(mocks: { getFixedAmountView: ReturnType<typeof vi.fn>; enterFixedAmountChange: ReturnType<typeof vi.fn> }, Page: (p: { pariwarId: string }) => React.ReactElement) {
  const region = (kind: Kind) => screen.queryByRole('region', { name: REGION[kind] });
  const inForm = (kind: Kind) => within(screen.getByRole('region', { name: REGION[kind] }));
  const amountOf = (kind: Kind) => inForm(kind).getByLabelText(kind === 'first' ? 'Amount for each drive (₹, whole rupees)' : 'New amount (₹, whole rupees)');
  const reasonOf = (kind: Kind) => inForm(kind).getByLabelText(kind === 'emergency' ? /Documented reason/ : /^Reason/);
  const dateOf = (kind: Kind) => inForm(kind).getByLabelText<HTMLInputElement>(/^Start date/);
  const buttonOf = (kind: Kind) => inForm(kind).getByRole('button', { name: 'Send for approval' });
  const messagesOf = (part: Kind | 'waiting') => within(screen.getByTestId(`amount-messages-${part}`));
  const calls = () => mocks.enterFixedAmountChange.mock.calls as [string, Kind, Record<string, unknown>, string][];

  type User = ReturnType<typeof userEvent.setup>;
  async function open(view: PoolFixedAmountView): Promise<User> {
    mocks.getFixedAmountView.mockResolvedValue(view);
    const user = userEvent.setup();
    renderWithClient(<Page pariwarId={PARIWAR} />);
    await screen.findByRole('region', { name: 'Current effective amount' });
    return user;
  }
  async function fill(user: User, kind: Kind, amount = '350'): Promise<void> {
    await user.type(amountOf(kind), amount);
    await user.type(reasonOf(kind), 'Reserve adequacy');
  }
  async function empty(user: User, kind: Kind): Promise<void> {
    await user.clear(amountOf(kind));
    await user.clear(reasonOf(kind));
  }
  async function send(user: User, kind: Kind): Promise<void> {
    const before = calls().length;
    await user.click(buttonOf(kind));
    await waitFor(() => expect(calls()).toHaveLength(before + 1));
  }
  /** The person comes back to the tab: the page is read again. */
  async function reload(next: PoolFixedAmountView | Error): Promise<void> {
    if (next instanceof Error) mocks.getFixedAmountView.mockRejectedValue(next);
    else mocks.getFixedAmountView.mockResolvedValue(next);
    const before = mocks.getFixedAmountView.mock.calls.length;
    await act(async () => {
      focusManager.setFocused(false);
      focusManager.setFocused(true);
    });
    await waitFor(() => expect(mocks.getFixedAmountView.mock.calls.length).toBeGreaterThan(before));
    await act(async () => {
      await new Promise((r) => setTimeout(r, 5)); // let the read reach the page
    });
  }
  /** The keyboard focus is on the message, ⛔ not lost to the page body (which contains every element). */
  const expectFocusOn = (el: HTMLElement): void => {
    expect(document.body).not.toHaveFocus();
    expect(document.activeElement).toContainElement(el);
  };
  return { region, inForm, amountOf, reasonOf, dateOf, buttonOf, messagesOf, calls, open, fill, empty, send, reload, expectFocusOn };
}

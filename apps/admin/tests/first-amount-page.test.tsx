// The amount page of a Pariwar with NO contribution amount — Story 7.20 (AC 8, 11), as changed by Story 7.21: one trustee enters it, another
// approves it. The rules every entry form shares are in `fixed-amount-page.test.tsx`; approving, in `waiting-change.test.tsx`.

import { focusManager } from '@tanstack/react-query';
import { screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ApiError } from '../src/api/client.js';
import { FixedAmountPage } from '../src/modules/pool-fixed-amount/FixedAmountPage.js';
import { amountPage, CONFLICT, EMPTY, entry, ID, OTHER_ID, viewAt, waiting, WORDS } from './_amount-page.js';

const W4 = 'No contribution amount is set. No drive can be approved until one is.';
const mocks = vi.hoisted(() => ({
  getFixedAmountView: vi.fn(),
  getPariwarsWithoutFixedAmount: vi.fn(),
  enterFixedAmountChange: vi.fn(),
  approveFixedAmountChange: vi.fn(),
  withdrawFixedAmountChange: vi.fn(),
}));
vi.mock('../src/api/client.js', async (importOriginal) => ({ ...(await importOriginal<typeof import('../src/api/client.js')>()), ...mocks }));

const { region, inForm, amountOf, messagesOf, calls, open, fill, send, reload, expectFocusOn } = amountPage(mocks, FixedAmountPage);
const planned = { version: 2, fixed_amount: 700, effective_from: '2027-04-01T00:00:00.000Z', change_type: 'standard' as const };
const effective = () => screen.getByRole('region', { name: 'Current effective amount' });

beforeEach(() => {
  vi.clearAllMocks();
  mocks.enterFixedAmountChange.mockReset();
  mocks.approveFixedAmountChange.mockReset();
});
afterEach(() => focusManager.setFocused(undefined));

describe('the amount page with no amount in force', () => {
  it('⭐ says so, shows ONE form with its hint, hides the two change forms and the empty "Scheduled" text', async () => {
    await open(EMPTY);
    expect(effective()).toHaveTextContent(W4);
    expect(region('first')).toHaveTextContent("It starts as soon as another trustee approves it. Any later change needs 90 days' notice.");
    expect(inForm('first').queryByLabelText(/date/i)).toBeNull();
    for (const kind of ['standard', 'emergency'] as const) expect(region(kind)).toBeNull();
    expect(screen.queryByRole('region', { name: 'Scheduled change' })).toBeNull();
    expect(document.body).not.toHaveTextContent(/amount above/i);
    expect(screen.getByRole('region', { name: 'Schedule history' })).toBeInTheDocument();
  });

  it('⭐ an amount planned ahead is still shown, and nothing speaks of a "current amount"', async () => {
    await open({ ...EMPTY, upcoming: planned, schedule: [entry(2, 700), entry(1, 600)] });
    expect(screen.getByRole('region', { name: 'Scheduled change' })).toHaveTextContent('₹700');
    expect(document.body).not.toHaveTextContent(/current amount/i);
  });

  it('⭐ with an amount in force there is no first-amount form, and W4 is not on the page', async () => {
    await open({ ...viewAt(1), upcoming: planned });
    expect(screen.getByRole('region', { name: 'Scheduled change' })).toHaveTextContent(/current amount/); // there is one to speak of
    expect(region('first')).toBeNull();
    expect(document.body).not.toHaveTextContent(W4);
    for (const kind of ['standard', 'emergency'] as const) expect(region(kind)).toBeInTheDocument();
  });

  it('⭐⭐ entered: the page still says that no amount is set, because none is', async () => {
    const user = await open(EMPTY);
    mocks.enterFixedAmountChange.mockImplementation(async () => {
      mocks.getFixedAmountView.mockResolvedValue({ ...EMPTY, waiting: waiting({ kind: 'first', approve_block: 'entered_by_you' }) });
      return { proposal_id: ID, fixed_amount: 350 };
    });
    await fill(user, 'first');
    await send(user, 'first');
    await screen.findByText(WORDS.sent);
    expect(effective()).toHaveTextContent(W4);
    expect(screen.getByRole('region', { name: 'Waiting for a second trustee' })).toHaveTextContent('Now: no amount');
  });

  it('⭐⭐ an amount came into force while this person was typing: the form goes for good, and the words say so with the focus on them', async () => {
    const user = await open(EMPTY);
    await user.type(amountOf('first'), '31');
    await reload(viewAt(1, 1));
    expect(region('first')).toBeNull();
    const words = screen.getByRole('alert');
    expect(words).toHaveTextContent(WORDS.conflict);
    expectFocusOn(words);
    expect(calls()).toEqual([]);
  });

  it('…and says nothing to a person who had typed nothing', async () => {
    await open(EMPTY);
    await reload(viewAt(1, 1));
    expect(region('first')).toBeNull();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('⭐⭐ refused because an amount is in force: the page reloads, the form goes, and the refusal is STILL on the screen', async () => {
    const user = await open(EMPTY);
    mocks.enterFixedAmountChange.mockImplementation(async () => {
      mocks.getFixedAmountView.mockResolvedValue({ ...viewAt(1), effective_amount: 900, schedule: [entry(1, 900)] });
      throw new ApiError(409, CONFLICT, 'server words');
    });
    await fill(user, 'first');
    await send(user, 'first');
    await waitFor(() => expect(region('first')).toBeNull());
    expect(effective()).toHaveTextContent('₹900');
    const words = screen.getByRole('alert');
    expect(words).toHaveTextContent(WORDS.conflict);
    expectFocusOn(words);
  });

  it('⭐ a lost answer whose change was even approved, and then changed again: it is never called refused', async () => {
    const user = await open(EMPTY);
    mocks.enterFixedAmountChange.mockRejectedValue(new TypeError('Failed to fetch'));
    await fill(user, 'first');
    await send(user, 'first');
    await screen.findByText(WORDS.noConnection);
    await reload({ ...viewAt(2), effective_amount: 400, schedule: [entry(2, 400), entry(1, 350)] });
    expect(region('first')).toBeNull();
    expect(screen.queryByText(WORDS.conflict)).toBeNull();
    // Version 1, the one their send would have made, holds their number: whether it is theirs, nobody knows.
    expect(screen.getByRole('alert')).toHaveTextContent(WORDS.unsureFirst);
  });

  // Code review D1 (`2026-12-29-723`, X17) — the form is gone, so nothing can be sent again; "we do not know" must not go without a word.
  it('⭐⭐ a lost answer, then an amount of the same number is in force: said that nobody knows, with the focus on it', async () => {
    const user = await open(EMPTY);
    mocks.enterFixedAmountChange.mockRejectedValue(new TypeError('Failed to fetch'));
    await fill(user, 'first');
    await send(user, 'first');
    await screen.findByText(WORDS.noConnection);
    await reload({ ...viewAt(1), effective_amount: 350, schedule: [entry(1, 350)] });
    expect(region('first')).toBeNull();
    const words = messagesOf('first').getByRole('alert');
    expect(words).toHaveTextContent(WORDS.unsureFirst);
    expectFocusOn(words);
    // The person goes on to something else: what was said about the earlier send is old.
    await fill(user, 'standard');
    await send(user, 'standard');
    expect(screen.queryByText(WORDS.unsureFirst)).toBeNull();
  });

  // Code review P1 — the draft typed since is kept, and the earlier send is settled: nothing is left to be unsure of.
  it('⭐ a lost answer seen to have landed, with another amount typed since: when it is approved, nobody is told "we do not know"', async () => {
    const user = await open(EMPTY);
    mocks.enterFixedAmountChange.mockRejectedValue(new TypeError('Failed to fetch'));
    await fill(user, 'first');
    await send(user, 'first');
    await screen.findByText(WORDS.noConnection);
    await user.clear(amountOf('first'));
    await user.type(amountOf('first'), '400');
    await reload({ ...EMPTY, waiting: waiting({ kind: 'first', start_rule: 'at_approval', approve_block: 'entered_by_you' }) });
    await reload({ ...viewAt(1), effective_amount: 350, schedule: [entry(1, 350)] });
    await waitFor(() => expect(effective()).toHaveTextContent('₹350'));
    expect(region('first')).toBeNull();
    expect(screen.queryByText(WORDS.unsureFirst)).toBeNull();
  });

  it.each([
    ['another change waits', { waiting: waiting({ proposal_id: OTHER_ID, fixed_amount: 900 }) }, WORDS.waiting],
    ['the person is no longer a trustee', { can_act: false }, WORDS.notTrustee],
  ])('⭐ …and what IS known is still said: %s', async (_label, over, words) => {
    const user = await open(EMPTY);
    mocks.enterFixedAmountChange.mockRejectedValue(new TypeError('Failed to fetch'));
    await fill(user, 'first');
    await send(user, 'first');
    await screen.findByText(WORDS.noConnection);
    await reload({ ...viewAt(1), schedule: [entry(1, 350)], ...over });
    expect(messagesOf('first').getByRole('alert')).toHaveTextContent(words);
  });

  // Code review R1. The server looks for the attempt's key BEFORE it compares versions: a first try that had landed gets its answer back. So a
  // refusal is true, also when the amount now in force is the same number: it is somebody else's.
  it('⭐⭐ a lost answer, then a retry REFUSED as stale: the refusal is said, although the amount now in force is the same', async () => {
    const user = await open(EMPTY);
    mocks.enterFixedAmountChange.mockRejectedValueOnce(new TypeError('Failed to fetch')).mockImplementationOnce(async () => {
      mocks.getFixedAmountView.mockResolvedValue({ ...viewAt(1), schedule: [entry(1, 350)] });
      throw new ApiError(409, CONFLICT, 'x');
    });
    await fill(user, 'first');
    await send(user, 'first');
    await screen.findByText(WORDS.noConnection);
    await send(user, 'first');
    await waitFor(() => expect(region('first')).toBeNull());
    expect(screen.getByRole('alert')).toHaveTextContent(WORDS.conflict);
  });

  it('⭐ a normal change made after approving the first amount sends version 1, even when the read after the approval failed', async () => {
    const user = await open({ ...EMPTY, waiting: waiting({ kind: 'first', start_rule: 'at_approval' }) });
    mocks.approveFixedAmountChange.mockImplementation(async () => {
      mocks.getFixedAmountView.mockRejectedValue(new ApiError(500, 'x', 'boom'));
      return { proposal_id: ID, entry: entry(1, 350) };
    });
    await user.click(screen.getByRole('button', { name: 'Approve ₹350' }));
    await user.click(screen.getByRole('button', { name: 'Yes, approve ₹350' }));
    expect(await screen.findByText('Approved. The contribution amount is now ₹350.')).toBeInTheDocument();
    expect(effective()).toHaveTextContent('₹350');
    expect(document.body).not.toHaveTextContent(W4);
    expect(region('first')).toBeNull();
    mocks.enterFixedAmountChange.mockReturnValue(new Promise(() => undefined));
    await fill(user, 'standard', '400');
    await send(user, 'standard');
    expect(calls()[0]![2]).toMatchObject({ expected_version: 1 });
  });
});

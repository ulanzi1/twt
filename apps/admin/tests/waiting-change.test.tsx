// The change that waits for a second trustee, on the page — Story 7.21 (AC 2, 8, 10 to 13, 16, 17; `2026-12-29-707`, `-708`).
// The real page, hooks and query cache; only the client functions are replaced.

import { focusManager } from '@tanstack/react-query';
import { act, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, onTestFinished, vi } from 'vitest';

import { ApiError } from '../src/api/client.js';
import { FixedAmountPage } from '../src/modules/pool-fixed-amount/FixedAmountPage.js';
import { amountPage, closed, EMPTY, entry, ID, OTHER_ID, PARIWAR, STALE, viewAt, waiting, WORDS } from './_amount-page.js';

const mocks = vi.hoisted(() => ({
  getFixedAmountView: vi.fn(),
  getPariwarsWithoutFixedAmount: vi.fn(),
  enterFixedAmountChange: vi.fn(),
  approveFixedAmountChange: vi.fn(),
  withdrawFixedAmountChange: vi.fn(),
  requestStepUp: vi.fn(),
  verifyStepUp: vi.fn(),
}));
vi.mock('../src/api/client.js', async (importOriginal) => ({ ...(await importOriginal<typeof import('../src/api/client.js')>()), ...mocks }));

const { region, open: openPage, messagesOf, reload, expectFocusOn } = amountPage(mocks, FixedAmountPage);
type User = Awaited<ReturnType<typeof openPage>>;
const QUESTION = 'Approve ₹350 as the contribution amount? Every member will be asked for it.';
const lostAnswer = () => new TypeError('Failed to fetch');

/** A Pariwar at ₹303 (version 3) with this change waiting. */
const withWaiting = (over: Parameters<typeof waiting>[0] = {}) => ({ ...viewAt(3), waiting: waiting(over) });
const box = () => screen.queryByRole('region', { name: 'Waiting for a second trustee' });
const button = (name: string) => screen.queryByRole('button', { name });
const approvals = () => mocks.approveFixedAmountChange.mock.calls as [string, string, boolean, string][];
const withdrawals = () => mocks.withdrawFixedAmountChange.mock.calls as [string, string, string][];
const ask = (user: User) => user.click(button('Approve ₹350')!);
const yes = () => screen.getByRole('button', { name: 'Yes, approve ₹350' });
async function approve(user: User): Promise<void> {
  if (!button('Yes, approve ₹350')) await ask(user);
  const before = approvals().length;
  await user.click(yes());
  await waitFor(() => expect(approvals()).toHaveLength(before + 1));
}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.approveFixedAmountChange.mockReset();
  mocks.withdrawFixedAmountChange.mockReset();
  mocks.enterFixedAmountChange.mockReset();
  mocks.requestStepUp.mockResolvedValue({ sent: true });
  mocks.verifyStepUp.mockReset();
  mocks.verifyStepUp.mockResolvedValue({ verified: true });
});
afterEach(() => focusManager.setFocused(undefined));

describe('what the second trustee sees before pressing anything', () => {
  it('⭐⭐ the old amount, the new one, the start, the reason, who entered it, until when — and no form', async () => {
    await openPage(withWaiting({ reason: 'Costs rose $& twice' }));
    for (const words of [
      'Now: ₹303',
      'New amount: ₹350',
      "Starts on 29 Mar 2027 if it is approved today: 90 days' notice, counted from the approval.",
      'Reason: Costs rose $& twice',
      'Entered by Asha Trustee on 29 Dec 2026. It is dropped if nobody approves it by 5 Jan 2027, 10:30 am.',
    ]) {
      expect(box()).toHaveTextContent(words);
    }
    expect(box()).not.toHaveTextContent('It cancels');
    expect(button('Approve ₹350')).toBeEnabled();
    expect(button('Withdraw this change')).toBeEnabled();
    for (const kind of ['first', 'standard', 'emergency'] as const) expect(region(kind)).toBeNull();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it.each([
    ['at_approval', 'Starts as soon as it is approved.'],
    ['on_date', 'Starts on 29 Mar 2027.'],
  ] as const)('the start when it is decided %s', async (start_rule, words) => {
    await openPage(withWaiting({ start_rule }));
    expect(within(box()!).getByText(words)).toBeInTheDocument();
  });

  it('⭐⭐ every planned change it cancels is named', async () => {
    await openPage(withWaiting({ cancels: [{ fixed_amount: 600, effective_from: '2027-04-01T00:00:00.000Z' }, { fixed_amount: 650, effective_from: '2027-06-01T00:00:00.000Z' }] }));
    expect(box()).toHaveTextContent('It cancels the change to ₹600 planned for 1 Apr 2027.');
    expect(box()).toHaveTextContent('It cancels the change to ₹650 planned for 1 Jun 2027.');
  });

  it('with no amount in force it says so', async () => {
    await openPage({ ...EMPTY, waiting: waiting({ kind: 'first', start_rule: 'at_approval' }) });
    expect(box()).toHaveTextContent('Now: no amount');
  });

  it.each([
    ['the person who entered it', 'entered_by_you', 'Another trustee must approve this. You cannot approve what you entered yourself.'],
    ['when the first trustee has left', 'first_trustee_left', WORDS.left],
  ] as const)('⭐⭐ %s: told why without a press, no approval, and it can be withdrawn', async (_who, approve_block, words) => {
    await openPage(withWaiting({ approve_block }));
    expect(box()).toHaveTextContent(words);
    expect(button('Approve ₹350')).toBeNull();
    expect(button('Withdraw this change')).toBeEnabled();
  });

  it('⭐⭐ someone who is not a trustee sees it all, with X1 and no button', async () => {
    await openPage({ ...withWaiting(), can_act: false });
    expect(box()).toHaveTextContent('New amount: ₹350');
    expect(document.body).toHaveTextContent('You can see the amount here but not change it.');
    expect(document.body).not.toHaveTextContent(WORDS.notTrustee);
    expect(screen.queryAllByRole('button')).toEqual([]);
  });
});

describe('approving', () => {
  it('⭐⭐ the first press asks and sends nothing; the question has the focus; "Go back" returns to the button', async () => {
    const user = await openPage(withWaiting());
    await ask(user);
    const question = screen.getByRole('group', { name: QUESTION });
    expect(question).toHaveTextContent(QUESTION);
    await waitFor(() => expect(question).toHaveFocus());
    await user.click(button('Go back')!);
    expect(screen.queryByText(QUESTION)).toBeNull();
    await waitFor(() => expect(button('Approve ₹350')).toHaveFocus());
    expect(approvals()).toEqual([]);
  });

  it('⭐⭐ the second press sends the change on screen; at once: the new amount is said, and the focus does not fall to the page', async () => {
    const user = await openPage(withWaiting({ start_rule: 'at_approval', kind: 'first' }));
    const statuses = screen.getAllByRole('status');
    mocks.approveFixedAmountChange.mockImplementation(async () => {
      mocks.getFixedAmountView.mockResolvedValue({ ...viewAt(4), effective_amount: 350, schedule: [entry(4, 350), entry(3)] });
      return { proposal_id: ID, entry: entry(4, 350) };
    });
    await approve(user);
    const said = await screen.findByText('Approved. The contribution amount is now ₹350.');
    expect(approvals()).toEqual([[PARIWAR, ID, false, expect.any(String)]]);
    expect(screen.queryByRole('alert')).toBeNull(); // their OWN approval took the change away: ⛔ not "no longer waiting"
    expect(statuses).toContain(said.closest('[role="status"]'));
    expect(box()).toBeNull();
    expectFocusOn(said);
    expect(region('standard')).toBeInTheDocument(); // the next change can be entered
    // It is said only while it is the newest amount.
    await reload({ ...viewAt(5), schedule: [entry(5), entry(4, 350)] });
    expect(screen.queryByText(/^Approved/)).toBeNull();
  });

  it('⭐ …on a later date: the date is said, and "is now" only once it has started', async () => {
    const user = await openPage(withWaiting());
    const next = entry(4, 350, { effective_from: '2027-03-29T05:00:00.000Z' });
    mocks.approveFixedAmountChange.mockImplementation(async () => {
      mocks.getFixedAmountView.mockResolvedValue({ ...viewAt(3), schedule: [next, entry(3)] });
      return { proposal_id: ID, entry: next };
    });
    await approve(user);
    expect(await screen.findByText('Approved. ₹350 starts on 29 Mar 2027.')).toBeInTheDocument();
  });

  it('⭐ approved, but the read after it failed: the change no longer waits on the page, and the words are said', async () => {
    const user = await openPage(withWaiting());
    mocks.approveFixedAmountChange.mockImplementation(async () => {
      mocks.getFixedAmountView.mockRejectedValue(new ApiError(500, 'x', 'boom'));
      return { proposal_id: ID, entry: entry(4, 350, { effective_from: '2027-03-29T05:00:00.000Z' }) };
    });
    await approve(user);
    expect(await screen.findByText('Approved. ₹350 starts on 29 Mar 2027.')).toBeInTheDocument();
    expect(box()).toBeNull();
    expect(screen.getByRole('region', { name: 'Current effective amount' })).toHaveTextContent('₹303');
  });

  it('⭐⭐ a retry that gets an old answer does not say "Approved" of an amount that is no longer the newest', async () => {
    const user = await openPage(withWaiting());
    mocks.approveFixedAmountChange.mockRejectedValueOnce(lostAnswer());
    await approve(user);
    expect(await messagesOf('waiting').findByRole('alert')).toHaveTextContent(WORDS.noConnection);
    mocks.approveFixedAmountChange.mockImplementationOnce(async () => {
      mocks.getFixedAmountView.mockResolvedValue({ ...viewAt(5), schedule: [entry(5), entry(4, 350), entry(3)] });
      return { proposal_id: ID, entry: entry(4, 350) };
    });
    await approve(user);
    await screen.findByText('v5');
    expect(approvals()[1]).toEqual(approvals()[0]);
    expect(screen.queryByText(/^Approved/)).toBeNull();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('⭐ …nor when the read after that retry failed: nobody knows whether it is still the newest', async () => {
    const user = await openPage(withWaiting());
    mocks.approveFixedAmountChange.mockRejectedValueOnce(lostAnswer());
    await approve(user);
    await messagesOf('waiting').findByRole('alert');
    mocks.approveFixedAmountChange.mockImplementationOnce(async () => {
      mocks.getFixedAmountView.mockRejectedValue(new ApiError(500, 'x', 'boom'));
      return { proposal_id: ID, entry: entry(4, 350) };
    });
    await approve(user);
    await screen.findByText('x: boom');
    expect(screen.queryByText(/^Approved/)).toBeNull();
  });

  it('⭐⭐ a lost answer whose approval IS there: the page shows the amount, and "we do not know" goes', async () => {
    const user = await openPage(withWaiting());
    mocks.approveFixedAmountChange.mockRejectedValue(lostAnswer());
    await approve(user);
    await messagesOf('waiting').findByRole('alert');
    await reload({ ...viewAt(4, 3), schedule: [entry(4, 350, { decided_by: { entered_by: 'Asha', approved_by: 'Bharat' } }), entry(3)] });
    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.getByRole('region', { name: 'Schedule history' })).toHaveTextContent('Entered by Asha, approved by Bharat');
  });

  it('⭐⭐ another change takes its place while the question is open: the question goes, and the next press is about the new one', async () => {
    const user = await openPage(withWaiting());
    await ask(user);
    await reload(withWaiting({ proposal_id: OTHER_ID, fixed_amount: 900 }));
    expect(screen.queryByRole('group')).toBeNull();
    // Code review P2 — the question went by somebody else's act: it is SAID, with the focus on it.
    const gone = messagesOf('waiting').getByRole('alert');
    expect(gone).toHaveTextContent(WORDS.settled);
    expectFocusOn(gone);
    mocks.approveFixedAmountChange.mockReturnValue(new Promise(() => undefined));
    await user.click(button('Approve ₹900')!);
    expect(screen.queryByText(WORDS.settled)).toBeNull(); // at the question already: they have gone on to the next one
    await user.click(button('Yes, approve ₹900')!);
    expect(approvals().map((c) => c[1])).toEqual([OTHER_ID]);
  });

  it('⭐ a second change taken away under a second question is said again', async () => {
    const user = await openPage(withWaiting());
    await ask(user);
    await reload(withWaiting({ proposal_id: OTHER_ID, fixed_amount: 900 }));
    await user.click(button('Approve ₹900')!);
    await reload(withWaiting({ proposal_id: ID, fixed_amount: 500 }));
    expect(messagesOf('waiting').getByRole('alert')).toHaveTextContent(WORDS.settled);
  });

  it('⭐⭐ another trustee approves it while the question is open: said, with the focus on it', async () => {
    const user = await openPage(withWaiting());
    await ask(user);
    await reload({ ...viewAt(4, 3), schedule: [entry(4, 350), entry(3)] });
    expect(box()).toBeNull();
    const gone = messagesOf('waiting').getByRole('alert');
    expect(gone).toHaveTextContent(WORDS.settled);
    expectFocusOn(gone);
  });

  it('⭐ opening a question brings no earlier "Approved" back', async () => {
    const user = await openPage(withWaiting());
    mocks.approveFixedAmountChange.mockImplementation(async () => {
      mocks.getFixedAmountView.mockResolvedValue(viewAt(4));
      return { proposal_id: ID, entry: entry(4, 350) };
    });
    mocks.enterFixedAmountChange.mockReturnValue(new Promise(() => undefined));
    await approve(user);
    await screen.findByText(/^Approved/);
    // They go on to a form: "Approved" is old. Then another trustee's change is there, and they open its question.
    await user.type(within(region('standard')!).getByLabelText('New amount (₹, whole rupees)'), '600');
    await user.type(within(region('standard')!).getByLabelText(/^Reason/), 'Reserve adequacy');
    await user.click(within(region('standard')!).getByRole('button', { name: 'Send for approval' }));
    await reload({ ...viewAt(4), waiting: waiting({ proposal_id: OTHER_ID, fixed_amount: 900 }) });
    expect(screen.queryByText(/^Approved/)).toBeNull();
    await user.click(button('Approve ₹900')!);
    expect(screen.queryByText(/^Approved/)).toBeNull();
    // …nor when that one is taken away, and the next one's question is opened.
    await reload({ ...viewAt(4), waiting: waiting({ proposal_id: ID, fixed_amount: 500 }) });
    await messagesOf('waiting').findByRole('alert');
    await user.click(button('Approve ₹500')!);
    expect(screen.queryByText(/^Approved/)).toBeNull();
  });

  it('⭐ a lost approval, and ANOTHER change is there now: the one they pressed on is said to be gone', async () => {
    const user = await openPage(withWaiting());
    mocks.approveFixedAmountChange.mockRejectedValue(lostAnswer());
    await approve(user);
    await messagesOf('waiting').findByRole('alert');
    await reload(withWaiting({ proposal_id: OTHER_ID, fixed_amount: 900 }));
    expect(messagesOf('waiting').getByRole('alert')).toHaveTextContent(WORDS.settled);
  });

  it('⭐⭐ the change is replaced while the approval is still on its way, and no answer comes: it is said', async () => {
    const user = await openPage(withWaiting());
    let fail!: (e: unknown) => void;
    mocks.approveFixedAmountChange.mockReturnValue(new Promise((_r, rej) => (fail = rej)));
    await approve(user);
    await reload(withWaiting({ proposal_id: OTHER_ID, fixed_amount: 900 }));
    await waitFor(() => expect(box()).toHaveTextContent('New amount: ₹900'));
    expect(screen.queryByText(WORDS.settled)).toBeNull(); // not while it may still be their own
    await act(async () => fail(lostAnswer()));
    expect(await messagesOf('waiting').findByRole('alert')).toHaveTextContent(WORDS.settled);
  });

  it('⭐⭐ opening the question takes nothing back that was said', async () => {
    const user = await openPage(withWaiting());
    mocks.withdrawFixedAmountChange.mockRejectedValue(lostAnswer());
    await user.click(button('Withdraw this change')!);
    await messagesOf('waiting').findByRole('alert');
    await ask(user);
    expect(messagesOf('waiting').getByRole('alert')).toHaveTextContent(WORDS.noConnection);
    await user.click(button('Go back')!);
    expect(messagesOf('waiting').getByRole('alert')).toHaveTextContent(WORDS.noConnection);
  });

  it('⭐ …nothing is said of a change that is replaced when no question was open', async () => {
    await openPage(withWaiting());
    await reload(withWaiting({ proposal_id: OTHER_ID, fixed_amount: 900 }));
    await waitFor(() => expect(box()).toHaveTextContent('New amount: ₹900'));
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('⭐ …and nothing is said of a change that goes after "Go back"', async () => {
    const user = await openPage(withWaiting());
    await ask(user);
    await user.click(button('Go back')!);
    await reload(viewAt(3));
    await waitFor(() => expect(box()).toBeNull());
    expect(screen.queryByRole('alert')).toBeNull();
  });

  // Code review R2 — the SAME change stays on the page, and only what this person may do with it goes.
  const reason = () => within(box()!).getByRole('status');

  it.each([
    ['the question is open', true],
    ['the focus is on "Approve"', false],
  ])('⭐⭐ this person can no longer approve it while %s: the reason is said in an element that was there, with the focus on it', async (_label, asked) => {
    const user = await openPage(withWaiting());
    const status = reason();
    expect(status).toBeEmptyDOMElement();
    if (asked) await ask(user);
    else act(() => button('Approve ₹350')!.focus());
    await reload(withWaiting({ approve_block: 'first_trustee_left' }));
    expect(screen.queryByRole('group')).toBeNull();
    expect(button('Approve ₹350')).toBeNull();
    expect(reason()).toBe(status);
    expect(status).toHaveTextContent(WORDS.left);
    expect(status).toHaveFocus();
    // The first trustee is back: the button is there, ⛔ not the question nobody asked again.
    await reload(withWaiting());
    expect(status).toBeEmptyDOMElement();
    expect(button('Approve ₹350')).toBeInTheDocument();
    expect(screen.queryByRole('group')).toBeNull();
  });

  it('⭐⭐ …learned from the refusal of the second press: the focus does not fall to the page', async () => {
    const user = await openPage(withWaiting());
    mocks.approveFixedAmountChange.mockImplementation(async () => {
      mocks.getFixedAmountView.mockResolvedValue(withWaiting({ approve_block: 'first_trustee_left' }));
      throw new ApiError(409, 'pool.fixed_amount_first_trustee_left', 'server words');
    });
    await approve(user);
    await waitFor(() => expect(button('Approve ₹350')).toBeNull());
    // Code review P5 — once: the alert says it, so the reason line stays empty.
    expect(screen.getAllByText(WORDS.left)).toHaveLength(1);
    expectFocusOn(screen.getByRole('alert'));
  });

  it('⭐ …while the focus is on a control that stays, or the person has moved on: it is left there', async () => {
    const user = await openPage(withWaiting());
    act(() => button('Withdraw this change')!.focus());
    await reload(withWaiting({ approve_block: 'first_trustee_left' }));
    expect(button('Withdraw this change')).toHaveFocus();
    await reload(withWaiting());
    await ask(user);
    await user.click(screen.getByRole('heading', { name: 'Effective now' }));
    await reload(withWaiting({ approve_block: 'first_trustee_left' }));
    expect(document.body).toHaveFocus();
  });

  it('⭐⭐ this person is no longer a trustee while the question is open: every button goes, the reason is said, with the focus on it', async () => {
    const user = await openPage(withWaiting());
    await ask(user);
    await reload({ ...withWaiting(), can_act: false });
    expect(screen.queryAllByRole('button')).toEqual([]);
    expect(reason()).toHaveTextContent(WORDS.notTrustee);
    expect(reason()).toHaveFocus();
  });

  it('⭐ …the same for the one who entered it, on "Withdraw", and for somebody who became a trustee while the page was open', async () => {
    await openPage({ ...withWaiting(), can_act: false });
    expect(reason()).toBeEmptyDOMElement();
    await reload(withWaiting({ approve_block: 'entered_by_you' }));
    act(() => button('Withdraw this change')!.focus());
    await reload({ ...withWaiting({ approve_block: 'entered_by_you' }), can_act: false });
    expect(reason()).toHaveTextContent(WORDS.notTrustee);
    expect(reason()).toHaveFocus();
  });

  it('⭐ …learned from a refusal: it is said once, with the focus on it', async () => {
    const user = await openPage(withWaiting());
    mocks.withdrawFixedAmountChange.mockImplementation(async () => {
      mocks.getFixedAmountView.mockResolvedValue({ ...withWaiting(), can_act: false });
      throw new ApiError(403, 'pool.fixed_amount_not_trustee', 'server words');
    });
    await user.click(button('Withdraw this change')!);
    await waitFor(() => expect(screen.queryAllByRole('button')).toEqual([]));
    expect(screen.getAllByText(WORDS.notTrustee)).toHaveLength(1);
    expectFocusOn(screen.getByRole('alert'));
  });

  it('⭐ every button is closed while an answer is awaited, and nothing is said', async () => {
    const user = await openPage(withWaiting());
    mocks.approveFixedAmountChange.mockReturnValue(new Promise(() => undefined));
    await approve(user);
    await waitFor(() => expect(yes()).toBeDisabled());
    expect(button('Go back')).toBeDisabled();
    expect(button('Withdraw this change')).toBeDisabled();
    expect(screen.queryByRole('alert')).toBeNull();
  });
});

describe('withdrawing', () => {
  it.each([null, 'entered_by_you'] as const)('⭐⭐ sends the change on screen, says so once, and the forms are back (approve_block: %s)', async (approve_block) => {
    const user = await openPage(withWaiting({ approve_block }));
    mocks.withdrawFixedAmountChange.mockImplementation(async () => {
      mocks.getFixedAmountView.mockResolvedValue({ ...viewAt(3), last_closed: closed() });
      return { proposal_id: ID, fixed_amount: 350 };
    });
    await user.click(button('Withdraw this change')!);
    const said = await screen.findByText('The change to ₹350 was withdrawn.');
    expect(withdrawals()).toEqual([[PARIWAR, ID, expect.any(String)]]);
    expectFocusOn(said);
    expect(screen.queryByText(/was withdrawn by/)).toBeNull();
    expect(box()).toBeNull();
    expect(region('standard')).toBeInTheDocument();
  });

  it('⭐ a lost answer keeps its key for the next press, and an approval of the same change has another one', async () => {
    const user = await openPage(withWaiting());
    mocks.withdrawFixedAmountChange.mockRejectedValue(lostAnswer());
    mocks.approveFixedAmountChange.mockReturnValue(new Promise(() => undefined));
    for (let n = 1; n <= 2; n += 1) {
      await user.click(button('Withdraw this change')!);
      await waitFor(() => expect(withdrawals()).toHaveLength(n));
      expect(await messagesOf('waiting').findByRole('alert')).toHaveTextContent(WORDS.noConnection);
    }
    expect(withdrawals()[1]).toEqual(withdrawals()[0]);
    await approve(user);
    expect(approvals()[0]![3]).not.toBe(withdrawals()[0]![2]);
  });
});

describe('the last change that came to nothing', () => {
  it.each([
    ['expired', 'The change to ₹350, entered by Asha Trustee, was not approved within 7 days and was dropped.'],
    ['withdrawn', 'The change to ₹350, entered by Asha Trustee, was withdrawn by Bharat Trustee.'],
    ['overtaken', 'The change to ₹350, entered by Asha Trustee, could not be approved, because the amount in force changed first.'],
  ] as const)('⭐ %s: said in a status element that is always there, and a new change can be entered', async (outcome, words) => {
    await openPage(viewAt(3));
    const status = messagesOf('waiting').getByRole('status');
    expect(status).toBeEmptyDOMElement();
    await reload({ ...viewAt(3), last_closed: closed({ outcome, withdrawn_by_display: outcome === 'withdrawn' ? 'Bharat Trustee' : null }) });
    expect(status).toHaveTextContent(words);
    expect(region('standard')).toBeInTheDocument();
  });
});

describe('refusals', () => {
  it.each(STALE.flatMap(([code, status, words]) => (['approve', 'withdraw'] as const).map((what) => [what, code, status, words] as const)))(
    '⭐⭐ %s, %s: the page and the line are read again, the change goes, and the words STAY with the focus on them',
    async (what, code, status, words) => {
      const user = await openPage(withWaiting());
      const loads = mocks.getFixedAmountView.mock.calls.length;
      const refuse = async () => {
        mocks.getFixedAmountView.mockResolvedValue(viewAt(4));
        throw new ApiError(status, code, 'server words');
      };
      mocks.approveFixedAmountChange.mockImplementation(refuse);
      mocks.withdrawFixedAmountChange.mockImplementation(refuse);
      if (what === 'approve') await approve(user);
      else await user.click(button('Withdraw this change')!);
      await waitFor(() => expect(box()).toBeNull());
      expect(mocks.getFixedAmountView.mock.calls.length - loads).toBe(1);
      const alert = screen.getByRole('alert');
      expect(alert).toHaveTextContent(words);
      expectFocusOn(alert);
      await reload(viewAt(4));
      expect(screen.getByRole('alert')).toHaveTextContent(words);
    },
  );

  it('"still being saved" and any other fault read nothing again, and the change stays', async () => {
    const user = await openPage(withWaiting());
    const loads = mocks.getFixedAmountView.mock.calls.length;
    mocks.approveFixedAmountChange
      .mockRejectedValueOnce(new ApiError(409, 'pool.fixed_amount_idempotency_in_progress', 'x'))
      .mockRejectedValueOnce(new ApiError(500, 'internal.error', 'boom'));
    await approve(user);
    expect(await messagesOf('waiting').findByRole('alert')).toHaveTextContent(WORDS.saving);
    await approve(user);
    await waitFor(() => expect(messagesOf('waiting').getByRole('alert')).toHaveTextContent('internal.error: boom'));
    expect(mocks.getFixedAmountView.mock.calls.length).toBe(loads);
    expect(box()).toBeInTheDocument();
  });
});

describe('the code for an emergency', () => {
  const needsCode = () => new ApiError(403, 'auth.step_up_required', 'Step-up required');
  async function giveCode(user: User) {
    await user.click(await screen.findByRole('button', { name: 'Send verification code' }));
    await user.type(await screen.findByLabelText('Enter code'), '123456');
    await user.click(button('Verify and continue')!);
  }

  it('⭐⭐ asked for, given, and the SAME approval goes out again, by the emergency way', async () => {
    const user = await openPage(withWaiting({ kind: 'emergency', start_rule: 'at_approval' }));
    mocks.approveFixedAmountChange.mockRejectedValueOnce(needsCode()).mockResolvedValueOnce({ proposal_id: ID, entry: entry(4, 350) });
    await approve(user);
    expect(await screen.findByText('This action requires step-up verification.')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).toBeNull();
    await giveCode(user);
    await waitFor(() => expect(approvals()).toHaveLength(2));
    expect(approvals()[0]![2]).toBe(true);
    expect(approvals()[1]).toEqual(approvals()[0]);
    expect(mocks.requestStepUp).toHaveBeenCalledWith('pool_fixed_amount_emergency');
  });

  const PROMPT = 'This action requires step-up verification.';

  // Code review P4 — the prompt is where the person is now.
  it('⭐⭐ the prompt takes the focus, and after a right code the focus does not fall to the page', async () => {
    const user = await openPage(withWaiting({ kind: 'emergency' }));
    mocks.approveFixedAmountChange.mockRejectedValueOnce(needsCode()).mockReturnValueOnce(new Promise(() => undefined));
    await approve(user);
    const prompt = await screen.findByRole('group', { name: PROMPT });
    expect(prompt).toHaveFocus();
    await giveCode(user);
    await waitFor(() => expect(approvals()).toHaveLength(2));
    expect(screen.queryByText(PROMPT)).toBeNull();
    expect(document.body).not.toHaveFocus();
  });

  it('⭐ a code that could not be sent is said', async () => {
    const user = await openPage(withWaiting({ kind: 'emergency' }));
    mocks.approveFixedAmountChange.mockRejectedValueOnce(needsCode());
    mocks.requestStepUp.mockRejectedValue(new ApiError(429, 'auth.rate_limited', 'Too many requests'));
    await approve(user);
    await user.click(await screen.findByRole('button', { name: 'Send verification code' }));
    expect(await screen.findByText('auth.rate_limited: Too many requests')).toHaveAttribute('role', 'alert');
  });

  it('⭐ "Go back" drops the prompt and what it said', async () => {
    const user = await openPage(withWaiting({ kind: 'emergency' }));
    mocks.approveFixedAmountChange.mockRejectedValueOnce(needsCode());
    mocks.verifyStepUp.mockRejectedValue(new ApiError(400, 'auth.otp_invalid', 'Wrong code'));
    await approve(user);
    await giveCode(user);
    await screen.findByText('auth.otp_invalid: Wrong code');
    await user.click(button('Go back')!);
    await ask(user);
    expect(screen.queryByText(PROMPT)).toBeNull();
    expect(screen.queryByText('auth.otp_invalid: Wrong code')).toBeNull();
  });

  /** What a browser does when the pressed button is disabled, and jsdom does not: the focus is on the page body. */
  const dropFocus = () =>
    act(() => {
      const gone = document.body.appendChild(document.createElement('button'));
      gone.focus();
      gone.remove();
    });

  it('⭐⭐ the prompt takes the focus also when the browser has dropped it from the disabled button', async () => {
    const user = await openPage(withWaiting({ kind: 'emergency' }));
    let answer!: (e: unknown) => void;
    mocks.approveFixedAmountChange.mockReturnValue(new Promise((_r, rej) => (answer = rej)));
    await approve(user);
    dropFocus();
    expect(document.body).toHaveFocus();
    await act(async () => answer(needsCode()));
    await waitFor(() => expect(screen.getByRole('group', { name: PROMPT })).toHaveFocus());
  });

  it('⭐⭐ …and leaves a person who has moved to something else where they are', async () => {
    const user = await openPage(withWaiting({ kind: 'emergency' }));
    const elsewhere = document.body.appendChild(document.createElement('button'));
    onTestFinished(() => elsewhere.remove());
    let answer!: (e: unknown) => void;
    mocks.approveFixedAmountChange.mockReturnValue(new Promise((_r, rej) => (answer = rej)));
    await approve(user);
    act(() => elsewhere.focus());
    await act(async () => answer(needsCode()));
    await screen.findByRole('group', { name: PROMPT });
    expect(elsewhere).toHaveFocus();
  });

  it('⭐⭐ after a right code the focus goes back to the question, also when the browser had dropped it', async () => {
    const user = await openPage(withWaiting({ kind: 'emergency' }));
    mocks.approveFixedAmountChange.mockRejectedValueOnce(needsCode()).mockReturnValueOnce(new Promise(() => undefined));
    let verified!: (v: unknown) => void;
    mocks.verifyStepUp.mockReturnValue(new Promise((r) => (verified = r)));
    await approve(user);
    await giveCode(user);
    dropFocus();
    await act(async () => verified({ verified: true }));
    await waitFor(() => expect(approvals()).toHaveLength(2));
    expect(screen.getByRole('group', { name: QUESTION })).toHaveFocus();
  });

  it('⭐ a second refusal for want of a code brings the focus back to the prompt', async () => {
    const user = await openPage(withWaiting({ kind: 'emergency' }));
    mocks.approveFixedAmountChange.mockRejectedValue(needsCode());
    await approve(user);
    const prompt = await screen.findByRole('group', { name: PROMPT });
    expect(prompt).toHaveFocus();
    await approve(user);
    await waitFor(() => expect(prompt).toHaveFocus());
  });

  it('⭐ a new question after "Withdraw" got no answer opens with no old prompt', async () => {
    const user = await openPage(withWaiting({ kind: 'emergency' }));
    mocks.approveFixedAmountChange.mockRejectedValueOnce(needsCode());
    mocks.withdrawFixedAmountChange.mockRejectedValue(lostAnswer());
    await approve(user);
    await screen.findByRole('group', { name: PROMPT });
    await user.click(button('Withdraw this change')!);
    await messagesOf('waiting').findByRole('alert');
    await ask(user);
    expect(screen.queryByText(PROMPT)).toBeNull();
  });

  it('⭐⭐ another change takes its place while the code is being checked: NOTHING is approved', async () => {
    const user = await openPage(withWaiting({ kind: 'emergency' }));
    mocks.approveFixedAmountChange.mockRejectedValueOnce(needsCode());
    let verified!: (v: unknown) => void;
    mocks.verifyStepUp.mockReturnValue(new Promise((r) => (verified = r)));
    await approve(user);
    await giveCode(user);
    await reload(withWaiting({ kind: 'emergency', proposal_id: OTHER_ID, fixed_amount: 900 }));
    await act(async () => verified({ verified: true }));
    await act(async () => {
      await new Promise((r) => setTimeout(r, 10));
    });
    expect(approvals()).toHaveLength(1);
    expect(screen.queryByText('This action requires step-up verification.')).toBeNull();
    // Code review P2 — the person typed a code to approve: they are told that the change they meant is gone.
    expect(messagesOf('waiting').getByRole('alert')).toHaveTextContent(WORDS.settled);
  });
});

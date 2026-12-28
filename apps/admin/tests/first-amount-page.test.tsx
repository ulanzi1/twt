// The amount page of a Pariwar with NO contribution amount — Story 7.20 (AC 8, 11; Decisions `2026-12-28-696` DL1, DL2, DL5). The real page,
// hooks and query cache; only the client functions are replaced. The page of a Pariwar that has one is in `fixed-amount-page.test.tsx`.

import { focusManager } from '@tanstack/react-query';
import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { PoolFixedAmountView } from '@twt/contracts';
import { ApiError } from '../src/api/client.js';
import { FixedAmountPage } from '../src/modules/pool-fixed-amount/FixedAmountPage.js';
import { renderWithClient } from './_helpers.js';

const PARIWAR = '11111111-1111-4111-8111-111111111111';
const CONFLICT = 'pool.fixed_amount_version_conflict';
const W4 = 'No contribution amount is set. No drive can be approved until one is.';
const W7 = "Set ₹310 as the contribution amount? It starts at once. Changing it later takes 90 days' notice.";
const W8 = 'The contribution amount is now ₹310.';
const REFUSED =
  'The contribution amount has changed since you started, so your change was not saved. Reload the page to see the current amount and any scheduled change, then enter yours again if you still want it.';
const NO_CONNECTION =
  'We could not reach the server, so we do not know whether your change was saved. Try again without changing anything: it will not be saved twice.';

const mocks = vi.hoisted(() => ({
  getFixedAmountView: vi.fn(),
  getFixedAmountEligibleAttestors: vi.fn(),
  setFirstFixedAmount: vi.fn(),
  scheduleFixedAmountChange: vi.fn(),
  applyFixedAmountEmergency: vi.fn(),
}));
vi.mock('../src/api/client.js', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../src/api/client.js')>()),
  ...mocks,
}));

const entry = (version: number, fixed_amount: number) => ({
  version,
  fixed_amount,
  effective_from: '2026-12-28T10:00:00.000Z',
  effective_until: null,
  change_type: 'standard' as const,
  created_by_actor: 'a',
  created_at: '2026-12-28T10:00:00.000Z',
  emergency_record: null,
});
const EMPTY: PoolFixedAmountView = { pariwar_id: PARIWAR, effective_amount: null, effective_version: null, upcoming: null, schedule: [], schedule_has_more: false };
const inForce = (version: number, amount: number): PoolFixedAmountView => ({ ...EMPTY, effective_amount: amount, effective_version: version, schedule: [entry(version, amount)] });

beforeEach(() => {
  vi.clearAllMocks();
  mocks.getFixedAmountView.mockResolvedValue(EMPTY);
  mocks.getFixedAmountEligibleAttestors.mockResolvedValue({ pariwar_id: PARIWAR, attestors: [] });
});
afterEach(() => {
  focusManager.setFocused(undefined);
  vi.useRealTimers();
});

const form = () => screen.queryByRole('region', { name: 'Set the first amount' });
const field = () => screen.getByLabelText('Amount for each drive (₹, whole rupees)');
const setButton = () => screen.getByRole('button', { name: 'Set the amount' });
const yes = () => screen.getByRole('button', { name: 'Yes, set ₹310' });
const sent = () => mocks.setFirstFixedAmount.mock.calls as [string, Record<string, unknown>, string][];

async function open(view: PoolFixedAmountView = EMPTY) {
  mocks.getFixedAmountView.mockResolvedValue(view);
  const user = userEvent.setup();
  renderWithClient(<FixedAmountPage pariwarId={PARIWAR} />);
  await screen.findByRole('region', { name: 'Current effective amount' });
  return user;
}
type User = Awaited<ReturnType<typeof open>>;
async function ask(user: User, amount = '310') {
  await user.type(field(), amount);
  await user.click(setButton());
}
/** The person comes back to the tab: the view is read again. */
async function reload(next: PoolFixedAmountView | Error) {
  if (next instanceof Error) mocks.getFixedAmountView.mockRejectedValue(next);
  else mocks.getFixedAmountView.mockResolvedValue(next);
  const before = mocks.getFixedAmountView.mock.calls.length;
  await act(async () => {
    focusManager.setFocused(false);
    focusManager.setFocused(true);
  });
  await waitFor(() => expect(mocks.getFixedAmountView.mock.calls.length).toBeGreaterThan(before));
}

describe('Story 7.20 — the amount page with no amount in force', () => {
  it('⭐ says so, shows ONE form with its hint, hides the two change forms and the empty "Scheduled" text', async () => {
    await open();
    expect(screen.getByRole('region', { name: 'Current effective amount' })).toHaveTextContent(W4);
    expect(form()).toHaveTextContent("It starts at once, because it replaces nothing. Any later change needs 90 days' notice.");
    for (const name of ['Standard change', 'Emergency override', 'Scheduled change']) expect(screen.queryByRole('region', { name })).toBeNull();
    expect(document.body).not.toHaveTextContent(/amount above/i);
    expect(screen.getByRole('region', { name: 'Schedule history' })).toBeInTheDocument();
  });

  it('⭐ an amount scheduled ahead is still shown, and its version is the one sent', async () => {
    const user = await open({ ...EMPTY, upcoming: { version: 2, fixed_amount: 700, effective_from: '2027-04-01T00:00:00.000Z', change_type: 'standard' }, schedule: [entry(2, 700), entry(1, 600)] });
    expect(screen.getByRole('region', { name: 'Scheduled change' })).toHaveTextContent('₹700');
    expect(document.body).not.toHaveTextContent(/current amount/i); // there is none to speak of
    mocks.setFirstFixedAmount.mockReturnValue(new Promise(() => undefined));
    await ask(user);
    await user.click(yes());
    await waitFor(() => expect(sent()).toHaveLength(1));
    expect(sent()[0]![1]).toEqual({ expected_version: 2, fixed_amount: 310 });
  });

  it('⭐ the first press asks and sends nothing; the question takes the focus; "Go back" returns to the button', async () => {
    const user = await open();
    await ask(user);
    const question = screen.getByRole('group', { name: W7 });
    expect(question).toHaveTextContent(W7);
    await waitFor(() => expect(question).toHaveFocus());
    expect(mocks.setFirstFixedAmount).not.toHaveBeenCalled();
    await user.click(screen.getByRole('button', { name: 'Go back' }));
    expect(screen.queryByText(W7)).toBeNull();
    expect(field()).toHaveValue('310');
    await waitFor(() => expect(setButton()).toHaveFocus());
    expect(mocks.setFirstFixedAmount).not.toHaveBeenCalled();
  });

  it('⭐ editing the field takes the question away: the amount sent is always the one it showed', async () => {
    const user = await open();
    await ask(user);
    await user.type(field(), '0');
    expect(screen.queryByText(W7)).toBeNull();
    expect(field()).toHaveFocus();
    await user.click(setButton());
    expect(screen.getByRole('group')).toHaveTextContent('Set ₹3100 as the contribution amount?');
  });

  it.each(['', 'abc', '0', '-5', '310.5'])('"%s" is not an amount: no question, nothing sent', async (typed) => {
    const user = await open();
    if (typed) await user.type(field(), typed);
    await user.click(setButton());
    expect(screen.queryByRole('group')).toBeNull();
    expect(mocks.setFirstFixedAmount).not.toHaveBeenCalled();
  });

  it('⭐⭐ saved: the form goes, W8 stays in a status element that was there before, and the focus does not fall to the page', async () => {
    const user = await open();
    const statusesBefore = screen.getAllByRole('status');
    mocks.setFirstFixedAmount.mockImplementation(async () => {
      mocks.getFixedAmountView.mockResolvedValue(inForce(1, 310));
      return { entry: entry(1, 310) };
    });
    await ask(user);
    await user.click(yes());
    const said = await screen.findByText(W8);
    expect(sent()).toEqual([[PARIWAR, { expected_version: null, fixed_amount: 310 }, expect.any(String)]]);
    expect(form()).toBeNull();
    expect(statusesBefore).toContain(said.closest('[role="status"]'));
    expect(screen.getByRole('region', { name: 'Current effective amount' })).toHaveTextContent('₹310');
    expect(document.body).not.toHaveFocus();
    expect(document.activeElement).toContainElement(said);
    // The page is as it is for any Pariwar with an amount, and nothing was refused.
    expect(screen.getByRole('region', { name: 'Standard change' })).toBeInTheDocument();
    expect(screen.queryByRole('alert')).toBeNull();
    await reload(inForce(1, 310));
    expect(screen.getByText(W8)).toBeInTheDocument();
  });

  it('⭐ while the save is in progress the fields are closed and nothing says "refused", even when the view already holds the new amount', async () => {
    const user = await open();
    let answer!: (v: unknown) => void;
    mocks.setFirstFixedAmount.mockReturnValue(new Promise((r) => (answer = r)));
    await ask(user);
    await user.click(yes());
    await waitFor(() => expect(yes()).toBeDisabled());
    expect(field()).toBeDisabled();
    await reload(inForce(1, 310));
    expect(screen.queryByRole('alert')).toBeNull();
    expect(form()).not.toBeNull();
    await act(async () => answer({ entry: entry(1, 310) }));
    expect(await screen.findByText(W8)).toBeInTheDocument();
  });

  it('⭐ saved, but the reload after it failed: the page still shows the new amount, and does not offer the form again', async () => {
    const user = await open();
    mocks.setFirstFixedAmount.mockImplementation(async () => {
      mocks.getFixedAmountView.mockRejectedValue(new ApiError(500, 'x', 'boom'));
      return { entry: entry(1, 310) };
    });
    await ask(user);
    await user.click(yes());
    expect(await screen.findByText(W8)).toBeInTheDocument();
    expect(form()).toBeNull();
    expect(screen.getByRole('region', { name: 'Current effective amount' })).toHaveTextContent('₹310');
    expect(document.body).not.toHaveTextContent(W4);
  });

  it('⭐⭐ refused because somebody else set it: the page reloads, the form goes, and the refusal is STILL on the screen, with the focus on it', async () => {
    const user = await open();
    mocks.setFirstFixedAmount.mockImplementation(async () => {
      mocks.getFixedAmountView.mockResolvedValue(inForce(1, 900));
      throw new ApiError(409, CONFLICT, 'server words');
    });
    await ask(user);
    await user.click(yes());
    await waitFor(() => expect(form()).toBeNull());
    expect(screen.getByRole('region', { name: 'Current effective amount' })).toHaveTextContent('₹900');
    expect(screen.getByRole('alert')).toHaveTextContent(REFUSED);
    expect(document.body).not.toHaveFocus(); // the page body contains every element: without this the next line cannot fail
    expect(document.activeElement).toContainElement(screen.getByRole('alert'));
    expect(screen.queryByText(/The contribution amount is now/)).toBeNull();
  });

  it('⭐ somebody else sets it while this person is still typing: the same words, though nothing was sent', async () => {
    const user = await open();
    await user.type(field(), '31');
    await reload(inForce(1, 900));
    await waitFor(() => expect(form()).toBeNull());
    expect(screen.getByRole('alert')).toHaveTextContent(REFUSED);
    expect(document.body).not.toHaveFocus(); // the page body contains every element: without this the next line cannot fail
    expect(document.activeElement).toContainElement(screen.getByRole('alert'));
    expect(mocks.setFirstFixedAmount).not.toHaveBeenCalled();
  });

  it('somebody else sets it and this person had typed nothing: no message at all', async () => {
    await open();
    await reload(inForce(1, 900));
    await waitFor(() => expect(form()).toBeNull());
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('a change scheduled ahead by somebody else meanwhile: the form stays, says so, and sends the version it was opened with', async () => {
    const user = await open();
    await user.type(field(), '310');
    await reload({ ...EMPTY, upcoming: { version: 1, fixed_amount: 700, effective_from: '2027-04-01T00:00:00.000Z', change_type: 'standard' }, schedule: [entry(1, 700)] });
    expect(await screen.findByText(/changed while you were editing/)).toBeInTheDocument();
    mocks.setFirstFixedAmount.mockRejectedValue(new ApiError(409, CONFLICT, 'x'));
    await user.click(setButton());
    await user.click(yes());
    expect(await screen.findByRole('alert')).toHaveTextContent(REFUSED);
    expect(sent()[0]![1]).toMatchObject({ expected_version: null });
    expect(field()).toHaveValue('310');
  });

  it('⭐⭐ a lost answer: the words, then the SAME request with the SAME key; the words go once an amount is in force', async () => {
    const user = await open();
    mocks.setFirstFixedAmount.mockRejectedValue(new TypeError('Failed to fetch'));
    await ask(user);
    await user.click(yes());
    expect(await screen.findByRole('alert')).toHaveTextContent(NO_CONNECTION);
    await user.click(yes());
    await waitFor(() => expect(sent()).toHaveLength(2));
    expect(sent()[1]).toEqual(sent()[0]);
    await screen.findByRole('alert');
    // It had been saved: the page shows the amount, and "we do not know" would be untrue, as "not saved" would be.
    await reload(inForce(1, 310));
    await waitFor(() => expect(form()).toBeNull());
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('⭐⭐ a lost answer, then somebody ELSE\'s amount: the refused-save words, with the focus on them', async () => {
    const user = await open();
    mocks.setFirstFixedAmount.mockRejectedValue(new TypeError('Failed to fetch'));
    await ask(user);
    await user.click(yes());
    expect(await screen.findByRole('alert')).toHaveTextContent(NO_CONNECTION);
    await reload(inForce(1, 900));
    await waitFor(() => expect(form()).toBeNull());
    expect(screen.getByRole('alert')).toHaveTextContent(REFUSED);
    expect(document.body).not.toHaveFocus(); // the page body contains every element: without this the next line cannot fail
    expect(document.activeElement).toContainElement(screen.getByRole('alert'));
  });

  it('⭐ the focus is left where the person has moved it when the form goes', async () => {
    const user = await open();
    const elsewhere = document.body.appendChild(document.createElement('button'));
    await user.click(field());
    await user.click(elsewhere);
    await reload(inForce(1, 900));
    await waitFor(() => expect(form()).toBeNull());
    expect(elsewhere).toHaveFocus();
    elsewhere.remove();
  });

  it('⭐ a lost answer whose save DID land, then changed by somebody else: it is never called refused', async () => {
    const user = await open();
    mocks.setFirstFixedAmount.mockRejectedValue(new TypeError('Failed to fetch'));
    await ask(user);
    await user.click(yes());
    await screen.findByRole('alert');
    await reload(inForce(1, 310));
    await waitFor(() => expect(form()).toBeNull());
    await reload({ ...inForce(2, 400), schedule: [entry(2, 400), entry(1, 310)] });
    expect(await screen.findByText(/schedule version 2/)).toBeInTheDocument();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('⭐ a lost answer, then a retry that fails another way, and the first try HAD landed: it is never called refused', async () => {
    const user = await open();
    mocks.setFirstFixedAmount.mockRejectedValueOnce(new TypeError('Failed to fetch')).mockRejectedValueOnce(new ApiError(500, 'x', 'boom'));
    await ask(user);
    await user.click(yes());
    await screen.findByRole('alert');
    await user.click(yes());
    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('boom'));
    await reload(inForce(1, 310));
    await waitFor(() => expect(form()).toBeNull());
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('⭐ a click on plain text leaves the form: the focus is not pulled back when the form goes', async () => {
    const user = await open();
    await user.click(field());
    await user.click(screen.getByRole('heading', { name: 'Effective now' }));
    await reload(inForce(1, 900));
    await waitFor(() => expect(form()).toBeNull());
    expect(document.body).toHaveFocus();
  });

  it('⭐ the person moves to another control while the save is running: the focus stays there when it is answered', async () => {
    const user = await open();
    const elsewhere = document.body.appendChild(document.createElement('button'));
    let answer!: (v: unknown) => void;
    mocks.setFirstFixedAmount.mockReturnValue(new Promise((r) => (answer = r)));
    await ask(user);
    await user.click(yes());
    await waitFor(() => expect(yes()).toBeDisabled());
    await user.click(elsewhere);
    await act(async () => answer({ entry: entry(1, 310) }));
    await screen.findByText(W8);
    expect(elsewhere).toHaveFocus();
    elsewhere.remove();
  });

  /** A wall-clock time today, in the zone the date field reads. */
  const at = (h: number, m: number, s = 0, ms = 0) => new Date(2026, 11, 28, h, m, s, ms);
  const setNow = (d: Date) => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(d);
  };
  const startedAt = (version: number, amount: number, from: Date): PoolFixedAmountView => ({
    ...inForce(version, amount),
    schedule: [{ ...entry(version, amount), effective_from: from.toISOString() }],
  });
  const emergencyDate = () => within(screen.getByRole('region', { name: 'Emergency override' })).getByLabelText<HTMLInputElement>(/Effective from/).value;

  it.each([
    ['saved here', true],
    ['set by somebody else', false],
  ])('⭐⭐ the emergency date is not before a first amount that started in the middle of this minute (%s)', async (_how, own) => {
    setNow(at(10, 0, 40));
    const after = startedAt(1, 310, at(10, 0, 30, 500));
    const user = await open();
    if (own) {
      mocks.setFirstFixedAmount.mockImplementation(async () => {
        mocks.getFixedAmountView.mockResolvedValue(after);
        return { entry: after.schedule[0]! };
      });
      await ask(user);
      await user.click(yes());
      await screen.findByText(W8);
    } else {
      await reload(after);
      await waitFor(() => expect(form()).toBeNull());
    }
    expect(emergencyDate()).toBe('2026-12-28T10:01');
  });

  it('⭐⭐ a first amount set long after the page was opened: the emergency date is NOW, never back at its start', async () => {
    setNow(at(10, 0));
    await open();
    setNow(at(14, 0));
    await reload(startedAt(1, 310, at(10, 30, 30)));
    await waitFor(() => expect(form()).toBeNull());
    expect(emergencyDate()).toBe('2026-12-28T14:00');
  });

  it('⭐⭐ a change that started after the form’s date moves an untouched date to NOW, never back to that start', async () => {
    setNow(at(10, 0));
    await open(startedAt(1, 310, at(9, 0)));
    expect(emergencyDate()).toBe('2026-12-28T10:00');
    setNow(at(14, 0));
    await reload(startedAt(2, 400, at(10, 30)));
    await waitFor(() => expect(emergencyDate()).toBe('2026-12-28T14:00'));
  });

  it('⭐ a date the person set themselves is not moved', async () => {
    setNow(at(10, 0));
    await open(startedAt(1, 310, at(9, 0)));
    fireEvent.change(within(screen.getByRole('region', { name: 'Emergency override' })).getByLabelText(/Effective from/), { target: { value: '2026-12-28T09:30' } });
    setNow(at(14, 0));
    await reload(startedAt(2, 400, at(10, 30)));
    expect(await screen.findByText(/schedule version 2/)).toBeInTheDocument();
    expect(emergencyDate()).toBe('2026-12-28T09:30');
  });

  it('⭐⭐ the date is not moved while an override is being saved, nor after its answer is lost: the retry is the SAME request', async () => {
    mocks.getFixedAmountEligibleAttestors.mockResolvedValue({
      pariwar_id: PARIWAR,
      attestors: [{ actor_id: 'a1', display_name: 'Alice' }, { actor_id: 'b1', display_name: 'Bharat' }],
    });
    setNow(at(10, 0));
    const user = await open(startedAt(1, 310, at(9, 0)));
    const emergency = () => within(screen.getByRole('region', { name: 'Emergency override' }));
    await user.type(emergency().getByLabelText(/New amount/), '450');
    await user.type(emergency().getByLabelText(/Documented reason/), 'reserve');
    await user.click(await screen.findByLabelText('Alice'));
    await user.click(screen.getByLabelText('Bharat'));
    let lose!: (e: unknown) => void;
    mocks.applyFixedAmountEmergency.mockReturnValueOnce(new Promise((_r, reject) => (lose = reject)));
    await user.click(emergency().getByRole('button', { name: 'Apply emergency override' }));
    setNow(at(14, 0));
    await reload(startedAt(2, 400, at(10, 30)));
    await screen.findByText(/schedule version 2/);
    expect(emergencyDate()).toBe('2026-12-28T10:00'); // still saving
    await act(async () => lose(new TypeError('Failed to fetch')));
    await screen.findByText(NO_CONNECTION);
    expect(emergencyDate()).toBe('2026-12-28T10:00');
    mocks.applyFixedAmountEmergency.mockReturnValueOnce(new Promise(() => undefined));
    await user.click(emergency().getByRole('button', { name: 'Apply emergency override' }));
    const calls = mocks.applyFixedAmountEmergency.mock.calls;
    await waitFor(() => expect(calls).toHaveLength(2));
    expect(calls[1]).toEqual(calls[0]);
  });

  it('⭐ a lost answer, then a retry refused as stale, and the first try HAD landed: it is not called refused', async () => {
    const user = await open();
    mocks.setFirstFixedAmount.mockRejectedValueOnce(new TypeError('Failed to fetch')).mockImplementationOnce(async () => {
      mocks.getFixedAmountView.mockResolvedValue(inForce(1, 310));
      throw new ApiError(409, CONFLICT, 'x');
    });
    await ask(user);
    await user.click(yes());
    await screen.findByRole('alert');
    await user.click(yes());
    await waitFor(() => expect(form()).toBeNull());
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('⭐⭐ refused with nothing lost, and the other person set the SAME amount: the refusal is still read (AC 8)', async () => {
    const user = await open();
    mocks.setFirstFixedAmount.mockImplementation(async () => {
      mocks.getFixedAmountView.mockResolvedValue(inForce(1, 310));
      throw new ApiError(409, CONFLICT, 'x');
    });
    await ask(user);
    await user.click(yes());
    await waitFor(() => expect(form()).toBeNull());
    expect(screen.getByRole('alert')).toHaveTextContent(REFUSED);
  });

  it('an edited amount after a refusal of another kind is a new attempt, with a new key', async () => {
    const user = await open();
    mocks.setFirstFixedAmount.mockRejectedValue(new ApiError(400, 'pool.fixed_amount_invalid', 'no'));
    await ask(user);
    await user.click(yes());
    await screen.findByRole('alert');
    await user.type(field(), '0');
    await user.click(setButton());
    await user.click(screen.getByRole('button', { name: 'Yes, set ₹3100' }));
    await waitFor(() => expect(sent()).toHaveLength(2));
    expect(sent()[1]![2]).not.toBe(sent()[0]![2]);
  });

  it('⭐ with an amount in force there is no first-amount form, and W4 is not on the page', async () => {
    await open({ ...inForce(1, 500), upcoming: { version: 2, fixed_amount: 700, effective_from: '2027-04-01T00:00:00.000Z', change_type: 'standard' } });
    expect(screen.getByRole('region', { name: 'Scheduled change' })).toHaveTextContent(/current amount/); // there is one to speak of
    expect(form()).toBeNull();
    expect(document.body).not.toHaveTextContent(W4);
    for (const name of ['Standard change', 'Emergency override', 'Scheduled change']) expect(within(document.body).getByRole('region', { name })).toBeInTheDocument();
  });

  it('⭐ a normal change made after the first amount sends version 1, not none', async () => {
    const user = await open();
    mocks.setFirstFixedAmount.mockImplementation(async () => {
      mocks.getFixedAmountView.mockRejectedValue(new ApiError(500, 'x', 'boom')); // even when the reload fails
      return { entry: entry(1, 310) };
    });
    await ask(user);
    await user.click(yes());
    await screen.findByText(W8);
    mocks.scheduleFixedAmountChange.mockResolvedValue({ entry: entry(2, 400) });
    const std = within(screen.getByRole('region', { name: 'Standard change' }));
    await user.type(std.getByLabelText(/New amount/), '400');
    await user.click(std.getByRole('button', { name: 'Schedule change' }));
    await waitFor(() => expect(mocks.scheduleFixedAmountChange).toHaveBeenCalled());
    expect(mocks.scheduleFixedAmountChange.mock.calls[0]![1]).toMatchObject({ expected_version: 1 });
  });
});

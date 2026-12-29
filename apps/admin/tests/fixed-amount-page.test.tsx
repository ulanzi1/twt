// Entering a change of the contribution amount, on the page — Story 7.21 (AC 1, 9, 10, 13, 14, 16, 17), and what Stories 10.13, 7.20 and
// 11b.24 paid for: the version the person saw, one attempt is one change, and no message or typed word is lost.
// Approving and withdrawing are in `waiting-change.test.tsx`; what only a FIRST amount has, in `first-amount-page.test.tsx`.

import { focusManager, onlineManager } from '@tanstack/react-query';
import { act, fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ApiError } from '../src/api/client.js';
import { FixedAmountPage } from '../src/modules/pool-fixed-amount/FixedAmountPage.js';
import { amountPage, closed, CONFLICT, EMPTY, entry, ID, type Kind, OTHER_ID, PARIWAR, STALE, viewAt, waiting, WORDS } from './_amount-page.js';
import { renderWithClient } from './_helpers.js';

const mocks = vi.hoisted(() => ({
  getFixedAmountView: vi.fn(),
  getPariwarsWithoutFixedAmount: vi.fn(),
  enterFixedAmountChange: vi.fn(),
  approveFixedAmountChange: vi.fn(),
  withdrawFixedAmountChange: vi.fn(),
  requestStepUp: vi.fn(),
  verifyStepUp: vi.fn(),
}));
// ⚠ The page compares against the class IDENTITY (`err instanceof ApiError`): the tests throw the REAL one.
vi.mock('../src/api/client.js', async (importOriginal) => ({ ...(await importOriginal<typeof import('../src/api/client.js')>()), ...mocks }));

const page = amountPage(mocks, FixedAmountPage);
const { region, inForm, amountOf, reasonOf, dateOf, buttonOf, messagesOf, calls, open, fill, empty, send, reload, expectFocusOn } = page;
const versionsSent = () => calls().map((c) => c[2]['expected_version']);
const lostAnswer = () => new TypeError('Failed to fetch');

beforeEach(() => {
  vi.clearAllMocks();
  mocks.enterFixedAmountChange.mockReset();
  mocks.requestStepUp.mockResolvedValue({ sent: true });
  mocks.verifyStepUp.mockResolvedValue({ verified: true });
});
afterEach(() => {
  focusManager.setFocused(undefined);
  onlineManager.setOnline(true);
  vi.useRealTimers();
});

/** The page a form of this kind is on: with an amount in force at version `n`, or (a first amount) with planned versions only. */
const viewFor = (kind: Kind, n: number) => (kind === 'first' ? { ...EMPTY, schedule: viewAt(n).schedule } : viewAt(n));
const EACH: [Kind][] = [['first'], ['standard'], ['emergency']];
const DATED: [Kind][] = [['standard'], ['emergency']];

describe('what the page shows', () => {
  it('the planned amount has its own region; with none it says so; the header says who decides', async () => {
    await open({ ...viewAt(3), upcoming: { version: 4, fixed_amount: 400, effective_from: '2027-08-16T00:00:00.000Z', change_type: 'standard' } });
    const scheduled = screen.getByRole('region', { name: 'Scheduled change' });
    expect(scheduled).toHaveTextContent('₹400');
    expect(scheduled).toHaveTextContent('schedule version 4');
    expect(screen.getByRole('region', { name: 'Current effective amount' })).toHaveTextContent('₹303');
    expect(document.body).toHaveTextContent(
      "What each member is asked to give for a drive. Two trustees decide it: one enters a change, another approves it. A change needs 90 days' notice, except in an emergency.",
    );
    await reload(viewAt(3));
    expect(screen.getByRole('region', { name: 'Scheduled change' })).toHaveTextContent(/No change is scheduled/i);
  });

  it('⭐ the forms ask for an amount, a reason and an optional date, and for nobody`s name', async () => {
    await open(viewAt(3));
    expect(inForm('standard').getByLabelText('Reason (the other trustee reads it; never write about a member)')).toHaveValue('');
    expect(inForm('standard').getByLabelText('Start date (optional; empty means 90 days after the approval)')).toHaveValue('');
    expect(inForm('emergency').getByLabelText('Start date (optional; empty means as soon as it is approved)')).toHaveValue('');
    expect(document.querySelectorAll('input[type="checkbox"]')).toHaveLength(0);
    expect(region('first')).toBeNull();
  });

  it('⭐⭐ someone who is not a trustee there sees the amount, the history and X1, and no form or button', async () => {
    await open({ ...viewAt(3), can_act: false });
    expect(document.body).toHaveTextContent('You can see the amount here but not change it. Two trustees of this Pariwar decide it.');
    for (const kind of ['first', 'standard', 'emergency'] as const) expect(region(kind)).toBeNull();
    expect(screen.queryAllByRole('button')).toEqual([]);
    expect(screen.getByRole('region', { name: 'Schedule history' })).toHaveTextContent('v3');
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('⭐ a trustee does not read X1; each amount names the two trustees behind it, and an older one names nobody', async () => {
    await open({ ...viewAt(2), schedule: [entry(2, 302, { decided_by: { entered_by: 'Asha', approved_by: 'Bharat $&' } }), entry(1)] });
    expect(document.body).not.toHaveTextContent('You can see the amount here but not change it');
    const [newest, oldest] = screen.getByRole('region', { name: 'Schedule history' }).querySelectorAll('li');
    expect(newest).toHaveTextContent('Entered by Asha, approved by Bharat $&');
    expect(oldest).not.toHaveTextContent('Entered by');
  });

  it('⛔ a failed first LOAD hides the forms and never says we do not know whether a change was saved', async () => {
    mocks.getFixedAmountView.mockRejectedValue(new ApiError(503, 'http.503', 'Service Unavailable'));
    renderWithClient(<FixedAmountPage pariwarId={PARIWAR} />);
    expect(await screen.findByText('http.503: Service Unavailable')).toBeInTheDocument();
    expect(region('standard')).toBeNull();
    expect(screen.queryByText(WORDS.noConnection)).toBeNull();
    expect(screen.queryByText('Loading schedule…')).toBeNull();
  });
});

describe('what is sent', () => {
  it.each(EACH)('⭐⭐ %s: the amount, the trimmed reason, no date, and the NEWEST version on the page', async (kind) => {
    const user = await open(kind === 'first' ? viewFor('first', 2) : viewAt(2, 1)); // a change planned ahead: 2 is not the one in force
    mocks.enterFixedAmountChange.mockReturnValue(new Promise(() => undefined));
    await user.type(amountOf(kind), '350');
    await user.type(reasonOf(kind), '  Reserve adequacy ');
    await send(user, kind);
    const body = { expected_version: 2, fixed_amount: 350, reason: 'Reserve adequacy' };
    expect(calls()).toEqual([[PARIWAR, kind, kind === 'first' ? body : { ...body, requested_from: null }, expect.any(String)]]);
  });

  it.each(DATED)('%s: a date the person gives is sent as an instant', async (kind) => {
    const user = await open(viewAt(3));
    mocks.enterFixedAmountChange.mockReturnValue(new Promise(() => undefined));
    await fill(user, kind);
    await user.type(dateOf(kind), '2031-01-01T10:00');
    await send(user, kind);
    expect(calls()[0]![2]['requested_from']).toBe(new Date('2031-01-01T10:00').toISOString());
  });

  it.each(DATED)('⭐ %s: a date typed only in part is not sent as "no date": the browser says what is missing', async (kind) => {
    const user = await open(viewAt(3));
    await fill(user, kind);
    const field = dateOf(kind);
    Object.defineProperty(field, 'validity', { value: { badInput: true } });
    const said = vi.spyOn(field, 'reportValidity').mockReturnValue(false);
    await user.click(buttonOf(kind));
    expect(said).toHaveBeenCalledTimes(1);
    expect(calls()).toEqual([]);
  });

  it('⭐ the earliest date the picker offers is worked out when the form is drawn, not when the page`s code was loaded', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2031, 0, 1, 10, 0));
    await open(viewAt(3));
    expect(dateOf('standard').min).toBe('2031-04-01T10:00');
    expect(dateOf('emergency').min).toBe('');
  });

  it.each(['', 'abc', '0', '-5', '310.5'])('"%s" is not an amount: nothing is sent, and the field has the focus', async (typed) => {
    const user = await open(viewAt(3));
    if (typed) await user.type(amountOf('standard'), typed);
    await user.type(reasonOf('standard'), 'x');
    await user.click(buttonOf('standard'));
    expect(calls()).toEqual([]);
    expect(amountOf('standard')).toHaveFocus();
  });

  it.each(EACH)('%s: without a reason nothing is sent, and the field has the focus', async (kind) => {
    const user = await open(viewFor(kind, 1));
    await user.type(amountOf(kind), '350');
    await user.type(reasonOf(kind), '   ');
    await user.click(buttonOf(kind));
    expect(calls()).toEqual([]);
    expect(reasonOf(kind)).toHaveFocus();
  });
});

describe('after it was sent', () => {
  it.each(EACH)('⭐⭐ %s: the forms go, X7 is said in a status element that was there before, and the focus does not fall to the page', async (kind) => {
    const user = await open(viewFor(kind, 1));
    const statuses = screen.getAllByRole('status');
    mocks.enterFixedAmountChange.mockImplementation(async () => {
      mocks.getFixedAmountView.mockResolvedValue({ ...viewFor(kind, 1), waiting: waiting({ kind, approve_block: 'entered_by_you' }) });
      return { proposal_id: ID, fixed_amount: 350 };
    });
    await fill(user, kind);
    await send(user, kind);
    const said = await screen.findByText(WORDS.sent);
    expect(statuses).toContain(said.closest('[role="status"]'));
    expectFocusOn(said);
    for (const k of ['first', 'standard', 'emergency'] as const) expect(region(k)).toBeNull();
    expect(screen.getByRole('region', { name: 'Waiting for a second trustee' })).toBeInTheDocument();
    expect(screen.queryByRole('alert')).toBeNull();
    // Somebody approves it: "only when another trustee approves it" would be old news.
    await reload(viewAt(2));
    expect(screen.queryByText(WORDS.sent)).toBeNull();
  });

  // Safari gives a clicked button no focus: it goes to the nearest part that can take it, or to the page body when there is none.
  it('⭐ …also in Safari, where the pressed button never has the focus', async () => {
    const user = await open(viewAt(3));
    mocks.enterFixedAmountChange.mockImplementation(async () => {
      mocks.getFixedAmountView.mockResolvedValue({ ...viewAt(3), waiting: waiting({ approve_block: 'entered_by_you' }) });
      return { proposal_id: ID, fixed_amount: 350 };
    });
    await fill(user, 'standard');
    act(() => (document.activeElement as HTMLElement).blur()); // the field is left…
    act(() => region('standard')!.focus()); // …and the press lands on the part around the button
    expect(region('standard')).toHaveFocus();
    fireEvent.click(buttonOf('standard'));
    expectFocusOn(await screen.findByText(WORDS.sent));
  });

  it('⭐ entered, but the read after it failed: X7 is still said, and the form starts again', async () => {
    const user = await open(viewAt(3));
    mocks.enterFixedAmountChange.mockImplementation(async () => {
      mocks.getFixedAmountView.mockRejectedValue(new ApiError(500, 'x', 'boom'));
      return { proposal_id: ID, fixed_amount: 350 };
    });
    await fill(user, 'standard');
    await user.type(dateOf('standard'), '2031-01-01T10:00');
    await send(user, 'standard');
    expect(await screen.findByText(WORDS.sent)).toBeInTheDocument();
    expect([amountOf('standard'), reasonOf('standard'), dateOf('standard')].map((f) => (f as HTMLInputElement).value)).toEqual(['', '', '']);
  });

  // AC 13 — the first press worked, its answer was lost, and another trustee withdrew the change. The second press gets the FIRST answer.
  it('⭐⭐ a retry that gets an old answer does not say "Sent" of a change that no longer waits: the page says it was withdrawn', async () => {
    const user = await open(viewAt(3));
    mocks.enterFixedAmountChange.mockRejectedValueOnce(lostAnswer());
    await fill(user, 'standard');
    await send(user, 'standard');
    expect(await screen.findByText(WORDS.noConnection)).toBeInTheDocument();
    mocks.enterFixedAmountChange.mockImplementationOnce(async () => {
      mocks.getFixedAmountView.mockResolvedValue({ ...viewAt(3), last_closed: closed() });
      return { proposal_id: ID, fixed_amount: 350 };
    });
    await send(user, 'standard');
    expect(await screen.findByText('The change to ₹350, entered by Asha Trustee, was withdrawn by Bharat Trustee.')).toBeInTheDocument();
    expect(screen.queryByText(WORDS.sent)).toBeNull();
    expect(screen.queryByRole('alert')).toBeNull();
    expect(calls()[1]).toEqual(calls()[0]);
    expect(amountOf('standard')).toHaveValue('');
  });

  it('⭐ …and not when the read after that retry failed either: nobody knows what became of it', async () => {
    const user = await open(viewAt(3));
    mocks.enterFixedAmountChange.mockRejectedValueOnce(lostAnswer());
    await fill(user, 'standard');
    await send(user, 'standard');
    await screen.findByText(WORDS.noConnection);
    mocks.enterFixedAmountChange.mockImplementationOnce(async () => {
      mocks.getFixedAmountView.mockRejectedValue(new ApiError(500, 'x', 'boom'));
      return { proposal_id: ID, fixed_amount: 350 };
    });
    await send(user, 'standard');
    await waitFor(() => expect(amountOf('standard')).toHaveValue(''));
    expect(screen.queryByText(WORDS.sent)).toBeNull();
  });
});

describe('Story 11b.24 — the version the person saw', () => {
  it.each(EACH)('⭐⭐ %s: a newer version during an edit — the text stays, the form says so, and the OLDER version is sent', async (kind) => {
    const user = await open(viewFor(kind, 3));
    await fill(user, kind);
    expect(screen.queryByText(WORDS.changed)).toBeNull();
    await reload(viewFor(kind, 4));
    expect(messagesOf(kind).getByText(WORDS.changed)).toBeInTheDocument();
    expect(screen.getAllByText(WORDS.changed)).toHaveLength(1); // the form that is not being edited says nothing
    mocks.enterFixedAmountChange.mockRejectedValue(new ApiError(409, CONFLICT, 'server words'));
    await send(user, kind);
    expect(versionsSent()).toEqual([3]);
    expect(await messagesOf(kind).findByText(WORDS.conflict)).toBeInTheDocument();
    expect(screen.queryByText(WORDS.changed)).toBeNull();
    expect(amountOf(kind)).toHaveValue('350');
  });

  it.each([
    ['the date', 'standard', () => dateOf('standard'), '2031-01-01T10:00'],
    ['the reason', 'standard', () => reasonOf('standard'), 'x'],
    ['the emergency date', 'emergency', () => dateOf('emergency'), '2031-01-01T10:00'],
    ['the emergency reason', 'emergency', () => reasonOf('emergency'), 'x'],
  ] as const)('%s alone counts as an edit (%s)', async (_label, kind, field, text) => {
    const user = await open(viewAt(3));
    await user.type(field(), text);
    await reload(viewAt(4));
    expect(messagesOf(kind).getByText(WORDS.changed)).toBeInTheDocument();
  });

  it.each(EACH)('%s: an UNDONE edit follows again — the newest version is sent', async (kind) => {
    const user = await open(viewFor(kind, 3));
    mocks.enterFixedAmountChange.mockReturnValue(new Promise(() => undefined));
    await user.type(amountOf(kind), '9');
    await reload(viewFor(kind, 4));
    await user.clear(amountOf(kind));
    expect(screen.queryByText(WORDS.changed)).toBeNull();
    await fill(user, kind);
    await send(user, kind);
    expect(versionsSent()).toEqual([4]);
  });

  it.each(EACH)('⛔ %s: "changed while editing" is not said while the save itself is running', async (kind) => {
    const user = await open(viewFor(kind, 3));
    mocks.enterFixedAmountChange.mockReturnValue(new Promise(() => undefined));
    await fill(user, kind);
    await send(user, kind);
    await reload(viewFor(kind, 4));
    expect(screen.queryByText(WORDS.changed)).toBeNull();
  });
});

describe('refusals', () => {
  it.each(STALE)('⭐⭐ %s (%i): its own words, and the page and the line are read again', async (code, status, words) => {
    const user = await open(viewAt(3));
    const loads = mocks.getFixedAmountView.mock.calls.length;
    mocks.enterFixedAmountChange.mockRejectedValue(new ApiError(status, code, 'server words'));
    await fill(user, 'standard');
    await send(user, 'standard');
    expect(await messagesOf('standard').findByRole('alert')).toHaveTextContent(words);
    await waitFor(() => expect(mocks.getFixedAmountView.mock.calls.length - loads).toBe(1));
  });

  it.each([
    ['still being saved', new ApiError(409, 'pool.fixed_amount_idempotency_in_progress', 'x'), WORDS.saving],
    ['a gateway answer', new ApiError(502, 'http.502', 'x'), WORDS.noConnection],
    ['no answer', lostAnswer(), WORDS.noConnection],
    ['any other refusal', new ApiError(400, 'pool.fixed_amount_invalid', 'Not a number'), 'pool.fixed_amount_invalid: Not a number'],
  ])('%s has its own words, and nothing is read again', async (_label, error, words) => {
    const user = await open(viewAt(3));
    const loads = mocks.getFixedAmountView.mock.calls.length;
    mocks.enterFixedAmountChange.mockRejectedValue(error);
    await fill(user, 'emergency');
    await send(user, 'emergency');
    expect(await messagesOf('emergency').findByRole('alert')).toHaveTextContent(words);
    expect(mocks.getFixedAmountView.mock.calls.length - loads).toBe(0);
    expect(amountOf('emergency')).toHaveValue('350');
  });

  // AC 17 — without the read again, "Approve or withdraw it first" would be said to someone who cannot see the change.
  it('⭐⭐ a trustee whose page shows nothing waiting is refused, then SEES the change; the words stay, with the focus on them', async () => {
    const user = await open(viewAt(3));
    mocks.enterFixedAmountChange.mockImplementation(async () => {
      mocks.getFixedAmountView.mockResolvedValue({ ...viewAt(3), waiting: waiting() });
      throw new ApiError(409, 'pool.fixed_amount_already_waiting', 'server words');
    });
    await fill(user, 'standard');
    await send(user, 'standard');
    expect(await screen.findByRole('button', { name: 'Approve ₹350' })).toBeInTheDocument();
    expect(region('standard')).toBeNull();
    const words = screen.getByRole('alert');
    expect(words).toHaveTextContent(WORDS.waiting);
    expectFocusOn(words);
    // The change is withdrawn: what the person typed is there again.
    await reload({ ...viewAt(3), last_closed: closed() });
    expect(amountOf('standard')).toHaveValue('350');
  });

  it('⭐⭐ the change already waiting is the person`s OWN, entered in another tab: the refusal still stays', async () => {
    const user = await open(viewAt(3));
    mocks.enterFixedAmountChange.mockImplementation(async () => {
      mocks.getFixedAmountView.mockResolvedValue({ ...viewAt(3), waiting: waiting({ approve_block: 'entered_by_you', fixed_amount: 900 }) });
      throw new ApiError(409, 'pool.fixed_amount_already_waiting', 'server words');
    });
    await fill(user, 'standard');
    await send(user, 'standard');
    await waitFor(() => expect(region('standard')).toBeNull());
    expect(screen.getByRole('alert')).toHaveTextContent(WORDS.waiting);
  });

  it('⭐ the grant was taken away: the words stay although every form goes', async () => {
    const user = await open(viewAt(3));
    mocks.enterFixedAmountChange.mockImplementation(async () => {
      mocks.getFixedAmountView.mockResolvedValue({ ...viewAt(3), can_act: false });
      throw new ApiError(403, 'authz.forbidden', 'server words');
    });
    await fill(user, 'standard');
    await send(user, 'standard');
    await waitFor(() => expect(region('standard')).toBeNull());
    expect(screen.getByRole('alert')).toHaveTextContent(WORDS.notTrustee);
  });

  it('⭐ an act in one form ends what the other form said about an earlier one', async () => {
    const user = await open(viewAt(3));
    mocks.enterFixedAmountChange.mockRejectedValueOnce(new ApiError(400, 'pool.fixed_amount_invalid', 'no'));
    await fill(user, 'standard');
    await send(user, 'standard');
    await messagesOf('standard').findByRole('alert');
    mocks.enterFixedAmountChange.mockReturnValue(new Promise(() => undefined));
    await fill(user, 'emergency');
    await send(user, 'emergency');
    expect(screen.queryByRole('alert')).toBeNull();
  });
});

describe('the form goes while the person is typing', () => {
  it('⭐ another trustee enters a change: the reason is said, with the focus on it, and the text comes back afterwards', async () => {
    const user = await open(viewAt(3));
    await user.type(amountOf('standard'), '35');
    await reload({ ...viewAt(3), waiting: waiting() });
    expect(region('standard')).toBeNull();
    const words = screen.getByRole('alert');
    expect(words).toHaveTextContent(WORDS.waiting);
    expectFocusOn(words);
    expect(calls()).toEqual([]);
    await reload(viewAt(3));
    expect(screen.queryByRole('alert')).toBeNull();
    expect(amountOf('standard')).toHaveValue('35');
  });

  it('nothing was typed: no message at all; and none about the person`s OWN change, entered elsewhere', async () => {
    const user = await open(viewAt(3));
    await reload({ ...viewAt(3), waiting: waiting() });
    expect(region('standard')).toBeNull();
    expect(screen.queryByRole('alert')).toBeNull();
    await reload(viewAt(3));
    await user.type(amountOf('standard'), '35');
    await reload({ ...viewAt(3), waiting: waiting({ approve_block: 'entered_by_you' }) });
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('⭐ the focus is left where the person has moved it', async () => {
    const user = await open(viewAt(3));
    const elsewhere = document.body.appendChild(document.createElement('button'));
    await user.click(amountOf('standard'));
    await user.click(elsewhere);
    await reload({ ...viewAt(3), waiting: waiting() });
    expect(elsewhere).toHaveFocus();
    elsewhere.remove();
  });

  it('⭐ the person moves to another control while the save is running: the focus stays there when it is answered', async () => {
    const user = await open(viewAt(3));
    const elsewhere = document.body.appendChild(document.createElement('button'));
    let answer!: (v: unknown) => void;
    mocks.enterFixedAmountChange.mockReturnValue(new Promise((r) => (answer = r)));
    await fill(user, 'standard');
    await send(user, 'standard');
    await waitFor(() => expect(buttonOf('standard')).toBeDisabled());
    act(() => elsewhere.focus()); // ⚠ a disabled button sends no blur of its own, so the page still thinks the form has the focus
    mocks.getFixedAmountView.mockResolvedValue({ ...viewAt(3), waiting: waiting({ approve_block: 'entered_by_you' }) });
    await act(async () => answer({ proposal_id: ID, fixed_amount: 350 }));
    await screen.findByText(WORDS.sent);
    expect(elsewhere).toHaveFocus();
    elsewhere.remove();
  });

  it('⭐ a click on plain text leaves the form: the focus is not pulled back', async () => {
    const user = await open(viewAt(3));
    await user.click(amountOf('standard'));
    await user.click(screen.getByRole('heading', { name: 'Effective now' }));
    await reload({ ...viewAt(3), waiting: waiting() });
    expect(document.body).toHaveFocus();
  });
});

describe('one attempt is one change', () => {
  it.each(EACH)('⭐ %s: an unchanged retry keeps its key; an edited one gets a new key', async (kind) => {
    const user = await open(viewFor(kind, 3));
    mocks.enterFixedAmountChange.mockRejectedValue(lostAnswer());
    await fill(user, kind);
    for (let n = 0; n < 2; n += 1) {
      await send(user, kind);
      await screen.findByText(WORDS.noConnection);
      await waitFor(() => expect(buttonOf(kind)).toBeEnabled());
    }
    await user.type(amountOf(kind), '0');
    await send(user, kind);
    const keys = calls().map((c) => c[3]);
    expect(keys[0]).toBeTruthy();
    expect(keys[1]).toBe(keys[0]);
    expect(keys[2]).not.toBe(keys[0]);
  });

  it.each(EACH)('⭐⭐ %s: a lost connection — the save and every load after it fail; form, text and the right words all stay', async (kind) => {
    const user = await open(viewFor(kind, 3));
    mocks.enterFixedAmountChange.mockRejectedValue(lostAnswer());
    await fill(user, kind);
    act(() => onlineManager.setOnline(false)); // the save is not held in silence until the connection returns
    await send(user, kind);
    expect(await screen.findByText(WORDS.noConnection)).toBeInTheDocument();
    act(() => onlineManager.setOnline(true));
    await reload(lostAnswer());
    expect(await screen.findByText('Failed to fetch')).toBeInTheDocument(); // the load's own words, above the forms
    expect(screen.getByText(WORDS.noConnection)).toBeInTheDocument();
    expect(amountOf(kind)).toHaveValue('350');
    // A newer version by now: "cannot be saved" would be wrong advice, because trying again is safe.
    await reload(viewFor(kind, 4));
    expect(screen.getByText(WORDS.noConnection)).toBeInTheDocument();
    expect(screen.queryByText(WORDS.changed)).toBeNull();
  });

  it.each(EACH)('⭐⭐ %s: a lost answer whose change IS there: the page shows it, and nothing says "refused" or "we do not know"', async (kind) => {
    const user = await open(viewFor(kind, 1));
    mocks.enterFixedAmountChange.mockRejectedValue(lostAnswer());
    await fill(user, kind);
    await send(user, kind);
    await screen.findByText(WORDS.noConnection);
    await reload({ ...viewFor(kind, 1), waiting: waiting({ kind, approve_block: 'entered_by_you' }) });
    expect(screen.queryByRole('alert')).toBeNull();
    // It is settled: when it is withdrawn, the form is empty and the next change is a new attempt.
    await reload(viewFor(kind, 1));
    expect(amountOf(kind)).toHaveValue('');
    await fill(user, kind);
    await send(user, kind);
    expect(calls()[1]![3]).not.toBe(calls()[0]![3]);
  });

  // Code review R1 — the next amount being the SAME number does not say whose change it was: two other trustees can decide ₹350 too.
  it('⭐⭐ a lost answer, then the same amount is approved from ANOTHER trustee`s change: nothing typed is thrown away, and the retry is the same attempt', async () => {
    const user = await open(viewAt(1));
    mocks.enterFixedAmountChange.mockRejectedValue(lostAnswer());
    await fill(user, 'standard');
    await user.type(dateOf('standard'), '2031-01-01T10:00');
    await send(user, 'standard');
    await screen.findByText(WORDS.noConnection);
    const others = { ...viewAt(2, 1), schedule: [entry(2, 350, { created_by_actor: 'b', decided_by: { entered_by: 'Bharat', approved_by: 'Chitra' } }), entry(1)] };
    await reload(others);
    const typed = () => [amountOf('standard'), reasonOf('standard'), dateOf('standard')].map((f) => (f as HTMLInputElement).value);
    expect(typed()).toEqual(['350', 'Reserve adequacy', '2031-01-01T10:00']);
    expect(screen.getByRole('alert')).toHaveTextContent(WORDS.noConnection);
    // The server knows: this change was never entered. The person is told so, and still has what they typed.
    mocks.enterFixedAmountChange.mockRejectedValue(new ApiError(409, CONFLICT, 'server words'));
    await send(user, 'standard');
    expect(await screen.findByText(WORDS.conflict)).toBeInTheDocument();
    expect(calls()[1]).toEqual(calls()[0]);
    expect(typed()).toEqual(['350', 'Reserve adequacy', '2031-01-01T10:00']);
  });

  it('⭐⭐ …and when it WAS theirs, entered and approved meanwhile: the retry gets the first answer, the form is empty, and nothing is called refused or "Sent"', async () => {
    const user = await open(viewAt(1));
    mocks.enterFixedAmountChange.mockRejectedValueOnce(lostAnswer()).mockResolvedValueOnce({ proposal_id: ID, fixed_amount: 350 });
    await fill(user, 'standard');
    await send(user, 'standard');
    await screen.findByText(WORDS.noConnection);
    await reload({ ...viewAt(2, 1), schedule: [entry(2, 350, { decided_by: { entered_by: 'Asha', approved_by: 'Bharat' } }), entry(1)] });
    await send(user, 'standard');
    await waitFor(() => expect(amountOf('standard')).toHaveValue(''));
    expect(calls()[1]).toEqual(calls()[0]);
    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.queryByText(WORDS.sent)).toBeNull();
  });

  // The same person, the same amount and reason, from another tab, but another date: not what was typed here.
  it.each([
    ['on another date', '2031-01-01T10:00', { start_rule: 'on_date', starts_at: '2030-06-01T00:00:00.000Z' }, true],
    ['with no date, while one was asked for here', '2031-01-01T10:00', { start_rule: 'notice' }, true],
    ['on a date, while none was asked for here', null, { start_rule: 'on_date', starts_at: '2030-06-01T00:00:00.000Z' }, true],
    ['on the date asked for here', '2031-01-01T10:00', { start_rule: 'on_date', starts_at: new Date('2031-01-01T10:00').toISOString() }, false],
    ['at the 90 days, because the date asked for here is too early', '2027-01-15T10:00', { start_rule: 'notice' }, false],
  ] as const)('⭐ a lost answer, and the person`s own change waits %s', async (_label, asked, over, kept) => {
    const user = await open(viewAt(3));
    mocks.enterFixedAmountChange.mockRejectedValue(lostAnswer());
    await fill(user, 'standard');
    // `fireEvent`: the picker's minimum is advice, and the server moves a date that is too early.
    if (asked !== null) fireEvent.change(dateOf('standard'), { target: { value: asked } });
    await send(user, 'standard');
    await screen.findByText(WORDS.noConnection);
    await reload({ ...viewAt(3), waiting: waiting({ approve_block: 'entered_by_you', ...over }) });
    await reload(viewAt(3));
    expect(amountOf('standard')).toHaveValue(kept ? '350' : '');
  });

  it('⭐⭐ a lost answer, then ANOTHER trustee`s change waits: the person is told so, not that nobody knows', async () => {
    const user = await open(viewAt(3));
    mocks.enterFixedAmountChange.mockRejectedValue(lostAnswer());
    await fill(user, 'standard');
    await send(user, 'standard');
    await screen.findByText(WORDS.noConnection);
    await reload({ ...viewAt(3), waiting: waiting({ proposal_id: OTHER_ID, fixed_amount: 900 }) });
    expect(screen.getByRole('alert')).toHaveTextContent(WORDS.waiting);
  });

  // Emptying the form used to count as an undone edit even with "try again without changing anything" on screen.
  it.each(EACH)('⭐⭐ %s: after a lost answer, emptying the form and filling it in again is the SAME attempt — same version, same key', async (kind) => {
    const user = await open(viewFor(kind, 3));
    mocks.enterFixedAmountChange.mockRejectedValue(lostAnswer());
    await fill(user, kind);
    await send(user, kind);
    await screen.findByText(WORDS.noConnection);
    await reload(viewFor(kind, 4));
    await empty(user, kind);
    await fill(user, kind);
    await send(user, kind);
    expect(calls()[1]).toEqual(calls()[0]);
    expect(versionsSent()).toEqual([3, 3]);
  });

  it.each(EACH)('⭐ %s: after a lost answer, a DIFFERENT amount from an emptied form is a new attempt — the newest version and a new key', async (kind) => {
    const user = await open(viewFor(kind, 3));
    mocks.enterFixedAmountChange.mockRejectedValue(lostAnswer());
    await fill(user, kind);
    await send(user, kind);
    await screen.findByText(WORDS.noConnection);
    await reload(viewFor(kind, 4));
    await empty(user, kind);
    await fill(user, kind, '3500');
    await send(user, kind);
    expect(versionsSent()).toEqual([3, 4]);
    expect(calls()[1]![3]).not.toBe(calls()[0]![3]);
  });

  // "The first try may have been saved" is a fact about the ATTEMPT. An answer that settles nothing must not erase it.
  it.each(EACH)('⭐⭐ %s: a retry answered "still being saved", or with a server fault, is still the same attempt', async (kind) => {
    const user = await open(viewFor(kind, 3));
    mocks.enterFixedAmountChange
      .mockRejectedValueOnce(lostAnswer())
      .mockRejectedValueOnce(new ApiError(409, 'pool.fixed_amount_idempotency_in_progress', 'x'))
      .mockRejectedValue(new ApiError(500, 'internal.error', 'x'));
    await fill(user, kind);
    await send(user, kind);
    await screen.findByText(WORDS.noConnection);
    await reload(viewFor(kind, 4));
    await empty(user, kind);
    await fill(user, kind);
    await send(user, kind);
    await screen.findByText(WORDS.saving);
    await send(user, kind);
    await screen.findByText('internal.error: x');
    await send(user, kind);
    expect(versionsSent()).toEqual([3, 3, 3, 3]);
    expect(new Set(calls().map((c) => c[3])).size).toBe(1);
  });

  it.each(STALE)('⭐ after %s the attempt is settled: the same values from an emptied form go out with the newest version and a new key', async (code, status) => {
    const user = await open(viewAt(3));
    mocks.enterFixedAmountChange.mockRejectedValueOnce(lostAnswer()).mockRejectedValueOnce(new ApiError(status, code, 'x')).mockReturnValue(new Promise(() => undefined));
    await fill(user, 'standard');
    await send(user, 'standard');
    await screen.findByText(WORDS.noConnection);
    mocks.getFixedAmountView.mockResolvedValue(viewAt(4));
    await send(user, 'standard');
    await screen.findByText('v4');
    await empty(user, 'standard');
    await fill(user, 'standard');
    await send(user, 'standard');
    expect(versionsSent()).toEqual([3, 3, 4]);
    expect(calls()[2]![3]).not.toBe(calls()[0]![3]);
  });

  it.each(EACH)('%s: every field is closed while the save is in progress', async (kind) => {
    const user = await open(viewFor(kind, 3));
    mocks.enterFixedAmountChange.mockReturnValue(new Promise(() => undefined));
    await fill(user, kind);
    await send(user, kind);
    await waitFor(() => expect(amountOf(kind)).toBeDisabled());
    expect(reasonOf(kind)).toBeDisabled();
    expect(buttonOf(kind)).toBeDisabled();
    if (kind !== 'first') expect(dateOf(kind)).toBeDisabled();
  });
});

// Code review P1 — what was sent with no answer is one thing; what the person has typed SINCE is another, and is theirs.
describe('a lost send, and then something else typed', () => {
  async function lostThenEdited(): Promise<Awaited<ReturnType<typeof open>>> {
    const user = await open(viewAt(3));
    mocks.enterFixedAmountChange.mockRejectedValue(lostAnswer());
    await fill(user, 'standard');
    await send(user, 'standard');
    await screen.findByText(WORDS.noConnection);
    await user.clear(amountOf('standard'));
    await user.type(amountOf('standard'), '400');
    return user;
  }
  const own = { ...viewAt(3), waiting: waiting({ approve_block: 'entered_by_you' }) };

  it('⭐⭐ sent: "another is waiting" is SAID, and the new draft is kept', async () => {
    const user = await lostThenEdited();
    mocks.enterFixedAmountChange.mockImplementation(async () => {
      mocks.getFixedAmountView.mockResolvedValue(own);
      throw new ApiError(409, 'pool.fixed_amount_already_waiting', 'server words');
    });
    await send(user, 'standard');
    await waitFor(() => expect(region('standard')).toBeNull());
    expect(screen.getByRole('alert')).toHaveTextContent(WORDS.waiting);
    await reload(viewAt(3));
    expect(amountOf('standard')).toHaveValue('400');
  });

  // Each field on its own: a draft that differs in ANY of them is not what was sent.
  it.each([
    ['the reason', 'reason', 'Another reason'],
    ['the start date', 'date', '2031-01-01T10:00'],
  ] as const)('⭐ only %s typed since: it is kept', async (_label, field, typed) => {
    const user = await open(viewAt(3));
    mocks.enterFixedAmountChange.mockRejectedValue(lostAnswer());
    await fill(user, 'standard');
    await send(user, 'standard');
    await screen.findByText(WORDS.noConnection);
    const input = () => (field === 'reason' ? reasonOf('standard') : dateOf('standard'));
    fireEvent.change(input(), { target: { value: typed } });
    await reload(own);
    await waitFor(() => expect(region('standard')).toBeNull());
    await reload(viewAt(3));
    expect(input()).toHaveValue(typed);
    expect(amountOf('standard')).toHaveValue('350');
  });

  it('⭐ the earlier attempt is settled: the same values typed again go out as a NEW one', async () => {
    const user = await lostThenEdited();
    await reload(own);
    await reload(viewAt(3));
    await user.clear(amountOf('standard'));
    await user.type(amountOf('standard'), '350');
    await send(user, 'standard');
    expect(calls()[1]![3]).not.toBe(calls()[0]![3]);
  });

  it('⭐⭐ not sent: the first one turns up as waiting, and the new draft is kept', async () => {
    await lostThenEdited();
    await reload(own);
    expect(region('standard')).toBeNull();
    expect(screen.queryByRole('alert')).toBeNull();
    await reload(viewAt(3));
    expect(amountOf('standard')).toHaveValue('400');
    expect(screen.queryByText(WORDS.noConnection)).toBeNull();
  });
});

describe('a lost send that turns up while a code was being asked for', () => {
  it('⭐ the draft typed since is kept, and no prompt is left waiting for it', async () => {
    const user = await open(viewAt(3));
    mocks.enterFixedAmountChange.mockRejectedValueOnce(lostAnswer()).mockRejectedValueOnce(new ApiError(403, 'auth.step_up_required', 'Step-up required'));
    await fill(user, 'emergency');
    await send(user, 'emergency');
    await screen.findByText(WORDS.noConnection);
    await send(user, 'emergency');
    await screen.findByText('This action requires step-up verification.');
    await user.clear(amountOf('emergency'));
    await user.type(amountOf('emergency'), '400');
    await reload({ ...viewAt(3), waiting: waiting({ kind: 'emergency', approve_block: 'entered_by_you' }) });
    await reload(viewAt(3));
    expect(amountOf('emergency')).toHaveValue('400');
    expect(screen.queryByText('This action requires step-up verification.')).toBeNull();
  });

  // ⚠ The code check sends the form again when it succeeds. Here the form holds something NOBODY has pressed "send" on.
  it('⭐⭐ …while the code is being checked: the new draft is NOT sent by itself', async () => {
    const user = await open(viewAt(3));
    mocks.enterFixedAmountChange.mockRejectedValueOnce(lostAnswer()).mockRejectedValueOnce(new ApiError(403, 'auth.step_up_required', 'Step-up required'));
    let verified!: (v: unknown) => void;
    mocks.verifyStepUp.mockReturnValue(new Promise((r) => (verified = r)));
    await fill(user, 'emergency');
    await send(user, 'emergency');
    await screen.findByText(WORDS.noConnection);
    await send(user, 'emergency');
    await screen.findByText('This action requires step-up verification.');
    await user.clear(amountOf('emergency'));
    await user.type(amountOf('emergency'), '400');
    await user.click(screen.getByRole('button', { name: 'Send verification code' }));
    await user.type(await screen.findByLabelText('Enter code'), '123456');
    await user.click(screen.getByRole('button', { name: 'Verify and continue' }));
    await reload({ ...viewAt(3), waiting: waiting({ kind: 'emergency', approve_block: 'entered_by_you' }) });
    await act(async () => verified({ verified: true }));
    await act(async () => {
      await new Promise((r) => setTimeout(r, 10));
    });
    expect(calls()).toHaveLength(2);
  });
});

describe('the code for an emergency', () => {
  const needsCode = () => new ApiError(403, 'auth.step_up_required', 'Step-up required');
  async function giveCode(user: Awaited<ReturnType<typeof open>>) {
    await user.click(await screen.findByRole('button', { name: 'Send verification code' }));
    await user.type(await screen.findByLabelText('Enter code'), '123456');
    await user.click(screen.getByRole('button', { name: 'Verify and continue' }));
  }

  it('⭐⭐ asked for, given, and the SAME change goes out again with the same key; no refusal is shown', async () => {
    const user = await open(viewAt(3));
    mocks.enterFixedAmountChange.mockRejectedValueOnce(needsCode()).mockResolvedValueOnce({ proposal_id: ID, fixed_amount: 350 });
    await fill(user, 'emergency');
    await send(user, 'emergency');
    expect(await screen.findByText('This action requires step-up verification.')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).toBeNull();
    mocks.getFixedAmountView.mockResolvedValue({ ...viewAt(3), waiting: waiting({ kind: 'emergency', approve_block: 'entered_by_you' }) });
    await giveCode(user);
    await waitFor(() => expect(calls()).toHaveLength(2));
    expect(calls()[1]).toEqual(calls()[0]);
    expect(mocks.requestStepUp).toHaveBeenCalledWith('pool_fixed_amount_emergency');
    expect(await screen.findByText(WORDS.sent)).toBeInTheDocument();
    expect(screen.queryByText('This action requires step-up verification.')).toBeNull();
  });

  it('⭐⭐ a lost answer, then the prompt: still the same attempt after the code', async () => {
    const user = await open(viewAt(3));
    mocks.enterFixedAmountChange.mockRejectedValueOnce(lostAnswer()).mockRejectedValueOnce(needsCode()).mockReturnValueOnce(new Promise(() => undefined));
    await fill(user, 'emergency');
    await send(user, 'emergency');
    await screen.findByText(WORDS.noConnection);
    await reload(viewAt(4));
    await empty(user, 'emergency');
    await fill(user, 'emergency');
    await send(user, 'emergency');
    await giveCode(user);
    await waitFor(() => expect(calls()).toHaveLength(3));
    expect(calls()[2]).toEqual(calls()[0]);
  });

  it('⭐ the form is closed while the code is being checked: fields, the button and "Verify and continue"; the other form is not', async () => {
    const user = await open(viewAt(3));
    mocks.enterFixedAmountChange.mockRejectedValueOnce(needsCode()).mockReturnValueOnce(new Promise(() => undefined));
    let verified!: (v: unknown) => void;
    mocks.verifyStepUp.mockReturnValue(new Promise((r) => (verified = r)));
    await fill(user, 'emergency');
    await send(user, 'emergency');
    await giveCode(user);
    await waitFor(() => expect(screen.getByRole('button', { name: 'Verify and continue' })).toBeDisabled());
    for (const el of [amountOf('emergency'), reasonOf('emergency'), dateOf('emergency'), buttonOf('emergency')]) expect(el).toBeDisabled();
    expect(amountOf('standard')).toBeEnabled();
    await act(async () => verified({ verified: true }));
    await waitFor(() => expect(calls()).toHaveLength(2));
    expect(calls()[1]).toEqual(calls()[0]);
  });
});

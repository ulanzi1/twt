// FixedAmountPage component/interaction tests — Story 10.13, Task 7 (AC5).
//
// ⚠ THE MODULE'S FIRST UI TESTS. `pool-fixed-amount` shipped with Story 7.5 and was, uniquely among
// the admin modules its siblings shipped, entirely untested at the component layer. These cover the
// four things Story 10.13 either introduces or must not break:
//   · the eligible-attestor PICKER renders by DISPLAY NAME and submits ACTOR IDS (AC2);
//   · the SCHEDULED region appears when `upcoming` is present and is absent when it is null (AC4);
//   · the picker's authorization / emptiness states are DISTINCT and legible, never a generic failure;
//   · the step-up 403 -> elevate -> re-submit loop still works — regression protection for the one
//     interaction most likely to break when the panel input changed shape (AC5).
//
// The api-client module is mocked so the real hooks, real query cache and real component run.

import { focusManager, onlineManager } from '@tanstack/react-query';
import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { PoolFixedAmountView } from '@twt/contracts';
import { ApiError } from '../src/api/client.js';
import { FixedAmountPage } from '../src/modules/pool-fixed-amount/FixedAmountPage.js';
import { renderWithClient } from './_helpers.js';

const PARIWAR = '11111111-1111-1111-1111-111111111111';
const ALICE = '22222222-2222-4222-8222-222222222222';
const BHARAT = '33333333-3333-4333-8333-333333333333';

const BASE_VIEW: PoolFixedAmountView = {
  pariwar_id: PARIWAR,
  effective_amount: 310,
  effective_version: 3,
  upcoming: null,
  schedule: [],
  schedule_has_more: false,
};

const VIEW_WITH_UPCOMING: PoolFixedAmountView = {
  ...BASE_VIEW,
  upcoming: {
    version: 4,
    fixed_amount: 400,
    effective_from: '2027-08-16T00:00:00.000Z',
    change_type: 'standard',
  },
};

/** The success-path response shape the page's confirmation line reads. */
const EMERGENCY_RESULT = {
  entry: {
    version: 5,
    fixed_amount: 350,
    effective_from: '2026-08-16T00:00:00.000Z',
    effective_until: null,
    change_type: 'emergency' as const,
    created_by_actor: ALICE,
    created_at: '2026-08-16T00:00:00.000Z',
    emergency_record: null,
  },
};

const ATTESTORS = {
  pariwar_id: PARIWAR,
  attestors: [
    { actor_id: ALICE, display_name: 'Alice Trustee' },
    { actor_id: BHARAT, display_name: 'Bharat Trustee' },
  ],
};

const mocks = vi.hoisted(() => ({
  getFixedAmountView: vi.fn(),
  getFixedAmountEligibleAttestors: vi.fn(),
  scheduleFixedAmountChange: vi.fn(),
  applyFixedAmountEmergency: vi.fn(),
  requestStepUp: vi.fn(),
  verifyStepUp: vi.fn(),
}));

// ⚠ The page compares against the class IDENTITY (`err instanceof ApiError`), and so does the client's own `isOutcomeUnknown`. So the
// tests throw the REAL `ApiError`: with a second copy of the class every `instanceof` in the page would silently be false.
vi.mock('../src/api/client.js', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../src/api/client.js')>()),
  ...mocks,
}));

beforeEach(() => {
  vi.clearAllMocks();
  mocks.getFixedAmountView.mockResolvedValue(BASE_VIEW);
  mocks.getFixedAmountEligibleAttestors.mockResolvedValue(ATTESTORS);
  mocks.requestStepUp.mockResolvedValue({ sent: true });
  mocks.verifyStepUp.mockResolvedValue({ verified: true });
  mocks.applyFixedAmountEmergency.mockResolvedValue(EMERGENCY_RESULT);
  mocks.scheduleFixedAmountChange.mockResolvedValue({ entry: { ...EMERGENCY_RESULT.entry, change_type: 'standard' } });
});

/** Fill the emergency form's non-panel fields, leaving the panel selection to the test. */
async function fillEmergencyBasics(user: ReturnType<typeof userEvent.setup>): Promise<void> {
  const amounts = await screen.findAllByText('New amount (₹, whole rupees)');
  // The SECOND amount field belongs to the emergency form (the first is the standard change).
  await user.type(amounts[1]!.parentElement!.querySelector('input')!, '350');
  await user.type(screen.getByLabelText(/Documented reason/i), 'Reserve adequacy review');
}

describe('FixedAmountPage — the Scheduled region (AC4)', () => {
  it('renders the SCHEDULED amount and date as its own region when a future change exists', async () => {
    mocks.getFixedAmountView.mockResolvedValue(VIEW_WITH_UPCOMING);
    renderWithClient(<FixedAmountPage pariwarId={PARIWAR} />);

    const scheduled = await screen.findByRole('region', { name: 'Scheduled change' });
    expect(scheduled).toHaveTextContent('₹400');
    expect(scheduled).toHaveTextContent('schedule version 4');
    // ⚠ It must be DISTINCT from "Effective now" — showing the future amount as the current one is
    // exactly the confusion this region exists to prevent.
    const effective = screen.getByRole('region', { name: 'Current effective amount' });
    expect(effective).toHaveTextContent('₹310');
    expect(effective).not.toHaveTextContent('₹400');
  });

  it('says plainly that nothing is scheduled when `upcoming` is null', async () => {
    renderWithClient(<FixedAmountPage pariwarId={PARIWAR} />);
    const scheduled = await screen.findByRole('region', { name: 'Scheduled change' });
    expect(scheduled).toHaveTextContent(/No change is scheduled/i);
    expect(scheduled).not.toHaveTextContent('₹');
  });
});

describe('FixedAmountPage — the attesting-panel picker (AC2)', () => {
  it('renders eligible attestors by DISPLAY NAME, not by actor id', async () => {
    renderWithClient(<FixedAmountPage pariwarId={PARIWAR} />);
    expect(await screen.findByLabelText('Alice Trustee')).toBeInTheDocument();
    expect(screen.getByLabelText('Bharat Trustee')).toBeInTheDocument();
    // The raw UUID must not be the thing a trustee is asked to read — that was the old surface's defect.
    expect(screen.queryByText(ALICE)).not.toBeInTheDocument();
  });

  it('submits ACTOR IDS for the checked attestors', async () => {
    const user = userEvent.setup();
    renderWithClient(<FixedAmountPage pariwarId={PARIWAR} />);

    await user.click(await screen.findByLabelText('Alice Trustee'));
    await user.click(screen.getByLabelText('Bharat Trustee'));
    await fillEmergencyBasics(user);
    await user.click(screen.getByRole('button', { name: /Apply emergency override/i }));

    await waitFor(() => expect(mocks.applyFixedAmountEmergency).toHaveBeenCalledTimes(1));
    expect(mocks.applyFixedAmountEmergency.mock.calls[0]![1]).toMatchObject({
      panel_actor_ids: [ALICE, BHARAT].sort(),
      documented_reason: 'Reserve adequacy review',
    });
  });

  it('does NOT submit with a single selected attestor (a lone actor is not a panel)', async () => {
    const user = userEvent.setup();
    renderWithClient(<FixedAmountPage pariwarId={PARIWAR} />);

    await user.click(await screen.findByLabelText('Alice Trustee'));
    await fillEmergencyBasics(user);
    await user.click(screen.getByRole('button', { name: /Apply emergency override/i }));

    // The client guard is the FAST PATH, not the gate — the server rejects this too.
    expect(mocks.applyFixedAmountEmergency).not.toHaveBeenCalled();
  });

  it('un-checking removes the attestor from the submitted roster', async () => {
    const user = userEvent.setup();
    renderWithClient(<FixedAmountPage pariwarId={PARIWAR} />);

    const alice = await screen.findByLabelText('Alice Trustee');
    await user.click(alice);
    await user.click(screen.getByLabelText('Bharat Trustee'));
    await user.click(alice); // toggle Alice back off
    await fillEmergencyBasics(user);
    await user.click(screen.getByRole('button', { name: /Apply emergency override/i }));

    // One remaining selection is below the floor, so nothing is submitted at all.
    expect(mocks.applyFixedAmountEmergency).not.toHaveBeenCalled();
  });

  it('explains a 403 as an authorization fact, NOT as a load failure', async () => {
    // You hold pool.fixed_amount_set but not …_emergency. That is settled, not transient, and the
    // trustee must be told which — a generic "could not load" reads as an outage and invites a retry
    // that can never succeed.
    mocks.getFixedAmountEligibleAttestors.mockRejectedValue(
      new ApiError(403, 'auth.forbidden', 'Forbidden'),
    );
    renderWithClient(<FixedAmountPage pariwarId={PARIWAR} />);
    expect(await screen.findByText(/do not hold the emergency permission/i)).toBeInTheDocument();
    expect(screen.queryByText(/Could not load the eligible attestors/i)).not.toBeInTheDocument();
  });

  it('distinguishes a genuine load failure from the 403', async () => {
    mocks.getFixedAmountEligibleAttestors.mockRejectedValue(
      new ApiError(500, 'server.error', 'Boom'),
    );
    renderWithClient(<FixedAmountPage pariwarId={PARIWAR} />);
    expect(await screen.findByText(/Could not load the eligible attestors/i)).toBeInTheDocument();
  });

  it('says a Pariwar with NO eligible attestors cannot run an emergency override', async () => {
    mocks.getFixedAmountEligibleAttestors.mockResolvedValue({ pariwar_id: PARIWAR, attestors: [] });
    renderWithClient(<FixedAmountPage pariwarId={PARIWAR} />);
    expect(await screen.findByText(/No eligible attestors in this Pariwar/i)).toBeInTheDocument();
  });

  it('says a Pariwar with ONE eligible attestor cannot form a panel', async () => {
    // The sharpest consequence of ruling Q2 option (a): eligibility can leave a Pariwar unable to use
    // the emergency path at all. The surface must SAY that, not present a picker that silently
    // cannot be satisfied.
    mocks.getFixedAmountEligibleAttestors.mockResolvedValue({
      pariwar_id: PARIWAR,
      attestors: [{ actor_id: ALICE, display_name: 'Alice Trustee' }],
    });
    renderWithClient(<FixedAmountPage pariwarId={PARIWAR} />);
    expect(await screen.findByText(/Only one eligible attestor/i)).toBeInTheDocument();
  });
});

describe('FixedAmountPage — the step-up loop still works (AC5 regression)', () => {
  it('403 auth.step_up_required -> elevate -> re-submits with the SAME panel selection', async () => {
    // ⚠ THE REGRESSION THIS TEST EXISTS FOR. The re-submit path re-reads the panel state after
    // verification, so changing that state from a string to a Set could have silently broken
    // elevation — the one interaction a trustee hits precisely when an emergency is under way.
    const user = userEvent.setup();
    mocks.applyFixedAmountEmergency
      .mockRejectedValueOnce(new ApiError(403, 'auth.step_up_required', 'Step-up required'))
      .mockResolvedValueOnce(EMERGENCY_RESULT);

    renderWithClient(<FixedAmountPage pariwarId={PARIWAR} />);
    await user.click(await screen.findByLabelText('Alice Trustee'));
    await user.click(screen.getByLabelText('Bharat Trustee'));
    await fillEmergencyBasics(user);
    await user.click(screen.getByRole('button', { name: /Apply emergency override/i }));

    // The 403 is a SIGNAL to elevate, not a hard error.
    expect(await screen.findByText(/requires step-up verification/i)).toBeInTheDocument();

    // The elevation flow is three steps, and all three must survive the panel-input change.
    await user.click(screen.getByRole('button', { name: /Send verification code/i }));
    await user.type(await screen.findByLabelText(/Enter code/i), '123456');
    await user.click(screen.getByRole('button', { name: /Verify & apply/i }));

    await waitFor(() => expect(mocks.applyFixedAmountEmergency).toHaveBeenCalledTimes(2));
    expect(mocks.applyFixedAmountEmergency.mock.calls[1]![1]).toMatchObject({
      panel_actor_ids: [ALICE, BHARAT].sort(),
    });
    // Story 11b.24 — the re-send is the SAME attempt: same body (so the same version) and same key.
    expect(mocks.applyFixedAmountEmergency.mock.calls[1]).toEqual(mocks.applyFixedAmountEmergency.mock.calls[0]);
  });
});

// ── Story 11b.24 — a stale save is refused, and the page never makes one by accident (AC 9, 10; screen rules S1-S7) ──
describe('Story 11b.24 — the version the person saw', () => {
  const CONFLICT = 'pool.fixed_amount_version_conflict';
  const WORDS = {
    conflict:
      'The contribution amount has changed since you started, so your change was not saved. Reload the page to see the current amount and any scheduled change, then enter yours again if you still want it.',
    changed:
      'The contribution amount changed while you were editing. What you typed is still here, but it cannot be saved over the newer change. Reload the page to start from the current one.',
    saving: 'This change is already being saved. Wait a few seconds and try again. If this message stays, reload the page.',
    noConnection:
      'We could not reach the server, so we do not know whether your change was saved. Try again without changing anything: it will not be saved twice.',
  };

  const entry = (version: number, change_type: 'standard' | 'emergency' = 'standard') => ({
    version,
    fixed_amount: 300 + version,
    effective_from: '2026-08-16T00:00:00.000Z',
    effective_until: null,
    change_type,
    created_by_actor: ALICE,
    created_at: '2026-08-16T00:00:00.000Z',
    emergency_record: null,
  });
  /** A schedule whose newest version is `newest`; `inForce` is lower when a change is scheduled ahead. */
  const viewAt = (newest: number, inForce = newest): PoolFixedAmountView => ({
    ...BASE_VIEW,
    effective_version: inForce,
    schedule: Array.from({ length: newest }, (_, i) => entry(newest - i)),
  });

  const FORMS = {
    standard: { region: 'Standard change', button: 'Schedule change', mock: mocks.scheduleFixedAmountChange, type: 'standard' },
    emergency: { region: 'Emergency override', button: 'Apply emergency override', mock: mocks.applyFixedAmountEmergency, type: 'emergency' },
  } as const;
  type Form = keyof typeof FORMS;
  const EACH: [Form][] = [['standard'], ['emergency']];

  const inForm = (f: Form) => within(screen.getByRole('region', { name: FORMS[f].region }));
  const amountOf = (f: Form) => inForm(f).getByLabelText(/New amount/);
  const dateOf = (f: Form) => inForm(f).getByLabelText<HTMLInputElement>(/Effective from/);
  const calls = (f: Form) => FORMS[f].mock.mock.calls as [string, Record<string, unknown>, string][];
  const versionsSent = (f: Form) => calls(f).map((c) => c[1]['expected_version']);
  const answer = (f: Form, version: number) => ({ entry: entry(version, FORMS[f].type) });

  async function open(view: PoolFixedAmountView) {
    mocks.getFixedAmountView.mockResolvedValue(view);
    const user = userEvent.setup();
    renderWithClient(<FixedAmountPage pariwarId={PARIWAR} />);
    await screen.findByLabelText('Alice Trustee');
    await screen.findByRole('region', { name: 'Standard change' });
    return user;
  }
  type User = Awaited<ReturnType<typeof open>>;
  async function fill(user: User, f: Form): Promise<void> {
    await user.type(amountOf(f), '350');
    if (f === 'emergency') {
      await user.type(inForm(f).getByLabelText(/Documented reason/), 'Reserve adequacy');
      await user.click(screen.getByLabelText('Alice Trustee'));
      await user.click(screen.getByLabelText('Bharat Trustee'));
    }
  }
  async function save(user: User, f: Form): Promise<void> {
    const before = calls(f).length;
    await user.click(inForm(f).getByRole('button', { name: FORMS[f].button }));
    await waitFor(() => expect(calls(f)).toHaveLength(before + 1));
  }
  /** The person comes back to the tab: every query on the page is read again. */
  async function reload(next: PoolFixedAmountView | Error): Promise<void> {
    if (next instanceof Error) mocks.getFixedAmountView.mockRejectedValue(next);
    else mocks.getFixedAmountView.mockResolvedValue(next);
    const before = mocks.getFixedAmountView.mock.calls.length;
    await act(async () => {
      focusManager.setFocused(false);
      focusManager.setFocused(true);
    });
    await waitFor(() => expect(mocks.getFixedAmountView.mock.calls.length).toBeGreaterThan(before));
    if (!(next instanceof Error)) {
      await within(screen.getByRole('region', { name: 'Schedule history' })).findByText(`v${String(next.schedule[0]!.version)}`);
    }
  }

  afterEach(() => {
    focusManager.setFocused(undefined);
    onlineManager.setOnline(true);
  });

  it.each(EACH)('%s: no schedule yet — null is sent', async (f) => {
    const user = await open({ ...BASE_VIEW, effective_amount: null, effective_version: null });
    await fill(user, f);
    await save(user, f);
    expect(versionsSent(f)).toEqual([null]);
  });

  it.each(EACH)('⭐⭐ %s: with a change scheduled ahead, the NEWEST version is sent, not the one in force', async (f) => {
    const user = await open(viewAt(2, 1));
    await fill(user, f);
    await save(user, f);
    expect(versionsSent(f)).toEqual([2]);
  });

  it.each(EACH)('⭐⭐ %s: a newer version during an edit — the text stays, the form says so, and the OLDER version is sent', async (f) => {
    const user = await open(viewAt(3));
    await fill(user, f);
    expect(screen.queryByText(WORDS.changed)).toBeNull();
    await reload(viewAt(4));
    expect(inForm(f).getByText(WORDS.changed)).toBeInTheDocument();
    expect(amountOf(f)).toHaveValue('350');
    // The other form is not being edited, so it says nothing.
    expect(inForm(f === 'standard' ? 'emergency' : 'standard').queryByText(WORDS.changed)).toBeNull();

    FORMS[f].mock.mockRejectedValue(new ApiError(409, CONFLICT, 'server words'));
    await save(user, f);
    expect(versionsSent(f)).toEqual([3]);
    expect(await inForm(f).findByText(WORDS.conflict)).toBeInTheDocument();
    expect(inForm(f).queryByText(WORDS.changed)).toBeNull();
    expect(amountOf(f)).toHaveValue('350');
  });

  it.each([
    ['the standard date', 'standard', (u: User) => changeDate(u, 'standard')],
    ['the emergency date', 'emergency', (u: User) => changeDate(u, 'emergency')],
    ['the emergency reason', 'emergency', (u: User) => u.type(inForm('emergency').getByLabelText(/Documented reason/), 'x')],
    ['a ticked trustee', 'emergency', (u: User) => u.click(screen.getByLabelText('Alice Trustee'))],
  ] as const)('%s alone counts as an edit', async (_label, f, edit) => {
    const user = await open(viewAt(3));
    await edit(user);
    await reload(viewAt(4));
    expect(inForm(f).getByText(WORDS.changed)).toBeInTheDocument();
  });
  async function changeDate(user: User, f: Form): Promise<void> {
    await user.clear(dateOf(f));
    await user.type(dateOf(f), '2031-01-01T10:00');
  }

  it.each(EACH)('%s: an UNDONE edit follows again — the newest version is sent', async (f) => {
    const user = await open(viewAt(3));
    await user.type(amountOf(f), '9');
    await reload(viewAt(4));
    await user.clear(amountOf(f));
    expect(screen.queryByText(WORDS.changed)).toBeNull();
    await fill(user, f);
    await save(user, f);
    expect(versionsSent(f)).toEqual([4]);
  });

  it.each(EACH)('⭐⭐ %s: two saves in a row send N and then N+1 — date changed, and the reload after the first one FAILED', async (f) => {
    const user = await open(viewAt(3));
    const start = dateOf(f).value;
    FORMS[f].mock.mockResolvedValueOnce(answer(f, 4)).mockResolvedValueOnce(answer(f, 5));
    mocks.getFixedAmountView.mockRejectedValue(new TypeError('Failed to fetch'));

    await fill(user, f);
    await changeDate(user, f);
    await save(user, f);
    // The whole form starts again, date and ticks included.
    await waitFor(() => expect(amountOf(f)).toHaveValue(''));
    expect(Math.abs(Date.parse(dateOf(f).value) - Date.parse(start))).toBeLessThan(5 * 60_000);
    expect(screen.getByLabelText('Alice Trustee')).not.toBeChecked();
    expect(inForm('emergency').getByLabelText(/Documented reason/)).toHaveValue('');
    expect(screen.queryByText(WORDS.changed)).toBeNull();

    await fill(user, f);
    await save(user, f);
    expect(versionsSent(f)).toEqual([3, 4]);
    expect(calls(f)[0]![2]).not.toBe(calls(f)[1]![2]);
  });

  it('a save in one form is a newer version for the other: untouched it follows, being edited it says so', async () => {
    const user = await open(viewAt(3));
    mocks.scheduleFixedAmountChange.mockResolvedValue(answer('standard', 4));
    await user.type(amountOf('emergency'), '9');
    await fill(user, 'standard');
    mocks.getFixedAmountView.mockResolvedValue(viewAt(4));
    await save(user, 'standard');
    expect(await inForm('emergency').findByText(WORDS.changed)).toBeInTheDocument();
    expect(inForm('standard').queryByText(WORDS.changed)).toBeNull();
    expect(await inForm('standard').findByText(/Scheduled version 4/)).toBeInTheDocument();
  });

  it.each(EACH)('⭐ %s: an unchanged retry keeps its key; an edited one gets a new key', async (f) => {
    const user = await open(viewAt(3));
    FORMS[f].mock.mockRejectedValue(new TypeError('Failed to fetch'));
    await fill(user, f);
    for (let n = 0; n < 2; n += 1) {
      await save(user, f);
      await inForm(f).findByText(WORDS.noConnection);
      await waitFor(() => expect(inForm(f).getByRole('button', { name: FORMS[f].button })).toBeEnabled());
    }
    await user.type(amountOf(f), '0');
    await save(user, f);
    const keys = calls(f).map((c) => c[2]);
    expect(keys[0]).toBeTruthy();
    expect(keys[1]).toBe(keys[0]);
    expect(keys[2]).not.toBe(keys[0]);
  });

  it.each(
    EACH.flatMap(([f]) =>
      (
        [
          ['the conflict', new ApiError(409, CONFLICT, 'x'), WORDS.conflict],
          ['a save still running', new ApiError(409, 'pool.fixed_amount_idempotency_in_progress', 'x'), WORDS.saving],
          ['a gateway answer', new ApiError(502, 'http.502', 'x'), WORDS.noConnection],
          ['any other refusal', new ApiError(400, 'pool.fixed_amount_notice_too_short', 'At least 90 days'), 'pool.fixed_amount_notice_too_short: At least 90 days'],
        ] as const
      ).map(([label, error, words]) => [f, label, error, words] as const),
    ),
  )('%s: %s has its own words, and only the conflict reads the schedule again', async (f, _label, error, words) => {
    const user = await open(viewAt(3));
    const loads = mocks.getFixedAmountView.mock.calls.length;
    FORMS[f].mock.mockRejectedValue(error);
    await fill(user, f);
    await save(user, f);
    expect(await inForm(f).findByText(words)).toBeInTheDocument();
    expect(mocks.getFixedAmountView.mock.calls.length - loads).toBe(words === WORDS.conflict ? 1 : 0);
  });

  it.each(EACH)('⭐⭐ %s: a lost connection — the save and every load after it fail; forms, text and the right words all stay', async (f) => {
    const user = await open(viewAt(3));
    FORMS[f].mock.mockRejectedValue(new TypeError('Failed to fetch'));
    await fill(user, f);
    act(() => onlineManager.setOnline(false)); // the save is not held in silence until the connection returns
    await save(user, f);
    expect(await inForm(f).findByText(WORDS.noConnection)).toBeInTheDocument();

    act(() => onlineManager.setOnline(true));
    await reload(new TypeError('Failed to fetch'));
    expect(await screen.findByText('Failed to fetch')).toBeInTheDocument(); // the load's own words, above the forms
    expect(inForm(f).getByText(WORDS.noConnection)).toBeInTheDocument();
    expect(amountOf(f)).toHaveValue('350');

    // The save had in fact landed, and the next load shows the person's own version 4. "Cannot be saved" would be wrong advice.
    await reload(viewAt(4));
    expect(inForm(f).getByText(WORDS.noConnection)).toBeInTheDocument();
    expect(screen.queryByText(WORDS.changed)).toBeNull();
  });

  // ── Code review 2026-12-27 ────────────────────────────────────────────────────────────────────────────────────────────────

  /** Empty the form again, field by field: by S1 that is an undone edit. */
  async function empty(user: User, f: Form): Promise<void> {
    await user.clear(amountOf(f));
    if (f === 'emergency') {
      await user.clear(inForm(f).getByLabelText(/Documented reason/));
      await user.click(screen.getByLabelText('Alice Trustee'));
      await user.click(screen.getByLabelText('Bharat Trustee'));
    }
  }

  // Emptying the form used to count as an undone edit even with "try again without changing anything" on screen: the form took the
  // newest version (the person's own change, just loaded), the body differed, a new key was made, and the change was saved twice.
  it.each(EACH)('⭐⭐ %s: after a lost answer, emptying the form and filling it in again is the SAME attempt — same version, same key', async (f) => {
    const user = await open(viewAt(3));
    FORMS[f].mock.mockRejectedValue(new TypeError('Failed to fetch'));
    await fill(user, f);
    await save(user, f);
    expect(await inForm(f).findByText(WORDS.noConnection)).toBeInTheDocument();
    await reload(viewAt(4)); // the save had landed: version 4 is the person's own change

    await empty(user, f);
    await fill(user, f);
    await save(user, f);
    expect(calls(f)[1]![1]).toEqual(calls(f)[0]![1]);
    expect(versionsSent(f)).toEqual([3, 3]);
    expect(calls(f)[1]![2]).toBe(calls(f)[0]![2]);
  });

  // The other half: a DIFFERENT change after a lost answer is a new change. From an emptied form it carries the newest version the
  // page has loaded, and a new key. (A hold on the version would refuse it once against the person's own earlier change.)
  it.each(EACH)('⭐ %s: after a lost answer, a DIFFERENT amount from an emptied form is a new attempt — the newest version and a new key', async (f) => {
    const user = await open(viewAt(3));
    FORMS[f].mock.mockRejectedValueOnce(new TypeError('Failed to fetch'));
    await fill(user, f);
    await save(user, f);
    expect(await inForm(f).findByText(WORDS.noConnection)).toBeInTheDocument();
    await reload(viewAt(4));

    FORMS[f].mock.mockResolvedValue(answer(f, 5));
    await empty(user, f);
    await fill(user, f);
    await user.type(amountOf(f), '0'); // 3500, not 350
    await save(user, f);
    expect(versionsSent(f)).toEqual([3, 4]);
    expect(calls(f)[1]![1]).toMatchObject({ fixed_amount: 3500 });
    expect(calls(f)[1]![2]).not.toBe(calls(f)[0]![2]);
  });

  // ⚠ "The first try may have been saved" is a fact about the ATTEMPT. An answer to the retry that settles nothing must not erase it,
  // or the press after it goes out with the newer version and a new key, and the change is saved a second time.
  it.each(EACH)('⭐⭐ %s: a retry answered "still being saved" is still the same attempt on the next press', async (f) => {
    const user = await open(viewAt(3));
    FORMS[f].mock
      .mockRejectedValueOnce(new TypeError('Failed to fetch'))
      .mockRejectedValueOnce(new ApiError(409, 'pool.fixed_amount_idempotency_in_progress', 'x'))
      .mockRejectedValueOnce(new ApiError(500, 'internal.error', 'x'));
    await fill(user, f);
    await save(user, f);
    expect(await inForm(f).findByText(WORDS.noConnection)).toBeInTheDocument();
    await reload(viewAt(4)); // the save had landed
    await empty(user, f);
    await fill(user, f);
    await save(user, f);
    expect(await inForm(f).findByText(WORDS.saving)).toBeInTheDocument();
    await save(user, f); // answered with a server fault this time
    await waitFor(() => expect(inForm(f).queryByText(WORDS.saving)).toBeNull());
    FORMS[f].mock.mockResolvedValue(answer(f, 4));
    await save(user, f);
    expect(versionsSent(f)).toEqual([3, 3, 3, 3]);
    expect(new Set(calls(f).map((c) => c[2])).size).toBe(1);
  });

  it('⭐⭐ emergency: a retry answered with the step-up prompt is still the same attempt when it is sent again after the code', async () => {
    const user = await open(viewAt(3));
    mocks.applyFixedAmountEmergency
      .mockRejectedValueOnce(new TypeError('Failed to fetch'))
      .mockRejectedValueOnce(new ApiError(403, 'auth.step_up_required', 'Step-up required'))
      .mockResolvedValueOnce(answer('emergency', 4));
    await fill(user, 'emergency');
    await save(user, 'emergency');
    expect(await inForm('emergency').findByText(WORDS.noConnection)).toBeInTheDocument();
    await reload(viewAt(4)); // the save had landed, and the five minutes of the first step-up have passed
    await empty(user, 'emergency');
    await fill(user, 'emergency');
    await save(user, 'emergency');
    expect(await screen.findByText(/requires step-up verification/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Send verification code/i }));
    await user.type(await screen.findByLabelText(/Enter code/i), '123456');
    await user.click(screen.getByRole('button', { name: /Verify & apply/i }));
    await waitFor(() => expect(calls('emergency')).toHaveLength(3));
    expect(versionsSent('emergency')).toEqual([3, 3, 3]);
    expect(calls('emergency')[2]).toEqual(calls('emergency')[0]);
  });

  // The mark comes off with a version conflict: the same values entered again are then a NEW attempt on the newest version.
  it.each(EACH)('⭐ %s: after a CONFLICT, the same values from an emptied form go out with the newest version and a new key', async (f) => {
    const user = await open(viewAt(3));
    FORMS[f].mock.mockRejectedValueOnce(new TypeError('Failed to fetch')).mockRejectedValueOnce(new ApiError(409, CONFLICT, 'x'));
    await fill(user, f);
    await save(user, f);
    expect(await inForm(f).findByText(WORDS.noConnection)).toBeInTheDocument();
    // The first try had NOT landed, and version 4 is somebody's change: the unchanged retry is refused, and the schedule is read again.
    mocks.getFixedAmountView.mockResolvedValue(viewAt(4));
    await save(user, f);
    expect(await inForm(f).findByText(WORDS.conflict)).toBeInTheDocument();
    await within(screen.getByRole('region', { name: 'Schedule history' })).findByText('v4');

    FORMS[f].mock.mockResolvedValue(answer(f, 5));
    await empty(user, f);
    await fill(user, f);
    await save(user, f);
    expect(versionsSent(f)).toEqual([3, 3, 4]);
    expect(calls(f)[2]![1]).toEqual({ ...calls(f)[0]![1], expected_version: 4 });
    expect(calls(f)[2]![2]).not.toBe(calls(f)[0]![2]);
  });

  it.each(EACH)('%s: once the outcome is known again (a conflict), an emptied form follows the newest version', async (f) => {
    const user = await open(viewAt(3));
    FORMS[f].mock.mockRejectedValueOnce(new TypeError('Failed to fetch'));
    await fill(user, f);
    await save(user, f);
    expect(await inForm(f).findByText(WORDS.noConnection)).toBeInTheDocument();
    // A different amount this time: a new body, refused because version 4 is there. The conflict reads the schedule again.
    FORMS[f].mock.mockRejectedValueOnce(new ApiError(409, CONFLICT, 'x'));
    mocks.getFixedAmountView.mockResolvedValue(viewAt(4));
    await user.type(amountOf(f), '0');
    await save(user, f);
    expect(await inForm(f).findByText(WORDS.conflict)).toBeInTheDocument();
    await within(screen.getByRole('region', { name: 'Schedule history' })).findByText('v4');

    FORMS[f].mock.mockResolvedValue(answer(f, 5));
    await empty(user, f);
    await fill(user, f);
    await save(user, f);
    expect(versionsSent(f)).toEqual([3, 3, 4]);
  });

  it.each(EACH)('⛔ %s: "changed while editing" is not said while the save itself is running', async (f) => {
    const user = await open(viewAt(3));
    FORMS[f].mock.mockReturnValue(new Promise(() => {}));
    await fill(user, f);
    await save(user, f);
    await reload(viewAt(4));
    expect(screen.queryByText(WORDS.changed)).toBeNull();
  });

  // The form is reset when the answer comes: what was typed meanwhile would be wiped without a word.
  it.each(EACH)('%s: every field is closed while the save is in progress, and open and empty after it', async (f) => {
    const user = await open(viewAt(3));
    let finish: (value: unknown) => void = () => undefined;
    FORMS[f].mock.mockReturnValue(
      new Promise((resolve) => {
        finish = resolve;
      }),
    );
    await fill(user, f);
    await save(user, f);
    await waitFor(() => expect(amountOf(f)).toBeDisabled());
    expect(dateOf(f)).toBeDisabled();
    if (f === 'emergency') {
      expect(inForm(f).getByLabelText(/Documented reason/)).toBeDisabled();
      expect(screen.getByLabelText('Alice Trustee')).toBeDisabled();
      expect(screen.getByLabelText('Bharat Trustee')).toBeDisabled();
    }
    await act(async () => {
      finish(answer(f, 4));
    });
    await waitFor(() => expect(amountOf(f)).not.toBeDisabled());
    expect(amountOf(f)).toHaveValue('');
    expect(dateOf(f)).not.toBeDisabled();
  });

  // The verification sends the save itself when it succeeds. With "Apply" open during it, two saves could be in flight and the first
  // one's answer was never handled; with the fields open, the save went out with values that were no longer on screen.
  it('emergency: the form is closed while the step-up code is being verified — fields, "Apply" and "Verify"', async () => {
    const user = await open(viewAt(3));
    mocks.applyFixedAmountEmergency.mockRejectedValueOnce(new ApiError(403, 'auth.step_up_required', 'Step-up required'));
    let verified: (value: unknown) => void = () => undefined;
    mocks.verifyStepUp.mockReturnValue(
      new Promise((resolve) => {
        verified = resolve;
      }),
    );
    await fill(user, 'emergency');
    await save(user, 'emergency');
    await user.click(await screen.findByRole('button', { name: /Send verification code/i }));
    await user.type(await screen.findByLabelText(/Enter code/i), '123456');
    const verify = screen.getByRole('button', { name: /Verify & apply/i });
    await user.click(verify);
    await waitFor(() => expect(verify).toBeDisabled());
    expect(inForm('emergency').getByRole('button', { name: FORMS.emergency.button })).toBeDisabled();
    expect(amountOf('emergency')).toBeDisabled();
    expect(inForm('emergency').getByLabelText(/Documented reason/)).toBeDisabled();
    expect(screen.getByLabelText('Alice Trustee')).toBeDisabled();
    expect(amountOf('standard')).not.toBeDisabled(); // the other form is not held up

    mocks.applyFixedAmountEmergency.mockResolvedValue(answer('emergency', 4));
    await act(async () => {
      verified({ verified: true });
    });
    await waitFor(() => expect(calls('emergency')).toHaveLength(2));
    expect(calls('emergency')[1]).toEqual(calls('emergency')[0]);
    await waitFor(() => expect(amountOf('emergency')).not.toBeDisabled());
  });

  // The S6 shape, for the trustee list: the ticks are sent with the form, so they must stay visible and changeable.
  it('a failed RELOAD of the trustee list keeps the list and the ticks on the page, with the error above them', async () => {
    const user = await open(viewAt(3));
    await user.click(screen.getByLabelText('Alice Trustee'));
    mocks.getFixedAmountEligibleAttestors.mockRejectedValue(new TypeError('Failed to fetch'));
    const before = mocks.getFixedAmountEligibleAttestors.mock.calls.length;
    await act(async () => {
      focusManager.setFocused(false);
      focusManager.setFocused(true);
    });
    await waitFor(() => expect(mocks.getFixedAmountEligibleAttestors.mock.calls.length).toBeGreaterThan(before));
    expect(await screen.findByText(/Could not load the eligible attestors/i)).toBeInTheDocument();
    expect(screen.getByLabelText('Alice Trustee')).toBeChecked();
    await user.click(screen.getByLabelText('Bharat Trustee'));
    expect(screen.getByLabelText('Bharat Trustee')).toBeChecked();
  });

  // Checklist family 13 (d). A status element added to the page with its text already in it is not reliably spoken.
  it.each(EACH)('%s: the status element is on the page BEFORE it has anything to say, and the message arrives inside it', async (f) => {
    const user = await open(viewAt(3));
    const region = screen.getByRole('region', { name: FORMS[f].region });
    const waiting = [...region.querySelectorAll('[role="status"]')].filter((el) => el.textContent === '');
    expect(waiting).toHaveLength(1);
    await fill(user, f);
    await reload(viewAt(4));
    expect(inForm(f).getByText(WORDS.changed).parentElement).toBe(waiting[0]);
  });

  it('⛔ a failed first LOAD hides the forms and never says we do not know whether a change was saved', async () => {
    mocks.getFixedAmountView.mockRejectedValue(new ApiError(503, 'http.503', 'Service Unavailable'));
    renderWithClient(<FixedAmountPage pariwarId={PARIWAR} />);
    expect(await screen.findByText('http.503: Service Unavailable')).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Standard change' })).toBeNull();
    expect(screen.queryByText(WORDS.noConnection)).toBeNull();
    expect(screen.queryByText('Loading schedule…')).toBeNull();
  });
});

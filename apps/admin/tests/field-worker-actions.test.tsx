// Story 13.1c (Task 5.3; AC10; AD8) — the acts on an opened worker, on the Find page against a mocked client:
//   · the state selector lists workers awaiting approval, active, suspended and ended (the list route's `state`);
//   · each act appears only in a state it is legal in (waiting: Move, End; active: Move, Suspend, End; suspended: Move, Reactivate,
//     End; ended: none);
//   · End's confirm shows the finality line and the SIX reasons by label (Story 13.6 adds "Conduct", "Fraud confirmed"); "Died" relabels the date "Date of death" (another reason
//     restores "Last day") and EMPTIES it, so Confirm waits for a date the officer types (`-456` item 1); "Stopped working" alone
//     shows the `-454` Q4 A line;
//   · a reason is required before Confirm enables; ONE Idempotency-Key per submission attempt (a retry after a 5xx reuses it, a new
//     attempt mints a new one);
//   · success refreshes the list and updates the panel from the 200 with NO second identity read; a 403 shows the act's own no-access
//     line; a 409 authorization_stale shows AD8's "moved by someone else" line, refreshes the list and WITHDRAWS the acts (review CR23);
//   · review round 1 (CR22-CR29): the act never pauses offline; re-pressing the open act changes nothing; focus and announcements
//     (checklist family 13); Move's exact-text field when the districts read is truncated; "Show code" only for an active worker;
//   · the Approvals page's one-argument child still renders through the widened `children`.

import { QueryClientProvider, focusManager, onlineManager } from '@tanstack/react-query';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@tanstack/react-router', () => ({
  Link: (p: { children: ReactNode; to: string; 'data-testid'?: string }) => (
    <a href={p.to} data-testid={p['data-testid']}>
      {p.children}
    </a>
  ),
  Outlet: () => null,
  useNavigate: () => vi.fn(),
  useParams: () => ({}),
  useRouter: () => ({ invalidate: vi.fn() }),
}));

const listFieldWorkers = vi.fn();
const getFieldWorkerIdentity = vi.fn();
const getFieldWorkerDistricts = vi.fn();
const moveFieldWorker = vi.fn();
const suspendFieldWorker = vi.fn();
const reactivateFieldWorker = vi.fn();
const terminateFieldWorker = vi.fn();
const getFieldWorkerLog = vi.fn();
const readFieldWorkerCode = vi.fn();
// Story 13.6 — the worker's patterns panel (beside the appeals) and its review.
const listFieldWorkerSignalsOf = vi.fn();
const reviewFieldWorkerSignal = vi.fn();
vi.mock('../src/api/client.js', async (importOriginal) => {
  const actual = await importOriginal<Record<string, unknown>>();
  return {
    ...actual,
    listFieldWorkers: (p: string, o: unknown) => listFieldWorkers(p, o),
    getFieldWorkerIdentity: (p: string, id: string) => getFieldWorkerIdentity(p, id),
    getFieldWorkerDistricts: (p: string) => getFieldWorkerDistricts(p),
    moveFieldWorker: (...a: unknown[]) => moveFieldWorker(...a),
    suspendFieldWorker: (...a: unknown[]) => suspendFieldWorker(...a),
    reactivateFieldWorker: (...a: unknown[]) => reactivateFieldWorker(...a),
    terminateFieldWorker: (...a: unknown[]) => terminateFieldWorker(...a),
    getFieldWorkerLog: (...a: unknown[]) => getFieldWorkerLog(...a),
    readFieldWorkerCode: (...a: unknown[]) => readFieldWorkerCode(...a),
    listFieldWorkerSignalsOf: (...a: unknown[]) => listFieldWorkerSignalsOf(...a),
    reviewFieldWorkerSignal: (...a: unknown[]) => reviewFieldWorkerSignal(...a),
  };
});

const { FindWorkerPage, ApprovalsPage } = await import('../src/modules/field-workers/index.js');
const { resolveEn: t } = await import('../src/modules/field-workers/i18n-en.js');
const { ApiError } = await import('../src/api/client.js');
const { createQueryClient } = await import('../src/api/hooks.js');

const P = '11111111-1111-4111-8111-111111111111';
const W = '00000000-0000-4000-8000-000000000001';
/** The worker's `state_event_version` as the panel showed it (G24). The End act sends it as `expected_state_event_version` (R2A-2). */
const SHOWN_VERSION = 7;
type State = 'pending_kyc' | 'active' | 'suspended' | 'terminated';
/** The district the worker is in NOW (a move behind the panel changes it). */
let where = 'Patna';
const row = (state: State = 'active') => ({
  field_worker_id: W,
  name: 'Ramesh Kumar',
  district: where,
  current_state: state,
  kyc_status: state === 'pending_kyc' ? 'pending' : 'completed',
  registered_by_display: 'Asha Verma',
  created_at: '2026-11-04T05:00:00.000Z',
  code_sms_status: null,
  state_event_version: SHOWN_VERSION,
});
const identity = (state: State = 'active') => ({ ...row(state), mobile: '+919876500010', approved_by_display: state === 'pending_kyc' ? null : 'Meera Rao' });
const result = (o: Partial<{ district: string; current_state: State; state_reason_code: string | null; ended_on: string | null }> = {}) => ({
  field_worker_id: W,
  district: 'Patna',
  current_state: 'active' as State,
  state_reason_code: null,
  ended_on: null,
  ...o,
});

let state: State = 'active';
beforeEach(() => {
  for (const fn of [listFieldWorkers, getFieldWorkerIdentity, getFieldWorkerDistricts, moveFieldWorker, suspendFieldWorker, reactivateFieldWorker, terminateFieldWorker, getFieldWorkerLog, readFieldWorkerCode, listFieldWorkerSignalsOf, reviewFieldWorkerSignal]) fn.mockReset();
  listFieldWorkerSignalsOf.mockResolvedValue({ items: [], next_cursor: null, opens_member_lines: false });
  state = 'active';
  where = 'Patna';
  getFieldWorkerDistricts.mockResolvedValue({ districts: ['Gaya', 'Nalanda', 'Patna'], districts_truncated: false });
  // The list FILTERS by status and district as the route does: a worker whose status or district changed leaves the list on screen
  // (review R2-1, RP-5 - a mock that ignored the filter let PR3 reopen a suspended worker from the Active list, which the real page cannot).
  listFieldWorkers.mockImplementation(async (_p: string, o?: { state?: State; district?: string }) => ({
    items: (o?.state === undefined || o.state === state) && (o?.district === undefined || o.district === where) ? [row(state)] : [],
    next_cursor: null,
  }));
  getFieldWorkerIdentity.mockImplementation(async () => identity(state));
});

async function chooseDistrict(name: string): Promise<void> {
  await screen.findByRole('option', { name });
  const select = screen.getByTestId('fw-find-district') as HTMLSelectElement;
  fireEvent.change(select, { target: { value: [...select.options].find((o) => o.textContent === name)!.value } });
}

/** The Find page, Patna chosen, the list in `s`, the worker's panel open and loaded. */
async function openWorker(s: State = 'active') {
  state = s;
  const qc = createQueryClient();
  render(
    <QueryClientProvider client={qc}>
      <FindWorkerPage pariwarId={P} />
    </QueryClientProvider>,
  );
  await chooseDistrict('Patna');
  if (s !== 'active') fireEvent.change(screen.getByTestId('fw-find-state'), { target: { value: s } });
  fireEvent.click(await screen.findByTestId('fw-find-check'));
  await screen.findByTestId('fw-actions');
  return qc;
}

const actButtons = (): string[] => within(screen.getByTestId('fw-actions')).queryAllByRole('button').map((b) => b.getAttribute('data-testid') ?? '');
const choose = (testId: string, value: string): void => {
  fireEvent.change(screen.getByTestId(testId), { target: { value } });
};
const confirm = (): HTMLButtonElement => screen.getByTestId('fw-act-confirm') as HTMLButtonElement;

describe('the state selector (AD8)', () => {
  it('lists the four states by label, default Active; choosing one reads the list in THAT state', async () => {
    const qc = createQueryClient();
    render(
      <QueryClientProvider client={qc}>
        <FindWorkerPage pariwarId={P} />
      </QueryClientProvider>,
    );
    const select = screen.getByTestId('fw-find-state') as HTMLSelectElement;
    // The words as `-456` item 3 leaves them (the waiting state reads as it does everywhere else: "Awaiting approval") - ⛔ read back
    // through the same keys (that would compare a string with itself).
    expect([...select.options].map((o) => o.textContent)).toEqual(['Awaiting approval', 'Active', 'Suspended', 'Ended']);
    expect(t('fw.find.state.pending_kyc')).toBe(t('fw.state.pending_kyc')); // one word for one state
    expect(select.value).toBe('active');
    await chooseDistrict('Patna');
    await screen.findByText('Ramesh Kumar');
    for (const s of ['pending_kyc', 'suspended', 'terminated'] as const) {
      fireEvent.change(select, { target: { value: s } });
      await waitFor(() => expect(listFieldWorkers).toHaveBeenLastCalledWith(P, { state: s, district: 'Patna' }));
    }
  });
});

describe('the acts by state (AD8)', () => {
  it.each([
    ['pending_kyc', ['fw-act-move', 'fw-act-end']],
    ['active', ['fw-act-move', 'fw-act-suspend', 'fw-act-end']],
    ['suspended', ['fw-act-move', 'fw-act-reactivate', 'fw-act-end']],
    // Story 13.1f (AD6) — an ended worker offers "Undo ending" (the server decides who may).
    ['terminated', ['fw-act-undo']],
  ] as const)('a %s worker shows exactly %j', async (s, expected) => {
    await openWorker(s);
    expect(actButtons()).toEqual(expected);
  });
});

describe('End’s confirm (AD8; -454 Q4 A, Q5 A)', () => {
  it('shows the finality line and the SIX reasons by label; "Died" relabels the date, another reason restores it; only "Stopped working" shows the try-to-reach line; Confirm waits for a reason', async () => {
    await openWorker('active');
    fireEvent.click(screen.getByTestId('fw-act-end'));
    // AD8's sentence VERBATIM (row 13-1f rewords it when the undo exists - that story changes this literal on purpose).
    expect(screen.getByTestId('fw-act-end-final').textContent).toBe('Their code stops crediting new teachers. If this ending is a mistake, a Pariwar Admin can undo it; a worker who disagrees can appeal.');
    const reasons = [...(screen.getByTestId('fw-act-reason') as HTMLSelectElement).options].map((o) => o.textContent);
    expect(reasons).toEqual([t('fw.actions.reason.choose'), 'Left', 'Stopped working', 'Registered by mistake', 'Died', 'Conduct', 'Fraud confirmed']);
    expect(confirm().disabled).toBe(true);
    expect(screen.getByLabelText('Last day')).toBeTruthy();
    choose('fw-act-reason', 'died');
    expect(screen.getByLabelText('Date of death')).toBeTruthy(); // `-455` clause 1's label, verbatim
    expect(screen.queryByLabelText(t('fw.actions.end.lastDay'))).toBeNull();
    expect(screen.queryByTestId('fw-act-end-inactive-hint')).toBeNull();
    choose('fw-act-reason', 'left_voluntarily');
    expect(screen.getByLabelText(t('fw.actions.end.lastDay'))).toBeTruthy();
    for (const r of ['left_voluntarily', 'registered_in_error', 'died', 'conduct', 'fraud_confirmed']) {
      choose('fw-act-reason', r);
      expect(screen.queryByTestId('fw-act-end-inactive-hint'), r).toBeNull();
    }
    // Story 13.6 — the two new reasons keep the "Last day" label (only "Died" relabels it).
    choose('fw-act-reason', 'fraud_confirmed');
    expect(screen.getByLabelText(t('fw.actions.end.lastDay'))).toBeTruthy();
    choose('fw-act-reason', 'inactive');
    expect(screen.getByTestId('fw-act-end-inactive-hint').textContent).toBe('End a worker for this only after you have tried to reach them.');
    expect(confirm().disabled).toBe(false);
    // The date defaults to today in India on this browser's clock (the server judges the bounds); the control refuses only a day before
    // the registration (the identity's `created_at`, 2026-11-04T05:00Z = the IST day 2026-11-04) and a year the contract cannot read.
    const date = screen.getByTestId('fw-act-ended-on') as HTMLInputElement;
    expect(date.value).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(date.min).toBe('2026-11-04');
    expect(date.max).toBe('9999-12-31');
  });

  // Story 13.6 review D1 A — Conduct / Fraud confirmed bar the person in every Pariwar until the Panel decides (`-631`): the officer is told
  // BEFORE confirming, in the Panel's own words, in the select's accessible description. Only for those two reasons.
  it('"Conduct" and "Fraud confirmed" show ONE fixed sentence (in the select’s description); no other reason does', async () => {
    await openWorker('active');
    fireEvent.click(screen.getByTestId('fw-act-end'));
    const sentence = 'Ending someone for this reason means no Pariwar of the Trust can take them on again as a field worker unless the Trustee Panel decides it.';
    expect(t('fw.actions.end.barred')).toBe(sentence); // the real `t()`, ⛔ a transcribed stub
    const select = screen.getByTestId('fw-act-reason');
    // Nothing before a reason is chosen, and for none of the neutral reasons or "Died".
    for (const r of ['', 'left_voluntarily', 'inactive', 'registered_in_error', 'died']) {
      choose('fw-act-reason', r);
      expect(screen.queryByTestId('fw-act-end-barred'), `reason "${r}"`).toBeNull();
      expect(select.getAttribute('aria-describedby')!.split(' ')).toHaveLength(1);
    }
    for (const r of ['conduct', 'fraud_confirmed']) {
      choose('fw-act-reason', r);
      const line = screen.getByTestId('fw-act-end-barred');
      expect(line.textContent, r).toBe(sentence);
      // In the accessible tree: the select is described by it, and it sits in the live region.
      expect(select.getAttribute('aria-describedby')!.split(' ')).toContain(line.id);
      expect(screen.getByTestId('fw-act-hint').contains(line)).toBe(true);
      // ⛔ A Pariwar, a district or a date in the sentence; the ending's own finality line stays as it was.
      expect(line.textContent).not.toMatch(/Patna|\d{4}|Ramesh/);
      expect(screen.getByTestId('fw-act-end-final').textContent).toBe(t('fw.actions.end.final'));
    }
    choose('fw-act-reason', 'left_voluntarily');
    expect(screen.queryByTestId('fw-act-end-barred')).toBeNull();
  });

  // `-456` item 1 (BigDev's answer to review CR-Q1): a death date is a fact the officer supplies, never today by default.
  it('"Died" EMPTIES the date and Confirm waits for one the officer types; leaving "Died" puts today back, another reason keeps a typed date', async () => {
    await openWorker('active');
    fireEvent.click(screen.getByTestId('fw-act-end'));
    const date = (): HTMLInputElement => screen.getByTestId('fw-act-ended-on') as HTMLInputElement;
    const today = date().value;
    expect(today).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    choose('fw-act-reason', 'left_voluntarily');
    fireEvent.change(date(), { target: { value: '2026-11-05' } });
    choose('fw-act-reason', 'inactive');
    expect(date().value).toBe('2026-11-05'); // between the other reasons nothing is reset
    choose('fw-act-reason', 'died');
    expect(date().value).toBe('');
    expect(confirm().disabled).toBe(true);
    fireEvent.change(date(), { target: { value: '2026-11-05' } });
    expect(confirm().disabled).toBe(false);
    choose('fw-act-reason', 'registered_in_error');
    expect(date().value).toBe(today); // a typed date of death is not carried over as a "last day"
    expect(confirm().disabled).toBe(false);
    choose('fw-act-reason', 'died');
    expect(date().value).toBe(''); // entering "Died" again empties the date, however it got there
    expect(confirm().disabled).toBe(true);
  });

  it('a death is sent with the date the officer typed; with the date empty nothing is sent, by click or by submit', async () => {
    await openWorker('active');
    terminateFieldWorker.mockResolvedValue(result({ current_state: 'terminated', state_reason_code: 'died', ended_on: '2026-11-05' }));
    fireEvent.click(screen.getByTestId('fw-act-end'));
    choose('fw-act-reason', 'died');
    fireEvent.click(confirm());
    fireEvent.submit(screen.getByTestId('fw-act-end-form'));
    await act(async () => {});
    expect(terminateFieldWorker).not.toHaveBeenCalled();
    fireEvent.change(screen.getByTestId('fw-act-ended-on'), { target: { value: '2026-11-05' } });
    fireEvent.click(confirm());
    await waitFor(() => expect(terminateFieldWorker).toHaveBeenCalledTimes(1));
    expect(terminateFieldWorker).toHaveBeenCalledWith(P, W, { reason_code: 'died', ended_on: '2026-11-05', expected_state_event_version: SHOWN_VERSION }, expect.any(String));
  });
});

// Story 13.6 (AC3; I1) — recording what was found about a pattern does NOTHING to the worker's acts: the same buttons, End's reason select
// starts EMPTY (⛔ a pre-selected reason), and ⛔ an act is called.
describe('AC3 — after a review on the worker’s page, Suspend and End are unchanged', () => {
  it('reviews "The concern is confirmed", then: the same acts; End opens with NO reason chosen; ⛔ suspend / terminate called', async () => {
    const open = {
      signal_id: '00000000-0000-4000-8000-0000000000a1',
      field_worker_id: W,
      field_worker_name: 'Ramesh Kumar',
      field_worker_state: 'active',
      district: 'Patna',
      kind: 'many_signups',
      window_from: '2026-12-23T04:30:00.000Z',
      window_to: '2026-12-24T04:30:00.000Z',
      observed: 25,
      checked: null,
      threshold: { count: 20, percent: null },
      opened_at: '2026-12-24T04:41:00.000Z',
      status: 'open',
      review: null,
    };
    listFieldWorkerSignalsOf.mockResolvedValue({ items: [open], next_cursor: null, opens_member_lines: false });
    reviewFieldWorkerSignal.mockResolvedValue({ signal_id: open.signal_id, status: 'reviewed', outcome: 'concern_confirmed', reviewed_at: '2026-12-24T06:00:00.000Z' });
    await openWorker('active');
    const before = actButtons();
    fireEvent.click(await screen.findByTestId('fw-signal-review-open'));
    fireEvent.click(screen.getByTestId('fw-signal-outcome-concern_confirmed'));
    fireEvent.change(screen.getByTestId('fw-signal-note'), { target: { value: 'Checked with the school.' } });
    fireEvent.click(screen.getByTestId('fw-signal-review-save'));
    await waitFor(() => expect(screen.getByTestId('fw-worker-signals-outcome').textContent).toBe('Saved. The concern is confirmed.'));
    expect(actButtons()).toEqual(before);
    fireEvent.click(screen.getByTestId('fw-act-end'));
    expect((screen.getByTestId('fw-act-reason') as HTMLSelectElement).value).toBe('');
    expect(confirm().disabled).toBe(true);
    expect(suspendFieldWorker).not.toHaveBeenCalled();
    expect(terminateFieldWorker).not.toHaveBeenCalled();
  });
});

// Story 13.6 (AC12; the Panel's `2026-12-24-630` Q5 (c) D) — the officer who suspends a worker is reminded to tell them, for EVERY
// suspension reason; a Move is ⛔ reminded. ⛔ New copy (the existing "Tell the worker."), ⛔ a record that the worker was told.
describe('AC12 — "Tell the worker." after Suspend', () => {
  it.each(['under_review', 'at_worker_request'])('suspend %s ⇒ the done line, then "Tell the worker."', async (reason) => {
    await openWorker('active');
    suspendFieldWorker.mockResolvedValue(result({ current_state: 'suspended', state_reason_code: reason }));
    fireEvent.click(screen.getByTestId('fw-act-suspend'));
    choose('fw-act-reason', reason);
    fireEvent.click(confirm());
    await waitFor(() => expect(screen.getByTestId('fw-actions-status').textContent).toBe('Ramesh Kumar is suspended. Tell the worker.'));
  });

  it('a Move is ⛔ reminded', async () => {
    await openWorker('active');
    moveFieldWorker.mockResolvedValue(result({ district: 'Gaya' }));
    fireEvent.click(screen.getByTestId('fw-act-move'));
    await screen.findByTestId('fw-act-to-district');
    choose('fw-act-reason', 'reassigned');
    choose('fw-act-to-district', 'Gaya');
    fireEvent.click(confirm());
    await waitFor(() => expect(screen.getByTestId('fw-actions-status').textContent).toBe(t('fw.actions.done.move', { name: 'Ramesh Kumar', district: 'Gaya' })));
    expect(screen.getByTestId('fw-actions-status').textContent).not.toContain(t('fw.actions.tell'));
  });
});

describe('submitting an act', () => {
  it('suspend: Confirm sends the reason; success updates the panel from the 200 with NO second identity read, refreshes the list, and says so', async () => {
    await openWorker('active');
    expect(getFieldWorkerIdentity).toHaveBeenCalledTimes(1);
    const listCalls = listFieldWorkers.mock.calls.length;
    suspendFieldWorker.mockResolvedValue(result({ current_state: 'suspended', state_reason_code: 'under_review' }));
    fireEvent.click(screen.getByTestId('fw-act-suspend'));
    expect(confirm().disabled).toBe(true);
    choose('fw-act-reason', 'under_review');
    fireEvent.click(confirm());
    await waitFor(() => expect(screen.getByTestId('fw-actions-status').textContent).toBe(`${t('fw.actions.done.suspend', { name: 'Ramesh Kumar' })} ${t('fw.actions.tell')}`));
    expect(suspendFieldWorker).toHaveBeenCalledWith(P, W, { reason_code: 'under_review' }, expect.any(String));
    // The panel now shows the 200's state, and offers the suspended worker's acts — from the SAME identity read.
    await waitFor(() => expect(actButtons()).toEqual(['fw-act-move', 'fw-act-reactivate', 'fw-act-end']));
    expect(within(screen.getByTestId('fw-detail')).getByText(t('fw.state.suspended'))).toBeTruthy();
    expect(getFieldWorkerIdentity).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(listFieldWorkers.mock.calls.length).toBeGreaterThan(listCalls));
  });

  it('move: the district select excludes the current district; the body carries from_district = the panel’s district', async () => {
    await openWorker('active');
    moveFieldWorker.mockResolvedValue(result({ district: 'Gaya' }));
    fireEvent.click(screen.getByTestId('fw-act-move'));
    const select = (await screen.findByTestId('fw-act-to-district')) as HTMLSelectElement;
    expect([...select.options].map((o) => o.value)).toEqual(['', 'Gaya', 'Nalanda']);
    choose('fw-act-reason', 'reassigned');
    expect(confirm().disabled).toBe(true); // no district yet
    choose('fw-act-to-district', 'Gaya');
    fireEvent.click(confirm());
    await waitFor(() => expect(screen.getByTestId('fw-actions-status').textContent).toBe(t('fw.actions.done.move', { name: 'Ramesh Kumar', district: 'Gaya' })));
    expect(moveFieldWorker).toHaveBeenCalledWith(P, W, { from_district: 'Patna', to_district: 'Gaya', reason_code: 'reassigned' }, expect.any(String));
  });

  it('ONE key per submission attempt: a retry after a 5xx reuses it; after a success a new attempt mints a new one', async () => {
    await openWorker('suspended');
    reactivateFieldWorker.mockRejectedValueOnce(new ApiError(503, 'something.down', 'down')).mockResolvedValueOnce(result()).mockResolvedValueOnce(result());
    fireEvent.click(screen.getByTestId('fw-act-reactivate'));
    fireEvent.click(confirm());
    await screen.findByTestId('fw-act-error');
    expect(confirm().textContent).toBe(t('fw.retry'));
    fireEvent.click(confirm());
    await waitFor(() => expect(reactivateFieldWorker).toHaveBeenCalledTimes(2));
    const [first, retry] = reactivateFieldWorker.mock.calls.map((c) => c[2]);
    expect(retry).toBe(first);
    // The 200 made the panel's worker active; a NEW attempt (End, opened afresh) mints a new key.
    await waitFor(() => expect(screen.queryByTestId('fw-act-reactivate-form')).toBeNull());
    terminateFieldWorker.mockResolvedValue(result({ current_state: 'terminated', state_reason_code: 'left_voluntarily', ended_on: '2026-11-07' }));
    fireEvent.click(screen.getByTestId('fw-act-end'));
    choose('fw-act-reason', 'left_voluntarily');
    fireEvent.click(confirm());
    await waitFor(() => expect(terminateFieldWorker).toHaveBeenCalledTimes(1));
    expect(terminateFieldWorker.mock.calls[0]![3]).not.toBe(first);
  });

  it('a non-retryable failure ends the attempt: the next Confirm mints a NEW key', async () => {
    await openWorker('active');
    suspendFieldWorker.mockRejectedValueOnce(new ApiError(422, 'field_worker.reason_invalid', 'no')).mockResolvedValueOnce(result({ current_state: 'suspended' }));
    fireEvent.click(screen.getByTestId('fw-act-suspend'));
    choose('fw-act-reason', 'under_review');
    fireEvent.click(confirm());
    await screen.findByTestId('fw-act-error');
    fireEvent.click(confirm());
    await waitFor(() => expect(suspendFieldWorker).toHaveBeenCalledTimes(2));
    expect(suspendFieldWorker.mock.calls[1]![3]).not.toBe(suspendFieldWorker.mock.calls[0]![3]);
  });

  it.each([
    ['move', 'fw.actions.noAccess.move'],
    ['suspend', 'fw.actions.noAccess.suspend'],
    ['reactivate', 'fw.actions.noAccess.reactivate'],
    ['end', 'fw.actions.noAccess.end'],
  ] as const)('a 403 on %s shows that act’s own no-access line', async (act, key) => {
    await openWorker(act === 'reactivate' ? 'suspended' : 'active');
    const forbidden = new ApiError(403, 'authz.forbidden', 'no');
    moveFieldWorker.mockRejectedValue(forbidden);
    suspendFieldWorker.mockRejectedValue(forbidden);
    reactivateFieldWorker.mockRejectedValue(forbidden);
    terminateFieldWorker.mockRejectedValue(forbidden);
    fireEvent.click(screen.getByTestId(`fw-act-${act}`));
    if (act !== 'reactivate') choose('fw-act-reason', act === 'move' ? 'reassigned' : act === 'suspend' ? 'under_review' : 'inactive');
    if (act === 'move') {
      await screen.findByTestId('fw-act-to-district');
      choose('fw-act-to-district', 'Gaya');
    }
    fireEvent.click(confirm());
    expect((await screen.findByTestId('fw-act-error')).textContent).toBe(t(key));
  });

  it('a 409 authorization_stale says AD8’s line VERBATIM, refreshes the list, and WITHDRAWS the acts and the form (a retry would resend the same doomed body) with the way out', async () => {
    await openWorker('active');
    const listCalls = listFieldWorkers.mock.calls.length;
    suspendFieldWorker.mockRejectedValueOnce(new ApiError(409, 'field_worker.authorization_stale', 'moved'));
    fireEvent.click(screen.getByTestId('fw-act-suspend'));
    choose('fw-act-reason', 'under_review');
    fireEvent.click(confirm());
    expect((await screen.findByTestId('fw-actions-stale-text')).textContent).toBe('This worker was moved by someone else while you were working. Reload to see their district.');
    expect(screen.getByTestId('fw-actions-stale').textContent).toContain(t('fw.actions.reopen'));
    expect(t('fw.actions.reopen')).toBe('Close this panel and find the worker again to see their current details. They may now be listed under another status, or moved to a district you cannot open.'); // `-457` item 1
    expect(screen.getByTestId('fw-actions-stale').getAttribute('role')).toBe('alert');
    expect(actButtons()).toEqual([]);
    expect(screen.queryByTestId('fw-act-suspend-form')).toBeNull();
    await waitFor(() => expect(listFieldWorkers.mock.calls.length).toBeGreaterThan(listCalls));
    expect(suspendFieldWorker).toHaveBeenCalledTimes(1); // nothing left to press: the doomed body is not resent
    expect(getFieldWorkerIdentity).toHaveBeenCalledTimes(1); // and no second (audited) identity read behind the officer's back
  });

  it('a 409 illegal_transition says the status HAS CHANGED since the officer opened the worker - ⛔ "by someone else" (it may be their own earlier try whose answer was lost) - and withdraws the acts', async () => {
    await openWorker('active');
    suspendFieldWorker.mockRejectedValueOnce(new ApiError(409, 'field_worker.illegal_transition', 'no'));
    fireEvent.click(screen.getByTestId('fw-act-suspend'));
    choose('fw-act-reason', 'under_review');
    fireEvent.click(confirm());
    expect((await screen.findByTestId('fw-actions-stale-text')).textContent).toBe('This worker’s status has changed since you opened them.');
    expect(screen.getByTestId('fw-actions-stale').textContent).not.toMatch(/someone else/);
    expect(actButtons()).toEqual([]);
  });

  it('R2A-2: an End from a panel that is out of date (409 state_changed - the worker was ended and restored, or changed, since) says the status HAS CHANGED, withdraws the acts and re-reads the worker; the version it sent was the one the panel showed', async () => {
    await openWorker('active');
    terminateFieldWorker.mockRejectedValueOnce(new ApiError(409, 'field_worker.state_changed', 'no'));
    fireEvent.click(screen.getByTestId('fw-act-end'));
    choose('fw-act-reason', 'left_voluntarily');
    fireEvent.click(confirm());
    expect((await screen.findByTestId('fw-actions-stale-text')).textContent).toBe(t('fw.actions.stateChanged'));
    expect(terminateFieldWorker.mock.calls[0]![2]).toMatchObject({ expected_state_event_version: SHOWN_VERSION });
    expect(actButtons()).toEqual([]);
    expect(terminateFieldWorker).toHaveBeenCalledTimes(1); // nothing left to press: the doomed body is not resent
    // Code review round 2, chunk D (R2D-19): the title says "re-reads the worker" and the body asserted no re-read, so removing the hook's
    // `state_changed` branch left every test green. The identity IS read a second time (the hook invalidates it for `state_changed`, as for
    // `ending_changed`) - the contrast is the `illegal_transition` leg above, which correctly stays at ONE read.
    await waitFor(() => expect(getFieldWorkerIdentity).toHaveBeenCalledTimes(2));
  });

  it('review CR22: offline, the act is SENT and fails as a retryable network error - never PAUSED to run on reconnect; the retry reuses the attempt’s key', async () => {
    await openWorker('active');
    onlineManager.setOnline(false);
    try {
      suspendFieldWorker.mockRejectedValueOnce(new TypeError('Failed to fetch')).mockResolvedValueOnce(result({ current_state: 'suspended' }));
      fireEvent.click(screen.getByTestId('fw-act-suspend'));
      choose('fw-act-reason', 'under_review');
      fireEvent.click(confirm());
      expect((await screen.findByTestId('fw-act-error')).textContent).toBe(t('fw.unknownError', { code: 'network' }));
      expect(suspendFieldWorker).toHaveBeenCalledTimes(1); // sent, not parked
      expect(confirm().textContent).toBe(t('fw.retry'));
      expect((screen.getByTestId('fw-act-cancel') as HTMLButtonElement).disabled).toBe(false); // the form is not locked
      fireEvent.click(confirm());
      await waitFor(() => expect(suspendFieldWorker).toHaveBeenCalledTimes(2));
      expect(suspendFieldWorker.mock.calls[1]![3]).toBe(suspendFieldWorker.mock.calls[0]![3]);
    } finally {
      onlineManager.setOnline(true);
    }
  });

  it('review CR29 / PR8: re-pressing the OPEN act’s button changes nothing - the form, the chosen reason, the error and the attempt’s key survive - and takes the officer to the form', async () => {
    await openWorker('active');
    suspendFieldWorker.mockRejectedValueOnce(new ApiError(503, 'something.down', 'down')).mockResolvedValueOnce(result({ current_state: 'suspended' }));
    fireEvent.click(screen.getByTestId('fw-act-suspend'));
    choose('fw-act-reason', 'under_review');
    fireEvent.click(confirm());
    await screen.findByTestId('fw-act-error');
    screen.getByTestId('fw-act-suspend').focus();
    fireEvent.click(screen.getByTestId('fw-act-suspend')); // already open
    expect(document.activeElement).toBe(screen.getByTestId('fw-act-reason')); // the press goes to the form it opened
    expect((screen.getByTestId('fw-act-reason') as HTMLSelectElement).value).toBe('under_review');
    expect(screen.getByTestId('fw-act-error')).toBeTruthy();
    fireEvent.click(confirm());
    await waitFor(() => expect(suspendFieldWorker).toHaveBeenCalledTimes(2));
    expect(suspendFieldWorker.mock.calls[1]![3]).toBe(suspendFieldWorker.mock.calls[0]![3]);
  });

  it('review CR29: editing a field clears the error that described the old value', async () => {
    await openWorker('active');
    terminateFieldWorker.mockRejectedValueOnce(new ApiError(422, 'field_worker.ended_on_invalid', 'no'));
    fireEvent.click(screen.getByTestId('fw-act-end'));
    choose('fw-act-reason', 'left_voluntarily');
    fireEvent.click(confirm());
    expect((await screen.findByTestId('fw-act-error')).textContent).toBe(t('fw.err.endedOnInvalid'));
    fireEvent.change(screen.getByTestId('fw-act-ended-on'), { target: { value: '2026-11-05' } });
    expect(screen.queryByTestId('fw-act-error')).toBeNull();
  });

  it('review CR28: the Pariwar has more districts than can be listed - Move offers an exact-text field, and the typed district is sent byte for byte', async () => {
    getFieldWorkerDistricts.mockResolvedValue({ districts: ['Gaya', 'Nalanda', 'Patna'], districts_truncated: true });
    await openWorker('active');
    moveFieldWorker.mockResolvedValue(result({ district: 'Zzz Far  District' }));
    fireEvent.click(screen.getByTestId('fw-act-move'));
    expect((await screen.findByTestId('fw-act-to-district-truncated')).textContent).toBe(t('fw.district.truncated'));
    choose('fw-act-reason', 'reassigned');
    expect(confirm().disabled).toBe(true); // no district yet
    fireEvent.change(screen.getByTestId('fw-act-to-district-typed'), { target: { value: 'Zzz Far  District' } });
    fireEvent.click(confirm());
    await waitFor(() => expect(moveFieldWorker).toHaveBeenCalledTimes(1));
    expect(moveFieldWorker).toHaveBeenCalledWith(P, W, { from_district: 'Patna', to_district: 'Zzz Far  District', reason_code: 'reassigned' }, expect.any(String));
  });
});

describe('patch-review round (PR1-PR11)', () => {
  it('PR1: editing a field clears the error that described the VALUE - ⛔ a "no access" line, which is not about any value', async () => {
    await openWorker('active');
    suspendFieldWorker.mockRejectedValue(new ApiError(403, 'authz.forbidden', 'no'));
    fireEvent.click(screen.getByTestId('fw-act-suspend'));
    choose('fw-act-reason', 'under_review');
    fireEvent.click(confirm());
    expect((await screen.findByTestId('fw-act-error')).textContent).toBe(t('fw.actions.noAccess.suspend'));
    choose('fw-act-reason', 'at_worker_request');
    expect(screen.getByTestId('fw-act-error').textContent).toBe(t('fw.actions.noAccess.suspend'));
  });

  it('PR3: the way out the stale line names WORKS - Close, then FIND the worker again under their new status: a fresh identity read shows the true state, its acts and no stale lock', async () => {
    await openWorker('active');
    state = 'suspended'; // someone else suspended the worker meanwhile - so the 409's refresh of the lists drops them from Active
    suspendFieldWorker.mockRejectedValueOnce(new ApiError(409, 'field_worker.illegal_transition', 'no'));
    fireEvent.click(screen.getByTestId('fw-act-suspend'));
    choose('fw-act-reason', 'under_review');
    fireEvent.click(confirm());
    await screen.findByTestId('fw-actions-stale');
    // PR11: the stale copy's "Show code" is withdrawn with the acts (it was offered because the copy said "active").
    expect(screen.queryByTestId('fw-code-show')).toBeNull();
    fireEvent.click(screen.getByTestId('fw-detail-close'));
    await waitFor(() => expect(screen.queryByTestId('fw-detail')).toBeNull());
    // R2-1: the Active list no longer holds them - "open the worker again" from here is impossible, which is why the line says where to look.
    await waitFor(() => expect(screen.queryByTestId('fw-find-check')).toBeNull());
    fireEvent.change(screen.getByTestId('fw-find-state'), { target: { value: 'suspended' } });
    fireEvent.click(await screen.findByTestId('fw-find-check'));
    await screen.findByTestId('fw-actions');
    expect(getFieldWorkerIdentity).toHaveBeenCalledTimes(2);
    expect(actButtons()).toEqual(['fw-act-move', 'fw-act-reactivate', 'fw-act-end']);
    expect(screen.queryByTestId('fw-actions-stale')).toBeNull();
  });

  it('PR9: a blank typed district is no district - Confirm stays disabled', async () => {
    getFieldWorkerDistricts.mockResolvedValue({ districts: ['Gaya', 'Nalanda', 'Patna'], districts_truncated: true });
    await openWorker('active');
    fireEvent.click(screen.getByTestId('fw-act-move'));
    choose('fw-act-reason', 'reassigned');
    fireEvent.change(await screen.findByTestId('fw-act-to-district-typed'), { target: { value: '   ' } });
    expect(confirm().disabled).toBe(true);
    fireEvent.change(screen.getByTestId('fw-act-to-district-typed'), { target: { value: 'Gaya' } });
    expect(confirm().disabled).toBe(false);
  });

  it('PR9: no other listed district but a truncated list - the exact-text field alone is offered (⛔ "no other district")', async () => {
    getFieldWorkerDistricts.mockResolvedValue({ districts: ['Patna'], districts_truncated: true });
    await openWorker('active');
    fireEvent.click(screen.getByTestId('fw-act-move'));
    expect(await screen.findByTestId('fw-act-to-district-typed')).toBeTruthy();
    expect(screen.queryByTestId('fw-act-to-district')).toBeNull();
    expect(screen.queryByText(t('fw.actions.move.noOther'))).toBeNull();
  });

  it('PR9: a failed REFETCH of the districts (the window refocuses) keeps the Move controls and the chosen district - the error replaces them only when there is nothing to show', async () => {
    await openWorker('active');
    fireEvent.click(screen.getByTestId('fw-act-move'));
    await screen.findByTestId('fw-act-to-district');
    choose('fw-act-reason', 'reassigned');
    choose('fw-act-to-district', 'Gaya');
    getFieldWorkerDistricts.mockRejectedValue(new ApiError(500, 'something.down', 'down'));
    const calls = getFieldWorkerDistricts.mock.calls.length;
    act(() => {
      focusManager.setFocused(false);
      focusManager.setFocused(true);
    });
    await waitFor(() => expect(getFieldWorkerDistricts.mock.calls.length).toBeGreaterThan(calls));
    await new Promise((r) => setTimeout(r, 20)); // let the failed refetch settle
    expect((screen.getByTestId('fw-act-to-district') as HTMLSelectElement).value).toBe('Gaya');
    expect(confirm().disabled).toBe(false);
  });
});

describe('focus and announcements (checklist family 13; review CR25)', () => {
  it('Cancel returns focus to the act that opened the form; a success rests it on the panel’s heading and says so', async () => {
    await openWorker('active');
    fireEvent.click(screen.getByTestId('fw-act-suspend'));
    expect(document.activeElement).toBe(screen.getByTestId('fw-act-reason'));
    fireEvent.click(screen.getByTestId('fw-act-cancel'));
    expect(document.activeElement).toBe(screen.getByTestId('fw-act-suspend'));
    suspendFieldWorker.mockResolvedValue(result({ current_state: 'suspended', state_reason_code: 'under_review' }));
    fireEvent.click(screen.getByTestId('fw-act-suspend'));
    choose('fw-act-reason', 'under_review');
    fireEvent.click(confirm());
    await waitFor(() => expect(screen.queryByTestId('fw-act-suspend-form')).toBeNull());
    expect(document.activeElement).toBe(within(screen.getByTestId('fw-actions')).getByRole('heading', { name: t('fw.actions.title') }));
    expect(screen.getByTestId('fw-actions-status').textContent).toBe(`${t('fw.actions.done.suspend', { name: 'Ramesh Kumar' })} ${t('fw.actions.tell')}`);
  });

  it('while the act is saving, Confirm keeps focus (aria-disabled, ⛔ disabled) and "Saving…" is said in the status region', async () => {
    await openWorker('active');
    let release: (v: ReturnType<typeof result>) => void = () => undefined;
    suspendFieldWorker.mockImplementation(() => new Promise((resolve) => { release = resolve; }));
    fireEvent.click(screen.getByTestId('fw-act-suspend'));
    choose('fw-act-reason', 'under_review');
    confirm().focus();
    fireEvent.click(confirm());
    await waitFor(() => expect(screen.getByTestId('fw-actions-status').textContent).toContain(t('fw.actions.saving')));
    expect(confirm().disabled).toBe(false);
    expect(confirm().getAttribute('aria-disabled')).toBe('true');
    expect(document.activeElement).toBe(confirm());
    fireEvent.click(confirm()); // a second press while busy sends nothing
    expect(suspendFieldWorker).toHaveBeenCalledTimes(1);
    release(result({ current_state: 'suspended' }));
    await waitFor(() => expect(screen.queryByTestId('fw-act-suspend-form')).toBeNull());
  });

  it('the End confirm is a NAMED form; its finality line DESCRIBES the reason select; the "Stopped working" line arrives INTO a status region that was already mounted', async () => {
    await openWorker('active');
    fireEvent.click(screen.getByTestId('fw-act-end'));
    expect(screen.getByRole('form', { name: 'End' })).toBeTruthy();
    const describedBy = screen.getByTestId('fw-act-reason').getAttribute('aria-describedby')!;
    expect(document.getElementById(describedBy)!.textContent).toBe('Their code stops crediting new teachers. If this ending is a mistake, a Pariwar Admin can undo it; a worker who disagrees can appeal.');
    const region = screen.getByTestId('fw-act-hint');
    expect(region.getAttribute('role')).toBe('status');
    expect(region.textContent).toBe('');
    choose('fw-act-reason', 'inactive');
    expect(screen.getByTestId('fw-act-hint')).toBe(region); // the same node: the line came INTO a live region, so it is heard
    expect(region.textContent).toBe('End a worker for this only after you have tried to reach them.');
  });

  it('Reactivate has no field: focus lands on Confirm, which the intro describes', async () => {
    await openWorker('suspended');
    fireEvent.click(screen.getByTestId('fw-act-reactivate'));
    expect(document.activeElement).toBe(confirm());
    expect(document.getElementById(confirm().getAttribute('aria-describedby')!)!.textContent).toBe(t('fw.actions.reactivate.intro'));
  });

  it('the Suspend intro states NO credit rule (`-454` Q6 C holds a signup for a worker suspended under review); it only says the code cannot be given out', async () => {
    await openWorker('active');
    fireEvent.click(screen.getByTestId('fw-act-suspend'));
    const intro = document.getElementById(screen.getByTestId('fw-act-reason').getAttribute('aria-describedby')!)!.textContent!;
    expect(intro).toBe('While suspended, the worker’s code cannot be given out.');
    expect(intro).not.toMatch(/credit/i);
  });
});

describe('"Show code" is offered only for an ACTIVE worker (review CR26)', () => {
  it.each(['pending_kyc', 'suspended', 'terminated'] as const)('a %s worker: no "Show code" - it could only answer 409', async (s) => {
    await openWorker(s);
    expect(screen.queryByTestId('fw-code-show')).toBeNull();
  });

  it('an active worker has it; a Suspend (the 200 updates the panel) takes it away', async () => {
    await openWorker('active');
    expect(screen.getByTestId('fw-code-show')).toBeTruthy();
    suspendFieldWorker.mockResolvedValue(result({ current_state: 'suspended', state_reason_code: 'under_review' }));
    fireEvent.click(screen.getByTestId('fw-act-suspend'));
    choose('fw-act-reason', 'under_review');
    fireEvent.click(confirm());
    await waitFor(() => expect(screen.queryByTestId('fw-code-show')).toBeNull());
  });
});

describe('code review round 2 (R2-2, R2-5, R2-8)', () => {
  it('R2-2: while an act saves, its fields are HELD - an edit is ignored (aria-disabled), so what was sent is what the form shows', async () => {
    await openWorker('active');
    let release: (v: ReturnType<typeof result>) => void = () => undefined;
    terminateFieldWorker.mockImplementation(() => new Promise((resolve) => { release = resolve; }));
    fireEvent.click(screen.getByTestId('fw-act-end'));
    choose('fw-act-reason', 'died');
    choose('fw-act-ended-on', '2026-11-05');
    fireEvent.click(confirm());
    await waitFor(() => expect(screen.getByTestId('fw-actions-status').textContent).toContain(t('fw.actions.saving')));
    for (const id of ['fw-act-reason', 'fw-act-ended-on']) expect(screen.getByTestId(id).getAttribute('aria-disabled'), id).toBe('true');
    choose('fw-act-ended-on', '2026-11-06');
    choose('fw-act-reason', 'left_voluntarily');
    expect((screen.getByTestId('fw-act-ended-on') as HTMLInputElement).value).toBe('2026-11-05');
    expect((screen.getByTestId('fw-act-reason') as HTMLSelectElement).value).toBe('died');
    expect(terminateFieldWorker).toHaveBeenCalledWith(P, W, { reason_code: 'died', ended_on: '2026-11-05', expected_state_event_version: SHOWN_VERSION }, expect.any(String));
    release(result({ current_state: 'terminated', state_reason_code: 'died', ended_on: '2026-11-05' }));
    await waitFor(() => expect(screen.getByTestId('fw-actions-status').textContent).toBe(`${t('fw.actions.done.end', { name: 'Ramesh Kumar' })} ${t('fw.actions.tell.end')}`));
  });

  it('R2-2: Move’s district is held too while the move saves', async () => {
    await openWorker('active');
    let release: (v: ReturnType<typeof result>) => void = () => undefined;
    moveFieldWorker.mockImplementation(() => new Promise((resolve) => { release = resolve; }));
    fireEvent.click(screen.getByTestId('fw-act-move'));
    choose('fw-act-reason', 'reassigned');
    await screen.findByTestId('fw-act-to-district');
    choose('fw-act-to-district', 'Gaya');
    fireEvent.click(confirm());
    await waitFor(() => expect(screen.getByTestId('fw-act-to-district').getAttribute('aria-disabled')).toBe('true'));
    choose('fw-act-to-district', 'Nalanda');
    expect((screen.getByTestId('fw-act-to-district') as HTMLSelectElement).value).toBe('Gaya');
    release(result({ district: 'Gaya' }));
    await waitFor(() => expect(screen.queryByTestId('fw-act-move-form')).toBeNull());
  });

  it('R2-5: "Show code" answering 409 code_not_available (suspended behind the panel) withdraws the acts with the status-changed and reopen lines, POLITELY; the code’s own line stays', async () => {
    await openWorker('active');
    readFieldWorkerCode.mockRejectedValue(new ApiError(409, 'field_worker.code_not_available', 'no', { current_state: 'suspended' }));
    expect(actButtons()).toEqual(['fw-act-move', 'fw-act-suspend', 'fw-act-end']);
    fireEvent.click(screen.getByTestId('fw-code-show'));
    expect((await screen.findByTestId('fw-code-refused')).textContent).toBe(t('fw.code.suspended'));
    expect((await screen.findByTestId('fw-actions-stale-text')).textContent).toBe(t('fw.actions.stateChanged'));
    expect(screen.getByTestId('fw-actions-stale').textContent).toContain(t('fw.actions.reopen'));
    expect(actButtons()).toEqual([]);
    expect(screen.getByTestId('fw-code-refused')).toBeTruthy(); // ⛔ withdrawn with the acts: it is what says the status
    // RP-3: the code's refusal is the alert; the withdrawal that follows is polite, so it does not cut the specific line off.
    expect(screen.getByTestId('fw-code-refused').getAttribute('role')).toBe('alert');
    expect(screen.getByTestId('fw-actions-stale').getAttribute('role')).toBe('status');
    expect(suspendFieldWorker).not.toHaveBeenCalled();
  });

  it('RP-2: "Show code" answering 409 authorization_stale (moved behind the panel) withdraws the acts with AD8’s moved line', async () => {
    await openWorker('active');
    readFieldWorkerCode.mockRejectedValue(new ApiError(409, 'field_worker.authorization_stale', 'moved'));
    fireEvent.click(screen.getByTestId('fw-code-show'));
    expect((await screen.findByTestId('fw-actions-stale-text')).textContent).toBe(t('fw.actions.moved'));
    expect(actButtons()).toEqual([]);
  });

  it('RP-1: the code read’s 409 caused by the panel’s OWN act (still saving) does not withdraw the acts: the 200 updates the panel', async () => {
    await openWorker('active');
    let release: (v: ReturnType<typeof result>) => void = () => undefined;
    suspendFieldWorker.mockImplementation(() => new Promise((resolve) => { release = resolve; }));
    readFieldWorkerCode.mockRejectedValue(new ApiError(409, 'field_worker.code_not_available', 'no', { current_state: 'suspended' }));
    fireEvent.click(screen.getByTestId('fw-act-suspend'));
    choose('fw-act-reason', 'under_review');
    fireEvent.click(confirm());
    await waitFor(() => expect(screen.getByTestId('fw-actions-status').textContent).toContain(t('fw.actions.saving')));
    fireEvent.click(screen.getByTestId('fw-code-show')); // the suspend committed first; its 200 has not arrived yet
    await screen.findByTestId('fw-code-refused');
    expect(screen.queryByTestId('fw-actions-stale')).toBeNull();
    release(result({ current_state: 'suspended', state_reason_code: 'under_review' }));
    await waitFor(() => expect(screen.getByTestId('fw-actions-status').textContent).toBe(`${t('fw.actions.done.suspend', { name: 'Ramesh Kumar' })} ${t('fw.actions.tell')}`));
    await waitFor(() => expect(actButtons()).toEqual(['fw-act-move', 'fw-act-reactivate', 'fw-act-end']));
    expect(screen.queryByTestId('fw-actions-stale')).toBeNull();
  });

  it('RP-1: a withdrawal while a form is open moves focus to the panel’s heading - ⛔ the body - and clears the form’s error line', async () => {
    await openWorker('active');
    let reject: (e: unknown) => void = () => undefined;
    readFieldWorkerCode.mockImplementation(() => new Promise((_r, rej) => { reject = rej; }));
    fireEvent.click(screen.getByTestId('fw-code-show'));
    suspendFieldWorker.mockRejectedValueOnce(new ApiError(422, 'request.validation', 'bad'));
    fireEvent.click(screen.getByTestId('fw-act-suspend'));
    choose('fw-act-reason', 'under_review');
    fireEvent.click(confirm());
    await screen.findByTestId('fw-act-error');
    screen.getByTestId('fw-act-reason').focus();
    reject(new ApiError(409, 'field_worker.code_not_available', 'no', { current_state: 'suspended' }));
    await screen.findByTestId('fw-actions-stale');
    expect(screen.queryByTestId('fw-act-suspend-form')).toBeNull();
    expect(screen.queryByTestId('fw-act-error')).toBeNull();
    expect(document.activeElement).toBe(screen.getByRole('heading', { name: t('fw.actions.title') }));
  });

  it('RP-5: a worker moved behind the panel is found again under the NEW district (a Pariwar Admin can choose it)', async () => {
    await openWorker('active');
    where = 'Gaya'; // a Pariwar Admin moved them meanwhile
    suspendFieldWorker.mockRejectedValueOnce(new ApiError(409, 'field_worker.authorization_stale', 'moved'));
    fireEvent.click(screen.getByTestId('fw-act-suspend'));
    choose('fw-act-reason', 'under_review');
    fireEvent.click(confirm());
    await screen.findByTestId('fw-actions-stale');
    fireEvent.click(screen.getByTestId('fw-detail-close'));
    await waitFor(() => expect(screen.queryByTestId('fw-find-check')).toBeNull()); // Patna's list no longer holds them
    await chooseDistrict('Gaya');
    fireEvent.click(await screen.findByTestId('fw-find-check'));
    await screen.findByTestId('fw-actions');
    expect(within(screen.getByTestId('fw-detail')).getByText('Gaya')).toBeTruthy();
    expect(actButtons()).toEqual(['fw-act-move', 'fw-act-suspend', 'fw-act-end']);
  });

  it('R2-8: Reactivate’s success line (Suspend’s, Move’s and End’s are rendered by other legs), and a move to the district the worker is already in, render through the real copy', async () => {
    await openWorker('suspended');
    reactivateFieldWorker.mockResolvedValue(result({ current_state: 'active' }));
    fireEvent.click(screen.getByTestId('fw-act-reactivate'));
    fireEvent.click(confirm());
    await waitFor(() => expect(screen.getByTestId('fw-actions-status').textContent).toBe(t('fw.actions.done.reactivate', { name: 'Ramesh Kumar' })));
    expect(t('fw.actions.done.reactivate', { name: 'X' })).not.toBe(t('fw.actions.done.suspend', { name: 'X' }));
    // Story 13.6 (AC12) — Reactivate is ⛔ reminded (the Panel named suspension only).
    expect(screen.getByTestId('fw-actions-status').textContent).not.toContain(t('fw.actions.tell'));
    moveFieldWorker.mockRejectedValue(new ApiError(409, 'field_worker.district_unchanged', 'same'));
    fireEvent.click(screen.getByTestId('fw-act-move'));
    choose('fw-act-reason', 'reassigned');
    await screen.findByTestId('fw-act-to-district');
    choose('fw-act-to-district', 'Gaya');
    fireEvent.click(confirm());
    expect((await screen.findByTestId('fw-act-error')).textContent).toBe(t('fw.err.districtUnchanged'));
  });

  it.each([
    ['pending_kyc', 'No workers awaiting approval in this district.'],
    ['suspended', 'No suspended workers in this district.'],
    ['terminated', 'No ended workers in this district.'],
  ] as const)('R2-8 / R2-7: an empty %s list says its own line (the key is BUILT from the status)', async (s, line) => {
    listFieldWorkers.mockImplementation(async () => ({ items: [], next_cursor: null }));
    render(
      <QueryClientProvider client={createQueryClient()}>
        <FindWorkerPage pariwarId={P} />
      </QueryClientProvider>,
    );
    await chooseDistrict('Patna');
    fireEvent.change(screen.getByTestId('fw-find-state'), { target: { value: s } });
    await waitFor(() => expect(screen.getByTestId('fw-find-list-empty').textContent).toBe(line));
    expect(line).toBe(t(`fw.find.empty.${s}`));
  });
});

describe('the Approvals page through the widened `children` (AD8)', () => {
  it('its one-argument child still renders the approve button once the identity has loaded', async () => {
    state = 'pending_kyc';
    const qc = createQueryClient();
    render(
      <QueryClientProvider client={qc}>
        <ApprovalsPage pariwarId={P} />
      </QueryClientProvider>,
    );
    fireEvent.click(await screen.findByTestId('fw-approvals-review'));
    expect(await screen.findByTestId('fw-approvals-approve')).toBeTruthy();
    expect(screen.queryByTestId('fw-actions')).toBeNull(); // the acts are the finder's
  });
});

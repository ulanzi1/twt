// Story 13.3e (AC10; Task 5.2) — Find a worker's "Give a new mobile number" after an appeal allowed on a member's number. jsdom + RTL (jsdom
// evidence is said to be jsdom — no browser pass here). Rendered through `WorkerAppeals` (the panel Find mounts), the client mocked at its
// module boundary: the form calls `giveFieldWorkerNewNumber` DIRECTLY (⛔ `useMutation` — TR10, source-pinned below).

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { FIELD_WORKER_UNDO_CAUSES } from '@twt/contracts';
import { QueryClientProvider, QueryObserver } from '@tanstack/react-query';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@tanstack/react-router', () => ({
  useNavigate: () => vi.fn(),
  useRouter: () => ({ navigate: vi.fn() }),
}));

const getFieldWorkerEndingAppealsOf = vi.fn();
const giveFieldWorkerNewNumber = vi.fn();
vi.mock('../src/api/client.js', async (importOriginal) => {
  const actual = await importOriginal<Record<string, unknown>>();
  return {
    ...actual,
    getFieldWorkerEndingAppealsOf: (...a: unknown[]) => getFieldWorkerEndingAppealsOf(...a),
    giveFieldWorkerNewNumber: (...a: unknown[]) => giveFieldWorkerNewNumber(...a),
  };
});

const { WorkerAppeals } = await import('../src/modules/field-workers/WorkerAppeals.js');
const { UNDO_CAUSE_SUFFIX_KEY } = await import('../src/modules/field-workers/WorkerHistory.js');
const { resolveEn: t, FIELD_WORKER_EN_KEYS } = await import('../src/modules/field-workers/i18n-en.js');
const { ApiError } = await import('../src/api/client.js');
const hooks = await import('../src/api/hooks.js');

const P = '11111111-1111-4111-8111-111111111111';
const W = '00000000-0000-4000-8000-000000000001';
const A1 = '00000000-0000-4000-8000-0000000000a1';
const NAME = 'Ramesh Kumar';

const appeal = (o: Record<string, unknown> = {}) => ({
  appeal_id: A1,
  field_worker_id: W,
  ending_event_version: 4,
  state: 'allowed',
  heard_by: 'pariwar_admin',
  received_on: '2026-11-05',
  received_via: 'phone',
  decided_on: '2026-11-06',
  lodged_by: { user_id: A1, display_name: 'Meera' },
  created_at: '2026-11-05T05:00:00.000Z',
  awaits_new_number: true,
  ...o,
});
const ended = (v = 4) => ({ current_state: 'terminated' as const, district: 'Patna', state_event_version: v, created_at: '2026-11-01T05:00:00.000Z' });
const result = (state: 'active' | 'suspended' | 'pending_kyc' = 'active') => ({
  field_worker_id: W,
  district: 'Patna',
  current_state: state,
  state_reason_code: state === 'suspended' ? 'under_review' : null,
  ended_on: null,
  state_event_version: 5,
});

beforeEach(() => {
  getFieldWorkerEndingAppealsOf.mockReset();
  giveFieldWorkerNewNumber.mockReset();
  getFieldWorkerEndingAppealsOf.mockResolvedValue({ items: [appeal()] });
});
afterEach(() => cleanup());

function renderPanel(worker = ended()) {
  const qc = hooks.createQueryClient();
  const spy = vi.spyOn(qc, 'invalidateQueries');
  const view = render(
    <QueryClientProvider client={qc}>
      <WorkerAppeals pariwarId={P} fieldWorkerId={W} worker={worker as never} name={NAME} />
    </QueryClientProvider>,
  );
  const rerender = (w: ReturnType<typeof ended> | Record<string, unknown>) =>
    view.rerender(
      <QueryClientProvider client={qc}>
        <WorkerAppeals pariwarId={P} fieldWorkerId={W} worker={w as never} name={NAME} />
      </QueryClientProvider>,
    );
  return { qc, spy, rerender };
}
const invalidated = (spy: { mock: { calls: unknown[][] } }) => spy.mock.calls.map((c) => JSON.stringify((c[0] as { queryKey: unknown }).queryKey));
const open = async () => {
  fireEvent.click(await screen.findByTestId('fw-appeal-new-number'));
  return screen.getByTestId('fw-new-number-form');
};
const type = (first: string, second: string) => {
  fireEvent.change(screen.getByTestId('fw-new-number-mobile'), { target: { value: first } });
  fireEvent.change(screen.getByTestId('fw-new-number-mobile-again'), { target: { value: second } });
};
const save = () => fireEvent.click(screen.getByTestId('fw-new-number-save'));

describe('Story 13.3e — the row and the form (AC10)', () => {
  it('an allowed appeal waiting for a number shows the line and the button; the form says whose number and why; an ordinary allowed appeal shows neither', async () => {
    getFieldWorkerEndingAppealsOf.mockResolvedValue({ items: [appeal(), appeal({ appeal_id: '00000000-0000-4000-8000-0000000000a2', awaits_new_number: false, ending_event_version: 2 })] });
    renderPanel();
    const rows = await screen.findAllByTestId('fw-worker-appeal');
    expect(within(rows[0]!).getByTestId('fw-appeal-awaits-number')).toHaveTextContent(t('fw.appeals.awaitsNewNumber'));
    expect(within(rows[0]!).getByTestId('fw-appeal-new-number')).toHaveTextContent(t('fw.newNumber.open'));
    expect(within(rows[1]!).queryByTestId('fw-appeal-awaits-number')).toBeNull();
    expect(within(rows[1]!).queryByTestId('fw-appeal-new-number')).toBeNull();
    await open();
    expect(screen.getByTestId('fw-new-number-intro')).toHaveTextContent(t('fw.newNumber.intro', { name: NAME }));
    expect(screen.getByLabelText(t('fw.newNumber.mobile'))).toHaveAttribute('inputMode', 'tel');
    expect(screen.getByLabelText(t('fw.newNumber.mobileAgain'))).toHaveAttribute('autoComplete', 'off');
    expect(screen.getByTestId('fw-new-number-save')).toHaveTextContent(t('fw.newNumber.save'));
  });

  it('I7: "Record an appeal" is hidden while an allowed appeal on THIS ending waits (one appeal per ending counts it)', async () => {
    const { rerender } = renderPanel();
    await screen.findByTestId('fw-appeal-new-number');
    expect(screen.queryByTestId('fw-worker-appeals-record')).toBeNull();
    // CONTROL (AC8's admin leg): the worker restored and ended AGAIN is on a NEW ending (version 6) that no appeal covers — the button is there.
    rerender(ended(6));
    expect(await screen.findByTestId('fw-worker-appeals-record')).toBeInTheDocument();
  });

  it('QE8: empty, or the two numbers different, sends NOTHING and says so on the right field; spaces are ignored in the match', async () => {
    renderPanel();
    await open();
    save();
    expect(screen.getByTestId('fw-new-number-error')).toHaveTextContent(t('fw.register.mobileRequired'));
    expect(screen.getByTestId('fw-new-number-mobile')).toHaveAttribute('aria-invalid', 'true');
    type('9876543210', '9876543211');
    save();
    expect(screen.getByTestId('fw-new-number-error')).toHaveTextContent(t('fw.newNumber.mismatch'));
    expect(screen.getByTestId('fw-new-number-mobile-again')).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByTestId('fw-new-number-mobile-again')).toHaveAttribute('aria-describedby', screen.getByTestId('fw-new-number-error').id);
    expect(giveFieldWorkerNewNumber).not.toHaveBeenCalled();
    giveFieldWorkerNewNumber.mockResolvedValue(result());
    type('98765 43210', '9876543210');
    save();
    await waitFor(() => expect(giveFieldWorkerNewNumber).toHaveBeenCalledTimes(1));
    expect(giveFieldWorkerNewNumber.mock.calls[0]!.slice(0, 3)).toEqual([P, W, { mobile: '98765 43210', expected_ending_version: 4 }]);
  });

  it('each number refusal is said on the FIRST field: invalid, a member’s (the RATIFIED line, unchanged), another live worker’s', async () => {
    renderPanel();
    await open();
    for (const [code, status, line] of [
      ['field_worker.mobile_invalid', 422, t('fw.err.mobileInvalid')],
      ['field_worker.number_belongs_to_member', 409, 'This mobile number belongs to a member. Please register the field worker with a different mobile number.'],
      ['field_worker.mobile_already_registered', 409, t('fw.err.mobileTaken')],
    ] as const) {
      giveFieldWorkerNewNumber.mockRejectedValueOnce(new ApiError(status, code, 'x'));
      type('9876543210', '9876543210');
      save();
      const err = await screen.findByTestId('fw-new-number-error');
      expect(err, code).toHaveTextContent(line);
      expect(screen.getByTestId('fw-new-number-mobile'), code).toHaveAttribute('aria-invalid', 'true');
      fireEvent.change(screen.getByTestId('fw-new-number-mobile'), { target: { value: '9' } }); // an edit clears it
      expect(screen.queryByTestId('fw-new-number-error')).toBeNull();
    }
  });

  it('a 403 says who may act (the server decides — no client-side role gate)', async () => {
    giveFieldWorkerNewNumber.mockRejectedValueOnce(new ApiError(403, 'auth.forbidden', 'no'));
    renderPanel();
    await open();
    type('9876543210', '9876543210');
    save();
    expect(await screen.findByTestId('fw-new-number-error')).toHaveTextContent(t('fw.actions.noAccess.new_number'));
  });

  it('a refusal about a number the officer has since CHANGED is dropped (the mobileRef guard); CONTROL: the same refusal with the number unchanged is shown', async () => {
    renderPanel();
    await open();
    // CONTROL — the field still holds the number sent: the refusal is said.
    let refuse!: (e: unknown) => void;
    giveFieldWorkerNewNumber.mockImplementationOnce(() => new Promise((_ok, no) => { refuse = no; }));
    type('9876543210', '9876543210');
    save();
    await waitFor(() => expect(giveFieldWorkerNewNumber).toHaveBeenCalledTimes(1));
    await act(async () => refuse(new ApiError(409, 'field_worker.mobile_already_registered', 'x')));
    expect(await screen.findByTestId('fw-new-number-error')).toHaveTextContent(t('fw.err.mobileTaken'));
    // The officer edits the number WHILE the next answer is in flight: the answer is about the OLD number — dropped.
    let refuse2!: (e: unknown) => void;
    giveFieldWorkerNewNumber.mockImplementationOnce(() => new Promise((_ok, no) => { refuse2 = no; }));
    type('9123456780', '9123456780');
    save();
    await waitFor(() => expect(giveFieldWorkerNewNumber).toHaveBeenCalledTimes(2));
    fireEvent.change(screen.getByTestId('fw-new-number-mobile'), { target: { value: '9000000001' } });
    await act(async () => refuse2(new ApiError(409, 'field_worker.mobile_already_registered', 'x')));
    expect(screen.queryByTestId('fw-new-number-error')).toBeNull();
    expect(screen.getByTestId('fw-new-number-mobile')).not.toHaveAttribute('aria-invalid');
  });

  it('one Idempotency-Key per attempt: a retry of the SAME number after a lost answer keeps the key; another number mints a new one', async () => {
    giveFieldWorkerNewNumber.mockRejectedValueOnce(new TypeError('Failed to fetch'));
    giveFieldWorkerNewNumber.mockRejectedValueOnce(new TypeError('Failed to fetch'));
    renderPanel();
    await open();
    type('9876543210', '9876543210');
    save();
    await screen.findByTestId('fw-new-number-error');
    save();
    await waitFor(() => expect(giveFieldWorkerNewNumber).toHaveBeenCalledTimes(2));
    const k1 = giveFieldWorkerNewNumber.mock.calls[0]![3] as string;
    expect(giveFieldWorkerNewNumber.mock.calls[1]![3]).toBe(k1);
    await screen.findByTestId('fw-new-number-error');
    giveFieldWorkerNewNumber.mockResolvedValueOnce(result());
    type('9123456780', '9123456780');
    save();
    await waitFor(() => expect(giveFieldWorkerNewNumber).toHaveBeenCalledTimes(3));
    expect(giveFieldWorkerNewNumber.mock.calls[2]![3]).not.toBe(k1);
  });

  it('a STALE refusal (ending changed / illegal transition / district stale / not awaited) re-reads the worker AND the appeals, and the panel says it AFTER the refetch removed the form', async () => {
    for (const code of ['field_worker.ending_changed', 'field_worker.illegal_transition', 'field_worker.authorization_stale', 'field_worker.new_number_not_awaited']) {
      cleanup();
      getFieldWorkerEndingAppealsOf.mockReset();
      getFieldWorkerEndingAppealsOf.mockResolvedValueOnce({ items: [appeal()] });
      getFieldWorkerEndingAppealsOf.mockResolvedValue({ items: [appeal({ awaits_new_number: false })] }); // the refetch: no longer waiting
      giveFieldWorkerNewNumber.mockRejectedValueOnce(new ApiError(409, code, 'x'));
      const { spy } = renderPanel();
      await open();
      type('9876543210', '9876543210');
      save();
      await waitFor(() => expect(screen.queryByTestId('fw-new-number-form'), code).toBeNull());
      await waitFor(() => expect(screen.queryByTestId('fw-appeal-new-number'), code).toBeNull()); // the refetch took the button too
      expect(screen.getByTestId('fw-worker-appeals-stale'), code).toHaveTextContent(t('fw.newNumber.stale'));
      const keys = invalidated(spy);
      expect(keys, code).toContain(JSON.stringify(hooks.fieldWorkerIdentityKey(P, W)));
      expect(keys, code).toContain(JSON.stringify(hooks.fieldWorkerEndingAppealsRoot(P)));
    }
  });

  it('success: the line (per restored state) + "Tell the worker." ONCE, in the panel’s status region, focused; it SURVIVES the appeals refetch AND the identity’s new version; the lists and the log are re-read', async () => {
    for (const state of ['active', 'suspended', 'pending_kyc'] as const) {
      cleanup();
      getFieldWorkerEndingAppealsOf.mockReset();
      getFieldWorkerEndingAppealsOf.mockResolvedValueOnce({ items: [appeal()] });
      getFieldWorkerEndingAppealsOf.mockResolvedValue({ items: [appeal({ awaits_new_number: false })] });
      giveFieldWorkerNewNumber.mockResolvedValueOnce(result(state));
      const { spy, rerender } = renderPanel();
      await open();
      type('9876543210', '9876543210');
      save();
      const line = `${t(state === 'active' ? 'fw.newNumber.done.active' : 'fw.newNumber.done.notActive', { name: NAME })} ${t('fw.actions.tell')}`;
      const done = await screen.findByTestId('fw-new-number-done');
      expect(done, state).toHaveTextContent(line);
      expect((done.textContent ?? '').split(t('fw.actions.tell')).length - 1).toBe(1);
      await waitFor(() => expect(document.activeElement).toBe(done));
      await waitFor(() => expect(screen.queryByTestId('fw-appeal-new-number')).toBeNull()); // the appeals refetch: no longer waiting
      rerender({ ...ended(5), current_state: state }); // the identity refetch: the restore's new version
      expect(screen.getByTestId('fw-new-number-done'), state).toHaveTextContent(line);
      const keys = invalidated(spy);
      for (const k of [hooks.fieldWorkerIdentityKey(P, W), hooks.fieldWorkerEndingAppealsRoot(P), hooks.fieldWorkerListsKey(P), hooks.fieldWorkerLogKey(P, W)]) {
        expect(keys, `${state} ${JSON.stringify(k)}`).toContain(JSON.stringify(k));
      }
    }
    expect(t('fw.newNumber.done.active', { name: NAME })).toMatch(/only the new one can/);
    expect(t('fw.newNumber.done.notActive', { name: NAME })).toMatch(/the new one will once they are active/);
  });

  it('TR10: the form calls the client directly — no `useMutation` in NewNumberForm (a mutation keeps its variables: the typed number)', () => {
    const raw = readFileSync(resolve(__dirname, '../src/modules/field-workers/NewNumberForm.tsx'), 'utf8');
    // Comments stripped first (the header NAMES the ban), then ANY mention of the hook — a call, a generic call, an alias, a namespace.
    const code = raw.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
    expect(code).not.toMatch(/useMutation/);
    expect(code).not.toMatch(/\bMutationObserver\b|\bmutationCache\b/i);
    // That the client IS called is proven by the legs above (the mock is hit with the typed number); a source match for it would pass on dead code.
  });
});

describe('Story 13.3e — the history names every undo cause (AC10)', () => {
  it('a suffix key for EACH cause of the contract: mistake none; appeal_allowed "after an appeal"; appeal_allowed_new_number its own', () => {
    expect(Object.keys(UNDO_CAUSE_SUFFIX_KEY).sort()).toEqual([...FIELD_WORKER_UNDO_CAUSES].sort());
    expect(UNDO_CAUSE_SUFFIX_KEY.mistake).toBeNull();
    expect(t(UNDO_CAUSE_SUFFIX_KEY.appeal_allowed!)).toBe('after an appeal');
    expect(t(UNDO_CAUSE_SUFFIX_KEY.appeal_allowed_new_number!)).toBe('after an allowed appeal, on a new mobile number');
  });
});

describe('Story 13.3e code review — the saving form, the success line, the live regions (chunk c patches)', () => {
  it('while the save is IN FLIGHT both fields are read-only (an edit cannot be lost, the sent number is the saved one) and a second press sends NOTHING; CONTROL: they are editable before and after', async () => {
    renderPanel();
    await open();
    type('9876543210', '9876543210');
    expect(screen.getByTestId('fw-new-number-mobile')).not.toHaveAttribute('readonly');
    let answer!: (r: unknown) => void;
    giveFieldWorkerNewNumber.mockImplementationOnce(() => new Promise((ok) => { answer = ok; }));
    save();
    await waitFor(() => expect(giveFieldWorkerNewNumber).toHaveBeenCalledTimes(1));
    expect(screen.getByTestId('fw-new-number-mobile')).toHaveAttribute('readonly');
    expect(screen.getByTestId('fw-new-number-mobile-again')).toHaveAttribute('readonly');
    save(); // the double press: the in-flight guard
    save();
    expect(giveFieldWorkerNewNumber).toHaveBeenCalledTimes(1);
    await act(async () => answer(result()));
    await screen.findByTestId('fw-new-number-done');
    // CONTROL: a refusal returns the fields to the officer.
    cleanup();
    giveFieldWorkerNewNumber.mockRejectedValueOnce(new ApiError(409, 'field_worker.mobile_already_registered', 'x'));
    renderPanel();
    await open();
    type('9876543210', '9876543210');
    save();
    await screen.findByTestId('fw-new-number-error');
    expect(screen.getByTestId('fw-new-number-mobile')).not.toHaveAttribute('readonly');
    expect(screen.getByTestId('fw-new-number-mobile-again')).not.toHaveAttribute('readonly');
  });

  it('the success line is said only while the panel shows no LATER ending: re-ending the worker in the same panel removes it (and the restored version still shows it)', async () => {
    getFieldWorkerEndingAppealsOf.mockResolvedValue({ items: [appeal()] });
    giveFieldWorkerNewNumber.mockResolvedValueOnce(result());
    const { rerender } = renderPanel();
    await open();
    type('9876543210', '9876543210');
    save();
    await screen.findByTestId('fw-new-number-done'); // the identity has NOT refetched yet: the panel still shows version 4 — the line is said
    rerender({ ...ended(5), current_state: 'active' }); // the restored version
    expect(screen.getByTestId('fw-new-number-done')).toBeInTheDocument();
    rerender(ended(6)); // ended AGAIN
    expect(screen.queryByTestId('fw-new-number-done')).toBeNull();
  });

  it('success writes the 200 into the identity cache (state, district, version) BEFORE any refetch lands, as the sibling acts do; an absent identity is left absent', async () => {
    giveFieldWorkerNewNumber.mockResolvedValueOnce(result('suspended'));
    const { qc } = renderPanel();
    const key = hooks.fieldWorkerIdentityKey(P, W);
    // The client's `gcTime` is 0: an UNOBSERVED entry is dropped at once — hold it with a disabled observer (never fetches).
    const hold = (c: typeof qc) => new QueryObserver(c, { queryKey: key, enabled: false }).subscribe(() => undefined);
    const release = hold(qc);
    qc.setQueryData(key, { current_state: 'terminated', district: 'Gaya', state_event_version: 4, extra: 'kept' });
    await open();
    type('9876543210', '9876543210');
    save();
    await screen.findByTestId('fw-new-number-done');
    expect(qc.getQueryData(key)).toEqual({ current_state: 'suspended', district: 'Patna', state_event_version: 5, extra: 'kept' });
    release();
    cleanup();
    giveFieldWorkerNewNumber.mockResolvedValueOnce(result());
    const second = renderPanel();
    const releaseSecond = hold(second.qc);
    await open();
    type('9876543210', '9876543210');
    save();
    await screen.findByTestId('fw-new-number-done');
    expect(second.qc.getQueryData(key)).toBeUndefined();
    releaseSecond();
  });

  it('the error line is a live region MOUNTED EMPTY with a keyed line: an identical repeated error is a NEW node (heard again); focus goes to the field the line is about', async () => {
    renderPanel();
    const form = await open();
    expect(document.activeElement).toBe(screen.getByTestId('fw-new-number-mobile')); // opening puts the cursor in the first field
    const region = within(form).getByRole('alert');
    expect(region).toBeEmptyDOMElement();
    save(); // empty — about the first field
    const first = screen.getByTestId('fw-new-number-error');
    expect(first).toHaveTextContent(t('fw.register.mobileRequired'));
    expect(document.activeElement).toBe(screen.getByTestId('fw-new-number-mobile'));
    save(); // the SAME line again
    const second = screen.getByTestId('fw-new-number-error');
    expect(second).toHaveTextContent(t('fw.register.mobileRequired'));
    expect(second).not.toBe(first);
    type('9876543210', '9876543211');
    save(); // a mismatch — about the second field
    expect(screen.getByTestId('fw-new-number-error')).toHaveTextContent(t('fw.newNumber.mismatch'));
    expect(document.activeElement).toBe(screen.getByTestId('fw-new-number-mobile-again'));
    // A server refusal about the number moves focus to the first field; a refusal about the screen (403) moves nothing.
    type('9876543210', '9876543210');
    screen.getByTestId('fw-new-number-mobile-again').focus();
    giveFieldWorkerNewNumber.mockRejectedValueOnce(new ApiError(422, 'field_worker.mobile_invalid', 'x'));
    save();
    await screen.findByText(t('fw.err.mobileInvalid'));
    expect(document.activeElement).toBe(screen.getByTestId('fw-new-number-mobile'));
    screen.getByTestId('fw-new-number-mobile-again').focus();
    giveFieldWorkerNewNumber.mockRejectedValueOnce(new ApiError(403, 'auth.forbidden', 'no'));
    fireEvent.change(screen.getByTestId('fw-new-number-mobile'), { target: { value: '9876543211' } });
    fireEvent.change(screen.getByTestId('fw-new-number-mobile-again'), { target: { value: '9876543211' } });
    save();
    await screen.findByText(t('fw.actions.noAccess.new_number'));
    expect(document.activeElement).toBe(screen.getByTestId('fw-new-number-mobile-again'));
  });

  it('a LATE success does not pull focus back: if the officer moved focus elsewhere while the save was out, the line is said but focus stays; CONTROL: the on-time success focuses the line (above)', async () => {
    const elsewhere = document.createElement('button');
    elsewhere.textContent = 'elsewhere';
    document.body.appendChild(elsewhere);
    try {
      renderPanel();
      await open();
      type('9876543210', '9876543210');
      let answer!: (r: unknown) => void;
      giveFieldWorkerNewNumber.mockImplementationOnce(() => new Promise((ok) => { answer = ok; }));
      save();
      await waitFor(() => expect(giveFieldWorkerNewNumber).toHaveBeenCalledTimes(1));
      elsewhere.focus();
      await act(async () => answer(result()));
      const done = await screen.findByTestId('fw-new-number-done');
      expect(done).toBeInTheDocument();
      expect(document.activeElement).toBe(elsewhere);
    } finally {
      elsewhere.remove();
    }
  });

  it('TR13: every new copy value of this story uses curly apostrophes (’), never a straight one, and never a straight double quote', () => {
    const keys = FIELD_WORKER_EN_KEYS.filter((k) => /^fw\.(newNumber\.|appeals\.(allowIntro|awaitsNewNumber|done\.allowedAwaitsNumber|already)|history\.afterAppealNewNumber|actions\.noAccess\.new_number|err\.(numberBelongsToMemberUndo|appealAlreadyDecided))/.test(k));
    expect(keys.length).toBeGreaterThanOrEqual(15); // the pin must cover the keys it names — a renamed prefix would silently pass an empty list
    for (const k of keys) {
      const v = t(k, { name: 'X', date: 'D', via: 'V', count: 1 });
      expect(v, k).not.toMatch(/['"]/);
    }
    expect(t('fw.newNumber.stale')).toContain('’');
  });
});

// Story 13.3e (AC10; Task 5.2) — Find a worker's "Give a new mobile number" after an appeal allowed on a member's number. jsdom + RTL (jsdom
// evidence is said to be jsdom — no browser pass here). Rendered through `WorkerAppeals` (the panel Find mounts), the client mocked at its
// module boundary: the form calls `giveFieldWorkerNewNumber` DIRECTLY (⛔ `useMutation` — TR10, source-pinned below).

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { FIELD_WORKER_UNDO_CAUSES } from '@twt/contracts';
import { QueryClientProvider } from '@tanstack/react-query';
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
const { resolveEn: t } = await import('../src/modules/field-workers/i18n-en.js');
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
    renderPanel();
    await screen.findByTestId('fw-appeal-new-number');
    expect(screen.queryByTestId('fw-worker-appeals-record')).toBeNull();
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
    const src = readFileSync(resolve(__dirname, '../src/modules/field-workers/NewNumberForm.tsx'), 'utf8');
    expect(src).not.toMatch(/useMutation\s*\(/);
    expect(src).toMatch(/api\.giveFieldWorkerNewNumber\(/);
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

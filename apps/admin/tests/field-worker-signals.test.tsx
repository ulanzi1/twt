// Story 13.6 (Task 5.3; AC2, AC3, AC12; I3, I5; QE10) — "Patterns to check" against a mocked client:
//   · the page opens on "All districts" and asks for no district; a district asks for exactly that one; the status filter asks again;
//   · a 403 (a District Admin on "All districts") says "Choose a district you manage to see its patterns.";
//   · each pattern shows its numbers and threshold in fixed sentences, the worker's CURRENT name / district / state, and — once looked at —
//     what was found, by whom, and the note ("removed" once scrubbed);
//   · the review form pre-selects NO outcome; a reason is offered only with "There is a reason"; the note is required and counted in CODE
//     POINTS (500 emoji pass, 501 are refused before any request); the save sends `expected_status: 'open'` with ONE key per attempt (a retry
//     of the same body keeps it); a 409 already-reviewed is said in the PAGE's region and the list is asked again;
//   · the worker panel: the help line; the members link ONLY when `opens_member_lines`; recording a finding leaves the worker's acts
//     (Suspend, End) exactly as they were — ⛔ a pre-selected reason, ⛔ a prompt (AC3);
//   · the nav: "Patterns to check (n)" when the whole-Pariwar count answers; the PLAIN link on a 403 — ⛔ hidden (QE10 A);
//   · I3 — ⛔ advice, a verdict or a sanction word in any `fw.signals.*` copy.
//   · review follow-up: the review form's and the worker panel's OWN 403 sentences; Cancel is held while saving, the outcome is said and
//     the list asked again even if the form unmounted mid-save, the TRIMMED note is sent, the body stays fixed after a retryable failure;
//     a note with no visible character is blank; "Show more" is announced, focus is never lost; the nav's 403 leg proven non-vacuous.

import { QueryClientProvider, type QueryClient } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { act } from 'react';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@tanstack/react-router', () => ({
  Link: (p: { children: ReactNode; to: string; params?: Record<string, string>; 'data-testid'?: string }) => (
    <a href={Object.entries(p.params ?? {}).reduce((u, [k, v]) => u.replace(`$${k}`, v), p.to)} data-testid={p['data-testid']}>
      {p.children}
    </a>
  ),
  Outlet: () => null,
  useNavigate: () => vi.fn(),
  useParams: () => ({}),
  useRouter: () => ({ invalidate: vi.fn() }),
}));

const listFieldWorkerSignals = vi.fn();
const countFieldWorkerSignals = vi.fn();
const listFieldWorkerSignalsOf = vi.fn();
const reviewFieldWorkerSignal = vi.fn();
const getFieldWorkerDistricts = vi.fn();
const listFieldWorkerNotices = vi.fn();
vi.mock('../src/api/client.js', async (importOriginal) => {
  const actual = await importOriginal<Record<string, unknown>>();
  return {
    ...actual,
    getSession: async () => ({ userId: '11111111-1111-4111-8111-111111111111', nationalGrants: [] }),
    listFieldWorkerSignals: (...a: unknown[]) => listFieldWorkerSignals(...a),
    countFieldWorkerSignals: (...a: unknown[]) => countFieldWorkerSignals(...a),
    listFieldWorkerSignalsOf: (...a: unknown[]) => listFieldWorkerSignalsOf(...a),
    reviewFieldWorkerSignal: (...a: unknown[]) => reviewFieldWorkerSignal(...a),
    getFieldWorkerDistricts: (...a: unknown[]) => getFieldWorkerDistricts(...a),
    listFieldWorkerNotices: (...a: unknown[]) => listFieldWorkerNotices(...a),
  };
});

const { SignalsPage, WorkerSignals } = await import('../src/modules/field-workers/index.js');
const { FieldWorkerNav } = await import('../src/modules/field-workers/FieldWorkerNav.js');
const { resolveEn: t, FIELD_WORKER_EN_KEYS } = await import('../src/modules/field-workers/i18n-en.js');
const { ApiError } = await import('../src/api/client.js');
const { createQueryClient, fieldWorkerSignalsRoot } = await import('../src/api/hooks.js');

const P = '11111111-1111-4111-8111-111111111111';
const W = '00000000-0000-4000-8000-000000000001';
const S1 = '00000000-0000-4000-8000-0000000000a1';
const S2 = '00000000-0000-4000-8000-0000000000a2';
const pattern = (o: Record<string, unknown> = {}) => ({
  signal_id: S1,
  field_worker_id: W,
  field_worker_name: 'Kamla Devi',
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
  ...o,
});
const page = (items: unknown[], o: Record<string, unknown> = {}) => ({ items, next_cursor: null, opens_member_lines: false, ...o });

function renderUi(ui: ReactNode, qc: QueryClient = createQueryClient()) {
  return render(<QueryClientProvider client={qc}>{ui}</QueryClientProvider>);
}

/** A promise the test settles by hand — a save or a page read "in flight". */
function deferred<T>() {
  let resolve!: (v: T) => void;
  let reject!: (e: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}
const SAVED = { signal_id: S1, status: 'reviewed', outcome: 'partly_explained', reviewed_at: '2026-12-24T06:00:00.000Z' };

beforeEach(() => {
  vi.resetAllMocks();
  getFieldWorkerDistricts.mockResolvedValue({ districts: ['Gaya', 'Patna'], districts_truncated: false });
  listFieldWorkerNotices.mockResolvedValue({ items: [], next_cursor: null });
  countFieldWorkerSignals.mockResolvedValue({ open_count: 3 });
});

describe('Story 13.6 — the queue', () => {
  it('opens on "All districts" (no district asked) with the help line; a district asks for exactly it; the filter asks again', async () => {
    listFieldWorkerSignals.mockResolvedValue(page([pattern()]));
    renderUi(<SignalsPage pariwarId={P} />);
    expect(screen.getByTestId('fw-signals-help').textContent).toBe('A pattern is not a finding. Nothing happens to the worker or to anyone’s credit unless an officer acts.');
    await screen.findByTestId('fw-signal-item');
    expect(listFieldWorkerSignals).toHaveBeenLastCalledWith(P, { status: 'open' });
    await screen.findByRole('option', { name: 'Gaya' });
    const select = screen.getByTestId('fw-signals-district') as HTMLSelectElement;
    fireEvent.change(select, { target: { value: [...select.options].find((o) => o.textContent === 'Gaya')!.value } });
    await waitFor(() => expect(listFieldWorkerSignals).toHaveBeenLastCalledWith(P, { district: 'Gaya', status: 'open' }));
    fireEvent.change(screen.getByTestId('fw-signals-filter'), { target: { value: 'all' } });
    await waitFor(() => expect(listFieldWorkerSignals).toHaveBeenLastCalledWith(P, { district: 'Gaya', status: 'all' }));
  });

  it('a 403 on "All districts" says to choose a district you manage', async () => {
    listFieldWorkerSignals.mockRejectedValue(new ApiError(403, 'authz.forbidden', 'no'));
    renderUi(<SignalsPage pariwarId={P} />);
    expect((await screen.findByTestId('fw-signals-error')).textContent).toBe('Choose a district you manage to see its patterns.');
  });

  it('a pattern: the kind, the worker’s CURRENT name / district / state, the numbers and the threshold in fixed sentences; a few-checked one names the checked count', async () => {
    listFieldWorkerSignals.mockResolvedValue(
      page([
        pattern({ field_worker_state: 'suspended' }),
        pattern({ signal_id: S2, kind: 'few_identity_checked', observed: 30, checked: 2, threshold: { count: 20, percent: 25 } }),
      ]),
    );
    renderUi(<SignalsPage pariwarId={P} />);
    const items = await screen.findAllByTestId('fw-signal-item');
    expect(within(items[0]!).getByTestId('fw-signal-kind').textContent).toBe('Many people used this worker’s code in a short time');
    expect(within(items[0]!).getByTestId('fw-signal-worker').textContent).toBe(`Kamla Devi · Patna · ${t('fw.state.suspended')}`);
    expect(within(items[0]!).getByTestId('fw-signal-numbers').textContent).toMatch(/^25 people used the code between .+ and .+\.$/);
    expect(within(items[0]!).getByTestId('fw-signal-threshold').textContent).toBe('Shown at 20 or more in this time.');
    expect(within(items[1]!).getByTestId('fw-signal-numbers').textContent).toMatch(/^Of 30 people who used the code between .+, 2 have had their identity checked\.$/);
    expect(within(items[1]!).getByTestId('fw-signal-threshold').textContent).toBe('Shown when at least 20 people used it and fewer than 25% had their identity checked.');
  });

  it('a looked-at pattern shows what was found, by whom, the reason and the note; a scrubbed note reads "removed"; ⛔ a review button', async () => {
    const review = { outcome: 'has_reason', context: 'crowded_area', note: 'A market day.', reviewed_at: '2026-12-24T06:00:00.000Z', reviewed_by_display: 'Meera' };
    listFieldWorkerSignals.mockResolvedValue(page([pattern({ status: 'reviewed', review }), pattern({ signal_id: S2, status: 'reviewed', review: { ...review, note: null, context: null } })]));
    renderUi(<SignalsPage pariwarId={P} />);
    const items = await screen.findAllByTestId('fw-signal-item');
    expect(within(items[0]!).getByTestId('fw-signal-review').textContent).toContain('There is a reason — recorded by Meera');
    expect(within(items[0]!).getByTestId('fw-signal-review').textContent).toContain('Reason: A crowded area');
    expect(within(items[0]!).getByTestId('fw-signal-note-text').textContent).toBe('A market day.');
    expect(within(items[1]!).getByTestId('fw-signal-note-removed').textContent).toBe('The note has been removed.');
    expect(screen.queryByTestId('fw-signal-review-open')).toBeNull();
  });
});

describe('Story 13.6 — the review form (I3)', () => {
  async function openForm() {
    listFieldWorkerSignals.mockResolvedValue(page([pattern()]));
    renderUi(<SignalsPage pariwarId={P} />);
    fireEvent.click(await screen.findByTestId('fw-signal-review-open'));
    return screen.getByTestId('fw-signal-review-form');
  }
  const outcome = (o: string) => screen.getByTestId(`fw-signal-outcome-${o}`) as HTMLInputElement;

  it('⛔ an outcome pre-selected; Save with none says "Choose what you found." and sends nothing; the reason is offered ONLY with "There is a reason"', async () => {
    await openForm();
    for (const o of ['has_reason', 'partly_explained', 'concern_confirmed']) expect(outcome(o).checked, o).toBe(false);
    expect(screen.queryByTestId('fw-signal-context')).toBeNull();
    fireEvent.click(screen.getByTestId('fw-signal-review-save'));
    expect(screen.getByTestId('fw-signal-review-error').textContent).toBe('Choose what you found.');
    expect(reviewFieldWorkerSignal).not.toHaveBeenCalled();
    fireEvent.click(outcome('has_reason'));
    expect(screen.getByTestId('fw-signal-context')).toBeTruthy();
    fireEvent.click(outcome('concern_confirmed'));
    expect(screen.queryByTestId('fw-signal-context')).toBeNull();
  });

  it('the note is REQUIRED and counted in code points: blank ⇒ refused; 501 emoji ⇒ refused before any request; 500 emoji ⇒ sent', async () => {
    reviewFieldWorkerSignal.mockResolvedValue({ signal_id: S1, status: 'reviewed', outcome: 'partly_explained', reviewed_at: '2026-12-24T06:00:00.000Z' });
    await openForm();
    fireEvent.click(outcome('partly_explained'));
    fireEvent.change(screen.getByTestId('fw-signal-note'), { target: { value: '   ' } });
    fireEvent.click(screen.getByTestId('fw-signal-review-save'));
    expect(screen.getByTestId('fw-signal-review-error').textContent).toBe('Write a note.');
    fireEvent.change(screen.getByTestId('fw-signal-note'), { target: { value: '😀'.repeat(501) } });
    fireEvent.click(screen.getByTestId('fw-signal-review-save'));
    expect(screen.getByTestId('fw-signal-review-error').textContent).toBe('The note is longer than 500 characters.');
    expect(reviewFieldWorkerSignal).not.toHaveBeenCalled();
    fireEvent.change(screen.getByTestId('fw-signal-note'), { target: { value: '😀'.repeat(500) } });
    fireEvent.click(screen.getByTestId('fw-signal-review-save'));
    await waitFor(() => expect(reviewFieldWorkerSignal).toHaveBeenCalledTimes(1));
  });

  it('a save sends the outcome, the reason (with has_reason only) and the note, under ONE key per attempt; a retry after a 5xx reuses it; success says "Saved." in the PAGE and asks the list again', async () => {
    reviewFieldWorkerSignal
      .mockRejectedValueOnce(new ApiError(503, 'something.down', 'down'))
      .mockResolvedValueOnce({ signal_id: S1, status: 'reviewed', outcome: 'has_reason', reviewed_at: '2026-12-24T06:00:00.000Z' });
    await openForm();
    fireEvent.click(outcome('has_reason'));
    fireEvent.change(screen.getByTestId('fw-signal-context'), { target: { value: 'school_or_campus' } });
    fireEvent.change(screen.getByTestId('fw-signal-note'), { target: { value: 'A school fair.' } });
    fireEvent.click(screen.getByTestId('fw-signal-review-save'));
    await screen.findByTestId('fw-signal-review-error');
    fireEvent.click(screen.getByTestId('fw-signal-review-save'));
    await waitFor(() => expect(reviewFieldWorkerSignal).toHaveBeenCalledTimes(2));
    expect(reviewFieldWorkerSignal.mock.calls[0]!.slice(0, 4)).toEqual([P, W, S1, { outcome: 'has_reason', context: 'school_or_campus', note: 'A school fair.' }]);
    expect(reviewFieldWorkerSignal.mock.calls[1]![4]).toBe(reviewFieldWorkerSignal.mock.calls[0]![4]);
    await waitFor(() => expect(screen.getByTestId('fw-signals-outcome').textContent).toBe('Saved. There is a reason.'));
    expect(listFieldWorkerSignals.mock.calls.length).toBeGreaterThan(1);
  });

  it('a 409 already-reviewed is said in the PAGE’s alert (the form is gone) and the list is asked again', async () => {
    reviewFieldWorkerSignal.mockRejectedValue(new ApiError(409, 'field_worker.signal_already_reviewed', 'no'));
    await openForm();
    const calls = listFieldWorkerSignals.mock.calls.length;
    fireEvent.click(outcome('partly_explained'));
    fireEvent.change(screen.getByTestId('fw-signal-note'), { target: { value: 'x' } });
    fireEvent.click(screen.getByTestId('fw-signal-review-save'));
    await waitFor(() => expect(screen.getByTestId('fw-signals-stale').textContent).toBe('Another officer has already recorded what they found. The list has been refreshed.'));
    expect(screen.queryByTestId('fw-signal-review-form')).toBeNull();
    await waitFor(() => expect(listFieldWorkerSignals.mock.calls.length).toBeGreaterThan(calls));
  });
});

describe('Story 13.6 — the worker panel (I5)', () => {
  it('the help line; ⛔ a members link without `opens_member_lines`; the link with it', async () => {
    listFieldWorkerSignalsOf.mockResolvedValueOnce(page([pattern()]));
    const first = renderUi(<WorkerSignals pariwarId={P} fieldWorkerId={W} />);
    await screen.findByTestId('fw-signal-item');
    expect(screen.getByTestId('fw-worker-signals-help').textContent).toBe(t('fw.signals.help'));
    expect(screen.queryByTestId('fw-worker-signals-members')).toBeNull();
    expect(screen.queryByTestId('fw-signal-worker')).toBeNull(); // the worker line belongs to the queue
    first.unmount();
    listFieldWorkerSignalsOf.mockResolvedValueOnce(page([pattern()], { opens_member_lines: true }));
    renderUi(<WorkerSignals pariwarId={P} fieldWorkerId={W} />);
    expect((await screen.findByTestId('fw-worker-signals-members')).getAttribute('href')).toBe(`/p/${P}/field-workers/${W}/brought-in`);
  });

  it('no pattern for the worker says so', async () => {
    listFieldWorkerSignalsOf.mockResolvedValue(page([]));
    renderUi(<WorkerSignals pariwarId={P} fieldWorkerId={W} />);
    expect((await screen.findByTestId('fw-worker-signals-none')).textContent).toBe('There are no patterns for this worker.');
  });
});

describe('Story 13.6 — the nav (QE10 A)', () => {
  it('"Patterns to check (n)" when the whole-Pariwar count answers; asked with NO district', async () => {
    countFieldWorkerSignals.mockResolvedValue({ open_count: 4 });
    renderUi(<FieldWorkerNav pariwarId={P} current="find" />);
    await waitFor(() => expect(screen.getByTestId('fw-nav-signals').textContent).toBe('Patterns to check (4)'));
    expect(countFieldWorkerSignals).toHaveBeenCalledWith(P);
    expect(screen.getByTestId('fw-nav-signals').getAttribute('href')).toBe(`/p/${P}/field-workers/patterns`);
  });

  // Not vacuous: (1) a reader the server allows DOES get "(n)" — so the plain text below is a real change, not the only thing the nav can
  // render; (2) the assertion waits until the count query has SETTLED into its error state (the pending state renders the same plain
  // link, so asserting before that proves nothing). A nav that hides the link on the error, or shows "(n)" for a refusal, fails here.
  it('a 403 (a District Admin) leaves the PLAIN link — ⛔ hidden — once the count has settled into its error', async () => {
    const countState = (qc: QueryClient) => qc.getQueryState([...fieldWorkerSignalsRoot(P), 'count'])?.status;
    countFieldWorkerSignals.mockResolvedValueOnce({ open_count: 7 });
    const allowedClient = createQueryClient();
    const allowed = renderUi(<FieldWorkerNav pariwarId={P} current="find" />, allowedClient);
    await waitFor(() => expect(screen.getByTestId('fw-nav-signals').textContent).toBe('Patterns to check (7)'));
    expect(countState(allowedClient)).toBe('success');
    allowed.unmount();

    countFieldWorkerSignals.mockRejectedValueOnce(new ApiError(403, 'authz.forbidden', 'no'));
    const refusedClient = createQueryClient();
    renderUi(<FieldWorkerNav pariwarId={P} current="find" />, refusedClient);
    expect(screen.getByTestId('fw-nav-signals').textContent).toBe('Patterns to check'); // pending: the same plain link
    await waitFor(() => expect(countState(refusedClient)).toBe('error'));
    expect(screen.getByTestId('fw-nav-signals').textContent).toBe('Patterns to check');
    expect(screen.getByTestId('fw-nav-signals').textContent).not.toMatch(/\(\d+\)/);
  });

  it('on the patterns page itself the link is not repeated', () => {
    renderUi(<FieldWorkerNav pariwarId={P} current="signals" />);
    expect(screen.queryByTestId('fw-nav-signals')).toBeNull();
  });
});

const ZERO_WIDTH_SPACE = String.fromCharCode(0x200b);

describe('Story 13.6 review — the 403 on the review form and on the worker panel (their own sentences)', () => {
  it('the review form’s 403 says the officer may not record a finding for this worker — ⛔ "choose a district" (no picker there)', async () => {
    reviewFieldWorkerSignal.mockRejectedValue(new ApiError(403, 'authz.forbidden', 'no'));
    listFieldWorkerSignals.mockResolvedValue(page([pattern()]));
    renderUi(<SignalsPage pariwarId={P} />);
    fireEvent.click(await screen.findByTestId('fw-signal-review-open'));
    fireEvent.click(screen.getByTestId('fw-signal-outcome-partly_explained'));
    fireEvent.change(screen.getByTestId('fw-signal-note'), { target: { value: 'x' } });
    fireEvent.click(screen.getByTestId('fw-signal-review-save'));
    const line = (await screen.findByTestId('fw-signal-review-error')).textContent;
    expect(line).toBe(t('fw.signals.review.noAccess'));
    expect(line).toBe('You are not allowed to record what you found for this worker. A District Admin can do this only in the worker’s own district.');
    expect(line).not.toBe(t('fw.signals.noAccess'));
    expect(line).not.toMatch(/Choose a district/);
  });

  it('the worker panel’s 403 says the officer may not see this worker’s patterns — ⛔ "choose a district"', async () => {
    listFieldWorkerSignalsOf.mockRejectedValue(new ApiError(403, 'authz.forbidden', 'no'));
    renderUi(<WorkerSignals pariwarId={P} fieldWorkerId={W} />);
    const line = (await screen.findByTestId('fw-worker-signals-error')).textContent;
    expect(line).toBe(t('fw.signals.panel.noAccess'));
    expect(line).toBe('You are not allowed to see the patterns of this worker. A District Admin can see them only in the worker’s own district.');
    expect(line).not.toBe(t('fw.signals.noAccess'));
    expect(line).not.toMatch(/Choose a district/);
    expect(screen.queryByTestId('fw-worker-signals-retry')).toBeNull(); // a refusal is not retried
  });
});

describe('Story 13.6 review — the form and an unmount mid-save', () => {
  async function openForm() {
    listFieldWorkerSignals.mockResolvedValue(page([pattern()]));
    renderUi(<SignalsPage pariwarId={P} />);
    fireEvent.click(await screen.findByTestId('fw-signal-review-open'));
  }
  const fill = (note = 'A school fair.') => {
    fireEvent.click(screen.getByTestId('fw-signal-outcome-partly_explained'));
    fireEvent.change(screen.getByTestId('fw-signal-note'), { target: { value: note } });
  };

  it('Cancel is DISABLED while the save is in flight and works again after a failure', async () => {
    const d = deferred<unknown>();
    reviewFieldWorkerSignal.mockReturnValueOnce(d.promise);
    await openForm();
    fill();
    fireEvent.click(screen.getByTestId('fw-signal-review-save'));
    expect((screen.getByTestId('fw-signal-review-cancel') as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(screen.getByTestId('fw-signal-review-cancel'));
    expect(screen.getByTestId('fw-signal-review-form')).toBeTruthy(); // a press on a held Cancel closes nothing
    d.reject(new ApiError(422, 'field_worker.signal_note_invalid', 'bad'));
    await screen.findByTestId('fw-signal-review-error');
    expect((screen.getByTestId('fw-signal-review-cancel') as HTMLButtonElement).disabled).toBe(false);
  });

  it('a filter change that unmounts the form mid-save: the review IS recorded, so the line is said, the list is asked again, and focus stays where the officer put it', async () => {
    const d = deferred<unknown>();
    reviewFieldWorkerSignal.mockReturnValueOnce(d.promise);
    await openForm();
    fill();
    fireEvent.click(screen.getByTestId('fw-signal-review-save'));
    const filter = screen.getByTestId('fw-signals-filter') as HTMLSelectElement;
    filter.focus();
    listFieldWorkerSignals.mockResolvedValue(page([pattern({ status: 'reviewed' })]));
    fireEvent.change(filter, { target: { value: 'all' } });
    await waitFor(() => expect(screen.queryByTestId('fw-signal-review-form')).toBeNull());
    const calls = listFieldWorkerSignals.mock.calls.length;
    await act(async () => {
      d.resolve(SAVED);
    });
    expect(screen.getByTestId('fw-signals-outcome').textContent).toBe('Saved. Partly explained.');
    await waitFor(() => expect(listFieldWorkerSignals.mock.calls.length).toBeGreaterThan(calls));
    expect(document.activeElement).toBe(filter); // ⛔ pulled to the heading from a control the officer is using
  });

  it('a 409 that arrives after the form unmounted still says the line and asks again', async () => {
    const d = deferred<unknown>();
    reviewFieldWorkerSignal.mockReturnValueOnce(d.promise);
    await openForm();
    fill();
    fireEvent.click(screen.getByTestId('fw-signal-review-save'));
    listFieldWorkerSignals.mockResolvedValue(page([]));
    fireEvent.change(screen.getByTestId('fw-signals-filter'), { target: { value: 'reviewed' } });
    await waitFor(() => expect(screen.queryByTestId('fw-signal-review-form')).toBeNull());
    const calls = listFieldWorkerSignals.mock.calls.length;
    await act(async () => {
      d.reject(new ApiError(409, 'field_worker.signal_already_reviewed', 'no'));
    });
    expect(screen.getByTestId('fw-signals-stale').textContent).toBe(t('fw.err.signalAlreadyReviewed'));
    await waitFor(() => expect(listFieldWorkerSignals.mock.calls.length).toBeGreaterThan(calls));
  });

  it('the worker panel closed mid-save: the cache is still invalidated (the next open shows the pattern as looked at)', async () => {
    const d = deferred<unknown>();
    reviewFieldWorkerSignal.mockReturnValueOnce(d.promise);
    listFieldWorkerSignalsOf.mockResolvedValue(page([pattern()]));
    const qc = createQueryClient();
    const invalidate = vi.spyOn(qc, 'invalidateQueries');
    const ui = renderUi(<WorkerSignals pariwarId={P} fieldWorkerId={W} />, qc);
    fireEvent.click(await screen.findByTestId('fw-signal-review-open'));
    fill();
    fireEvent.click(screen.getByTestId('fw-signal-review-save'));
    ui.unmount();
    expect(invalidate).not.toHaveBeenCalled();
    await act(async () => {
      d.resolve(SAVED);
    });
    expect(invalidate).toHaveBeenCalledWith({ queryKey: fieldWorkerSignalsRoot(P) });
  });

  it('A saves while B’s form is open: A’s line is said, B’s form (and what was typed in it) stays', async () => {
    const d = deferred<unknown>();
    reviewFieldWorkerSignal.mockReturnValueOnce(d.promise);
    listFieldWorkerSignals.mockResolvedValue(page([pattern(), pattern({ signal_id: S2 })]));
    renderUi(<SignalsPage pariwarId={P} />);
    const opens = await screen.findAllByTestId('fw-signal-review-open');
    fireEvent.click(opens[0]!);
    fill();
    fireEvent.click(screen.getByTestId('fw-signal-review-save'));
    fireEvent.click(screen.getAllByTestId('fw-signal-review-open')[0]!); // the second pattern's button
    fireEvent.change(screen.getByTestId('fw-signal-note'), { target: { value: 'typed for B' } });
    await act(async () => {
      d.resolve(SAVED);
    });
    expect(screen.getByTestId('fw-signals-outcome').textContent).toBe('Saved. Partly explained.');
    expect((screen.getByTestId('fw-signal-note') as HTMLTextAreaElement).value).toBe('typed for B');
  });

  it('the TRIMMED note is sent', async () => {
    reviewFieldWorkerSignal.mockResolvedValue(SAVED);
    await openForm();
    fill('  A school fair.\n ');
    fireEvent.click(screen.getByTestId('fw-signal-review-save'));
    await waitFor(() => expect(reviewFieldWorkerSignal).toHaveBeenCalledTimes(1));
    expect(reviewFieldWorkerSignal.mock.calls[0]![3]).toEqual({ outcome: 'partly_explained', note: 'A school fair.' });
  });

  it('after a RETRYABLE failure the answer is FIXED (outcome, reason, note) and the retry sends the same body under the same key; cancelling starts clean', async () => {
    reviewFieldWorkerSignal
      .mockRejectedValueOnce(new ApiError(503, 'something.down', 'down'))
      .mockRejectedValueOnce(new ApiError(503, 'something.down', 'down'))
      .mockResolvedValueOnce(SAVED);
    await openForm();
    fireEvent.click(screen.getByTestId('fw-signal-outcome-has_reason'));
    fireEvent.change(screen.getByTestId('fw-signal-context'), { target: { value: 'crowded_area' } });
    fireEvent.change(screen.getByTestId('fw-signal-note'), { target: { value: 'A market day.' } });
    fireEvent.click(screen.getByTestId('fw-signal-review-save'));
    await screen.findByTestId('fw-signal-review-error');
    // Fixed: every control that is part of the body is held, and a change is ignored.
    for (const o of ['has_reason', 'partly_explained', 'concern_confirmed']) expect((screen.getByTestId(`fw-signal-outcome-${o}`) as HTMLInputElement).disabled, o).toBe(true);
    expect((screen.getByTestId('fw-signal-context') as HTMLSelectElement).disabled).toBe(true);
    const note = screen.getByTestId('fw-signal-note') as HTMLTextAreaElement;
    expect(note.readOnly).toBe(true);
    fireEvent.change(note, { target: { value: 'an edit that must not count' } });
    expect(note.value).toBe('A market day.');
    expect(screen.getByTestId('fw-signal-review-locked').textContent).toBe(t('fw.signals.review.locked'));
    expect(screen.getByTestId('fw-signal-review-locked').textContent).toBe('Your answer is kept as it was sent. Save again to retry, or cancel to change it.');
    fireEvent.click(screen.getByTestId('fw-signal-review-save'));
    await waitFor(() => expect(reviewFieldWorkerSignal).toHaveBeenCalledTimes(2));
    await screen.findByTestId('fw-signal-review-error');
    fireEvent.click(screen.getByTestId('fw-signal-review-save'));
    await waitFor(() => expect(reviewFieldWorkerSignal).toHaveBeenCalledTimes(3));
    const [first, second, third] = reviewFieldWorkerSignal.mock.calls;
    expect(second![3]).toEqual(first![3]);
    expect(third![3]).toEqual(first![3]);
    expect(second![4]).toBe(first![4]);
    expect(third![4]).toBe(first![4]);
  });

  it('after a NON-retryable failure the answer is editable again (and the next attempt has a new key)', async () => {
    reviewFieldWorkerSignal.mockRejectedValueOnce(new ApiError(422, 'field_worker.signal_note_invalid', 'bad')).mockResolvedValueOnce(SAVED);
    await openForm();
    fill('first');
    fireEvent.click(screen.getByTestId('fw-signal-review-save'));
    await screen.findByTestId('fw-signal-review-error');
    expect((screen.getByTestId('fw-signal-note') as HTMLTextAreaElement).readOnly).toBe(false);
    expect((screen.getByTestId('fw-signal-outcome-partly_explained') as HTMLInputElement).disabled).toBe(false);
    expect(screen.queryByTestId('fw-signal-review-locked')).toBeNull();
    fireEvent.change(screen.getByTestId('fw-signal-note'), { target: { value: 'second' } });
    fireEvent.click(screen.getByTestId('fw-signal-review-save'));
    await waitFor(() => expect(reviewFieldWorkerSignal).toHaveBeenCalledTimes(2));
    expect(reviewFieldWorkerSignal.mock.calls[1]![4]).not.toBe(reviewFieldWorkerSignal.mock.calls[0]![4]);
  });

  it('a note with no visible character (spaces, a zero-width space) is blank: "Write a note." and nothing is sent; a zero-width space beside a letter is a note', async () => {
    reviewFieldWorkerSignal.mockResolvedValue(SAVED);
    await openForm();
    fireEvent.click(screen.getByTestId('fw-signal-outcome-partly_explained'));
    for (const blank of [ZERO_WIDTH_SPACE, ` ${ZERO_WIDTH_SPACE.repeat(3)} `, String.fromCharCode(0xfeff, 0x200d, 0x2060)]) {
      fireEvent.change(screen.getByTestId('fw-signal-note'), { target: { value: blank } });
      fireEvent.click(screen.getByTestId('fw-signal-review-save'));
      expect(screen.getByTestId('fw-signal-review-error').textContent, JSON.stringify(blank)).toBe(t('fw.signals.review.noteRequired'));
    }
    expect(reviewFieldWorkerSignal).not.toHaveBeenCalled();
    fireEvent.change(screen.getByTestId('fw-signal-note'), { target: { value: `${ZERO_WIDTH_SPACE}x` } });
    fireEvent.click(screen.getByTestId('fw-signal-review-save'));
    await waitFor(() => expect(reviewFieldWorkerSignal).toHaveBeenCalledTimes(1));
  });
});

describe('Story 13.6 review — "Show more" is announced and focus is never lost', () => {
  it('the queue: "Show more" is held while it loads, then "More patterns shown." is said in a polite region', async () => {
    const second = deferred<unknown>();
    listFieldWorkerSignals.mockResolvedValueOnce(page([pattern()], { next_cursor: 'c1' })).mockReturnValueOnce(second.promise);
    renderUi(<SignalsPage pariwarId={P} />);
    const more = (await screen.findByTestId('fw-signals-more')) as HTMLButtonElement;
    const region = screen.getByTestId('fw-signals-more-status');
    expect(region.getAttribute('role')).toBe('status');
    expect(region.textContent).toBe(''); // mounted EMPTY, the line arrives into it
    fireEvent.click(more);
    await waitFor(() => expect((screen.getByTestId('fw-signals-more') as HTMLButtonElement).disabled).toBe(true));
    expect(region.textContent).toBe('');
    await act(async () => {
      second.resolve(page([pattern({ signal_id: S2 })]));
    });
    await waitFor(() => expect(region.textContent).toBe(t('fw.signals.moreLoaded')));
    expect(region.textContent).toBe('More patterns shown.');
    expect(screen.getAllByTestId('fw-signal-item')).toHaveLength(2);
  });

  it('the worker panel: the same — held while it loads, then announced', async () => {
    const second = deferred<unknown>();
    listFieldWorkerSignalsOf.mockResolvedValueOnce(page([pattern()], { next_cursor: 'c1' })).mockReturnValueOnce(second.promise);
    renderUi(<WorkerSignals pariwarId={P} fieldWorkerId={W} />);
    const more = (await screen.findByTestId('fw-worker-signals-more')) as HTMLButtonElement;
    const region = screen.getByTestId('fw-worker-signals-more-status');
    expect(region.getAttribute('role')).toBe('status');
    expect(region.textContent).toBe('');
    fireEvent.click(more);
    await waitFor(() => expect((screen.getByTestId('fw-worker-signals-more') as HTMLButtonElement).disabled).toBe(true));
    await act(async () => {
      second.resolve(page([pattern({ signal_id: S2 })]));
    });
    await waitFor(() => expect(region.textContent).toBe(t('fw.signals.moreLoaded')));
    expect(screen.getAllByTestId('fw-signal-item')).toHaveLength(2);
  });

  it('a page that FAILS to load is not announced as loaded', async () => {
    listFieldWorkerSignalsOf.mockResolvedValueOnce(page([pattern()], { next_cursor: 'c1' })).mockRejectedValueOnce(new ApiError(503, 'something.down', 'down'));
    renderUi(<WorkerSignals pariwarId={P} fieldWorkerId={W} />);
    fireEvent.click(await screen.findByTestId('fw-worker-signals-more'));
    await screen.findByTestId('fw-worker-signals-error');
    expect(screen.getByTestId('fw-worker-signals-more-status').textContent).toBe('');
  });

  it('the panel’s retryable read error has a retry button (focus to the heading, then it reads again); a refusal has none', async () => {
    listFieldWorkerSignalsOf.mockRejectedValueOnce(new ApiError(503, 'something.down', 'down')).mockResolvedValueOnce(page([pattern()]));
    renderUi(<WorkerSignals pariwarId={P} fieldWorkerId={W} />);
    const retry = await screen.findByTestId('fw-worker-signals-retry');
    expect(retry.textContent).toBe(t('fw.retry'));
    fireEvent.click(retry);
    expect(document.activeElement).toBe(screen.getByRole('heading', { name: t('fw.signals.panel.title') }));
    await screen.findByTestId('fw-signal-item');
    expect(listFieldWorkerSignalsOf).toHaveBeenCalledTimes(2);
  });

  it('Cancel returns focus to the "Record what you found" button (queue and panel)', async () => {
    listFieldWorkerSignals.mockResolvedValue(page([pattern()]));
    const q = renderUi(<SignalsPage pariwarId={P} />);
    fireEvent.click(await screen.findByTestId('fw-signal-review-open'));
    fireEvent.click(screen.getByTestId('fw-signal-review-cancel'));
    expect(screen.queryByTestId('fw-signal-review-form')).toBeNull();
    expect(document.activeElement).toBe(screen.getByTestId('fw-signal-review-open'));
    q.unmount();

    listFieldWorkerSignalsOf.mockResolvedValue(page([pattern()]));
    renderUi(<WorkerSignals pariwarId={P} fieldWorkerId={W} />);
    fireEvent.click(await screen.findByTestId('fw-signal-review-open'));
    fireEvent.click(screen.getByTestId('fw-signal-review-cancel'));
    expect(document.activeElement).toBe(screen.getByTestId('fw-signal-review-open'));
  });

  it('after a save or a stale refusal in the worker panel focus goes to the panel heading — ⛔ the body', async () => {
    listFieldWorkerSignalsOf.mockResolvedValue(page([pattern()]));
    reviewFieldWorkerSignal.mockResolvedValueOnce(SAVED).mockRejectedValueOnce(new ApiError(409, 'field_worker.signal_already_reviewed', 'no'));
    renderUi(<WorkerSignals pariwarId={P} fieldWorkerId={W} />);
    const heading = () => screen.getByRole('heading', { name: t('fw.signals.panel.title') });
    for (const said of ['fw-worker-signals-outcome', 'fw-worker-signals-stale']) {
      fireEvent.click(await screen.findByTestId('fw-signal-review-open'));
      fireEvent.click(screen.getByTestId('fw-signal-outcome-partly_explained'));
      fireEvent.change(screen.getByTestId('fw-signal-note'), { target: { value: 'x' } });
      fireEvent.click(screen.getByTestId('fw-signal-review-save'));
      await waitFor(() => expect(screen.getByTestId(said).textContent).not.toBe(''));
      expect(document.activeElement, said).toBe(heading());
      expect(heading().getAttribute('tabindex')).toBe('-1');
    }
  });
});

describe('I3 — the pattern copy carries no advice, verdict or sanction word', () => {
  // Two lists. ADVICE / VERDICT words are barred in EVERY copy of this feature — the pattern copy, its errors, the two ending reasons, the
  // review's refusals and the End dialog's sentence. SANCTION words are barred in the pattern copy only: the reasons "Fraud confirmed",
  // "Conduct" and the End dialog's own sentence name the ending itself, which is not a pattern's verdict but an officer's act.
  const ADVICE_VERDICT = /\b(should|must|recommend\w*|suggest\w*|consider\w*|suspicious|suspect\w*|risk\w*|score\w*|alert\w*|flag\w*|severity|urgent|action required|report|unusual\w*|abnormal\w*|anomal\w*|likely|likelihood)\b/i;
  const SANCTION = /\b(suspend\w*|end|ending|ended|terminat\w*|fraud\w*)\b/i;
  const PARAMS = { count: 2, observed: 25, checked: 2, percent: 25, from: 'a', to: 'b', name: 'N', district: 'D', state: 'S', date: 'x', outcome: 'O', by: 'B', context: 'C' };

  it('every `fw.signals.*` / `fw.nav.signals*` value: no advice, verdict or sanction word', () => {
    const keys = FIELD_WORKER_EN_KEYS.filter((k) => k.startsWith('fw.signals.') || k.startsWith('fw.nav.signals'));
    expect(keys.length).toBeGreaterThan(30);
    for (const k of keys) {
      expect(t(k, PARAMS), k).not.toMatch(ADVICE_VERDICT);
      expect(t(k, PARAMS), k).not.toMatch(SANCTION);
    }
    // The guard has teeth: it catches the phrasings it exists for.
    for (const s of ['This worker should be suspended.', 'Consider ending this worker.', 'Possible fraud', 'High risk', 'Recommended action']) {
      expect(s).toMatch(new RegExp(`${ADVICE_VERDICT.source}|${SANCTION.source}`, 'i'));
    }
  });

  it('the wider reach: the pattern errors, the two ending reasons, the review’s 403 / panel sentences and the End dialog’s sentence carry no advice or verdict word', () => {
    const keys = FIELD_WORKER_EN_KEYS.filter(
      (k) => k.startsWith('fw.err.signal') || k === 'fw.reason.conduct' || k === 'fw.reason.fraud_confirmed' || k === 'fw.actions.end.barred' || k === 'fw.signals.review.noAccess' || k === 'fw.signals.panel.noAccess' || k === 'fw.signals.review.locked',
    );
    // The set is pinned, so a renamed or dropped key fails here instead of quietly shrinking the guard.
    expect(keys.sort()).toEqual(
      ['fw.actions.end.barred', 'fw.err.signalAlreadyReviewed', 'fw.err.signalContextInvalid', 'fw.err.signalNotFound', 'fw.err.signalNoteInvalid', 'fw.reason.conduct', 'fw.reason.fraud_confirmed', 'fw.signals.panel.noAccess', 'fw.signals.review.locked', 'fw.signals.review.noAccess'].sort(),
    );
    for (const k of keys) expect(t(k, PARAMS), k).not.toMatch(ADVICE_VERDICT);
  });

  it('the guard’s teeth: each class it was widened for is caught — unusual, abnormal, suspect, anomaly, likely', () => {
    for (const s of ['used in an unusual way', 'An abnormal number', 'a suspect worker', 'a suspected ring', 'An anomaly', 'anomalous use', 'This is likely a ring', 'a high likelihood']) {
      expect(s, s).toMatch(ADVICE_VERDICT);
    }
    // …and the old intro, which the guard did not see, is now caught.
    expect('The system notices when a worker’s code is used in an unusual way, and shows the numbers here.').toMatch(ADVICE_VERDICT);
    // The new keys are inside the filter's reach (a key outside it would be vacuously green).
    for (const k of ['fw.err.signalNotFound', 'fw.reason.conduct', 'fw.reason.fraud_confirmed']) expect(FIELD_WORKER_EN_KEYS).toContain(k);
    expect(t('fw.signals.intro')).toBe('The system shows these numbers when the use of a worker’s code crosses a set threshold. Look at each one and record what you found.');
  });
});

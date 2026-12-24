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
//   · review round 2: "Show more" and the controls of a held form are `aria-disabled` (a browser blurs a button that turns `disabled`; jsdom does
//     NOT, so each leg asserts `document.activeElement` AND that `.disabled` is false); a failure after the form unmounted is said, signs in and
//     refreshes; Cancel after a retryable failure refreshes; a 409 `authorization_stale` has its own sentence; the blank-note rule is the shared
//     `hasVisibleCharacter`; the panel's retry says "Trying again." and a repeat failure is a new alert.
//   · review round 3: Cancel after a retryable failure that DID commit — the refresh removes the pattern and focus goes to the heading, not the
//     body (and stays put when the pattern is still listed or the officer has moved on); `useShowMore` forgets a focus it never found (another
//     list, a list that shrank) and the "another list" leg has a positive control; a held context `<select>` ignores the keys that open or move it.

import { QueryClientProvider, type QueryClient } from '@tanstack/react-query';
import { fireEvent, render, renderHook, screen, waitFor, within } from '@testing-library/react';
import { act } from 'react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const navigate = vi.fn();
vi.mock('@tanstack/react-router', () => ({
  Link: (p: { children: ReactNode; to: string; params?: Record<string, string>; 'data-testid'?: string }) => (
    <a href={Object.entries(p.params ?? {}).reduce((u, [k, v]) => u.replace(`$${k}`, v), p.to)} data-testid={p['data-testid']}>
      {p.children}
    </a>
  ),
  Outlet: () => null,
  useNavigate: () => navigate,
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
const { useShowMore } = await import('../src/modules/field-workers/useShowMore.js');

const P = '11111111-1111-4111-8111-111111111111';
const W = '00000000-0000-4000-8000-000000000001';
const S1 = '00000000-0000-4000-8000-0000000000a1';
const S2 = '00000000-0000-4000-8000-0000000000a2';
const S3 = '00000000-0000-4000-8000-0000000000a3';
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

  it('Cancel is HELD (aria-disabled, ⛔ disabled — focus stays) while the save is in flight and works again after a failure', async () => {
    const d = deferred<unknown>();
    reviewFieldWorkerSignal.mockReturnValueOnce(d.promise);
    await openForm();
    fill();
    fireEvent.click(screen.getByTestId('fw-signal-review-save'));
    const cancel = screen.getByTestId('fw-signal-review-cancel') as HTMLButtonElement;
    expect(cancel.getAttribute('aria-disabled')).toBe('true');
    expect(cancel.disabled).toBe(false);
    fireEvent.click(cancel);
    expect(screen.getByTestId('fw-signal-review-form')).toBeTruthy(); // a press on a held Cancel closes nothing
    d.reject(new ApiError(422, 'field_worker.signal_note_invalid', 'bad'));
    await screen.findByTestId('fw-signal-review-error');
    expect(cancel.getAttribute('aria-disabled')).toBe('false');
    fireEvent.click(cancel);
    expect(screen.queryByTestId('fw-signal-review-form')).toBeNull();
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
    // Fixed: every control that is part of the body is held (aria-disabled, ⛔ disabled — focus stays), and a change is ignored.
    for (const o of ['has_reason', 'partly_explained', 'concern_confirmed']) {
      const radio = screen.getByTestId(`fw-signal-outcome-${o}`) as HTMLInputElement;
      expect(radio.getAttribute('aria-disabled'), o).toBe('true');
      expect(radio.disabled, o).toBe(false);
    }
    const contextSelect = screen.getByTestId('fw-signal-context') as HTMLSelectElement;
    expect(contextSelect.getAttribute('aria-disabled')).toBe('true');
    expect(contextSelect.disabled).toBe(false);
    fireEvent.click(screen.getByTestId('fw-signal-outcome-concern_confirmed'));
    expect((screen.getByTestId('fw-signal-outcome-has_reason') as HTMLInputElement).checked).toBe(true); // a click on another radio changes nothing
    expect((screen.getByTestId('fw-signal-outcome-concern_confirmed') as HTMLInputElement).checked).toBe(false);
    fireEvent.change(contextSelect, { target: { value: 'other' } });
    expect(contextSelect.value).toBe('crowded_area');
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
    expect((screen.getByTestId('fw-signal-outcome-partly_explained') as HTMLInputElement).getAttribute('aria-disabled')).toBeNull();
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
  it('the queue: "Show more" is HELD while it loads (aria-disabled, ⛔ disabled), keeps focus and ignores a second press; on the last page focus moves to the first new pattern and "More patterns shown." is said', async () => {
    const second = deferred<unknown>();
    listFieldWorkerSignals.mockResolvedValueOnce(page([pattern()], { next_cursor: 'c1' })).mockReturnValueOnce(second.promise);
    renderUi(<SignalsPage pariwarId={P} />);
    const more = (await screen.findByTestId('fw-signals-more')) as HTMLButtonElement;
    const region = screen.getByTestId('fw-signals-more-status');
    expect(region.getAttribute('role')).toBe('status');
    expect(region.textContent).toBe(''); // mounted EMPTY, the line arrives into it
    more.focus();
    expect(document.activeElement).toBe(more);
    fireEvent.click(more);
    await waitFor(() => expect(more.getAttribute('aria-disabled')).toBe('true'));
    expect(more.disabled).toBe(false); // ⛔ `disabled`: a browser blurs the focused button (jsdom does not — hence this assertion)
    expect(document.activeElement).toBe(more);
    fireEvent.click(more); // a second press while it loads
    expect(listFieldWorkerSignals).toHaveBeenCalledTimes(2);
    expect(region.textContent).toBe('');
    await act(async () => {
      second.resolve(page([pattern({ signal_id: S2 })]));
    });
    await waitFor(() => expect(region.textContent).toBe('More patterns shown.'));
    expect(screen.queryByTestId('fw-signals-more')).toBeNull(); // the last page: the button is gone…
    const items = screen.getAllByTestId('fw-signal-item');
    expect(items).toHaveLength(2);
    await waitFor(() => expect(document.activeElement).toBe(items[1])); // …and focus is on the first NEW pattern, ⛔ the body
  });

  it('the queue: while there is another page the button keeps focus after the load', async () => {
    listFieldWorkerSignals.mockResolvedValueOnce(page([pattern()], { next_cursor: 'c1' })).mockResolvedValueOnce(page([pattern({ signal_id: S2 })], { next_cursor: 'c2' }));
    renderUi(<SignalsPage pariwarId={P} />);
    const more = (await screen.findByTestId('fw-signals-more')) as HTMLButtonElement;
    more.focus();
    fireEvent.click(more);
    await waitFor(() => expect(screen.getByTestId('fw-signals-more-status').textContent).toBe('More patterns shown.'));
    expect(screen.getByTestId('fw-signals-more')).toBe(more);
    expect(more.getAttribute('aria-disabled')).toBe('false');
    expect(document.activeElement).toBe(more);
  });

  it('the queue: a page that lands after the officer asked about ANOTHER list is not announced', async () => {
    const second = deferred<unknown>();
    listFieldWorkerSignals.mockResolvedValueOnce(page([pattern()], { next_cursor: 'c1' })).mockReturnValueOnce(second.promise);
    renderUi(<SignalsPage pariwarId={P} />);
    fireEvent.click(await screen.findByTestId('fw-signals-more'));
    // The other list has MORE patterns than the one the click came from, so a count alone could not hide the line.
    listFieldWorkerSignals.mockResolvedValue(page([pattern(), pattern({ signal_id: S2 })]));
    fireEvent.change(screen.getByTestId('fw-signals-filter'), { target: { value: 'all' } });
    await waitFor(() => expect(screen.getAllByTestId('fw-signal-item')).toHaveLength(2));
    await act(async () => {
      second.resolve(page([pattern({ signal_id: S2 })]));
    });
    expect(screen.getByTestId('fw-signals-more-status').textContent).toBe('');
    // Positive control (the same region, the same render path): once the old read has landed, a page of the list the officer IS on is
    // announced — so the empty line above is the guard at work, not a region that never speaks.
    listFieldWorkerSignals.mockResolvedValueOnce(page([pattern(), pattern({ signal_id: S2 })], { next_cursor: 'c9' }));
    fireEvent.change(screen.getByTestId('fw-signals-filter'), { target: { value: 'reviewed' } });
    const more = await screen.findByTestId('fw-signals-more');
    listFieldWorkerSignals.mockResolvedValueOnce(page([pattern({ signal_id: S3 })], { next_cursor: 'c10' }));
    fireEvent.click(more);
    await waitFor(() => expect(screen.getByTestId('fw-signals-more-status').textContent).toBe('More patterns shown.'));
  });

  it('the queue: a last page that adds nothing says nothing and focus goes to the heading — ⛔ the body', async () => {
    listFieldWorkerSignals.mockResolvedValueOnce(page([pattern()], { next_cursor: 'c1' })).mockResolvedValueOnce(page([]));
    renderUi(<SignalsPage pariwarId={P} />);
    const more = (await screen.findByTestId('fw-signals-more')) as HTMLButtonElement;
    more.focus();
    fireEvent.click(more);
    await waitFor(() => expect(screen.queryByTestId('fw-signals-more')).toBeNull());
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole('heading', { level: 1, name: t('fw.signals.title') })));
    expect(screen.getByTestId('fw-signals-more-status').textContent).toBe('');
  });

  it('the worker panel: the same — held, focus kept, a second press ignored; the last page moves focus to the first new pattern; announced', async () => {
    const second = deferred<unknown>();
    listFieldWorkerSignalsOf.mockResolvedValueOnce(page([pattern()], { next_cursor: 'c1' })).mockReturnValueOnce(second.promise);
    renderUi(<WorkerSignals pariwarId={P} fieldWorkerId={W} />);
    const more = (await screen.findByTestId('fw-worker-signals-more')) as HTMLButtonElement;
    const region = screen.getByTestId('fw-worker-signals-more-status');
    expect(region.getAttribute('role')).toBe('status');
    expect(region.textContent).toBe('');
    more.focus();
    fireEvent.click(more);
    await waitFor(() => expect(more.getAttribute('aria-disabled')).toBe('true'));
    expect(more.disabled).toBe(false);
    expect(document.activeElement).toBe(more);
    fireEvent.click(more);
    expect(listFieldWorkerSignalsOf).toHaveBeenCalledTimes(2);
    await act(async () => {
      second.resolve(page([pattern({ signal_id: S2 })]));
    });
    await waitFor(() => expect(region.textContent).toBe(t('fw.signals.moreLoaded')));
    expect(screen.queryByTestId('fw-worker-signals-more')).toBeNull();
    const items = screen.getAllByTestId('fw-signal-item');
    expect(items).toHaveLength(2);
    await waitFor(() => expect(document.activeElement).toBe(items[1]));
  });

  it('the panel: a last page that adds nothing says nothing and focus goes to the panel heading', async () => {
    listFieldWorkerSignalsOf.mockResolvedValueOnce(page([pattern()], { next_cursor: 'c1' })).mockResolvedValueOnce(page([]));
    renderUi(<WorkerSignals pariwarId={P} fieldWorkerId={W} />);
    const more = (await screen.findByTestId('fw-worker-signals-more')) as HTMLButtonElement;
    more.focus();
    fireEvent.click(more);
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole('heading', { name: t('fw.signals.panel.title') })));
    expect(screen.getByTestId('fw-worker-signals-more-status').textContent).toBe('');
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

  // A failed "Show more" keeps the pages already read, so the error STAYS (TanStack resets only an error with no data): a second failure
  // has the same words, and a live region does not read the same text twice — the alert is a new node each time (`errorUpdatedAt` is its key).
  it('the panel’s retry is HELD while it reads (aria-disabled + "Trying again." said politely), a second press is ignored, and a repeat failure is a NEW alert so it is heard', async () => {
    const wait = () => new Promise((r) => setTimeout(r, 5)); // two failures in one millisecond would share `errorUpdatedAt`
    const retried = deferred<unknown>();
    listFieldWorkerSignalsOf
      .mockResolvedValueOnce(page([pattern()], { next_cursor: 'c1' }))
      .mockRejectedValueOnce(new ApiError(503, 'something.down', 'down'))
      .mockReturnValueOnce(retried.promise);
    renderUi(<WorkerSignals pariwarId={P} fieldWorkerId={W} />);
    fireEvent.click(await screen.findByTestId('fw-worker-signals-more'));
    const retry = (await screen.findByTestId('fw-worker-signals-retry')) as HTMLButtonElement;
    const status = screen.getByTestId('fw-worker-signals-retry-status');
    expect(status.getAttribute('role')).toBe('status');
    expect(status.textContent).toBe('');
    const firstAlert = screen.getByTestId('fw-worker-signals-error');
    await act(wait);
    fireEvent.click(retry);
    await waitFor(() => expect(retry.getAttribute('aria-disabled')).toBe('true'));
    expect(retry.disabled).toBe(false);
    expect(status.textContent).toBe('Trying again.');
    expect(document.activeElement).toBe(screen.getByRole('heading', { name: t('fw.signals.panel.title') }));
    fireEvent.click(retry); // a second press while it reads
    expect(listFieldWorkerSignalsOf).toHaveBeenCalledTimes(3);
    await act(async () => {
      await wait();
      retried.reject(new ApiError(503, 'something.down', 'down'));
    });
    await waitFor(() => expect(status.textContent).toBe(''));
    const secondAlert = screen.getByTestId('fw-worker-signals-error');
    expect(secondAlert.textContent).toBe(firstAlert.textContent);
    expect(secondAlert).not.toBe(firstAlert); // a new node: a live region reads an ADDED alert, not the same text again
    expect(retry.getAttribute('aria-disabled')).toBe('false');
  });

  it('the queue’s retry is held the same way', async () => {
    const retried = deferred<unknown>();
    listFieldWorkerSignals
      .mockResolvedValueOnce(page([pattern()], { next_cursor: 'c1' }))
      .mockRejectedValueOnce(new ApiError(503, 'something.down', 'down'))
      .mockReturnValueOnce(retried.promise);
    renderUi(<SignalsPage pariwarId={P} />);
    fireEvent.click(await screen.findByTestId('fw-signals-more'));
    const retry = (await screen.findByTestId('fw-signals-retry')) as HTMLButtonElement;
    fireEvent.click(retry);
    await waitFor(() => expect(retry.getAttribute('aria-disabled')).toBe('true'));
    expect(screen.getByTestId('fw-signals-retry-status').textContent).toBe('Trying again.');
    fireEvent.click(retry);
    expect(listFieldWorkerSignals).toHaveBeenCalledTimes(3);
    await act(async () => {
      retried.resolve(page([pattern()]));
    });
    await waitFor(() => expect(screen.queryByTestId('fw-signals-error')).toBeNull());
    expect(screen.getByTestId('fw-signals-retry-status').textContent).toBe('');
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

describe('Story 13.6 review round 2 — the review form after a failure', () => {
  const fill = (note = 'A school fair.') => {
    fireEvent.click(screen.getByTestId('fw-signal-outcome-partly_explained'));
    fireEvent.change(screen.getByTestId('fw-signal-note'), { target: { value: note } });
  };
  /** The queue with two patterns; A's form is saving (its read held), then B's form opens — A's form is gone, its answer still to come. */
  async function pageWithAUnmounted(d: ReturnType<typeof deferred<unknown>>) {
    reviewFieldWorkerSignal.mockReturnValueOnce(d.promise);
    listFieldWorkerSignals.mockResolvedValue(page([pattern(), pattern({ signal_id: S2 })]));
    renderUi(<SignalsPage pariwarId={P} />);
    fireEvent.click((await screen.findAllByTestId('fw-signal-review-open'))[0]!);
    fill();
    fireEvent.click(screen.getByTestId('fw-signal-review-save'));
    fireEvent.click(screen.getAllByTestId('fw-signal-review-open')[0]!); // B's button: A's form unmounts mid-save
    expect(screen.getAllByTestId('fw-signal-review-form')).toHaveLength(1);
  }

  it('a 5xx that arrives after the form unmounted is SAID in the page, and the list is asked again (the first attempt may have been recorded)', async () => {
    const d = deferred<unknown>();
    await pageWithAUnmounted(d);
    const calls = listFieldWorkerSignals.mock.calls.length;
    await act(async () => {
      d.reject(new ApiError(503, 'something.down', 'down'));
    });
    expect(screen.getByTestId('fw-signals-stale').textContent).toBe(t('fw.unknownError', { code: 'something.down' }));
    await waitFor(() => expect(listFieldWorkerSignals.mock.calls.length).toBeGreaterThan(calls));
    expect(navigate).not.toHaveBeenCalled();
  });

  it.each<[string, () => unknown, string]>([
    ['a 403', () => new ApiError(403, 'authz.forbidden', 'no'), t('fw.signals.review.noAccess')],
    ['a 429', () => new ApiError(429, 'http.429', 'slow'), t('fw.err.rateLimited')],
    ['a network failure', () => new TypeError('Failed to fetch'), t('fw.unknownError', { code: 'network' })],
  ])('%s after the unmount is said in the page too (its own sentence)', async (_name, make, line) => {
    const d = deferred<unknown>();
    await pageWithAUnmounted(d);
    await act(async () => {
      d.reject(make());
    });
    expect(screen.getByTestId('fw-signals-stale').textContent).toBe(line);
  });

  it('a 401 after the unmount sends the officer to sign-in (the form’s own redirect went with it)', async () => {
    const d = deferred<unknown>();
    await pageWithAUnmounted(d);
    expect(navigate).not.toHaveBeenCalled();
    await act(async () => {
      d.reject(new ApiError(401, 'auth.session_required', 'no'));
    });
    await waitFor(() => expect(navigate).toHaveBeenCalledWith({ to: '/login' }));
    expect(screen.getByTestId('fw-signals-stale').textContent).toBe(t('fw.signIn'));
  });

  it('the worker panel: a failure after the form unmounted is said in the panel, signs in on a 401, and the cache is invalidated', async () => {
    const d = deferred<unknown>();
    reviewFieldWorkerSignal.mockReturnValueOnce(d.promise);
    listFieldWorkerSignalsOf.mockResolvedValue(page([pattern(), pattern({ signal_id: S2 })]));
    const qc = createQueryClient();
    const invalidate = vi.spyOn(qc, 'invalidateQueries');
    renderUi(<WorkerSignals pariwarId={P} fieldWorkerId={W} />, qc);
    fireEvent.click((await screen.findAllByTestId('fw-signal-review-open'))[0]!);
    fill();
    fireEvent.click(screen.getByTestId('fw-signal-review-save'));
    fireEvent.click(screen.getAllByTestId('fw-signal-review-open')[0]!);
    await act(async () => {
      d.reject(new ApiError(401, 'auth.session_required', 'no'));
    });
    expect(screen.getByTestId('fw-worker-signals-stale').textContent).toBe(t('fw.signIn'));
    expect(invalidate).toHaveBeenCalledWith({ queryKey: fieldWorkerSignalsRoot(P) });
    await waitFor(() => expect(navigate).toHaveBeenCalledWith({ to: '/login' }));
  });

  it('Cancel after a RETRYABLE failure asks the list again (the first attempt may have been recorded); after a refusal, or with nothing sent, it does not', async () => {
    reviewFieldWorkerSignal.mockRejectedValueOnce(new ApiError(503, 'something.down', 'down')).mockRejectedValueOnce(new ApiError(422, 'field_worker.signal_note_invalid', 'bad'));
    listFieldWorkerSignals.mockResolvedValue(page([pattern()]));
    renderUi(<SignalsPage pariwarId={P} />);
    const settle = () => new Promise((r) => setTimeout(r, 20));

    fireEvent.click(await screen.findByTestId('fw-signal-review-open'));
    fireEvent.click(screen.getByTestId('fw-signal-review-cancel')); // nothing sent
    await act(settle);
    expect(listFieldWorkerSignals).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByTestId('fw-signal-review-open'));
    fill();
    fireEvent.click(screen.getByTestId('fw-signal-review-save'));
    await screen.findByTestId('fw-signal-review-locked'); // a 5xx: held
    fireEvent.click(screen.getByTestId('fw-signal-review-cancel'));
    await waitFor(() => expect(listFieldWorkerSignals).toHaveBeenCalledTimes(2));

    fireEvent.click(await screen.findByTestId('fw-signal-review-open'));
    fill();
    fireEvent.click(screen.getByTestId('fw-signal-review-save'));
    await screen.findByTestId('fw-signal-review-error'); // a 422: nothing was recorded
    expect(screen.queryByTestId('fw-signal-review-locked')).toBeNull();
    fireEvent.click(screen.getByTestId('fw-signal-review-cancel'));
    await act(settle);
    expect(listFieldWorkerSignals).toHaveBeenCalledTimes(2);
  });

  it('the worker panel: Cancel after a retryable failure invalidates the cache', async () => {
    reviewFieldWorkerSignal.mockRejectedValueOnce(new ApiError(503, 'something.down', 'down'));
    listFieldWorkerSignalsOf.mockResolvedValue(page([pattern()]));
    const qc = createQueryClient();
    const invalidate = vi.spyOn(qc, 'invalidateQueries');
    renderUi(<WorkerSignals pariwarId={P} fieldWorkerId={W} />, qc);
    fireEvent.click(await screen.findByTestId('fw-signal-review-open'));
    fill();
    fireEvent.click(screen.getByTestId('fw-signal-review-save'));
    await screen.findByTestId('fw-signal-review-locked');
    expect(invalidate).not.toHaveBeenCalled();
    fireEvent.click(screen.getByTestId('fw-signal-review-cancel'));
    expect(invalidate).toHaveBeenCalledWith({ queryKey: fieldWorkerSignalsRoot(P) });
  });

  /** The queue after a 503 on Save (held), Cancel pressed: the refresh read is `refetch` — the test settles it by hand. */
  async function cancelAfter503(refetch: unknown) {
    reviewFieldWorkerSignal.mockRejectedValueOnce(new ApiError(503, 'something.down', 'down'));
    listFieldWorkerSignals.mockResolvedValueOnce(page([pattern()])).mockReturnValueOnce(refetch);
    renderUi(<SignalsPage pariwarId={P} />);
    fireEvent.click(await screen.findByTestId('fw-signal-review-open'));
    fill();
    fireEvent.click(screen.getByTestId('fw-signal-review-save'));
    await screen.findByTestId('fw-signal-review-locked');
    fireEvent.click(screen.getByTestId('fw-signal-review-cancel'));
    await waitFor(() => expect(listFieldWorkerSignals).toHaveBeenCalledTimes(2));
  }
  const queueHeading = () => screen.getByRole('heading', { level: 1, name: t('fw.signals.title') });

  it('Cancel after a retryable failure that DID commit: the refresh removes the pattern, and focus goes to the heading — ⛔ the body', async () => {
    const refetch = deferred<unknown>();
    await cancelAfter503(refetch.promise);
    // While the read is out, the officer is still on the button Cancel returned to.
    expect(document.activeElement).toBe(screen.getByTestId('fw-signal-review-open'));
    await act(async () => {
      refetch.resolve(page([])); // the pattern is no longer "not yet looked at"
    });
    await waitFor(() => expect(screen.queryByTestId('fw-signal-item')).toBeNull());
    await waitFor(() => expect(document.activeElement).toBe(queueHeading()));
    expect(document.activeElement).not.toBe(document.body);
  });

  it('…and when the first attempt did NOT commit (the pattern is still listed) focus stays on "Record what you found"; an officer who has moved on keeps their control', async () => {
    const refetch = deferred<unknown>();
    await cancelAfter503(refetch.promise);
    await act(async () => {
      refetch.resolve(page([pattern()]));
    });
    await waitFor(() => expect(listFieldWorkerSignals).toHaveBeenCalledTimes(2));
    await act(() => new Promise((r) => setTimeout(r, 20)));
    expect(document.activeElement).toBe(screen.getByTestId('fw-signal-review-open'));
    expect(document.activeElement).not.toBe(queueHeading());
  });

  it('…and the officer who moved to another control while the refresh was out is not pulled to the heading', async () => {
    const refetch = deferred<unknown>();
    await cancelAfter503(refetch.promise);
    const filter = screen.getByTestId('fw-signals-filter');
    filter.focus();
    expect(document.activeElement).toBe(filter);
    await act(async () => {
      refetch.resolve(page([]));
    });
    await waitFor(() => expect(screen.queryByTestId('fw-signal-item')).toBeNull());
    await act(() => new Promise((r) => setTimeout(r, 20)));
    expect(document.activeElement).toBe(filter);
  });

  it('the worker panel: the same rule — the pattern gone after the refresh ⇒ the panel heading; still listed ⇒ the button keeps focus', async () => {
    reviewFieldWorkerSignal.mockRejectedValue(new ApiError(503, 'something.down', 'down'));
    const refetch = deferred<unknown>();
    listFieldWorkerSignalsOf.mockResolvedValueOnce(page([pattern()])).mockReturnValueOnce(refetch.promise);
    renderUi(<WorkerSignals pariwarId={P} fieldWorkerId={W} />);
    fireEvent.click(await screen.findByTestId('fw-signal-review-open'));
    fill();
    fireEvent.click(screen.getByTestId('fw-signal-review-save'));
    await screen.findByTestId('fw-signal-review-locked');
    fireEvent.click(screen.getByTestId('fw-signal-review-cancel'));
    await waitFor(() => expect(listFieldWorkerSignalsOf).toHaveBeenCalledTimes(2));
    expect(document.activeElement).toBe(screen.getByTestId('fw-signal-review-open'));
    await act(async () => {
      refetch.resolve(page([]));
    });
    await waitFor(() => expect(screen.queryByTestId('fw-signal-item')).toBeNull());
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole('heading', { name: t('fw.signals.panel.title') })));
  });

  it('the worker panel: a pattern that is still listed after the refresh keeps focus on its button', async () => {
    reviewFieldWorkerSignal.mockRejectedValue(new ApiError(503, 'something.down', 'down'));
    const refetch = deferred<unknown>();
    listFieldWorkerSignalsOf.mockResolvedValueOnce(page([pattern()])).mockReturnValueOnce(refetch.promise);
    renderUi(<WorkerSignals pariwarId={P} fieldWorkerId={W} />);
    fireEvent.click(await screen.findByTestId('fw-signal-review-open'));
    fill();
    fireEvent.click(screen.getByTestId('fw-signal-review-save'));
    await screen.findByTestId('fw-signal-review-locked');
    fireEvent.click(screen.getByTestId('fw-signal-review-cancel'));
    await waitFor(() => expect(listFieldWorkerSignalsOf).toHaveBeenCalledTimes(2));
    await act(async () => {
      refetch.resolve(page([pattern({ status: 'reviewed', review: { outcome: 'has_reason', context: null, note: 'x', reviewed_at: '2026-12-24T06:00:00.000Z', reviewed_by_display: 'Meera' } })]));
    });
    await waitFor(() => expect(screen.getByTestId('fw-signal-review')).toBeTruthy()); // listed, now looked at: no button
    await act(() => new Promise((r) => setTimeout(r, 20)));
    expect(screen.queryByTestId('fw-signal-review-open')).toBeNull();
    expect(document.activeElement).not.toBe(screen.getByRole('heading', { name: t('fw.signals.panel.title') }));
  });

  it('a held form keeps focus where it was: Enter on a radio (implicit submit) leaves it focused and NOT `disabled`, in flight and after a retryable failure; a change is ignored', async () => {
    const d = deferred<unknown>();
    reviewFieldWorkerSignal.mockReturnValueOnce(d.promise);
    listFieldWorkerSignals.mockResolvedValue(page([pattern()]));
    renderUi(<SignalsPage pariwarId={P} />);
    fireEvent.click(await screen.findByTestId('fw-signal-review-open'));
    const radio = screen.getByTestId('fw-signal-outcome-has_reason') as HTMLInputElement;
    fireEvent.click(radio);
    fireEvent.change(screen.getByTestId('fw-signal-note'), { target: { value: 'A market day.' } });
    radio.focus();
    expect(document.activeElement).toBe(radio);
    fireEvent.submit(screen.getByTestId('fw-signal-review-form')); // what Enter on a radio does
    expect(screen.getByTestId('fw-signal-review-save').textContent).toBe(t('fw.signals.review.saving'));
    for (const phase of ['in flight', 'after a 5xx']) {
      expect(radio.disabled, phase).toBe(false);
      expect(radio.getAttribute('aria-disabled'), phase).toBe('true');
      expect(document.activeElement, phase).toBe(radio);
      fireEvent.click(screen.getByTestId('fw-signal-outcome-concern_confirmed'));
      expect(radio.checked, phase).toBe(true); // a held group does not change
      expect((screen.getByTestId('fw-signal-outcome-concern_confirmed') as HTMLInputElement).checked, phase).toBe(false);
      if (phase === 'in flight') {
        await act(async () => {
          d.reject(new ApiError(503, 'something.down', 'down'));
        });
        await screen.findByTestId('fw-signal-review-locked');
      }
    }
    const select = screen.getByTestId('fw-signal-context') as HTMLSelectElement;
    select.focus();
    expect(select.disabled).toBe(false);
    expect(document.activeElement).toBe(select);
  });

  it('a held group does not walk focus away with the arrow keys', async () => {
    reviewFieldWorkerSignal.mockRejectedValueOnce(new ApiError(503, 'something.down', 'down'));
    listFieldWorkerSignals.mockResolvedValue(page([pattern()]));
    renderUi(<SignalsPage pariwarId={P} />);
    fireEvent.click(await screen.findByTestId('fw-signal-review-open'));
    fill();
    fireEvent.click(screen.getByTestId('fw-signal-review-save'));
    await screen.findByTestId('fw-signal-review-locked');
    const radio = screen.getByTestId('fw-signal-outcome-partly_explained');
    expect(fireEvent.keyDown(radio, { key: 'ArrowDown' })).toBe(false); // preventDefault was called
    expect(fireEvent.keyDown(radio, { key: 'Tab' })).toBe(true);
  });
  it('a held context select ignores the keys that open or move it (Arrow*, Space, Enter, Home, End, PageUp / PageDown): default prevented, value and focus unchanged; free, it is left alone', async () => {
    const d = deferred<unknown>();
    reviewFieldWorkerSignal.mockReturnValueOnce(d.promise);
    listFieldWorkerSignals.mockResolvedValue(page([pattern()]));
    renderUi(<SignalsPage pariwarId={P} />);
    fireEvent.click(await screen.findByTestId('fw-signal-review-open'));
    fireEvent.click(screen.getByTestId('fw-signal-outcome-has_reason'));
    fireEvent.change(screen.getByTestId('fw-signal-note'), { target: { value: 'A market day.' } });
    const select = screen.getByTestId('fw-signal-context') as HTMLSelectElement;
    fireEvent.change(select, { target: { value: 'crowded_area' } });
    expect(select.value).toBe('crowded_area');
    select.focus();
    const keys = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' ', 'Enter', 'Home', 'End', 'PageUp', 'PageDown'];
    // Free: not held, so no key is stopped (⛔ a guard that always prevents).
    for (const key of keys) expect(fireEvent.keyDown(select, { key }), `free ${key}`).toBe(true);
    fireEvent.submit(screen.getByTestId('fw-signal-review-form'));
    for (const phase of ['in flight', 'after a 5xx']) {
      for (const key of keys) {
        expect(fireEvent.keyDown(select, { key }), `${phase}: ${JSON.stringify(key)}`).toBe(false); // preventDefault was called
        expect(select.value, `${phase}: ${JSON.stringify(key)}`).toBe('crowded_area');
        expect(document.activeElement, `${phase}: ${JSON.stringify(key)}`).toBe(select);
      }
      expect(fireEvent.keyDown(select, { key: 'Tab' }), phase).toBe(true); // Tab still leaves the control
      if (phase === 'in flight') {
        await act(async () => {
          d.reject(new ApiError(503, 'something.down', 'down'));
        });
        await screen.findByTestId('fw-signal-review-locked');
      }
    }
    fireEvent.change(select, { target: { value: 'other' } });
    expect(select.value).toBe('crowded_area'); // a held change is ignored (the controlled value snaps back)
  });
});

describe('Story 13.6 review round 3 — `useShowMore` forgets a focus it never found', () => {
  /** `useShowMore` over a hand-made list: a button, and a `<ul>` whose `<li>`s the test adds — the page's DOM without the page. */
  const made: HTMLElement[] = [];
  afterEach(() => {
    for (const el of made.splice(0)) el.remove();
  });
  function harness(initial: { isFetching: boolean; itemCount: number; viewKey?: string }) {
    const button = document.body.appendChild(document.createElement('button'));
    const ul = document.body.appendChild(document.createElement('ul'));
    const headingEl = document.body.appendChild(document.createElement('h1'));
    made.push(button, ul, headingEl);
    const addItems = (n: number) => {
      while (ul.children.length < n) {
        const li = ul.appendChild(document.createElement('li'));
        li.tabIndex = -1;
      }
    };
    addItems(initial.itemCount);
    const heading = { current: headingEl };
    const fetchNextPage = async () => ({ isError: false, hasNextPage: false, data: { pages: [{ items: [1, 2, 3] }] } });
    const props = (o: { isFetching: boolean; itemCount: number; viewKey?: string }) => ({
      query: { hasNextPage: false, isFetchingNextPage: false, isFetching: o.isFetching, fetchNextPage },
      viewKey: o.viewKey ?? 'A',
      itemCount: o.itemCount,
    });
    const hook = renderHook((p: ReturnType<typeof props>) => useShowMore(p.query, p.viewKey, p.itemCount, heading), { initialProps: props(initial) });
    hook.result.current.buttonRef.current = button;
    hook.result.current.listRef.current = ul;
    button.focus();
    return { hook, button, ul, addItems, props };
  }
  const clickLastPage = async (h: ReturnType<typeof harness>) => {
    expect(document.activeElement).toBe(h.button);
    await act(async () => {
      h.hook.result.current.showMore(); // the last page: 2 patterns more than the 1 loaded — focus is owed to index 1
    });
  };

  it('positive control: a settled list that has the new pattern gets focus on it', async () => {
    const h = harness({ isFetching: true, itemCount: 1 });
    await clickLastPage(h);
    h.button.blur();
    h.addItems(3);
    h.hook.rerender(h.props({ isFetching: false, itemCount: 3 }));
    expect(document.activeElement).toBe(h.ul.children[1]);
  });

  it('the officer asked about ANOTHER list (the view key changed): the focus owed for the old one is dropped — a later change of the count does not pull focus', async () => {
    const h = harness({ isFetching: true, itemCount: 1 });
    await clickLastPage(h);
    h.addItems(3); // an unrelated <li> exists at the owed index
    h.button.blur();
    h.hook.rerender(h.props({ isFetching: true, itemCount: 1, viewKey: 'B' }));
    h.hook.rerender(h.props({ isFetching: false, itemCount: 3, viewKey: 'B' }));
    expect(document.activeElement).toBe(document.body);
  });

  it('the list settled SHORT of the owed index (a refresh shrank it): the focus owed is dropped — a later growth does not pull focus', async () => {
    const h = harness({ isFetching: false, itemCount: 1 });
    await clickLastPage(h); // settled at once, and index 1 is past the 1 pattern shown
    h.button.blur();
    h.addItems(3);
    h.hook.rerender(h.props({ isFetching: false, itemCount: 3 }));
    expect(document.activeElement).toBe(document.body);
  });

  it('a read still in flight keeps the focus owed (the page has not rendered yet) — only a SETTLED list gives up', async () => {
    const h = harness({ isFetching: true, itemCount: 1 });
    await clickLastPage(h);
    h.hook.rerender(h.props({ isFetching: true, itemCount: 1 })); // still reading, still short
    h.button.blur();
    h.addItems(3);
    h.hook.rerender(h.props({ isFetching: false, itemCount: 3 }));
    expect(document.activeElement).toBe(h.ul.children[1]);
  });
});

describe('Story 13.6 review round 2 — a 409 `authorization_stale` (the worker’s district changed)', () => {
  it('on the review form: its own sentence in the PAGE, the form gone, the list asked again — ⛔ the approvals’ "Reload and try again"', async () => {
    reviewFieldWorkerSignal.mockRejectedValue(new ApiError(409, 'field_worker.authorization_stale', 'moved'));
    listFieldWorkerSignals.mockResolvedValue(page([pattern()]));
    renderUi(<SignalsPage pariwarId={P} />);
    fireEvent.click(await screen.findByTestId('fw-signal-review-open'));
    const calls = listFieldWorkerSignals.mock.calls.length;
    fireEvent.click(screen.getByTestId('fw-signal-outcome-partly_explained'));
    fireEvent.change(screen.getByTestId('fw-signal-note'), { target: { value: 'x' } });
    fireEvent.click(screen.getByTestId('fw-signal-review-save'));
    await waitFor(() => expect(screen.getByTestId('fw-signals-stale').textContent).toBe(t('fw.signals.review.moved')));
    expect(screen.getByTestId('fw-signals-stale').textContent).toBe('This worker is in another district now. Reload to see the patterns you can record.');
    expect(screen.getByTestId('fw-signals-stale').textContent).not.toBe(t('fw.approvals.moved'));
    expect(screen.queryByTestId('fw-signal-review-form')).toBeNull();
    await waitFor(() => expect(listFieldWorkerSignals.mock.calls.length).toBeGreaterThan(calls));
  });

  it('on the worker panel’s read: its own sentence, with a retry (the gate re-reads the district on the next try)', async () => {
    listFieldWorkerSignalsOf.mockRejectedValue(new ApiError(409, 'field_worker.authorization_stale', 'moved'));
    renderUi(<WorkerSignals pariwarId={P} fieldWorkerId={W} />);
    const line = (await screen.findByTestId('fw-worker-signals-error')).textContent;
    expect(line).toBe(t('fw.signals.panel.moved'));
    expect(line).toBe('This worker is in another district now. Try again to see the patterns you are allowed to see.');
    expect(line).not.toBe(t('fw.approvals.moved'));
    expect(screen.getByTestId('fw-worker-signals-retry')).toBeTruthy();
  });
});

describe('Story 13.6 review round 2 — a note with no visible character (the shared `hasVisibleCharacter`)', () => {
  const INVISIBLE = {
    'Hangul filler U+3164': String.fromCharCode(0x3164),
    'braille blank U+2800': String.fromCharCode(0x2800),
    'variation selector U+FE0F': String.fromCharCode(0xfe0f),
    'combining grapheme joiner U+034F': String.fromCharCode(0x034f),
    'a mix of them': String.fromCharCode(0x3164, 0x2800, 0xfe0f, 0x034f, 0x200b, 0x0020),
  };

  it.each(Object.entries(INVISIBLE))('%s alone is blank: "Write a note." and nothing is sent', async (_name, blank) => {
    listFieldWorkerSignals.mockResolvedValue(page([pattern()]));
    renderUi(<SignalsPage pariwarId={P} />);
    fireEvent.click(await screen.findByTestId('fw-signal-review-open'));
    fireEvent.click(screen.getByTestId('fw-signal-outcome-partly_explained'));
    fireEvent.change(screen.getByTestId('fw-signal-note'), { target: { value: blank } });
    fireEvent.click(screen.getByTestId('fw-signal-review-save'));
    expect(screen.getByTestId('fw-signal-review-error').textContent).toBe(t('fw.signals.review.noteRequired'));
    expect(reviewFieldWorkerSignal).not.toHaveBeenCalled();
  });

  it('a Devanagari note is accepted and sent whole', async () => {
    reviewFieldWorkerSignal.mockResolvedValue(SAVED);
    listFieldWorkerSignals.mockResolvedValue(page([pattern()]));
    renderUi(<SignalsPage pariwarId={P} />);
    fireEvent.click(await screen.findByTestId('fw-signal-review-open'));
    fireEvent.click(screen.getByTestId('fw-signal-outcome-partly_explained'));
    const hindi = 'मेले का दिन'; // words with combining marks and a virama
    fireEvent.change(screen.getByTestId('fw-signal-note'), { target: { value: hindi } });
    fireEvent.click(screen.getByTestId('fw-signal-review-save'));
    await waitFor(() => expect(reviewFieldWorkerSignal).toHaveBeenCalledTimes(1));
    expect(reviewFieldWorkerSignal.mock.calls[0]![3]).toEqual({ outcome: 'partly_explained', note: hindi });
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
      (k) => k.startsWith('fw.err.signal') || k === 'fw.reason.conduct' || k === 'fw.reason.fraud_confirmed' || k === 'fw.actions.end.barred' || k === 'fw.signals.review.noAccess' || k === 'fw.signals.panel.noAccess' || k === 'fw.signals.review.locked' || k === 'fw.signals.review.moved' || k === 'fw.signals.panel.moved' || k === 'fw.signals.retrying',
    );
    // The set is pinned, so a renamed or dropped key fails here instead of quietly shrinking the guard.
    expect(keys.sort()).toEqual(
      ['fw.actions.end.barred', 'fw.err.signalAlreadyReviewed', 'fw.err.signalContextInvalid', 'fw.err.signalNotFound', 'fw.err.signalNoteInvalid', 'fw.reason.conduct', 'fw.reason.fraud_confirmed', 'fw.signals.panel.moved', 'fw.signals.panel.noAccess', 'fw.signals.retrying', 'fw.signals.review.locked', 'fw.signals.review.moved', 'fw.signals.review.noAccess'].sort(),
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

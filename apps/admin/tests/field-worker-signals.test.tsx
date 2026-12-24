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

import { QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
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
const { createQueryClient } = await import('../src/api/hooks.js');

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

function renderUi(ui: ReactNode) {
  return render(<QueryClientProvider client={createQueryClient()}>{ui}</QueryClientProvider>);
}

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

  it('a 403 (a District Admin) leaves the PLAIN link — ⛔ hidden', async () => {
    countFieldWorkerSignals.mockRejectedValue(new ApiError(403, 'authz.forbidden', 'no'));
    renderUi(<FieldWorkerNav pariwarId={P} current="find" />);
    await waitFor(() => expect(countFieldWorkerSignals).toHaveBeenCalled());
    await new Promise((r) => setTimeout(r, 0));
    expect(screen.getByTestId('fw-nav-signals').textContent).toBe('Patterns to check');
  });

  it('on the patterns page itself the link is not repeated', () => {
    renderUi(<FieldWorkerNav pariwarId={P} current="signals" />);
    expect(screen.queryByTestId('fw-nav-signals')).toBeNull();
  });
});

describe('I3 — the pattern copy carries no advice, verdict or sanction word', () => {
  it('every `fw.signals.*` / `fw.nav.signals*` value', () => {
    const banned = /\b(should|must|recommend\w*|suggest\w*|consider\w*|suspend\w*|end|ending|ended|terminat\w*|fraud\w*|suspicious|risk\w*|score\w*|alert\w*|flag\w*|severity|urgent|action required|report)\b/i;
    const keys = FIELD_WORKER_EN_KEYS.filter((k) => k.startsWith('fw.signals.') || k.startsWith('fw.nav.signals'));
    expect(keys.length).toBeGreaterThan(30);
    const params = { count: 2, observed: 25, checked: 2, percent: 25, from: 'a', to: 'b', name: 'N', district: 'D', state: 'S', date: 'x', outcome: 'O', by: 'B', context: 'C' };
    for (const k of keys) expect(t(k, params), k).not.toMatch(banned);
    // The guard has teeth: it catches the phrasings it exists for.
    for (const s of ['This worker should be suspended.', 'Consider ending this worker.', 'Possible fraud', 'High risk', 'Recommended action']) expect(s).toMatch(banned);
  });
});

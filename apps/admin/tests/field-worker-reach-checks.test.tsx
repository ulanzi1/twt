// Story 13.6a (Tasks 5, 6; AC6–AC8, AC11; I1) — "People who cannot be reached" against a mocked client:
//   · opens on "All districts", not yet answered; a district and the view ask for exactly that; a 403 says to choose a district you manage;
//   · a line: who, where, when they joined, which worker asked and when; an answered one: the answer, by whom, when, and ⛔ any act;
//   · the page says what an answer does NOT do, and where a death goes;
//   · the answer: three choices, ⛔ one pre-selected, ⛔ anything typed; ONE key per attempt (a retry of the same choice keeps it, the choice is held); saved ⇒
//     said in the page, the list asked again, focus on the heading; already answered ⇒ the page's alert;
//   · the number: one press each, shown and hidden, gone when the tab is hidden, a late answer dropped, ⛔ in the query cache;
//   · the nav: the count is asked ONLY after the patterns count answered; a District Admin sees the plain link, and nothing is asked for them.

import { QueryClientProvider, type QueryClient } from '@tanstack/react-query';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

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

const api = vi.hoisted(() => ({
  listFieldWorkerReachChecks: vi.fn(),
  countFieldWorkerReachChecks: vi.fn(),
  closeFieldWorkerReachCheck: vi.fn(),
  showReachCheckMobile: vi.fn(),
  countFieldWorkerSignals: vi.fn(),
  getFieldWorkerDistricts: vi.fn(),
  listFieldWorkerNotices: vi.fn(),
}));
vi.mock('../src/api/client.js', async (importOriginal) => ({ ...(await importOriginal<Record<string, unknown>>()), ...api }));

const { ReachChecksPage } = await import('../src/modules/field-workers/index.js');
const { FieldWorkerNav } = await import('../src/modules/field-workers/FieldWorkerNav.js');
const { FIELD_WORKER_EN_KEYS } = await import('../src/modules/field-workers/i18n-en.js');
const { ApiError } = await import('../src/api/client.js');
const { createQueryClient } = await import('../src/api/hooks.js');

const P = '11111111-1111-4111-8111-111111111111';
const W = '00000000-0000-4000-8000-000000000001';
const C1 = '00000000-0000-4000-8000-0000000000c1';
const C2 = '00000000-0000-4000-8000-0000000000c2';
const check = (o: Record<string, unknown> = {}) => ({
  check_id: C1, person_name: 'Sita Devi', person_district: 'Nalanda', joined_on: '2026-12-01', field_worker_id: W, field_worker_name: 'Ramesh Kumar', field_worker_state: 'active',
  asked_on: '2026-12-20', status: 'open', answer: null, ...o,
});
const answered = check({ check_id: C2, status: 'checked', answer: { outcome: 'not_reached', checked_at: '2026-12-21T06:00:00.000Z', checked_by_display: 'Meera' } });
const page = (items: unknown[], next_cursor: string | null = null) => ({ items, next_cursor });
const refusal = (status: number, code: string) => new ApiError(status, code, 'no');

function renderUi(ui: ReactNode, qc: QueryClient = createQueryClient()) {
  render(<QueryClientProvider client={qc}>{ui}</QueryClientProvider>);
  return qc;
}
async function openPage(items: unknown[] = [check()]) {
  api.listFieldWorkerReachChecks.mockResolvedValue(page(items));
  const qc = renderUi(<ReachChecksPage pariwarId={P} />);
  await screen.findAllByTestId('fw-reach-item');
  return qc;
}
const byId = (id: string) => screen.getByTestId(id);
const choose = (o: string) => fireEvent.click(byId(`fw-reach-outcome-${o}`));

beforeEach(() => {
  vi.resetAllMocks();
  api.getFieldWorkerDistricts.mockResolvedValue({ districts: ['Gaya', 'Patna'], districts_truncated: false });
  api.listFieldWorkerNotices.mockResolvedValue({ items: [], next_cursor: null });
  api.countFieldWorkerSignals.mockResolvedValue({ open_count: 0 });
  api.countFieldWorkerReachChecks.mockResolvedValue({ open_count: 4 });
});

describe('Story 13.6a — the list', () => {
  it('opens on every district, not yet answered; a district and the view ask for exactly that; it says what an answer does not do, and where a death goes', async () => {
    await openPage();
    expect(api.listFieldWorkerReachChecks).toHaveBeenLastCalledWith(P, { status: 'open' });
    expect(byId('fw-reach-help').textContent).toBe('What you record changes nothing else: not the person’s membership, not the worker, not anyone’s credit.');
    expect(byId('fw-reach-died').textContent).toBe('If you learn the person has died, do not record it here. Ask the helpline to start a claim.');
    await screen.findByRole('option', { name: 'Gaya' });
    const select = byId('fw-reach-district') as HTMLSelectElement;
    fireEvent.change(select, { target: { value: [...select.options].find((o) => o.textContent === 'Gaya')!.value } });
    await waitFor(() => expect(api.listFieldWorkerReachChecks).toHaveBeenLastCalledWith(P, { district: 'Gaya', status: 'open' }));
    fireEvent.change(byId('fw-reach-view'), { target: { value: 'checked' } });
    await waitFor(() => expect(api.listFieldWorkerReachChecks).toHaveBeenLastCalledWith(P, { district: 'Gaya', status: 'checked' }));
  });

  it('a line says who, where, when they joined, which worker asked and when; an answered one the answer, by whom and when — ⛔ a button', async () => {
    await openPage([check(), answered, check({ check_id: W, person_name: null, person_district: null, joined_on: null })]);
    const [open, done, bare] = screen.getAllByTestId('fw-reach-item');
    expect(within(open!).getByTestId('fw-reach-person').textContent).toBe('Sita Devi · Nalanda');
    expect(open!.textContent).toContain('Joined 1 Dec 2026');
    expect(within(open!).getByTestId('fw-reach-worker').textContent).toBe('Ramesh Kumar (Active) said on 20 Dec 2026 that they cannot reach this person');
    expect(within(done!).getByTestId('fw-reach-answer').textContent).toBe('We could not reach the person — recorded by Meera, 21 Dec 2026');
    expect(within(done!).queryAllByRole('button')).toEqual([]);
    expect(within(bare!).getByTestId('fw-reach-person').textContent).toBe('Name not available · District not given');
  });

  it('a 403 on every district says to choose one you manage; a 503 can be tried again; nobody ⇒ it says so', async () => {
    api.listFieldWorkerReachChecks.mockRejectedValueOnce(refusal(403, 'authz.forbidden'));
    renderUi(<ReachChecksPage pariwarId={P} />);
    expect((await screen.findByTestId('fw-reach-error')).textContent).toBe('Choose a district you manage to see these people.');
    expect(screen.queryByTestId('fw-reach-retry')).toBeNull();
    api.listFieldWorkerReachChecks.mockRejectedValueOnce(refusal(503, 'field_worker.decrypt_unavailable')).mockResolvedValueOnce(page([]));
    fireEvent.change(byId('fw-reach-view'), { target: { value: 'checked' } });
    fireEvent.click(await screen.findByTestId('fw-reach-retry'));
    expect((await screen.findByTestId('fw-reach-empty')).textContent).toBe('There is nobody here.');
  });

  it('"Show more" asks with the cursor and says "More people shown." — its own words, ⛔ the patterns’', async () => {
    api.listFieldWorkerReachChecks.mockResolvedValueOnce(page([check()], 'next')).mockResolvedValueOnce(page([check({ check_id: C2 })]));
    renderUi(<ReachChecksPage pariwarId={P} />);
    fireEvent.click(await screen.findByTestId('fw-reach-more'));
    await waitFor(() => expect(screen.getAllByTestId('fw-reach-item')).toHaveLength(2));
    expect(api.listFieldWorkerReachChecks).toHaveBeenLastCalledWith(P, { status: 'open', cursor: 'next' });
    expect(byId('fw-reach-more-status').textContent).toBe('More people shown.');
  });
});

describe('Story 13.6a — the answer (AC8)', () => {
  it('three choices, ⛔ one pre-selected, ⛔ anything to type; Save with none asks for one and sends nothing; Cancel gives focus back', async () => {
    await openPage();
    fireEvent.click(byId('fw-reach-open'));
    const form = byId('fw-reach-form');
    expect(within(form).getAllByRole('radio').map((r) => (r as HTMLInputElement).checked)).toEqual([false, false, false]);
    expect(within(form).getAllByRole('radio').map((r) => r.closest('label')!.textContent)).toEqual(['We reached the person', 'We could not reach the person', 'Closed for another reason']);
    expect(within(form).queryAllByRole('textbox')).toEqual([]);
    expect(form.textContent).toContain('Ask the helpline to start a claim.');
    fireEvent.click(byId('fw-reach-save'));
    expect(byId('fw-reach-form-error').textContent).toBe('Choose what happened.');
    expect(api.closeFieldWorkerReachCheck).not.toHaveBeenCalled();
    fireEvent.click(byId('fw-reach-cancel'));
    expect(document.activeElement).toBe(byId('fw-reach-open'));
    expect(api.listFieldWorkerReachChecks).toHaveBeenCalledTimes(1);
  });

  it('saved ⇒ said in the PAGE, the list asked again, focus on the heading; a retry after a 503 keeps the key and holds the choice', async () => {
    await openPage();
    fireEvent.click(byId('fw-reach-open'));
    choose('not_reached');
    api.closeFieldWorkerReachCheck.mockRejectedValueOnce(refusal(503, 'service_unavailable')).mockResolvedValueOnce({ check_id: C1, status: 'checked', outcome: 'not_reached', checked_at: '2026-12-21T06:00:00.000Z' });
    fireEvent.click(byId('fw-reach-save'));
    await screen.findByTestId('fw-reach-form-error');
    choose('reached');
    expect((byId('fw-reach-outcome-not_reached') as HTMLInputElement).checked).toBe(true);
    api.listFieldWorkerReachChecks.mockResolvedValue(page([]));
    fireEvent.click(byId('fw-reach-save'));
    await waitFor(() => expect(byId('fw-reach-done').textContent).toBe('Saved. We could not reach the person.'));
    const calls = api.closeFieldWorkerReachCheck.mock.calls;
    expect(calls.map((c) => c.slice(0, 4))).toEqual([[P, W, C1, 'not_reached'], [P, W, C1, 'not_reached']]);
    expect(calls[0]![4]).toBe(calls[1]![4]);
    await screen.findByTestId('fw-reach-empty');
    expect(document.activeElement).toBe(screen.getByRole('heading', { level: 1 }));
  });

  // The browser pass (Chromium and WebKit) found focus on the page body here: the line goes with the button Cancel gave focus back to.
  it('Cancel after a lost reply that WAS saved: the list is asked again, the line goes, and focus moves to the heading; a line that stays keeps it', async () => {
    for (const gone of [true, false]) {
      await openPage();
      fireEvent.click(byId('fw-reach-open'));
      choose('reached');
      api.closeFieldWorkerReachCheck.mockRejectedValueOnce(new TypeError('Failed to fetch'));
      fireEvent.click(byId('fw-reach-save'));
      await screen.findByTestId('fw-reach-form-error');
      const before = api.listFieldWorkerReachChecks.mock.calls.length;
      if (gone) api.listFieldWorkerReachChecks.mockResolvedValue(page([]));
      fireEvent.click(byId('fw-reach-cancel'));
      await waitFor(() => expect(api.listFieldWorkerReachChecks.mock.calls.length).toBe(before + 1));
      if (gone) await screen.findByTestId('fw-reach-empty');
      await waitFor(() => expect(document.activeElement).toBe(gone ? screen.getByRole('heading', { level: 1 }) : byId('fw-reach-open')));
      cleanup();
    }
  });

  it.each([
    [409, 'field_worker.reach_check_already_closed', 'This was already answered, or the worker has reached the person. The list has been refreshed.'],
    [404, 'field_worker.reach_check_not_found', 'This person is no longer on the list. The list has been refreshed.'],
    [409, 'field_worker.authorization_stale', 'This worker is in another district now. The list has been refreshed.'],
  ])('%i %s ⇒ said in the page’s alert, which outlives the line, and the list asked again', async (status, code, words) => {
    await openPage();
    fireEvent.click(byId('fw-reach-open'));
    choose('reached');
    api.closeFieldWorkerReachCheck.mockRejectedValueOnce(refusal(status, code));
    api.listFieldWorkerReachChecks.mockResolvedValue(page([]));
    fireEvent.click(byId('fw-reach-save'));
    await screen.findByTestId('fw-reach-empty');
    expect(byId('fw-reach-stale').textContent).toBe(words);
    expect(words).not.toMatch(/died|death|removed|erased/i); // ⛔ why
  });

  it('the view changed mid-save: the answer IS recorded, so the page says it and asks the list again', async () => {
    await openPage();
    fireEvent.click(byId('fw-reach-open'));
    choose('closed_other');
    let done!: (v: unknown) => void;
    api.closeFieldWorkerReachCheck.mockReturnValueOnce(new Promise((r) => (done = r)));
    fireEvent.click(byId('fw-reach-save'));
    api.listFieldWorkerReachChecks.mockResolvedValue(page([answered]));
    fireEvent.change(byId('fw-reach-view'), { target: { value: 'checked' } });
    await screen.findByTestId('fw-reach-answer');
    const before = api.listFieldWorkerReachChecks.mock.calls.length;
    await act(async () => done({}));
    await waitFor(() => expect(byId('fw-reach-done').textContent).toBe('Saved. Closed for another reason.'));
    expect(api.listFieldWorkerReachChecks.mock.calls.length).toBeGreaterThan(before);
  });
});

describe('Story 13.6a — code review', () => {
  const save = (item: HTMLElement) => {
    fireEvent.click(within(item).getByTestId('fw-reach-open'));
    choose('reached');
    fireEvent.click(byId('fw-reach-save'));
  };

  it('"Show more" pressed while the list is being read again after an answer does ⛔ cancel that read: the answered line goes', async () => {
    api.listFieldWorkerReachChecks.mockResolvedValueOnce(page([check()], 'next'));
    renderUi(<ReachChecksPage pariwarId={P} />);
    const item = await screen.findByTestId('fw-reach-item');
    let reread!: (v: unknown) => void;
    api.listFieldWorkerReachChecks.mockReturnValueOnce(new Promise((r) => (reread = r)));
    api.closeFieldWorkerReachCheck.mockResolvedValueOnce({});
    save(item);
    await waitFor(() => expect(api.listFieldWorkerReachChecks).toHaveBeenCalledTimes(2));
    await waitFor(() => expect(byId('fw-reach-more').getAttribute('aria-disabled')).toBe('true'));
    fireEvent.click(byId('fw-reach-more'));
    await act(async () => reread(page([check({ check_id: C2 })])));
    await waitFor(() => expect(screen.getByTestId('fw-reach-item').getAttribute('data-check-id')).toBe(C2));
    expect(api.listFieldWorkerReachChecks).toHaveBeenCalledTimes(2);
  });

  it('a saved line offers ⛔ number and ⛔ form, even when the list cannot be read again', async () => {
    await openPage();
    api.listFieldWorkerReachChecks.mockRejectedValue(refusal(503, 'field_worker.decrypt_unavailable'));
    api.closeFieldWorkerReachCheck.mockResolvedValueOnce({});
    save(byId('fw-reach-item'));
    await screen.findByTestId('fw-reach-error');
    expect(byId('fw-reach-item')).toBeTruthy(); // the line is still there
    for (const id of ['fw-reach-form', 'fw-reach-open', 'fw-reach-mobile']) expect(screen.queryByTestId(id), id).toBeNull();
  });

  it('the same "Saved" line a second time is a new node, so it is read again', async () => {
    const two = [check(), check({ check_id: C2 })];
    await openPage(two);
    api.closeFieldWorkerReachCheck.mockResolvedValue({});
    save(screen.getAllByTestId('fw-reach-item')[0]!);
    await waitFor(() => expect(byId('fw-reach-done').textContent).toBe('Saved. We reached the person.'));
    const first = byId('fw-reach-done').firstElementChild;
    await waitFor(() => expect(within(screen.getAllByTestId('fw-reach-item')[1]!).queryByTestId('fw-reach-open')).not.toBeNull());
    save(screen.getAllByTestId('fw-reach-item')[1]!);
    await waitFor(() => expect(byId('fw-reach-done').firstElementChild).not.toBe(first));
    expect(byId('fw-reach-done').textContent).toBe('Saved. We reached the person.');
  });

  it('a name that cannot be read says so in this page’s own words, ⛔ "do not approve"', async () => {
    api.listFieldWorkerReachChecks.mockRejectedValueOnce(refusal(500, 'field_worker.identity_unreadable'));
    renderUi(<ReachChecksPage pariwarId={P} />);
    expect((await screen.findByTestId('fw-reach-error')).textContent).toBe('A stored name cannot be read. Tell the maintainer.');
  });

  it('a second press on "Show mobile number" before the first answer asks for ⛔ second showing', async () => {
    await openPage();
    api.showReachCheckMobile.mockReturnValue(new Promise(() => {}));
    fireEvent.click(byId('fw-reach-mobile'));
    fireEvent.click(byId('fw-reach-mobile'));
    expect(api.showReachCheckMobile).toHaveBeenCalledTimes(1);
  });
});

describe('Story 13.6a — the number (AC11)', () => {
  const MOBILE = '+919876543210';
  const button = () => byId('fw-reach-mobile');

  it('nothing is asked until the press; each press is one showing; Hide and a hidden tab take it away; ⛔ in the query cache', async () => {
    const qc = await openPage();
    expect(api.showReachCheckMobile).not.toHaveBeenCalled();
    expect(button().textContent).toBe('Show mobile number for Sita Devi');
    api.showReachCheckMobile.mockResolvedValue({ mobile: MOBILE });
    fireEvent.click(button());
    await waitFor(() => expect(byId('fw-reach-mobile-answer').textContent).toBe(`Mobile number: ${MOBILE}`));
    expect(api.showReachCheckMobile).toHaveBeenCalledWith(P, W, C1);
    expect(JSON.stringify([qc.getQueryCache().getAll().map((x) => x.state.data), qc.getMutationCache().getAll()])).not.toContain('9876543210');
    fireEvent.click(button());
    expect(byId('fw-reach-mobile-answer').textContent).toBe('');
    fireEvent.click(button());
    await waitFor(() => expect(byId('fw-reach-mobile-answer').textContent).toContain(MOBILE));
    expect(api.showReachCheckMobile).toHaveBeenCalledTimes(2);
    const hidden = vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden');
    act(() => void document.dispatchEvent(new Event('visibilitychange')));
    hidden.mockRestore();
    expect(byId('fw-reach-mobile-answer').textContent).toBe('');
  });

  it('an answer that arrives after the tab was hidden is dropped', async () => {
    await openPage();
    let done!: (v: unknown) => void;
    api.showReachCheckMobile.mockReturnValueOnce(new Promise((r) => (done = r)));
    fireEvent.click(button());
    const hidden = vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden');
    act(() => void document.dispatchEvent(new Event('visibilitychange')));
    hidden.mockRestore();
    await act(async () => done({ mobile: MOBILE }));
    expect(byId('fw-reach-mobile-answer').textContent).toBe('');
  });

  it.each([
    [503, 'field_worker.audit_unavailable', 'This could not be recorded, so it was not shown. Please try again shortly.'],
    [503, 'field_worker.decrypt_unavailable', 'The number cannot be read just now. Please try again shortly.'],
    [403, 'authz.forbidden', 'You are not allowed to do this for this worker’s people. A District Admin can do it only in the worker’s own district.'],
  ])('%i %s ⇒ its words beside the button', async (status, code, words) => {
    await openPage();
    api.showReachCheckMobile.mockRejectedValueOnce(refusal(status, code));
    fireEvent.click(button());
    await waitFor(() => expect(byId('fw-reach-mobile-answer').textContent).toBe(words));
    expect(button()).toHaveProperty('textContent', 'Show mobile number for Sita Devi');
  });

  it('already answered by another officer ⇒ the page says so and asks the list again', async () => {
    await openPage();
    api.showReachCheckMobile.mockRejectedValueOnce(refusal(409, 'field_worker.reach_check_already_closed'));
    api.listFieldWorkerReachChecks.mockResolvedValue(page([]));
    fireEvent.click(button());
    await screen.findByTestId('fw-reach-empty');
    expect(byId('fw-reach-stale').textContent).toContain('already answered');
    expect(document.activeElement).toBe(screen.getByRole('heading', { level: 1 }));
  });
});

describe('Story 13.6a — the nav link', () => {
  it('a Pariwar-level reader sees the count, asked only once the patterns count has answered', async () => {
    let patterns!: (v: unknown) => void;
    api.countFieldWorkerSignals.mockReturnValueOnce(new Promise((r) => (patterns = r)));
    renderUi(<FieldWorkerNav pariwarId={P} current="find" />);
    expect(byId('fw-nav-reach').textContent).toBe('People who cannot be reached');
    expect(byId('fw-nav-reach').getAttribute('href')).toBe(`/p/${P}/field-workers/not-reached`);
    expect(api.countFieldWorkerReachChecks).not.toHaveBeenCalled();
    await act(async () => patterns({ open_count: 0 }));
    await waitFor(() => expect(byId('fw-nav-reach').textContent).toBe('People who cannot be reached (4)'));
  });

  it('a District Admin (the patterns count is refused) sees the PLAIN link, and this count is never asked', async () => {
    api.countFieldWorkerSignals.mockRejectedValue(refusal(403, 'authz.forbidden'));
    const qc = renderUi(<FieldWorkerNav pariwarId={P} current="find" />);
    await waitFor(() => expect(api.countFieldWorkerSignals).toHaveBeenCalled());
    await waitFor(() => expect(qc.isFetching()).toBe(0));
    expect(byId('fw-nav-reach').textContent).toBe('People who cannot be reached');
    expect(api.countFieldWorkerReachChecks).not.toHaveBeenCalled();
  });

  it('the copy exists for every key the page builds from a value', () => {
    for (const o of ['reached', 'not_reached', 'closed_other']) expect(FIELD_WORKER_EN_KEYS).toContain(`fw.reach.outcome.${o}`);
    for (const v of ['open', 'checked']) expect(FIELD_WORKER_EN_KEYS).toContain(`fw.reach.view.${v}`);
  });
});

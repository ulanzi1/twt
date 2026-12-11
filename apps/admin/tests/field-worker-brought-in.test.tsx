// Story 13.4 (Task 6.3; AC9, AC12; RP4, RP5; I7) — "Members brought in" against a mocked client:
//   · NOTHING is fetched before a choice; "Whole Pariwar" asks for no district, a district asks for exactly that district;
//   · a 403 on the whole Pariwar says "Choose your own district to see its workers.";
//   · `opens_member_lines: false` ⇒ ⛔ a link to a worker's members and ⛔ a flags request; true ⇒ both, and "Showing the newest 200."
//     when exactly 200 came back;
//   · the shares are whole percentages rounded DOWN (199 of 200 ⇒ "99%") and "—" with nothing to divide by;
//   · the totals come from the FIRST page and stay after "Load more"; a failed next page keeps the rows;
//   · the empty, 401, key-service and refused-cursor states;
//   · the worker page: a nameless line reads "Name removed at the member's request" (⛔ "[anonymized]"); the status filter asks again
//     with that status; another worker starts at "All" again (the route's key);
//   · I7 — ⛔ money words in the NEW copy keys.

import { QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

let params: Record<string, string> = {};
const navigate = vi.fn();
vi.mock('@tanstack/react-router', () => ({
  Link: (p: { children: ReactNode; to: string; params?: Record<string, string>; 'data-testid'?: string }) => (
    <a href={Object.entries(p.params ?? {}).reduce((u, [k, v]) => u.replace(`$${k}`, v), p.to)} data-testid={p['data-testid']}>
      {p.children}
    </a>
  ),
  Outlet: () => null,
  useNavigate: () => navigate,
  useParams: () => params,
  useRouter: () => ({ invalidate: vi.fn() }),
}));

const getFieldWorkersBroughtIn = vi.fn();
const getFieldWorkerBroughtInMembers = vi.fn();
const getFieldWorkerAllocationFlags = vi.fn();
const getFieldWorkerDistricts = vi.fn();
const listFieldWorkerNotices = vi.fn();
vi.mock('../src/api/client.js', async (importOriginal) => {
  const actual = await importOriginal<Record<string, unknown>>();
  return {
    ...actual,
    getSession: async () => ({ userId: '11111111-1111-4111-8111-111111111111', nationalGrants: [] }),
    getFieldWorkersBroughtIn: (...a: unknown[]) => getFieldWorkersBroughtIn(...a),
    getFieldWorkerBroughtInMembers: (...a: unknown[]) => getFieldWorkerBroughtInMembers(...a),
    getFieldWorkerAllocationFlags: (...a: unknown[]) => getFieldWorkerAllocationFlags(...a),
    getFieldWorkerDistricts: (...a: unknown[]) => getFieldWorkerDistricts(...a),
    listFieldWorkerNotices: (...a: unknown[]) => listFieldWorkerNotices(...a),
  };
});

const { MembersBroughtInPage } = await import('../src/modules/field-workers/index.js');
const { FieldWorkerBroughtInWorkerRoute } = await import('../src/routes/FieldWorkerBroughtInWorkerRoute.js');
const { resolveEn: t, FIELD_WORKER_EN_KEYS } = await import('../src/modules/field-workers/i18n-en.js');
const { wholeSharePct } = await import('../src/modules/field-workers/brought-in-derive.js');
const { ApiError } = await import('../src/api/client.js');
const { createQueryClient } = await import('../src/api/hooks.js');

const P = '11111111-1111-4111-8111-111111111111';
const W1 = '00000000-0000-4000-8000-000000000001';
const W2 = '00000000-0000-4000-8000-000000000002';
const ZERO = { used_code: 0, joined: 0, joined_identity_checked: 0, fee_within_30_days: 0, joined_first_contribution: 0, meets_all: 0, can_still_meet: 0, can_no_longer_meet: 0 };
const counts = (o: Partial<typeof ZERO>) => ({ ...ZERO, ...o });
const worker = (id: string, name: string, c: Partial<typeof ZERO> = {}) => ({ field_worker_id: id, name, district: 'Patna', state: 'active', ...counts(c) });
const firstPage = (o: Record<string, unknown> = {}) => ({
  pariwar: counts({ used_code: 200, joined: 200, meets_all: 199, can_still_meet: 1 }),
  districts: [{ district: 'Patna', ...counts({ used_code: 200, joined: 200, meets_all: 199, can_still_meet: 1 }) }],
  code_not_matched: 2,
  items: [worker(W1, 'Kamla Devi', { used_code: 200, joined: 200, meets_all: 199, can_still_meet: 1 })],
  next_cursor: null,
  opens_member_lines: true,
  ...o,
});

function renderPage(ui: ReactNode = <MembersBroughtInPage pariwarId={P} />) {
  return render(<QueryClientProvider client={createQueryClient()}>{ui}</QueryClientProvider>);
}
async function chooseWhole(): Promise<void> {
  fireEvent.click(await screen.findByTestId('fw-brought-in-whole'));
}
async function chooseDistrict(name: string): Promise<void> {
  await screen.findByRole('option', { name });
  const select = screen.getByTestId('fw-brought-in-district') as HTMLSelectElement;
  fireEvent.change(select, { target: { value: [...select.options].find((o) => o.textContent === name)!.value } });
}

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((r) => { resolve = r; });
  return { promise, resolve };
}

beforeEach(() => {
  vi.resetAllMocks();
  params = { pariwarId: P };
  getFieldWorkerDistricts.mockResolvedValue({ districts: ['Gaya', 'Patna'], districts_truncated: false });
  listFieldWorkerNotices.mockResolvedValue({ items: [], next_cursor: null });
  getFieldWorkerAllocationFlags.mockResolvedValue({ flags: [], at_limit: false });
});

describe('Story 13.4 — the counts page', () => {
  it.each([[29, 50, '58%'], [29, 100, '29%'], [57, 100, '57%'], [58, 100, '58%'], [199, 200, '99%']] as const)(
    'R2 — %i of %i displays the exact floored share %s', (n, total, expected) => {
      expect(wholeSharePct(n, total)).toBe(expected);
    },
  );

  it('R3 — announces populated results, page additions and district changes in the status region', async () => {
    const more = deferred<ReturnType<typeof firstPage>>();
    getFieldWorkersBroughtIn.mockResolvedValueOnce(firstPage({ next_cursor: 'c1' }))
      .mockReturnValueOnce(more.promise).mockResolvedValueOnce(firstPage({ pariwar: null, code_not_matched: null }));
    renderPage();
    await chooseWhole();
    const status = screen.getByTestId('fw-brought-in-status');
    expect(status).toHaveAttribute('role', 'status');
    await waitFor(() => expect(status).toHaveTextContent('Field workers shown: 1. Whole Pariwar.'));
    fireEvent.click(screen.getByTestId('fw-brought-in-more'));
    await waitFor(() => expect(status).toHaveTextContent(t('fw.loading')));
    await act(async () => more.resolve(firstPage({ items: [worker(W2, 'Second Page')], next_cursor: null })));
    await waitFor(() => expect(status).toHaveTextContent('Field workers shown: 2. Whole Pariwar.'));
    await chooseDistrict('Patna');
    await waitFor(() => expect(status).toHaveTextContent('Field workers shown: 1. Patna.'));
  });

  it('R4 — a failed reload after a refused cursor keeps rows and an actionable Retry', async () => {
    getFieldWorkersBroughtIn.mockResolvedValueOnce(firstPage({ next_cursor: 'c1' }))
      .mockRejectedValueOnce(new ApiError(400, 'field_worker.cursor_invalid', 'x'))
      .mockRejectedValueOnce(new ApiError(503, 'field_worker.decrypt_unavailable', 'x'))
      .mockResolvedValueOnce(firstPage({ items: [worker(W1, 'Reloaded Worker')] }));
    renderPage();
    await chooseWhole();
    await screen.findByText('Kamla Devi');
    fireEvent.click(screen.getByTestId('fw-brought-in-more'));
    const error = await screen.findByTestId('fw-brought-in-more-error');
    expect(error).toHaveTextContent(t('fw.err.cursorInvalid'));
    fireEvent.click(within(error).getByRole('button', { name: t('fw.retry') }));
    await waitFor(() => expect(error).toHaveTextContent(t('fw.list.keyUnavailable')));
    expect(screen.getByText('Kamla Devi')).toBeInTheDocument();
    expect(screen.getByTestId('fw-brought-in-more')).toBeDisabled();
    const retry = within(error).getByRole('button', { name: t('fw.retry') });
    expect(retry).toBeEnabled();
    fireEvent.click(retry);
    await screen.findByText('Reloaded Worker');
    expect(screen.queryByTestId('fw-brought-in-more-error')).toBeNull();
  });

  it('RP5 — nothing is fetched before a choice; the whole Pariwar asks for no district, a district for exactly that one', async () => {
    getFieldWorkersBroughtIn.mockResolvedValue(firstPage());
    renderPage();
    expect(await screen.findByTestId('fw-brought-in-choose')).toHaveTextContent(t('fw.broughtIn.chooseFirst'));
    await screen.findByRole('option', { name: 'Patna' });
    expect(getFieldWorkersBroughtIn).not.toHaveBeenCalled();
    await chooseWhole();
    await screen.findByText('Kamla Devi');
    expect(getFieldWorkersBroughtIn).toHaveBeenLastCalledWith(P, {});
    getFieldWorkersBroughtIn.mockResolvedValue(firstPage({ pariwar: null, code_not_matched: null }));
    await chooseDistrict('Gaya');
    await waitFor(() => expect(getFieldWorkersBroughtIn).toHaveBeenLastCalledWith(P, { district: 'Gaya' }));
  });

  it('a 403 on the whole Pariwar says "Choose your own district to see its workers."', async () => {
    getFieldWorkersBroughtIn.mockRejectedValue(new ApiError(403, 'authz.forbidden', 'no'));
    renderPage();
    await chooseWhole();
    expect(await screen.findByTestId('fw-brought-in-error')).toHaveTextContent('Choose your own district to see its workers.');
  });

  it('RP4 — opens_member_lines false ⇒ ⛔ a link to a worker\'s members and ⛔ a flags request', async () => {
    getFieldWorkersBroughtIn.mockResolvedValue(firstPage({ pariwar: null, code_not_matched: null, opens_member_lines: false }));
    renderPage();
    await chooseDistrict('Patna');
    await screen.findByText('Kamla Devi');
    expect(screen.queryByTestId('fw-brought-in-open')).toBeNull();
    expect(screen.queryByTestId('fw-brought-in-flags')).toBeNull();
    expect(getFieldWorkerAllocationFlags).not.toHaveBeenCalled();
  });

  it('RP4 — opens_member_lines true ⇒ the link to the worker\'s members and the flags (200 ⇒ "Showing the newest 200.")', async () => {
    getFieldWorkersBroughtIn.mockResolvedValue(firstPage());
    const flag = (i: number) => ({ flag_id: `00000000-0000-4000-8000-${String(i).padStart(12, '0')}`, attempts: 8, actor_display: 'Asha Verma', flagged_at: '2026-12-01T05:00:00.000Z' });
    getFieldWorkerAllocationFlags.mockResolvedValue({ flags: Array.from({ length: 200 }, (_, i) => flag(i)), at_limit: true });
    renderPage();
    await chooseWhole();
    const link = await screen.findByTestId('fw-brought-in-open');
    expect(link.getAttribute('href')).toBe(`/p/${P}/field-workers/${W1}/brought-in`);
    expect(await screen.findByTestId('fw-brought-in-flags-limit')).toHaveTextContent('Showing the newest 200.');
    expect(within(screen.getByTestId('fw-brought-in-flag-list')).getAllByRole('listitem')).toHaveLength(200);
    expect(getFieldWorkerAllocationFlags).toHaveBeenCalledTimes(1);
  });

  it('S1 — changing the choice does not read (and so does not audit) the allocation flags again', async () => {
    getFieldWorkersBroughtIn.mockResolvedValue(firstPage());
    renderPage();
    await chooseWhole();
    await screen.findByTestId('fw-brought-in-flags-empty');
    expect(getFieldWorkerAllocationFlags).toHaveBeenCalledTimes(1);
    await chooseDistrict('Patna');
    await waitFor(() => expect(getFieldWorkersBroughtIn).toHaveBeenLastCalledWith(P, { district: 'Patna' }));
    await screen.findByText('Kamla Devi');
    await chooseDistrict('Gaya');
    await waitFor(() => expect(getFieldWorkersBroughtIn).toHaveBeenLastCalledWith(P, { district: 'Gaya' }));
    await screen.findByText('Kamla Devi');
    await act(async () => { await Promise.resolve(); });
    expect(getFieldWorkerAllocationFlags).toHaveBeenCalledTimes(1);
  });

  it('S2 — "Whole Pariwar" clears the picker\'s typed district, so typing the same district again loads it', async () => {
    getFieldWorkerDistricts.mockResolvedValue({ districts: [], districts_truncated: true });
    getFieldWorkersBroughtIn.mockResolvedValue(firstPage({ pariwar: null, code_not_matched: null }));
    renderPage();
    const typedField = async () => (await screen.findByTestId('fw-brought-in-district-typed')) as HTMLInputElement;
    const typeDistrict = async (text: string) => {
      const field = await typedField();
      fireEvent.change(field, { target: { value: text } });
      fireEvent.keyDown(field, { key: 'Enter' });
    };
    await typeDistrict('Gaya');
    await waitFor(() => expect(getFieldWorkersBroughtIn).toHaveBeenLastCalledWith(P, { district: 'Gaya' }));
    await chooseWhole();
    await waitFor(() => expect(getFieldWorkersBroughtIn).toHaveBeenLastCalledWith(P, {}));
    expect((await typedField()).value).toBe('');
    await typeDistrict('Gaya');
    await waitFor(() => expect(getFieldWorkersBroughtIn).toHaveBeenLastCalledWith(P, { district: 'Gaya' }));
  });

  it('S3 — the counts page says the first contribution is shown as information, not one of the two conditions', async () => {
    getFieldWorkersBroughtIn.mockResolvedValue(firstPage());
    renderPage();
    await chooseWhole();
    await screen.findByText('Kamla Devi');
    expect(screen.getByText(t('fw.broughtIn.line.firstContributionHelp'))).toBeInTheDocument();
  });

  it('the shares: whole percentages rounded DOWN (199 of 200 ⇒ "99%"), "—" with nothing to divide by; the labels and help lines', async () => {
    expect(wholeSharePct(199, 200)).toBe('99%');
    expect(wholeSharePct(0, 0)).toBe('—');
    expect(wholeSharePct(1, 3)).toBe('33%');
    getFieldWorkersBroughtIn.mockResolvedValue(firstPage({ items: [worker(W1, 'Kamla Devi', { used_code: 200, joined: 200, meets_all: 199 }), worker(W2, 'Idle Worker')] }));
    renderPage();
    await chooseWhole();
    await screen.findByText('Kamla Devi');
    expect(screen.getByTestId('fw-brought-in-pariwar-meets-share')).toHaveTextContent('99%');
    expect(screen.getByTestId('fw-brought-in-pariwar-joined-share')).toHaveTextContent('100%');
    expect(screen.getByTestId(`fw-brought-in-worker-${W2}-meets-share`)).toHaveTextContent('—');
    expect(screen.getByTestId(`fw-brought-in-worker-${W2}-joined-share`)).toHaveTextContent('—');
    expect(screen.getByTestId('fw-brought-in-unmatched')).toHaveTextContent('Lines without a matching code: 2');
    for (const label of ['Meets both', 'Not both yet', 'Fee not paid within 30 days of Submit', 'Used the code', 'Pressed Submit']) {
      expect(screen.getAllByText(label).length, label).toBeGreaterThan(0);
    }
    expect(screen.getAllByText(t('fw.broughtIn.bothHelp')).length).toBeGreaterThan(0);
    expect(screen.getByText(t('fw.broughtIn.panelHelp'))).toBeInTheDocument();
  });

  it('totals come from the FIRST page and stay after "Load more"; a failed next page keeps the rows and says so', async () => {
    getFieldWorkersBroughtIn.mockImplementation((_p: string, o: { cursor?: string }) =>
      o.cursor === undefined
        ? Promise.resolve(firstPage({ next_cursor: 'c1' }))
        : o.cursor === 'c1'
          ? Promise.resolve({ pariwar: null, districts: null, code_not_matched: null, items: [worker(W2, 'Second Page')], next_cursor: 'c2', opens_member_lines: true })
          : Promise.reject(new ApiError(503, 'field_worker.decrypt_unavailable', 'x')),
    );
    renderPage();
    await chooseWhole();
    await screen.findByText('Kamla Devi');
    fireEvent.click(screen.getByTestId('fw-brought-in-more'));
    await screen.findByText('Second Page');
    expect(screen.getByTestId('fw-brought-in-pariwar-used_code')).toHaveTextContent('200');
    expect(screen.getByTestId('fw-brought-in-unmatched')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('fw-brought-in-more'));
    expect(await screen.findByTestId('fw-brought-in-more-error')).toHaveTextContent(t('fw.list.moreError'));
    expect(screen.getByText('Kamla Devi')).toBeInTheDocument();
    expect(screen.getByText('Second Page')).toBeInTheDocument();
  });

  it('the empty state; a 401 goes to sign-in; the key service down; a refused cursor offers to start again', async () => {
    getFieldWorkersBroughtIn.mockResolvedValueOnce(firstPage({ pariwar: ZERO, districts: [], code_not_matched: 0, items: [] }));
    const { unmount } = renderPage();
    await chooseWhole();
    expect(await screen.findByTestId('fw-brought-in-empty')).toHaveTextContent('No one has used a field worker’s code yet.');
    unmount();

    getFieldWorkersBroughtIn.mockRejectedValueOnce(new ApiError(401, 'auth.session_required', 'x'));
    const second = renderPage();
    await chooseWhole();
    await waitFor(() => expect(navigate).toHaveBeenCalledWith({ to: '/login' }));
    second.unmount();

    getFieldWorkersBroughtIn.mockRejectedValueOnce(new ApiError(503, 'field_worker.decrypt_unavailable', 'x'));
    const third = renderPage();
    await chooseWhole();
    expect(await screen.findByTestId('fw-brought-in-error')).toHaveTextContent(t('fw.list.keyUnavailable'));
    third.unmount();

    getFieldWorkersBroughtIn.mockRejectedValueOnce(new ApiError(400, 'field_worker.cursor_invalid', 'x'));
    renderPage();
    await chooseWhole();
    expect(await screen.findByTestId('fw-brought-in-error')).toHaveTextContent(t('fw.err.cursorInvalid'));
    expect(screen.getByTestId('fw-brought-in-retry')).toBeInTheDocument();
  });
});

describe('Story 13.4 — one worker\'s members', () => {
  const line = (id: string, o: Record<string, unknown> = {}) => ({
    attribution_id: id,
    name: 'Sita Kumari',
    district: 'Nalanda',
    joined_on: '2026-11-01',
    fee_paid: true,
    fee_paid_on: '2026-11-02',
    fee_within_30_days: true,
    identity_checked: true,
    first_contribution: false,
    standing: 'meets_all',
    ...o,
  });
  const page = (items: unknown[]) => ({ field_worker_name: 'Kamla Devi', field_worker_code: '482913', pariwar_name: 'Bihar Pariwar', items, next_cursor: null });

  it('R3 — announces populated members, added pages and status-filter changes', async () => {
    params = { pariwarId: P, fieldWorkerId: W1 };
    const more = deferred<ReturnType<typeof page>>();
    getFieldWorkerBroughtInMembers.mockResolvedValueOnce({ ...page([line('00000000-0000-4000-8000-0000000000a1')]), next_cursor: 'c1' })
      .mockReturnValueOnce(more.promise).mockResolvedValueOnce(page([line('00000000-0000-4000-8000-0000000000a1')]));
    renderPage(<FieldWorkerBroughtInWorkerRoute />);
    const status = await screen.findByTestId('fw-brought-in-worker-status');
    expect(status).toHaveAttribute('role', 'status');
    await waitFor(() => expect(status).toHaveTextContent('Members shown: 1. All.'));
    fireEvent.click(screen.getByTestId('fw-brought-in-worker-more'));
    await waitFor(() => expect(status).toHaveTextContent(t('fw.loading')));
    await act(async () => more.resolve(page([line('00000000-0000-4000-8000-0000000000a2')])));
    await waitFor(() => expect(status).toHaveTextContent('Members shown: 2. All.'));
    fireEvent.change(screen.getByTestId('fw-brought-in-filter'), { target: { value: 'meets_all' } });
    await waitFor(() => expect(status).toHaveTextContent('Members shown: 1. Meets both.'));
  });

  it('R4 — a failed members reload retains rows and lets the officer retry again', async () => {
    params = { pariwarId: P, fieldWorkerId: W1 };
    getFieldWorkerBroughtInMembers.mockResolvedValueOnce({ ...page([line('00000000-0000-4000-8000-0000000000a1')]), next_cursor: 'c1' })
      .mockRejectedValueOnce(new ApiError(400, 'field_worker.cursor_invalid', 'x'))
      .mockRejectedValueOnce(new ApiError(503, 'field_worker.decrypt_unavailable', 'x'))
      .mockResolvedValueOnce(page([line('00000000-0000-4000-8000-0000000000a1', { name: 'Reloaded Member' })]));
    renderPage(<FieldWorkerBroughtInWorkerRoute />);
    await screen.findByText('Sita Kumari');
    fireEvent.click(screen.getByTestId('fw-brought-in-worker-more'));
    const error = await screen.findByTestId('fw-brought-in-worker-more-error');
    expect(error).toHaveTextContent(t('fw.err.cursorInvalid'));
    fireEvent.click(within(error).getByRole('button', { name: t('fw.retry') }));
    await waitFor(() => expect(error).toHaveTextContent(t('fw.list.keyUnavailable')));
    expect(screen.getByText('Sita Kumari')).toBeInTheDocument();
    expect(screen.getByTestId('fw-brought-in-worker-more')).toBeDisabled();
    const retry = within(error).getByRole('button', { name: t('fw.retry') });
    expect(retry).toBeEnabled();
    fireEvent.click(retry);
    await screen.findByText('Reloaded Member');
    expect(screen.queryByTestId('fw-brought-in-worker-more-error')).toBeNull();
  });

  it('the head (name, code, Pariwar), each line\'s F3 A fields, and a nameless line reads "Name removed at the member\'s request" (⛔ "[anonymized]")', async () => {
    params = { pariwarId: P, fieldWorkerId: W1 };
    getFieldWorkerBroughtInMembers.mockResolvedValue(
      page([
        line('00000000-0000-4000-8000-0000000000a1'),
        line('00000000-0000-4000-8000-0000000000a2', { name: null, district: null, fee_paid_on: '2026-12-05', fee_within_30_days: false, standing: 'can_no_longer_meet' }),
      ]),
    );
    renderPage(<FieldWorkerBroughtInWorkerRoute />);
    await screen.findByText('Sita Kumari');
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Members brought in by Kamla Devi');
    expect(screen.getByTestId('fw-brought-in-worker-head')).toHaveTextContent('Code: 482913');
    expect(screen.getByTestId('fw-brought-in-worker-head')).toHaveTextContent('Pariwar: Bihar Pariwar');
    const names = screen.getAllByTestId('fw-brought-in-line-name').map((n) => n.textContent);
    expect(names).toEqual(['Sita Kumari', 'Name removed at the member’s request']);
    expect(document.body.textContent).not.toContain('[anonymized]');
    expect(screen.getByText('Paid 5 Dec 2026, after 30 days')).toBeInTheDocument();
    expect(screen.getAllByTestId('fw-brought-in-line-standing').map((n) => n.textContent)).toEqual(['Meets both', 'Fee not paid within 30 days of Submit']);
    expect(getFieldWorkerBroughtInMembers).toHaveBeenLastCalledWith(P, W1, { status: 'all' });
  });

  it('the status filter asks again with that status; another worker starts at "All" again', async () => {
    params = { pariwarId: P, fieldWorkerId: W1 };
    getFieldWorkerBroughtInMembers.mockResolvedValue(page([line('00000000-0000-4000-8000-0000000000a1')]));
    const view = renderPage(<FieldWorkerBroughtInWorkerRoute />);
    await screen.findByText('Sita Kumari');
    fireEvent.change(screen.getByTestId('fw-brought-in-filter'), { target: { value: 'can_still_meet' } });
    await waitFor(() => expect(getFieldWorkerBroughtInMembers).toHaveBeenLastCalledWith(P, W1, { status: 'can_still_meet' }));
    expect((screen.getByTestId('fw-brought-in-filter') as HTMLSelectElement).value).toBe('can_still_meet');
    params = { pariwarId: P, fieldWorkerId: W2 };
    act(() => view.rerender(<QueryClientProvider client={createQueryClient()}><FieldWorkerBroughtInWorkerRoute /></QueryClientProvider>));
    await waitFor(() => expect(getFieldWorkerBroughtInMembers).toHaveBeenLastCalledWith(P, W2, { status: 'all' }));
    expect((screen.getByTestId('fw-brought-in-filter') as HTMLSelectElement).value).toBe('all');
  });

  it('a 403 (a District Admin) says the page is the Pariwar Admin\'s; the empty line', async () => {
    params = { pariwarId: P, fieldWorkerId: W1 };
    getFieldWorkerBroughtInMembers.mockRejectedValueOnce(new ApiError(403, 'authz.forbidden', 'no'));
    const { unmount } = renderPage(<FieldWorkerBroughtInWorkerRoute />);
    expect(await screen.findByTestId('fw-brought-in-worker-error')).toHaveTextContent(t('fw.broughtIn.worker.noAccess'));
    unmount();
    getFieldWorkerBroughtInMembers.mockResolvedValueOnce(page([]));
    renderPage(<FieldWorkerBroughtInWorkerRoute />);
    expect(await screen.findByTestId('fw-brought-in-worker-empty')).toHaveTextContent(t('fw.broughtIn.worker.empty'));
  });
});

describe('I7 — ⛔ money in the NEW copy', () => {
  it('no `fw.broughtIn.*` line mentions ₹, an amount, commission, earned or payable', () => {
    const keys = FIELD_WORKER_EN_KEYS.filter((k) => k.startsWith('fw.broughtIn.') || k === 'fw.nav.broughtIn');
    expect(keys.length).toBeGreaterThan(40);
    const params = { n: 3, name: 'Asha', date: '1 Dec 2026', code: '482913', count: 3, district: 'Patna', state: 'All' };
    for (const k of keys) expect(t(k, params), k).not.toMatch(/₹|amount|commission|earned|payable/i);
  });
});

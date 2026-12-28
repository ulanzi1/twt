// The line at the top of every console page — Story 7.20 (AC 10; Decisions `2026-12-28-696` DL3, `-697`): each Pariwar with no contribution
// amount, and (Story 7.21, AC 15) each change that waits for this person's approval; with the link or W10; what a failed read, a long list and a sign-out show; and when it is read again.

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, cleanup, fireEvent, render, renderHook, screen, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

let params: Record<string, string> = {};
vi.mock('@tanstack/react-router', () => ({
  Link: (p: { children: ReactNode; to: string; params?: Record<string, string>; 'data-testid'?: string }) => (
    <a href={p.to.replace(/\$(\w+)/g, (_m, k: string) => p.params?.[k] ?? `$${k}(MISSING)`)} data-testid={p['data-testid']}>
      {p.children}
    </a>
  ),
  Outlet: () => null,
  useNavigate: () => vi.fn(),
  useParams: () => params,
  useRouter: () => ({ invalidate: vi.fn() }),
}));

let session: 'live' | 'over' = 'live';
let me = 'actor-a';
const mocks = vi.hoisted(() => ({
  getPariwarsWithoutFixedAmount: vi.fn(),
  getActiveDisasterWindows: vi.fn(),
  logout: vi.fn(),
  addPariwar: vi.fn(),
  enterFixedAmountChange: vi.fn(),
  approveFixedAmountChange: vi.fn(),
  withdrawFixedAmountChange: vi.fn(),
  commitCycleFreeze: vi.fn(),
}));
vi.mock('../src/api/client.js', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../src/api/client.js')>()),
  ...mocks,
  getSession: async () => {
    if (session === 'over') throw new ApiError(401, 'auth.unauthenticated', 'signed out');
    return { userId: me, nationalGrants: [] };
  },
}));

const { ApiError } = await import('../src/api/client.js');
const hooks = await import('../src/api/hooks.js');
const { RootLayout } = await import('../src/routes/RootLayout.js');

const P = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const item = (n: number, can_set = true, display_name = `Pariwar ${String(n)}`) => ({ pariwar_id: P(n), display_name, can_set });
const waits = (n: number, display_name = `Pariwar ${String(n)}`) => ({ pariwar_id: P(n), display_name, proposal_id: P(1000 + n), fixed_amount: 310, expires_at: '2027-01-05T05:00:00.000Z' });
const list = (items: ReturnType<typeof item>[], truncated = false, waiting: ReturnType<typeof waits>[] = []) => ({ items, limit: 500, truncated, waiting });

let qc: QueryClient;
const withClient = ({ children }: { children: ReactNode }) => <QueryClientProvider client={qc}>{children}</QueryClientProvider>;
const show = () => render(<RootLayout />, { wrapper: withClient });
const banner = () => screen.findByTestId('missing-amount-banner');

beforeEach(() => {
  vi.clearAllMocks();
  qc = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  params = {};
  session = 'live';
  me = 'actor-a';
  mocks.getActiveDisasterWindows.mockResolvedValue({ items: [], limit: 500, truncated: false });
  mocks.getPariwarsWithoutFixedAmount.mockResolvedValue(list([]));
});
afterEach(cleanup);

describe('Story 7.20 — the line on every page', () => {
  it('⭐ names the Pariwar; the link when the reader can set it, W10 and NO link when not', async () => {
    mocks.getPariwarsWithoutFixedAmount.mockResolvedValue(list([item(1, true, 'Asha $& Sahyog'), item(2, false, 'Deep')]));
    show();
    const b = await banner();
    await waitFor(() => expect(b.querySelectorAll('li')).toHaveLength(2));
    const [first, second] = Array.from(b.querySelectorAll('li'));
    if (!first || !second) throw new Error('two lines expected');
    expect(first).toHaveTextContent('Asha $& Sahyog has no contribution amount yet. No drive can be approved until one is set. Open the contribution amount page');
    expect(first.querySelector('a')).toHaveAttribute('href', `/p/${P(1)}/pool-fixed-amount`);
    expect(second).toHaveTextContent('Deep has no contribution amount yet. No drive can be approved until one is set. Two trustees of this Pariwar must set it: one enters it, another approves it.');
    expect(second.querySelector('a')).toBeNull();
  });

  it('⭐ the status element is on the page before there is anything to say, and is empty when there is nothing', async () => {
    let answer!: (v: unknown) => void;
    mocks.getPariwarsWithoutFixedAmount.mockReturnValue(new Promise((r) => (answer = r)));
    show();
    const b = await banner();
    expect(b).toHaveAttribute('role', 'status');
    expect(b).toHaveAttribute('aria-label', 'Contribution amount');
    expect(b).toBeEmptyDOMElement();
    await act(async () => answer(list([item(1)])));
    await waitFor(() => expect(b).toHaveTextContent('Pariwar 1 has no contribution amount yet.'));
    expect(await banner()).toBe(b);
  });

  it('⭐ a failed read says so, never silence', async () => {
    mocks.getPariwarsWithoutFixedAmount.mockRejectedValue(new ApiError(500, 'x', 'boom'));
    show();
    await waitFor(async () => expect(await banner()).toHaveTextContent('We could not check the contribution amounts. Reload the page.'));
  });

  it.each([
    [20, false, null],
    [23, false, '…and 3 more.'],
    [23, true, '…and at least 3 more.'],
  ])('%i Pariwars (cut off: %s): at most 20 lines, then "%s"', async (n, truncated, words) => {
    mocks.getPariwarsWithoutFixedAmount.mockResolvedValue(list(Array.from({ length: n }, (_, i) => item(i + 1)), truncated));
    show();
    const b = await banner();
    await waitFor(() => expect(b.querySelectorAll('li')).toHaveLength(20));
    if (words === null) expect(b).not.toHaveTextContent(/more\./);
    else expect(b).toHaveTextContent(words);
  });

  it('⭐ the one Pariwar whose amount this reader can set is shown, not cut off behind "and N more"', async () => {
    mocks.getPariwarsWithoutFixedAmount.mockResolvedValue(list(Array.from({ length: 23 }, (_, i) => item(i + 1, i === 22))));
    show();
    const b = await banner();
    await waitFor(() => expect(b.querySelectorAll('li')).toHaveLength(20));
    expect(b.querySelector('li')).toHaveTextContent('Pariwar 23 has');
    expect(b.querySelectorAll('a')).toHaveLength(1);
    expect(b.querySelectorAll('li')[1]).toHaveTextContent('Pariwar 1 has'); // the rest keep the server's order
  });

  // ── Story 7.21, AC 15 ──
  it('⭐⭐ a change that waits for this person comes first, in its own words, with the link', async () => {
    mocks.getPariwarsWithoutFixedAmount.mockResolvedValue(list([item(1)], false, [waits(2, 'Deep $& Seva')]));
    show();
    const b = await banner();
    await waitFor(() => expect(b.querySelectorAll('li')).toHaveLength(2));
    const first = b.querySelector('li')!;
    expect(first).toHaveTextContent(
      'Deep $& Seva: a contribution amount of ₹310 is waiting for your approval. It is dropped if nobody approves it by 5 Jan 2027. Open the contribution amount page',
    );
    expect(first.querySelector('a')).toHaveAttribute('href', `/p/${P(2)}/pool-fixed-amount`);
  });

  it('⭐⭐ the cut at 20 never hides a change that waits, however many Pariwars have no amount, or however many changes wait', async () => {
    const many = (n: number, from: number) => Array.from({ length: n }, (_, i) => waits(from + i));
    mocks.getPariwarsWithoutFixedAmount.mockResolvedValue(list(Array.from({ length: 30 }, (_, i) => item(i + 1)), false, many(2, 100)));
    show();
    const b = await banner();
    await waitFor(() => expect(b.querySelectorAll('li')).toHaveLength(20));
    expect(b.textContent?.match(/is waiting for your approval/g)).toHaveLength(2);
    expect(b).toHaveTextContent('…and 12 more.');
    mocks.getPariwarsWithoutFixedAmount.mockResolvedValue(list([item(1)], false, many(25, 100)));
    await act(async () => qc.invalidateQueries({ queryKey: hooks.missingFixedAmountKey }));
    await waitFor(() => expect(b.textContent?.match(/is waiting for your approval/g)).toHaveLength(25));
    expect(b).toHaveTextContent('…and 1 more.');
  });

  it('⭐ signed out: no element, and nothing is read', async () => {
    session = 'over';
    show();
    await waitFor(() => expect(qc.getQueryState(hooks.sessionKey)?.status).toBe('error'));
    expect(screen.queryByTestId('missing-amount-banner')).toBeNull();
    expect(mocks.getPariwarsWithoutFixedAmount).not.toHaveBeenCalled();
  });

  it('⭐ signing out drops the list, and the next admin never sees the previous one’s', async () => {
    mocks.getPariwarsWithoutFixedAmount.mockResolvedValue(list([item(1)]));
    mocks.logout.mockImplementation(async () => {
      session = 'over';
    });
    show();
    await waitFor(async () => expect(await banner()).toHaveTextContent('Pariwar 1'));
    fireEvent.click(screen.getByRole('button', { name: 'Sign out' }));
    await waitFor(() => expect(screen.queryByTestId('missing-amount-banner')).toBeNull());
    expect(qc.getQueriesData({ queryKey: hooks.missingFixedAmountKey }).filter(([, d]) => d !== undefined)).toEqual([]);
    session = 'live';
    me = 'actor-b';
    mocks.getPariwarsWithoutFixedAmount.mockReturnValue(new Promise(() => undefined));
    await act(async () => qc.invalidateQueries({ queryKey: hooks.sessionKey }));
    expect(await banner()).toBeEmptyDOMElement();
  });

  it('the top menu leads to the amount page inside a Pariwar, and only there', async () => {
    show();
    await banner();
    expect(screen.queryByTestId('nav-fixed-amount')).toBeNull();
    cleanup();
    params = { pariwarId: P(7) };
    show();
    const link = await screen.findByTestId('nav-fixed-amount');
    expect(link).toHaveTextContent('Contribution amount');
    expect(link).toHaveAttribute('href', `/p/${P(7)}/pool-fixed-amount`);
  });
});

describe('Story 7.20 — when the line is read again', () => {
  const refused = (code: string, status = 409) => new ApiError(status, code, 'x');
  type Hook = { mutate: (v: never) => void; isPending: boolean; isSuccess: boolean; isError: boolean };
  const enter = () => hooks.useEnterFixedAmountChange(P(1)) as unknown as Hook;
  const approve = () => hooks.useApproveFixedAmountChange(P(1)) as unknown as Hook;
  const withdraw = () => hooks.useWithdrawFixedAmountChange(P(1)) as unknown as Hook;
  const CASES: [string, () => Hook, () => void, 'isSuccess' | 'isError'][] = [
    ['a Pariwar is created', () => hooks.useAddPariwar() as unknown as Hook, () => mocks.addPariwar.mockResolvedValue({}), 'isSuccess'],
    ['a change is entered', enter, () => mocks.enterFixedAmountChange.mockResolvedValue({}), 'isSuccess'],
    ['a change is approved', approve, () => mocks.approveFixedAmountChange.mockResolvedValue({}), 'isSuccess'],
    ['a change is withdrawn', withdraw, () => mocks.withdrawFixedAmountChange.mockResolvedValue({}), 'isSuccess'],
    ...hooks.FIXED_AMOUNT_STALE_PAGE_CODES.map(
      (code): [string, () => Hook, () => void, 'isError'] => [`refused with ${code}`, approve, () => mocks.approveFixedAmountChange.mockRejectedValue(refused(code)), 'isError'],
    ),
    [
      'an approval is refused for want of an amount',
      () => hooks.useCommitCycleFreeze(P(1)) as unknown as Hook,
      () => mocks.commitCycleFreeze.mockRejectedValue(new ApiError(409, 'cycle_freeze.contribution_amount_not_set', 'x')),
      'isError',
    ],
  ];

  it.each(CASES)('⭐ %s: read again, and the act does not wait for it', async (_name, useAct, arrange, settled) => {
    show();
    await waitFor(() => expect(mocks.getPariwarsWithoutFixedAmount).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(qc.isFetching({ queryKey: hooks.missingFixedAmountKey })).toBe(0));
    mocks.getPariwarsWithoutFixedAmount.mockReturnValue(new Promise(() => undefined)); // a read that never ends
    arrange();
    const { result } = renderHook(useAct, { wrapper: withClient });
    act(() => result.current.mutate({ body: {}, idempotencyKey: 'k' } as never));
    await waitFor(() => expect(mocks.getPariwarsWithoutFixedAmount).toHaveBeenCalledTimes(2));
    await waitFor(() => expect(result.current[settled]).toBe(true));
  });

  it.each(['pool.fixed_amount_idempotency_in_progress', 'auth.step_up_required', 'http.502'])('⛔ …and NOT after %s, which settles nothing', async (code) => {
    show();
    await waitFor(() => expect(mocks.getPariwarsWithoutFixedAmount).toHaveBeenCalledTimes(1));
    mocks.approveFixedAmountChange.mockRejectedValue(refused(code, code === 'http.502' ? 502 : 409));
    const { result } = renderHook(approve, { wrapper: withClient });
    act(() => result.current.mutate({} as never));
    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(mocks.getPariwarsWithoutFixedAmount).toHaveBeenCalledTimes(1);
  });
});

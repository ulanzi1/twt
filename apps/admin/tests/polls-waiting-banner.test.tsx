// The lines about polls at the top of every console page — Story 7.22 (AC 13, 18; `2026-12-30-730` DL4 A; S17): their words and the link, a failed read, a
// sign-out, when they are read again, and the way into the page from the top menu.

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
  getSurveysWaiting: vi.fn(), getPariwarsWithoutFixedAmount: vi.fn(), getActiveDisasterWindows: vi.fn(), logout: vi.fn(), createSurvey: vi.fn(), updateSurvey: vi.fn(), actOnSurvey: vi.fn(),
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
const line = (n: number, kind: string, display_name = `Pariwar ${String(n)}`) => ({ pariwar_id: P(n), display_name, kind });

let qc: QueryClient;
const withClient = ({ children }: { children: ReactNode }) => <QueryClientProvider client={qc}>{children}</QueryClientProvider>;
const show = () => render(<RootLayout />, { wrapper: withClient });
const banner = () => screen.findByTestId('polls-waiting-banner');

beforeEach(() => {
  vi.clearAllMocks();
  qc = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  params = {};
  session = 'live';
  me = 'actor-a';
  mocks.getActiveDisasterWindows.mockResolvedValue({ items: [], limit: 500, truncated: false });
  mocks.getPariwarsWithoutFixedAmount.mockResolvedValue({ items: [], limit: 500, truncated: false, waiting: [] });
  mocks.getSurveysWaiting.mockResolvedValue({ items: [] });
});
afterEach(cleanup);

describe('Story 7.22 — the lines on every page', () => {
  it('⭐⭐ the three lines, each with the link to that Pariwar`s polls', async () => {
    mocks.getSurveysWaiting.mockResolvedValue({ items: [line(1, 'approve', 'Asha $& Sahyog'), line(1, 'decide'), line(2, 'approve_decision', 'Deep')] });
    show();
    const b = await banner();
    await waitFor(() => expect(b.querySelectorAll('li')).toHaveLength(3));
    expect(Array.from(b.querySelectorAll('li')).map((li) => li.textContent)).toEqual([
      "Asha $& Sahyog: a poll is waiting for a trustee's approval. Open the polls page",
      'Pariwar 1: a poll has ended. Two trustees must decide. Open the polls page',
      'Deep: a decision on a poll is waiting for your approval. Open the polls page',
    ]);
    expect(Array.from(b.querySelectorAll('a')).map((a) => a.getAttribute('href'))).toEqual([`/p/${P(1)}/surveys`, `/p/${P(1)}/surveys`, `/p/${P(2)}/surveys`]);
  });

  it('⭐ the status element is there before there is anything to say, and is empty when there is nothing', async () => {
    let answer!: (v: unknown) => void;
    mocks.getSurveysWaiting.mockReturnValue(new Promise((r) => (answer = r)));
    show();
    const b = await banner();
    expect(b).toHaveAttribute('role', 'status');
    expect(b).toHaveAttribute('aria-label', 'Polls');
    expect(b).toBeEmptyDOMElement();
    await act(async () => answer({ items: [line(1, 'decide')] }));
    await waitFor(() => expect(b).toHaveTextContent('Pariwar 1: a poll has ended.'));
    expect(await banner()).toBe(b);
  });

  it('⭐⭐ a failed read says so, and an old line, which may no longer be true, goes', async () => {
    mocks.getSurveysWaiting.mockResolvedValue({ items: [line(1, 'decide')] });
    show();
    const b = await banner();
    await waitFor(() => expect(b).toHaveTextContent('a poll has ended'));
    mocks.getSurveysWaiting.mockRejectedValue(new ApiError(500, 'x', 'boom'));
    await act(async () => qc.invalidateQueries({ queryKey: hooks.surveysWaitingKey }));
    await waitFor(() => expect(b).toHaveTextContent('We could not check the polls. Reload the page.'));
    expect(b.querySelectorAll('li')).toHaveLength(0);
  });

  it('⭐ signed out: no element, and nothing is read', async () => {
    session = 'over';
    show();
    await waitFor(() => expect(qc.getQueryState(hooks.sessionKey)?.status).toBe('error'));
    expect(screen.queryByTestId('polls-waiting-banner')).toBeNull();
    expect(mocks.getSurveysWaiting).not.toHaveBeenCalled();
  });

  it('⭐ signing out drops the lines, and the next admin never sees the previous one’s', async () => {
    mocks.getSurveysWaiting.mockResolvedValue({ items: [line(1, 'approve')] });
    mocks.logout.mockImplementation(async () => {
      session = 'over';
    });
    show();
    await waitFor(async () => expect(await banner()).toHaveTextContent('Pariwar 1'));
    fireEvent.click(screen.getByRole('button', { name: 'Sign out' }));
    await waitFor(() => expect(screen.queryByTestId('polls-waiting-banner')).toBeNull());
    expect(qc.getQueriesData({ queryKey: hooks.surveysWaitingKey }).filter(([, d]) => d !== undefined)).toEqual([]);
    session = 'live';
    me = 'actor-b';
    mocks.getSurveysWaiting.mockReturnValue(new Promise(() => undefined));
    await act(async () => qc.invalidateQueries({ queryKey: hooks.sessionKey }));
    expect(await banner()).toBeEmptyDOMElement();
  });

  it('⭐ the top menu leads to the polls page inside a Pariwar, and only there (AC 18)', async () => {
    show();
    await banner();
    expect(screen.queryByTestId('nav-polls')).toBeNull();
    cleanup();
    params = { pariwarId: P(7) };
    show();
    const link = await screen.findByTestId('nav-polls');
    expect(link).toHaveTextContent('Polls');
    expect(link).toHaveAttribute('href', `/p/${P(7)}/surveys`);
  });
});

describe('Story 7.22 — when the lines are read again', () => {
  type Hook = { mutate: (v: never) => void; isSuccess: boolean; isError: boolean };
  const onAct = () => hooks.useActOnSurvey(P(1)) as unknown as Hook;
  const refused = (code: string, status = 409) => () => mocks.actOnSurvey.mockRejectedValue(new ApiError(status, code, 'x'));
  const CASES: [string, () => Hook, () => unknown, 'isSuccess' | 'isError'][] = [
    ['an act', onAct, () => mocks.actOnSurvey.mockResolvedValue({}), 'isSuccess'],
    ['a poll is written', () => hooks.useCreateSurvey(P(1)) as unknown as Hook, () => mocks.createSurvey.mockResolvedValue({}), 'isSuccess'],
    ['a draft is changed', () => hooks.useUpdateSurvey(P(1)) as unknown as Hook, () => mocks.updateSurvey.mockResolvedValue({}), 'isSuccess'],
    ...hooks.SURVEY_STALE_PAGE_CODES.map((code): [string, () => Hook, () => unknown, 'isError'] => [`refused with ${code}`, onAct, refused(code), 'isError']),
    ['an answer that was lost', onAct, () => mocks.actOnSurvey.mockRejectedValue(new TypeError('Failed to fetch')), 'isError'],
  ];

  it.each(CASES)('⭐ %s: read again, and the act does not wait for it', async (_name, useAct, arrange, settled) => {
    show();
    await waitFor(() => expect(mocks.getSurveysWaiting).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(qc.isFetching({ queryKey: hooks.surveysWaitingKey })).toBe(0));
    mocks.getSurveysWaiting.mockReturnValue(new Promise(() => undefined)); // a read that never ends
    arrange();
    const { result } = renderHook(useAct, { wrapper: withClient });
    act(() => result.current.mutate({ surveyId: P(9), act: { act: 'send' }, body: {}, patch: {} } as never));
    await waitFor(() => expect(mocks.getSurveysWaiting).toHaveBeenCalledTimes(2));
    await waitFor(() => expect(result.current[settled]).toBe(true));
  });

  it('⛔ not after a refusal about what was typed: nothing on the page is old', async () => {
    show();
    await waitFor(() => expect(mocks.getSurveysWaiting).toHaveBeenCalledTimes(1));
    refused('survey.note_required', 422)();
    const { result } = renderHook(onAct, { wrapper: withClient });
    act(() => result.current.mutate({ surveyId: P(9), act: { act: 'send' } } as never));
    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(mocks.getSurveysWaiting).toHaveBeenCalledTimes(1);
  });
});

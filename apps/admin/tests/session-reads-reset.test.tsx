// Story 7.22 follow-ups — one browser tab, two people. Sign-out, and sign-in (a session that ended by itself leaves what was read under
// it), empty every read but the session's. The REAL query client, hooks, `RootLayout` and `LoginPage`; the router and the API are mocked.

import { type QueryClient, QueryClientProvider, QueryObserver, useQuery } from '@tanstack/react-query';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { useSyncExternalStore, type ReactElement, type ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

/** The page in the layout's outlet; `navigate` replaces it, as a router does. */
const page = vi.hoisted(() => {
  const listeners = new Set<() => void>();
  const store = {
    at: 'none' as 'none' | 'work' | 'login',
    go(at: 'none' | 'work' | 'login'): void {
      store.at = at;
      for (const l of listeners) l();
    },
    subscribe(l: () => void): () => void {
      listeners.add(l);
      return () => listeners.delete(l);
    },
  };
  return store;
});
vi.mock('@tanstack/react-router', () => ({
  Link: (p: { children: ReactNode }) => <a href="/x">{p.children}</a>,
  Outlet: () => <Page />,
  useNavigate: () => async (to: { to: string }) => {
    if (to.to === '/login') page.go('login');
  },
  useParams: () => ({}),
  useRouter: () => ({ invalidate: vi.fn() }),
  useSearch: () => ({}),
}));

/** `down` and `silent`: the session read fails on the network, or is never answered. */
let session: 'live' | 'over' | 'down' | 'silent' = 'live';
let me = 'actor-a';
const mocks = vi.hoisted(() => ({
  getSurveysWaiting: vi.fn(), getPariwarsWithoutFixedAmount: vi.fn(), getActiveDisasterWindows: vi.fn(), logout: vi.fn(), login: vi.fn(), consumeRecovery: vi.fn(), readOfThePage: vi.fn(),
}));
vi.mock('../src/api/client.js', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../src/api/client.js')>();
  return {
    ...actual,
    ...mocks,
    getSession: async () => {
      if (session === 'over') throw new actual.ApiError(401, 'auth.unauthenticated', 'signed out');
      if (session === 'down') throw new TypeError('Failed to fetch');
      if (session === 'silent') return new Promise<never>(() => undefined);
      return { userId: me, nationalGrants: [] };
    },
  };
});

const hooks = await import('../src/api/hooks.js');
const { RootLayout } = await import('../src/routes/RootLayout.js');
const { LoginPage } = await import('../src/routes/LoginPage.js');

const PAGE_KEY = ['a-page-read'] as const;
function WorkPage(): ReactElement {
  const read = useQuery({ queryKey: PAGE_KEY, queryFn: mocks.readOfThePage as () => Promise<string> });
  return <p data-testid="work-page">{read.data ?? ''}</p>;
}
function Page(): ReactElement | null {
  const at = useSyncExternalStore(page.subscribe, () => page.at);
  return at === 'login' ? <LoginPage /> : at === 'work' ? <WorkPage /> : null;
}

const P1 = '00000000-0000-4000-8000-000000000001';
let qc: QueryClient;
const show = () =>
  render(
    <QueryClientProvider client={qc}>
      <RootLayout />
    </QueryClientProvider>,
  );
/** What an earlier page left behind. */
const leftBehind = () => qc.getQueryData(['members', P1]);
/** Held by a watcher, as a line of the chrome holds its read: the app's client drops an unwatched one at once (`gcTime: 0`). */
const leaveBehind = () => {
  new QueryObserver(qc, { queryKey: ['members', P1], enabled: false }).subscribe(() => undefined);
  qc.setQueryData(['members', P1], { name: 'read by the earlier person' });
};

async function signIn(): Promise<void> {
  fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'priya@example.org' } });
  fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'a-long-enough-password' } });
  fireEvent.submit(screen.getByRole('form', { name: 'Sign in' }));
  const code = await screen.findByLabelText('Recovery code', { selector: 'input' });
  fireEvent.change(code, { target: { value: 'ABCD-EFGH' } });
  await act(async () => {
    fireEvent.submit(screen.getByRole('form', { name: 'Recovery code' }));
  });
}

beforeEach(() => {
  vi.clearAllMocks();
  qc = hooks.createQueryClient(); // the app's own: `gcTime: 0`
  qc.setDefaultOptions({ queries: { ...qc.getDefaultOptions().queries, retry: false }, mutations: { retry: false } });
  page.go('none');
  session = 'live';
  me = 'actor-a';
  mocks.getActiveDisasterWindows.mockResolvedValue({ items: [], limit: 500, truncated: false });
  mocks.getPariwarsWithoutFixedAmount.mockResolvedValue({ items: [], limit: 500, truncated: false, waiting: [] });
  mocks.getSurveysWaiting.mockResolvedValue({ items: [] });
  mocks.login.mockResolvedValue({ methods: ['recovery_code'] });
  mocks.consumeRecovery.mockImplementation(async () => {
    session = 'live';
    return { authenticated: true };
  });
  mocks.logout.mockImplementation(async () => {
    session = 'over';
  });
  mocks.readOfThePage.mockResolvedValue('what the page read');
});
afterEach(cleanup);

describe('sign out', () => {
  it('⭐⭐ every page read is emptied, and the page that was left does ⛔ not ask again with no session', async () => {
    page.go('work');
    show();
    await screen.findByText('what the page read');
    leaveBehind();
    fireEvent.click(screen.getByRole('button', { name: 'Sign out' }));
    await screen.findByRole('form', { name: 'Sign in' });
    await waitFor(() => expect(leftBehind()).toBeUndefined());
    expect(qc.getQueryData(PAGE_KEY)).toBeUndefined();
    expect(mocks.readOfThePage).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(qc.getQueryState(hooks.sessionKey)?.status).toBe('error')); // asked once more, and refused
  });

  it('⭐⭐ the top of the sign-in page shows nothing of the signed-out person: ⛔ "Sign out", and their session is not held', async () => {
    page.go('work');
    show();
    const button = await screen.findByRole('button', { name: 'Sign out' }); // control: signed in, it is there
    fireEvent.click(button);
    await screen.findByRole('form', { name: 'Sign in' });
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Sign out' })).not.toBeInTheDocument());
    await waitFor(() => expect(qc.getQueryState(hooks.sessionKey)?.status).toBe('error'));
    expect(qc.getQueryData(hooks.sessionKey)).toBeUndefined();
  });

  it('⭐ a session read that is never answered does ⛔ not hold up the drop', async () => {
    mocks.logout.mockImplementation(async () => {
      session = 'silent';
    });
    show();
    const button = await screen.findByRole('button', { name: 'Sign out' });
    leaveBehind();
    fireEvent.click(button);
    await screen.findByRole('form', { name: 'Sign in' });
    await waitFor(() => expect(leftBehind()).toBeUndefined());
    expect(qc.getQueryData(hooks.sessionKey)).toBeUndefined();
  });

  it('⛔ a sign-out that failed drops nothing', async () => {
    mocks.logout.mockRejectedValue(new TypeError('Failed to fetch'));
    show();
    const button = await screen.findByRole('button', { name: 'Sign out' });
    leaveBehind();
    fireEvent.click(button);
    expect(await screen.findByRole('alert')).toHaveTextContent('Sign-out failed.');
    expect(leftBehind()).toEqual({ name: 'read by the earlier person' });
  });
});

describe('sign in', () => {
  it('⭐⭐ after a session that ended by itself: what was read under it is gone, and the session is read again', async () => {
    session = 'over';
    page.go('login');
    leaveBehind();
    show();
    me = 'actor-b';
    await signIn();
    expect(leftBehind()).toBeUndefined();
    await waitFor(() => expect(qc.getQueryData(hooks.sessionKey)).toEqual({ userId: 'actor-b', nationalGrants: [] }));
  });

  it('⭐⭐ the session cannot be read just after signing in: the earlier person`s is ⛔ not shown in its place', async () => {
    show();
    await screen.findByRole('button', { name: 'Sign out' }); // their session is held
    await act(async () => page.go('login'));
    mocks.consumeRecovery.mockImplementation(async () => {
      session = 'down';
      return { authenticated: true };
    });
    await signIn();
    await waitFor(() => expect(qc.getQueryState(hooks.sessionKey)?.status).toBe('error'));
    expect(qc.getQueryData(hooks.sessionKey)).toBeUndefined();
    expect(screen.queryByRole('button', { name: 'Sign out' })).not.toBeInTheDocument();
  });

  it('⭐ the same person again, their session still held: a line at the top stays tied to its read, so a later refresh reaches it', async () => {
    // A write answered 401 and sent them here; the session read was never made again, so nothing about it changes on this sign-in.
    show();
    await waitFor(() => expect(mocks.getSurveysWaiting).toHaveBeenCalledTimes(1));
    await act(async () => page.go('login'));
    await signIn();
    mocks.getSurveysWaiting.mockResolvedValue({ items: [{ pariwar_id: P1, display_name: 'Asha', kind: 'decide' }] });
    await act(async () => qc.invalidateQueries({ queryKey: hooks.surveysWaitingKey }));
    await waitFor(() => expect(screen.getByTestId('polls-waiting-banner')).toHaveTextContent('Asha: a poll has ended.'));
  });
});

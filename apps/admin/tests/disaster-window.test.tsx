// Story 14.1 (AC9) — the disaster-window admin surfaces: the page (propose → pending → confirm by a DIFFERENT account →
// in force → end, with the step-up round-trip), the TopBar link gated on `nationalGrants` (DL7 (b)), and the chrome banner
// (`role="status"`, fetched only while a session is live — absent on `/login`).

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { DisasterWindowResponse } from '@twt/contracts';

let params: Record<string, string> = {};
vi.mock('@tanstack/react-router', () => ({
  Link: (p: { children: ReactNode; to: string; 'data-testid'?: string }) => (
    <a href={p.to} data-testid={p['data-testid']}>
      {p.children}
    </a>
  ),
  Outlet: () => null,
  useNavigate: () => vi.fn(),
  useParams: () => params,
  useRouter: () => ({ invalidate: vi.fn() }),
}));

const ALICE = '0a000000-0000-4000-8000-00000000000a';
const BOB = '0b000000-0000-4000-8000-00000000000b';
const PARIWAR = '44444444-4444-4444-8444-444444444444';
const WINDOW = '66666666-6666-4666-8666-666666666666';

let me = ALICE;
let grants: string[] = ['disaster.declare'];
let sessionFails = false;
const listDisasterWindows = vi.fn();
const proposeDisasterWindow = vi.fn();
const actOnDisasterWindow = vi.fn();
const getActiveDisasterWindows = vi.fn();
const requestStepUp = vi.fn();
const verifyStepUp = vi.fn();
vi.mock('../src/api/client.js', async (importOriginal) => {
  const actual = await importOriginal<Record<string, unknown>>();
  return {
    ...actual,
    getSession: async () => {
      if (sessionFails) throw new Error('401');
      return { userId: me, nationalGrants: grants };
    },
    listDisasterWindows: (p: string) => listDisasterWindows(p),
    proposeDisasterWindow: (p: string, b: unknown) => proposeDisasterWindow(p, b),
    actOnDisasterWindow: (p: string, w: string, a: string, b: unknown) => actOnDisasterWindow(p, w, a, b),
    getActiveDisasterWindows: () => getActiveDisasterWindows(),
    requestStepUp: (c: string) => requestStepUp(c),
    verifyStepUp: (o: string) => verifyStepUp(o),
  };
});

const { ApiError } = await import('../src/api/client.js');
const { DisasterWindowPage } = await import('../src/modules/disaster-window/index.js');
const { RootLayout } = await import('../src/routes/RootLayout.js');

function windowOf(over: Partial<DisasterWindowResponse>): DisasterWindowResponse {
  return {
    window_id: WINDOW,
    pariwar_id: PARIWAR,
    status: 'pending',
    disaster_label: 'Flood, test district',
    effective_from: '2026-12-15T10:00:00.000Z',
    expected_duration_months: 3,
    expires_at: '2027-03-15T10:00:00.000Z',
    monthly_claim_cap: 2,
    reason: 'Many members died in the flood.',
    proposed_at: '2026-12-15T10:00:00.000Z',
    activated_at: null,
    withdrawn_at: null,
    withdraw_reason: null,
    ended_at: null,
    end_reason: null,
    end_note: null,
    superseded_by_window_id: null,
    signatures: [{ role: 'proposer', signer_actor_id: ALICE, signer_display: 'Alice Admin', signed_at: '2026-12-15T10:00:00.000Z' }],
    ...over,
  };
}

function page(): void {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  render(
    <QueryClientProvider client={qc}>
      <DisasterWindowPage pariwarId={PARIWAR} />
    </QueryClientProvider>,
  );
}

function layout(): void {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={qc}>
      <RootLayout />
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  me = ALICE;
  grants = ['disaster.declare'];
  sessionFails = false;
  params = { pariwarId: PARIWAR };
  for (const f of [listDisasterWindows, proposeDisasterWindow, actOnDisasterWindow, getActiveDisasterWindows, requestStepUp, verifyStepUp]) f.mockReset();
  getActiveDisasterWindows.mockResolvedValue({ items: [], limit: 50 });
});

describe('<DisasterWindowPage> — propose → pending → confirm by a different account → in force → end', () => {
  it('⭐ Alice proposes (after a step-up round-trip); she sees “a different account must confirm” — ⛔ a Confirm button', async () => {
    listDisasterWindows.mockResolvedValueOnce({ items: [], limit: 20 }).mockResolvedValue({ items: [windowOf({})], limit: 20 });
    proposeDisasterWindow
      .mockRejectedValueOnce(new ApiError(403, 'auth.step_up_required', 'step up'))
      .mockResolvedValue(windowOf({}));
    requestStepUp.mockResolvedValue({ sent: true });
    verifyStepUp.mockResolvedValue({ elevated: true });
    page();
    fireEvent.change(await screen.findByTestId('disaster-window-label'), { target: { value: 'Flood, test district' } });
    fireEvent.change(screen.getByTestId('disaster-window-cap'), { target: { value: '2' } });
    fireEvent.change(screen.getByTestId('disaster-window-reason'), { target: { value: 'Many members died in the flood.' } });
    fireEvent.click(screen.getByTestId('disaster-window-propose'));
    // The 403 is the SIGNAL to elevate — then the SAME proposal is re-sent.
    fireEvent.click(await screen.findByRole('button', { name: 'Send verification code' }));
    fireEvent.change(await screen.findByLabelText('Enter code'), { target: { value: '123456' } });
    fireEvent.click(screen.getByRole('button', { name: 'Verify and continue' }));
    await waitFor(() => expect(proposeDisasterWindow).toHaveBeenCalledTimes(2));
    expect(requestStepUp).toHaveBeenCalledWith('disaster_window_declare');
    expect(proposeDisasterWindow.mock.calls[1]![1]).toEqual({
      disaster_label: 'Flood, test district',
      expected_duration_months: 3,
      monthly_claim_cap: 2,
      reason: 'Many members died in the flood.',
    });
    expect(await screen.findByTestId('disaster-window-own-proposal')).toBeInTheDocument();
    expect(screen.queryByTestId('disaster-window-confirm')).toBeNull();
  });

  it('⭐ Bob (a different account) sees Confirm; confirming shows the window in force; End sends the reason', async () => {
    me = BOB;
    const active = windowOf({
      status: 'active',
      activated_at: '2026-12-15T11:00:00.000Z',
      signatures: [
        { role: 'proposer', signer_actor_id: ALICE, signer_display: 'Alice Admin', signed_at: '2026-12-15T10:00:00.000Z' },
        { role: 'confirmer', signer_actor_id: BOB, signer_display: 'Bob Admin', signed_at: '2026-12-15T11:00:00.000Z' },
      ],
    });
    listDisasterWindows.mockResolvedValueOnce({ items: [windowOf({})], limit: 20 }).mockResolvedValue({ items: [active], limit: 20 });
    actOnDisasterWindow.mockResolvedValue(active);
    page();
    fireEvent.click(await screen.findByTestId('disaster-window-confirm'));
    await waitFor(() => expect(actOnDisasterWindow).toHaveBeenCalledWith(PARIWAR, WINDOW, 'confirm', {}));
    expect(await screen.findByTestId('disaster-window-active')).toHaveTextContent('At most 2 approved claim(s) committed per month');
    fireEvent.change(screen.getByTestId('disaster-window-end-reason'), { target: { value: 'the flood has receded now' } });
    fireEvent.click(screen.getByTestId('disaster-window-end'));
    await waitFor(() => expect(actOnDisasterWindow).toHaveBeenLastCalledWith(PARIWAR, WINDOW, 'end', { reason: 'the flood has receded now' }));
  });

  it('a refusal shows plain words (⛔ the raw code)', async () => {
    me = BOB;
    listDisasterWindows.mockResolvedValue({ items: [windowOf({})], limit: 20 });
    actOnDisasterWindow.mockRejectedValue(new ApiError(409, 'disaster_window.proposal_stale', 'server words'));
    page();
    fireEvent.click(await screen.findByTestId('disaster-window-confirm'));
    const alert = await screen.findByTestId('disaster-window-error');
    expect(alert).toHaveTextContent('more than 7 days old');
    expect(alert.textContent).not.toContain('disaster_window.');
  });

  it('a 403 on the list reads as “no access”', async () => {
    listDisasterWindows.mockRejectedValue(new ApiError(403, 'authz.denied', 'denied'));
    page();
    expect(await screen.findByRole('alert')).toHaveTextContent('You do not have access to disaster windows');
  });
});

describe('the TopBar link and the chrome banner', () => {
  it('the link shows inside a Pariwar for a holder of disaster.declare (a national grant under DL7 (b)) — ⛔ for anyone else', async () => {
    layout();
    expect(await screen.findByTestId('nav-disaster-window')).toHaveAttribute('href', '/p/$pariwarId/disaster-window');
  });

  it('⛔ link without the grant', async () => {
    grants = [];
    layout();
    await screen.findByTestId('nav-trustee');
    expect(screen.queryByTestId('nav-disaster-window')).toBeNull();
  });

  it('⭐ the banner lists every window in force (role="status") while a session is live', async () => {
    getActiveDisasterWindows.mockResolvedValue({
      items: [
        {
          window_id: WINDOW,
          pariwar_id: PARIWAR,
          disaster_label: 'Flood, test district',
          monthly_claim_cap: 2,
          effective_from: '2026-12-15T10:00:00.000Z',
          expires_at: '2027-03-15T10:00:00.000Z',
          ended_at: null,
        },
      ],
      limit: 50,
    });
    layout();
    const banner = await screen.findByTestId('disaster-window-banner');
    expect(banner).toHaveAttribute('role', 'status');
    expect(banner).toHaveTextContent(`Pariwar ${PARIWAR}: at most 2 approved claim(s) committed per month`);
  });

  it('⭐ on /login (no session) the banner is ⛔ fetched and ⛔ shown', async () => {
    sessionFails = true;
    params = {};
    layout();
    await new Promise((r) => setTimeout(r, 50));
    expect(getActiveDisasterWindows).not.toHaveBeenCalled();
    expect(screen.queryByTestId('disaster-window-banner')).toBeNull();
  });
});

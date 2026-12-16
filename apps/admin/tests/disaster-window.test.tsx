// Story 14.1 (AC9) — the disaster-window admin surfaces: the page (propose → pending → confirm by a DIFFERENT account →
// in force → end, with the step-up round-trip), the TopBar link, and the chrome banner (`role="status"`, fetched only while a session
// is live — absent on `/login`).
// ⭐ Story 14.1a (AC9; PQ4 B): the propose form picks a live Trustee Panel decision; the one-click End is REPLACED by the two-account
// end (Propose to end → a different account's Confirm the end / Withdraw); a decisions panel with the Panel's record form, Confirm
// (hidden from its recorder), Withdraw and Revoke; the TopBar link is shown inside ANY Pariwar (DL6 A — "link without the grant" INVERTED).
// PRESERVED 14.1 legs: accessibility, focus, double-send, step-up re-send, error mapping.

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { DisasterDecisionResponse, DisasterWindowResponse } from '@twt/contracts';

let params: Record<string, string> = {};
vi.mock('@tanstack/react-router', () => ({
  Link: (p: { children: ReactNode; to: string; params?: Record<string, string>; 'data-testid'?: string }) => (
    <a
      href={p.to.replace(/\$(\w+)/g, (_m, k: string) => p.params?.[k] ?? `$${k}(MISSING)`)}
      data-testid={p['data-testid']}
    >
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
const DECISION = '77777777-7777-4777-8777-777777777777';
const PROPOSAL_ID = '88888888-8888-4888-8888-888888888888';
const TARA = '0d000000-0000-4000-8000-0000000000d1';

let me = ALICE;
let grants: string[] = ['disaster.declare'];
let sessionFails: false | true | 'network' = false;
let sessionCalls = 0;
const listDisasterWindows = vi.fn();
const proposeDisasterWindow = vi.fn();
const actOnDisasterWindow = vi.fn();
const getActiveDisasterWindows = vi.fn();
const listDisasterDecisions = vi.fn();
const recordDisasterDecision = vi.fn();
const actOnDisasterDecision = vi.fn();
const actOnDisasterWindowEndProposal = vi.fn();
const requestStepUp = vi.fn();
const verifyStepUp = vi.fn();
vi.mock('../src/api/client.js', async (importOriginal) => {
  const actual = await importOriginal<Record<string, unknown>>();
  return {
    ...actual,
    getSession: async () => {
      sessionCalls += 1;
      if (sessionFails === 'network') throw new Error('network down'); // a blip — the session is NOT over
      if (sessionFails) throw new ApiError(401, 'auth.unauthenticated', 'signed out'); // the session IS over
      return { userId: me, nationalGrants: grants };
    },
    listDisasterWindows: (p: string) => listDisasterWindows(p),
    proposeDisasterWindow: (p: string, b: unknown) => proposeDisasterWindow(p, b),
    actOnDisasterWindow: (p: string, w: string, a: string, b: unknown) => actOnDisasterWindow(p, w, a, b),
    getActiveDisasterWindows: () => getActiveDisasterWindows(),
    listDisasterDecisions: (p: string) => listDisasterDecisions(p),
    recordDisasterDecision: (p: string, b: unknown) => recordDisasterDecision(p, b),
    actOnDisasterDecision: (p: string, d: string, a: string, b: unknown) => actOnDisasterDecision(p, d, a, b),
    actOnDisasterWindowEndProposal: (p: string, id: string, a: string) => actOnDisasterWindowEndProposal(p, id, a),
    requestStepUp: (c: string) => requestStepUp(c),
    verifyStepUp: (o: string) => verifyStepUp(o),
  };
});

const { ApiError } = await import('../src/api/client.js');
const { DisasterWindowPage } = await import('../src/modules/disaster-window/index.js');
const { RootLayout } = await import('../src/routes/RootLayout.js');
const { activeDisasterWindowsKey, sessionKey } = await import('../src/api/hooks.js');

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
    decision_id: DECISION,
    end_proposal: null,
    ...over,
  };
}

function decisionOf(over: Partial<DisasterDecisionResponse>): DisasterDecisionResponse {
  return {
    decision_id: DECISION,
    pariwar_id: PARIWAR,
    status: 'live',
    decision_ref: 'Panel minute 14',
    max_monthly_claim_cap: 5,
    valid_from: '2026-12-15T00:00:00.000Z',
    // RELATIVE to now (≈ 13 months): the propose form now checks the term against it, so a fixed date would rot the legs that run on the
    // real clock. A leg that needs an exact end pins `Date` (`fakeNow`) and sets its own `valid_until`.
    valid_until: new Date(Date.now() + 400 * 86_400_000).toISOString(),
    summary: 'The Panel decided to pace collections after the flood.',
    recorded_by_actor_id: TARA,
    recorded_by_display: 'Tara Trustee',
    recorded_at: '2026-12-15T00:00:00.000Z',
    confirmed_by_actor_id: '0d000000-0000-4000-8000-0000000000d2',
    confirmed_by_display: 'Tilak Trustee',
    confirmed_at: '2026-12-15T01:00:00.000Z',
    withdrawn_at: null,
    withdraw_reason: null,
    withdrawn_by_display: null,
    revoked_at: null,
    revoked_by_display: null,
    revoke_reason: null,
    ...over,
  };
}

function page(): QueryClient {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  render(
    <QueryClientProvider client={qc}>
      <DisasterWindowPage pariwarId={PARIWAR} />
    </QueryClientProvider>,
  );
  return qc;
}

function layout(): QueryClient {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={qc}>
      <RootLayout />
    </QueryClientProvider>,
  );
  return qc;
}

afterEach(() => {
  vi.useRealTimers(); // `fakeNow()` pins `Date` only for the leg that asks
});

beforeEach(() => {
  me = ALICE;
  grants = ['disaster.declare'];
  sessionFails = false;
  sessionCalls = 0;
  params = { pariwarId: PARIWAR };
  for (const f of [
    listDisasterWindows,
    proposeDisasterWindow,
    actOnDisasterWindow,
    getActiveDisasterWindows,
    requestStepUp,
    verifyStepUp,
    listDisasterDecisions,
    recordDisasterDecision,
    actOnDisasterDecision,
    actOnDisasterWindowEndProposal,
  ])
    f.mockReset();
  getActiveDisasterWindows.mockResolvedValue({ items: [], limit: 500, truncated: false });
  // One live decision a window can rest on (the propose form auto-picks it).
  listDisasterDecisions.mockResolvedValue({ items: [decisionOf({})], available_decision_ids: [DECISION], limit: 100 });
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
      decision_id: DECISION,
    });
    expect(await screen.findByTestId('disaster-window-own-proposal')).toBeInTheDocument();
    expect(screen.queryByTestId('disaster-window-confirm')).toBeNull();
  });

  it('⭐ Bob (a different account) sees Confirm; confirming shows the window in force; “Propose to end” sends the reason (the first of two accounts)', async () => {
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
    expect(screen.queryByTestId('disaster-window-end')).toBeNull(); // ⛔ the one-click End
    fireEvent.change(screen.getByTestId('disaster-window-end-reason'), { target: { value: 'the flood has receded now' } });
    fireEvent.click(screen.getByTestId('disaster-window-propose-end'));
    await waitFor(() =>
      expect(actOnDisasterWindow).toHaveBeenLastCalledWith(PARIWAR, WINDOW, 'end-proposals', { reason: 'the flood has receded now' }),
    );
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

  it('a 403 on BOTH reads reads as “no access”', async () => {
    listDisasterWindows.mockRejectedValue(new ApiError(403, 'authz.denied', 'denied'));
    listDisasterDecisions.mockRejectedValue(new ApiError(403, 'authz.denied', 'denied'));
    page();
    expect(await screen.findByRole('alert')).toHaveTextContent('You do not have access to disaster windows');
  });
});

describe('<DisasterWindowPage> — the step-up round trip, refusals and the form (code review 2026-12-16)', () => {
  const FILLED = { label: 'Flood, test district', cap: '2', reason: 'Many members died in the flood.' };
  async function fill(over: Partial<typeof FILLED & { startsAt: string; months: string }> = {}): Promise<void> {
    const v = { ...FILLED, ...over };
    fireEvent.change(await screen.findByTestId('disaster-window-label'), { target: { value: v.label } });
    fireEvent.change(screen.getByTestId('disaster-window-cap'), { target: { value: v.cap } });
    fireEvent.change(screen.getByTestId('disaster-window-reason'), { target: { value: v.reason } });
    if (over.startsAt !== undefined) fireEvent.change(screen.getByTestId('disaster-window-starts-at'), { target: { value: over.startsAt } });
    if (over.months !== undefined) fireEvent.change(screen.getByTestId('disaster-window-months'), { target: { value: over.months } });
  }
  const stepUpThenVerify = async (): Promise<void> => {
    fireEvent.click(await screen.findByRole('button', { name: 'Send verification code' }));
    fireEvent.change(await screen.findByLabelText('Enter code'), { target: { value: '123456' } });
    fireEvent.click(screen.getByRole('button', { name: 'Verify and continue' }));
  };

  it('⭐ the start time is read as INDIA time, ⛔ the browser’s zone (09:30 IST = 04:00Z), and the body is trimmed', async () => {
    fakeNow(); // the start must be within 30 days ahead of "now": a fixed 2026-12-20 would go stale on that date
    listDisasterWindows.mockResolvedValue({ items: [], limit: 100 });
    proposeDisasterWindow.mockResolvedValue(windowOf({}));
    // Run the browser in NEW YORK: on a machine whose own zone is IST a `new Date(value)` would give the same instant and the
    // test could not tell the two readings apart.
    const tz = process.env.TZ;
    process.env.TZ = 'America/New_York';
    try {
      // ⭐ The zone change must have TAKEN EFFECT (a threads pool, or an older Node, ignores a runtime `process.env.TZ`) — else this leg is
      // vacuous on an IST machine and the browser-zone mutant would survive.
      expect(new Date('2026-12-20T09:30').toISOString(), 'process.env.TZ was not applied — this leg would be vacuous').toBe('2026-12-20T14:30:00.000Z');
      page();
      await fill({ startsAt: '2026-12-20T09:30', label: '  Flood, test district  ' });
      fireEvent.click(screen.getByTestId('disaster-window-propose'));
      await waitFor(() => expect(proposeDisasterWindow).toHaveBeenCalledTimes(1));
    } finally {
      if (tz === undefined) delete process.env.TZ;
      else process.env.TZ = tz;
    }
    expect(proposeDisasterWindow.mock.calls[0]![1]).toEqual({
      disaster_label: 'Flood, test district',
      expected_duration_months: 3,
      monthly_claim_cap: 2,
      reason: 'Many members died in the flood.',
      effective_from: '2026-12-20T04:00:00.000Z',
      decision_id: DECISION,
    });
  });

  it('⭐ the limits are checked BEFORE the OTP round trip, in CODE POINTS: a 2-emoji name is refused here, a 3-emoji name is sent', async () => {
    listDisasterWindows.mockResolvedValue({ items: [], limit: 100 });
    proposeDisasterWindow.mockResolvedValue(windowOf({}));
    page();
    const em = String.fromCodePoint(0x1f30a);
    await fill({ label: em.repeat(2) }); // 4 UTF-16 units, 2 code points
    expect(screen.getByTestId('disaster-window-propose')).toBeDisabled();
    expect(screen.getByTestId('disaster-window-problem')).toHaveTextContent('3–120 characters');
    fireEvent.change(screen.getByTestId('disaster-window-label'), { target: { value: em.repeat(3) } });
    expect(screen.getByTestId('disaster-window-propose')).toBeEnabled();
    fireEvent.change(screen.getByTestId('disaster-window-cap'), { target: { value: '501' } });
    expect(screen.getByTestId('disaster-window-propose')).toBeDisabled();
    fireEvent.change(screen.getByTestId('disaster-window-cap'), { target: { value: '2.5' } });
    expect(screen.getByTestId('disaster-window-propose')).toBeDisabled();
    fireEvent.change(screen.getByTestId('disaster-window-cap'), { target: { value: '2' } });
    fireEvent.change(screen.getByTestId('disaster-window-reason'), { target: { value: 'too short' } });
    expect(screen.getByTestId('disaster-window-propose')).toBeDisabled();
    expect(proposeDisasterWindow).not.toHaveBeenCalled();
  });

  it('⭐ a step-up that fails to take effect says so; Verify cannot double-send; Cancel closes the panel', async () => {
    listDisasterWindows.mockResolvedValue({ items: [], limit: 100 });
    let release: (v: unknown) => void = () => undefined;
    proposeDisasterWindow
      .mockRejectedValueOnce(new ApiError(403, 'auth.step_up_required', 'step up'))
      .mockImplementationOnce(() => new Promise((r) => { release = r; })); // the RE-SENT act is in flight
    requestStepUp.mockResolvedValue({ sent: true });
    verifyStepUp.mockResolvedValue({ elevated: true });
    page();
    await fill();
    fireEvent.click(screen.getByTestId('disaster-window-propose'));
    await stepUpThenVerify();
    await waitFor(() => expect(proposeDisasterWindow).toHaveBeenCalledTimes(2));
    // The panel closed and the code was cleared the moment it verified — there is no second Verify to click.
    expect(screen.queryByTestId('disaster-window-verify')).toBeNull();
    expect(verifyStepUp).toHaveBeenCalledTimes(1);
    expect(verifyStepUp).toHaveBeenCalledWith('123456');
    release(windowOf({}));
    await waitFor(() => expect(screen.getByTestId('disaster-window-notice')).toHaveTextContent('Proposed'));
  });

  it('the re-sent act STILL needs elevation ⇒ the panel returns with words (⛔ a silent loop); Cancel closes it', async () => {
    listDisasterWindows.mockResolvedValue({ items: [], limit: 100 });
    proposeDisasterWindow.mockRejectedValue(new ApiError(403, 'auth.step_up_required', 'step up'));
    requestStepUp.mockResolvedValue({ sent: true });
    verifyStepUp.mockResolvedValue({ elevated: true });
    page();
    await fill();
    fireEvent.click(screen.getByTestId('disaster-window-propose'));
    await stepUpThenVerify();
    expect(await screen.findByText(/did not take effect/)).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('disaster-window-step-up-cancel'));
    expect(screen.queryByTestId('disaster-window-step-up')).toBeNull();
  });

  it('a failed code, and a failed “send code”, are SHOWN; another refusal closes a stale step-up prompt', async () => {
    me = BOB;
    listDisasterWindows.mockResolvedValue({ items: [windowOf({})], limit: 100 });
    actOnDisasterWindow
      .mockRejectedValueOnce(new ApiError(403, 'auth.step_up_required', 'step up'))
      .mockRejectedValueOnce(new ApiError(409, 'disaster_window.not_pending', 'gone'));
    requestStepUp.mockRejectedValueOnce(new ApiError(429, 'auth.rate_limited', 'Too many codes — wait a minute')).mockResolvedValue({ sent: true });
    verifyStepUp.mockRejectedValueOnce(new ApiError(400, 'auth.otp_invalid', 'That code is not right'));
    page();
    fireEvent.click(await screen.findByTestId('disaster-window-confirm'));
    fireEvent.click(await screen.findByRole('button', { name: 'Send verification code' }));
    expect(await screen.findByTestId('disaster-window-step-up-send-error')).toHaveTextContent('Too many codes');
    fireEvent.click(screen.getByRole('button', { name: 'Send verification code' }));
    fireEvent.change(await screen.findByLabelText('Enter code'), { target: { value: '000000' } });
    fireEvent.click(screen.getByRole('button', { name: 'Verify and continue' }));
    expect(await screen.findByText('That code is not right')).toBeInTheDocument();
    // Another click gets a 409 — the "needs verification" prompt must not sit beside it.
    fireEvent.click(screen.getByTestId('disaster-window-confirm'));
    expect(await screen.findByTestId('disaster-window-error')).toHaveTextContent('no longer waiting for confirmation');
    expect(screen.queryByTestId('disaster-window-step-up')).toBeNull();
  });

  it('⭐ a REFUSED act refetches — the page must not keep a card the server says is gone (and each outcome is announced)', async () => {
    me = BOB;
    listDisasterWindows.mockResolvedValueOnce({ items: [windowOf({})], limit: 100 }).mockResolvedValue({ items: [windowOf({ status: 'withdrawn' })], limit: 100 });
    actOnDisasterWindow.mockRejectedValue(new ApiError(409, 'disaster_window.not_pending', 'gone'));
    page();
    fireEvent.click(await screen.findByTestId('disaster-window-confirm'));
    await waitFor(() => expect(listDisasterWindows).toHaveBeenCalledTimes(2));
    await waitFor(() => expect(screen.queryByTestId('disaster-window-pending')).toBeNull());
    expect(screen.getByTestId('disaster-window-error')).toHaveTextContent('no longer waiting for confirmation');
  });

  it('Withdraw sends the act and announces it; Confirm also survives a step-up round trip (the same act is re-sent)', async () => {
    me = BOB;
    listDisasterWindows.mockResolvedValue({ items: [windowOf({})], limit: 100 });
    actOnDisasterWindow
      .mockRejectedValueOnce(new ApiError(403, 'auth.step_up_required', 'step up'))
      .mockResolvedValue(windowOf({ status: 'withdrawn' }));
    requestStepUp.mockResolvedValue({ sent: true });
    verifyStepUp.mockResolvedValue({ elevated: true });
    page();
    fireEvent.click(await screen.findByTestId('disaster-window-confirm'));
    await stepUpThenVerify();
    await waitFor(() => expect(actOnDisasterWindow).toHaveBeenCalledTimes(2));
    expect(actOnDisasterWindow.mock.calls[1]).toEqual([PARIWAR, WINDOW, 'confirm', {}]);
    await waitFor(() => expect(screen.getByTestId('disaster-window-notice')).toHaveTextContent('Confirmed'));
    fireEvent.click(await screen.findByTestId('disaster-window-withdraw'));
    await waitFor(() => expect(actOnDisasterWindow).toHaveBeenLastCalledWith(PARIWAR, WINDOW, 'withdraw', {}));
    await waitFor(() => expect(screen.getByTestId('disaster-window-notice')).toHaveTextContent('Withdrawn'));
  });

  const istLocal = (ms: number): string => new Date(ms + 5.5 * 3_600_000).toISOString().slice(0, 16); // a `datetime-local` value, India time

  it('⭐ Cancel is DISABLED while a code is being checked — ⛔ a cancelled verify that still sends the act', async () => {
    listDisasterWindows.mockResolvedValue({ items: [], limit: 100 });
    let resolveVerify: (v: unknown) => void = () => undefined;
    proposeDisasterWindow.mockRejectedValueOnce(new ApiError(403, 'auth.step_up_required', 'step up')).mockResolvedValue(windowOf({}));
    requestStepUp.mockResolvedValue({ sent: true });
    verifyStepUp.mockImplementation(() => new Promise((r) => { resolveVerify = r; }));
    page();
    await fill();
    fireEvent.click(screen.getByTestId('disaster-window-propose'));
    fireEvent.click(await screen.findByRole('button', { name: 'Send verification code' }));
    fireEvent.change(await screen.findByLabelText('Enter code'), { target: { value: '123456' } });
    fireEvent.click(screen.getByRole('button', { name: 'Verify and continue' }));
    await waitFor(() => expect(screen.getByTestId('disaster-window-step-up-cancel')).toBeDisabled());
    fireEvent.click(screen.getByTestId('disaster-window-step-up-cancel')); // a click on a disabled button does nothing
    expect(proposeDisasterWindow).toHaveBeenCalledTimes(1);
    resolveVerify({ elevated: true });
    await waitFor(() => expect(proposeDisasterWindow).toHaveBeenCalledTimes(2)); // the verified code sends the act — once
  });

  it('⭐ the step-up panel is ANNOUNCED — a labelled group that takes focus; the code field is a one-time-code field; ENTER submits it; focus returns to the heading afterwards', async () => {
    listDisasterWindows.mockResolvedValue({ items: [], limit: 100 });
    proposeDisasterWindow.mockRejectedValueOnce(new ApiError(403, 'auth.step_up_required', 'step up')).mockResolvedValue(windowOf({}));
    requestStepUp.mockResolvedValue({ sent: true });
    verifyStepUp.mockResolvedValue({ elevated: true });
    page();
    await fill();
    fireEvent.click(screen.getByTestId('disaster-window-propose'));
    const panel = await screen.findByRole('group', { name: 'Step-up verification' });
    await waitFor(() => expect(panel).toHaveFocus());
    fireEvent.click(screen.getByRole('button', { name: 'Send verification code' }));
    const otp = await screen.findByTestId('disaster-window-otp');
    expect(otp).toHaveAttribute('autocomplete', 'one-time-code');
    expect(otp).toHaveAttribute('inputmode', 'numeric');
    await userEvent.type(otp, '123456{Enter}'); // ENTER, not a click on Verify
    await waitFor(() => expect(verifyStepUp).toHaveBeenCalledWith('123456'));
    await waitFor(() => expect(proposeDisasterWindow).toHaveBeenCalledTimes(2));
    await waitFor(() => expect(screen.getByRole('heading', { level: 1 })).toHaveFocus());
    expect(screen.queryByTestId('disaster-window-step-up')).toBeNull();
  });

  it('another refusal after a verified code returns focus to the heading — ⛔ <body> (the panel and its focused button are gone)', async () => {
    listDisasterWindows.mockResolvedValue({ items: [], limit: 100 });
    proposeDisasterWindow
      .mockRejectedValueOnce(new ApiError(403, 'auth.step_up_required', 'step up'))
      .mockRejectedValueOnce(new ApiError(409, 'disaster_window.pending_exists', 'pending'));
    requestStepUp.mockResolvedValue({ sent: true });
    verifyStepUp.mockResolvedValue({ elevated: true });
    page();
    await fill();
    fireEvent.click(screen.getByTestId('disaster-window-propose'));
    fireEvent.click(await screen.findByRole('button', { name: 'Send verification code' }));
    fireEvent.change(await screen.findByLabelText('Enter code'), { target: { value: '123456' } });
    fireEvent.click(screen.getByRole('button', { name: 'Verify and continue' }));
    expect(await screen.findByTestId('disaster-window-error')).toHaveTextContent('already waiting for a second account');
    expect(screen.getByRole('heading', { level: 1 })).toHaveFocus();
  });

  it('⭐ a background REFETCH of the list does not block Verify (Enter in the code field was silently ignored while `windows.isFetching`)', async () => {
    listDisasterWindows.mockResolvedValueOnce({ items: [], limit: 100 }).mockReturnValue(new Promise(() => undefined)); // the refetch NEVER lands
    proposeDisasterWindow.mockRejectedValueOnce(new ApiError(403, 'auth.step_up_required', 'step up')).mockResolvedValue(windowOf({}));
    requestStepUp.mockResolvedValue({ sent: true });
    verifyStepUp.mockResolvedValue({ elevated: true });
    page();
    await fill();
    fireEvent.click(screen.getByTestId('disaster-window-propose'));
    fireEvent.click(await screen.findByRole('button', { name: 'Send verification code' }));
    const otp = await screen.findByTestId('disaster-window-otp');
    // A tab-focus refetch (staleTime 0): the list is now FETCHING.
    window.dispatchEvent(new Event('visibilitychange'));
    window.dispatchEvent(new Event('focus'));
    await waitFor(() => expect(listDisasterWindows.mock.calls.length).toBeGreaterThanOrEqual(2));
    await userEvent.type(otp, '123456{Enter}');
    await waitFor(() => expect(verifyStepUp).toHaveBeenCalledWith('123456'));
  });

  it('⭐ the START time is checked against the server\'s window BEFORE the OTP: more than 5 minutes ago, or more than 30 days ahead, is refused here', async () => {
    listDisasterWindows.mockResolvedValue({ items: [], limit: 100 });
    page();
    await fill();
    const set = (ms: number) => fireEvent.change(screen.getByTestId('disaster-window-starts-at'), { target: { value: istLocal(Date.now() + ms) } });
    set(-2 * 3_600_000);
    expect(screen.getByTestId('disaster-window-propose')).toBeDisabled();
    expect(screen.getByTestId('disaster-window-problem')).toHaveTextContent('5 minutes in the past');
    set(31 * 86_400_000);
    expect(screen.getByTestId('disaster-window-propose')).toBeDisabled();
    expect(screen.getByTestId('disaster-window-problem')).toHaveTextContent('30 days ahead');
    set(2 * 3_600_000); // inside the window — the control
    expect(screen.getByTestId('disaster-window-propose')).toBeEnabled();
    expect(proposeDisasterWindow).not.toHaveBeenCalled();
  });

  it('⭐ Confirm is ⛔ shown while the session is unresolved or failed — an unknown identity is “not the proposer”', async () => {
    sessionFails = true;
    listDisasterWindows.mockResolvedValue({ items: [windowOf({})], limit: 100 });
    page();
    expect(await screen.findByTestId('disaster-window-identity-unknown')).toBeInTheDocument();
    expect(screen.queryByTestId('disaster-window-confirm')).toBeNull();
    expect(screen.queryByTestId('disaster-window-own-proposal')).toBeNull();
  });

  it('a card with NO proposer signature gets ⛔ Confirm either', async () => {
    me = BOB;
    listDisasterWindows.mockResolvedValue({ items: [windowOf({ signatures: [] })], limit: 100 });
    page();
    expect(await screen.findByTestId('disaster-window-identity-unknown')).toBeInTheDocument();
    expect(screen.queryByTestId('disaster-window-confirm')).toBeNull();
  });

  it('⭐ a STALE proposal: Withdraw is offered, ⛔ Confirm — and the propose form STAYS (the server closes it on the next propose)', async () => {
    me = BOB;
    listDisasterWindows.mockResolvedValue({ items: [windowOf({ status: 'stale' })], limit: 100 });
    page();
    const card = await screen.findByTestId('disaster-window-stale');
    expect(card).toHaveTextContent('Withdraw it, or propose again below');
    expect(screen.queryByTestId('disaster-window-confirm')).toBeNull();
    expect(screen.getByTestId('disaster-window-withdraw')).toBeInTheDocument();
    expect(screen.getByTestId('disaster-window-propose')).toBeInTheDocument();
  });

  it('a live PENDING proposal hides the propose form (one pending per Pariwar)', async () => {
    me = BOB;
    listDisasterWindows.mockResolvedValue({ items: [windowOf({})], limit: 100 });
    page();
    await screen.findByTestId('disaster-window-pending');
    expect(screen.queryByTestId('disaster-window-propose')).toBeNull();
  });

  it('Propose to end: a reason under 10 CODE POINTS keeps it disabled; the sent reason is TRIMMED', async () => {
    const active = windowOf({ status: 'active', activated_at: '2026-12-15T11:00:00.000Z' });
    listDisasterWindows.mockResolvedValue({ items: [active], limit: 100 });
    actOnDisasterWindow.mockResolvedValue(active);
    page();
    fireEvent.change(await screen.findByTestId('disaster-window-end-reason'), { target: { value: String.fromCodePoint(0x1f30a).repeat(9) } });
    expect(screen.getByTestId('disaster-window-propose-end')).toBeDisabled();
    fireEvent.change(screen.getByTestId('disaster-window-end-reason'), { target: { value: '   the flood has receded   ' } });
    expect(screen.getByTestId('disaster-window-propose-end')).toBeEnabled();
    fireEvent.click(screen.getByTestId('disaster-window-propose-end'));
    await waitFor(() => expect(actOnDisasterWindow).toHaveBeenCalledWith(PARIWAR, WINDOW, 'end-proposals', { reason: 'the flood has receded' }));
    await waitFor(() => expect(screen.getByTestId('disaster-window-notice')).toHaveTextContent('Ending proposed'));
  });

  it('a window whose end is SET shows WHY (replaced / expired / ended early), and a scheduled one is not called “in force”', async () => {
    const base = { status: 'active' as const, activated_at: '2026-12-15T11:00:00.000Z' };
    listDisasterWindows.mockResolvedValue({
      items: [
        windowOf({ ...base, window_id: '11111111-1111-4111-8111-111111111111', ended_at: '2026-12-30T00:00:00.000Z', end_reason: 'superseded' }),
        windowOf({ status: 'scheduled', window_id: '22222222-2222-4222-8222-222222222222', activated_at: '2026-12-15T11:00:00.000Z' }),
      ],
      limit: 100,
    });
    page();
    const cards = await screen.findAllByTestId('disaster-window-active');
    expect(cards[0]).toHaveTextContent('Replaced by a newer window at');
    expect(cards[1]).toHaveTextContent('Window confirmed, not started');
    expect(cards[1]).not.toHaveTextContent('Window in force');
  });

  it('every API refusal code the server sends is in plain words (⛔ the raw code), and a failed REFETCH keeps the page', async () => {
    me = BOB;
    for (const [code, words] of [
      ['disaster_window.pending_exists', 'already waiting for a second account'],
      ['disaster_window.same_signer', 'A different account must confirm'],
      ['disaster_window.not_active', 'Only a confirmed window can be ended'],
      ['disaster_window.already_ended', 'end is already set'],
      ['disaster_window.display_name_missing', 'Set your display name'],
      ['disaster_window.not_found', 'was not found in this Pariwar'],
      // Story 14.1a — every new code the server sends.
      ['disaster_decision.not_live', 'is not in force'],
      ['disaster_window.recorder_cannot_sign', 'cannot also sign a window resting on it'],
      ['disaster_window.cap_exceeds_decision', 'allows fewer families a month'],
      ['disaster_window.outlasts_decision', 'would run past the end of the Panel’s decision'],
      ['disaster_window.decision_already_used', 'a new window needs a new decision'],
      ['disaster_window.not_pariwar_admin', 'Only a Pariwar Admin of this Pariwar'],
      ['disaster_window.end_proposal_not_found', 'proposal to end was not found'],
      ['disaster_window.end_pending_exists', 'Ending this window is already proposed'],
      ['disaster_window.end_not_open', 'proposal to end is no longer waiting'],
      ['disaster_window.end_proposal_stale', 'propose the end again'],
      ['disaster_window.end_same_signer', 'A different account must confirm ending'],
      ['disaster_decision.invalid', 'out of range'],
      ['disaster_decision.not_found', 'This decision was not found'],
      ['disaster_decision.not_trustee', 'Only a Trustee Panel account'],
      ['disaster_decision.self_confirm', 'A different trustee must confirm'],
      ['disaster_decision.stale', 'record it again'],
      ['disaster_decision.not_pending', 'decision is no longer waiting'],
      ['disaster_decision.not_revocable', 'Only a confirmed decision'],
      ['disaster_decision.duplicate_ref', 'already recorded here'],
    ] as const) {
      cleanup();
      listDisasterWindows.mockReset();
      listDisasterWindows.mockResolvedValue({ items: [windowOf({})], limit: 100 });
      actOnDisasterWindow.mockReset();
      actOnDisasterWindow.mockRejectedValue(new ApiError(409, code, 'server words'));
      page();
      fireEvent.click(await screen.findByTestId('disaster-window-confirm'));
      const alert = await screen.findByTestId('disaster-window-error');
      expect(alert, code).toHaveTextContent(words);
      expect(alert.textContent, code).not.toContain('disaster_window.');
      expect(alert.textContent, code).not.toContain('disaster_decision.');
    }
  });

  it('a failed REFETCH after the page has loaded keeps the page (⛔ it is replaced by “could not be loaded”)', async () => {
    me = BOB;
    listDisasterWindows.mockResolvedValueOnce({ items: [windowOf({})], limit: 100 }).mockRejectedValue(new ApiError(500, 'internal', 'boom'));
    actOnDisasterWindow.mockRejectedValue(new ApiError(409, 'disaster_window.not_pending', 'gone'));
    page();
    fireEvent.click(await screen.findByTestId('disaster-window-confirm'));
    await waitFor(() => expect(listDisasterWindows).toHaveBeenCalledTimes(2));
    expect(await screen.findByTestId('disaster-window-error')).toBeInTheDocument();
    expect(screen.queryByText('The disaster windows could not be loaded.')).toBeNull();
  });

  it('a FULL history list says so (the page derives “in force” from it alone)', async () => {
    const many = Array.from({ length: 100 }, (_, i) =>
      windowOf({ status: 'withdrawn', window_id: `00000000-0000-4000-8000-${String(i).padStart(12, '0')}` }),
    );
    listDisasterWindows.mockResolvedValue({ items: many, limit: 100 });
    page();
    expect(await screen.findByTestId('disaster-window-history-full')).toHaveTextContent('Showing the latest 100 windows');
  });
});

describe('the TopBar link and the chrome banner', () => {
  it('the link shows inside a Pariwar — with the Pariwar id INTERPOLATED', async () => {
    layout();
    expect(await screen.findByTestId('nav-disaster-window')).toHaveAttribute('href', `/p/${PARIWAR}/disaster-window`);
  });

  it('⭐ Story 14.1a (DL6 A, INVERTED) — the link shows inside a Pariwar WITHOUT any national grant (a Pariwar Admin or a trustee holds a PARIWAR grant, ⛔ in `nationalGrants`); outside a Pariwar it is absent', async () => {
    grants = ['approval_warning_reason.manage'];
    layout();
    expect(await screen.findByTestId('nav-approval-warning-reasons')).toBeInTheDocument();
    expect(sessionCalls).toBeGreaterThan(0);
    expect(screen.getByTestId('nav-disaster-window')).toBeInTheDocument();
    cleanup();
    grants = [];
    params = {};
    layout();
    await waitFor(() => expect(sessionCalls).toBeGreaterThan(1));
    expect(screen.queryByTestId('nav-disaster-window')).toBeNull();
  });

  const ITEM = {
    window_id: WINDOW,
    pariwar_id: PARIWAR,
    disaster_label: 'Flood, test district',
    monthly_claim_cap: 2,
    effective_from: '2026-12-15T10:00:00.000Z',
    expires_at: '2027-03-15T10:00:00.000Z',
    ended_at: null,
  };

  it('⭐ the banner lists every window in force (role="status", an always-mounted live region) while a session is live', async () => {
    getActiveDisasterWindows.mockResolvedValue({ items: [ITEM], limit: 500, truncated: false });
    layout();
    const banner = await screen.findByTestId('disaster-window-banner');
    expect(banner).toHaveAttribute('role', 'status');
    expect(banner).toHaveAttribute('aria-live', 'polite');
    await waitFor(() => expect(banner).toHaveTextContent(`Pariwar ${PARIWAR}: at most 2 approved claim(s) committed per month`));
    expect(banner).toHaveTextContent('15 Mar 2027'); // the date AND the time, India time
    expect(banner.textContent).toMatch(/3:30 pm|15:30/i);
  });

  it('⭐ the live region is mounted while NOTHING is in force (and empty) — ⛔ inserted with its words', async () => {
    const qc = layout();
    const banner = await screen.findByTestId('disaster-window-banner');
    // The read must have SETTLED before "empty" means anything (a mutant that adds "no window in force" AFTER load would pass a check
    // made the moment the fetch was merely called).
    await waitFor(() => expect(qc.getQueryState([...activeDisasterWindowsKey, ALICE])?.status).toBe('success'));
    expect(banner).toHaveAttribute('role', 'status');
    expect(banner).toBeEmptyDOMElement();
  });

  it('⭐ a FAILED read says so — ⛔ it looks like “no window in force”', async () => {
    getActiveDisasterWindows.mockRejectedValue(new ApiError(500, 'internal', 'boom'));
    layout();
    expect(await screen.findByTestId('disaster-window-banner-error')).toHaveTextContent('Could not check whether a disaster window is in force');
  });

  it('a long list is the first rows + “and N more”, ⛔ hundreds of rows', async () => {
    const many = Array.from({ length: 30 }, (_, i) => ({ ...ITEM, window_id: `00000000-0000-4000-8000-${String(i).padStart(12, '0')}`, pariwar_id: `00000000-0000-4000-8000-${String(100 + i).padStart(12, '0')}` }));
    getActiveDisasterWindows.mockResolvedValue({ items: many, limit: 500, truncated: false });
    layout();
    expect(await screen.findByTestId('disaster-window-banner-more')).toHaveTextContent('…and 10 more.');
    expect(screen.getByTestId('disaster-window-banner').querySelectorAll('li')).toHaveLength(20);
  });

  it('⭐ a CUT-OFF list says so — a Pariwar with a window in force must not look like one without (and a complete list says nothing)', async () => {
    getActiveDisasterWindows.mockResolvedValue({ items: [ITEM], limit: 1, truncated: true });
    layout();
    expect(await screen.findByTestId('disaster-window-banner-truncated')).toHaveTextContent(/More Pariwars have a disaster window in force/);
    cleanup();
    getActiveDisasterWindows.mockResolvedValue({ items: [ITEM], limit: 500, truncated: false });
    layout();
    await waitFor(() => expect(screen.getByTestId('disaster-window-banner')).toHaveTextContent('Flood, test district'));
    expect(screen.queryByTestId('disaster-window-banner-truncated')).toBeNull();
  });

  it('⭐ a session refetch that fails with a NETWORK error / 5xx keeps the banner — only a 401 (the session is over) takes it away', async () => {
    getActiveDisasterWindows.mockResolvedValue({ items: [ITEM], limit: 500, truncated: false });
    const qc = layout();
    await waitFor(() => expect(screen.getByTestId('disaster-window-banner')).toHaveTextContent('Flood, test district'));
    sessionFails = 'network';
    await qc.invalidateQueries({ queryKey: sessionKey });
    await waitFor(() => expect(sessionCalls).toBeGreaterThan(1));
    expect(screen.getByTestId('disaster-window-banner')).toHaveTextContent('Flood, test district');
    // …and the 401 takes it away.
    sessionFails = true;
    await qc.invalidateQueries({ queryKey: sessionKey });
    await waitFor(() => expect(screen.queryByTestId('disaster-window-banner')).toBeNull());
  });

  it('⭐ ANOTHER admin signing in on the same tab (after a 401, ⛔ the logout button) never sees the PREVIOUS admin’s windows — the query is keyed by the actor', async () => {
    getActiveDisasterWindows.mockResolvedValueOnce({ items: [ITEM], limit: 500, truncated: false });
    const qc = layout();
    await waitFor(() => expect(screen.getByTestId('disaster-window-banner')).toHaveTextContent('Flood, test district'));
    sessionFails = true;
    await qc.invalidateQueries({ queryKey: sessionKey });
    await waitFor(() => expect(screen.queryByTestId('disaster-window-banner')).toBeNull());
    // Bob signs in; his windows read is SLOW — until it lands the banner must not show Alice's.
    me = BOB;
    sessionFails = false;
    getActiveDisasterWindows.mockReturnValue(new Promise(() => undefined));
    await qc.invalidateQueries({ queryKey: sessionKey });
    const banner = await screen.findByTestId('disaster-window-banner');
    await waitFor(() => expect(getActiveDisasterWindows).toHaveBeenCalledTimes(2));
    expect(banner).not.toHaveTextContent('Flood, test district');
    expect(banner).toBeEmptyDOMElement();
  });

  it('⭐ on /login (no session) the banner is ⛔ fetched and ⛔ rendered', async () => {
    sessionFails = true;
    params = {};
    layout();
    // The session read has been ATTEMPTED (and failed). The banner's query is `enabled` the moment the gate says so, so a removed
    // gate fires the fetch on MOUNT — no sleep is needed for the negative to be a real one.
    await waitFor(() => expect(sessionCalls).toBeGreaterThan(0));
    expect(getActiveDisasterWindows).not.toHaveBeenCalled();
    expect(screen.queryByTestId('disaster-window-banner')).toBeNull();
  });
});

/** Pin ONLY `Date` (the timers stay real, so `waitFor` works) — the forms compare dates with "now". */
const NOW = new Date('2026-12-16T06:00:00.000Z');
function fakeNow(): void {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(NOW);
}

describe('<DisasterWindowPage> — Story 14.1a: the recorded decision and the two-account end', () => {
  afterEach(() => {
    vi.useRealTimers();
  });
  const stepUpThenVerify = async (): Promise<void> => {
    fireEvent.click(await screen.findByRole('button', { name: 'Send verification code' }));
    fireEvent.change(await screen.findByLabelText('Enter code'), { target: { value: '123456' } });
    fireEvent.click(screen.getByRole('button', { name: 'Verify and continue' }));
  };

  it('⭐ no decision a window can rest on ⇒ the form says so plainly (who records one) and Propose stays disabled', async () => {
    listDisasterWindows.mockResolvedValue({ items: [], limit: 100 });
    listDisasterDecisions.mockResolvedValue({ items: [decisionOf({ status: 'pending' })], available_decision_ids: [], limit: 100 });
    page();
    expect(await screen.findByTestId('disaster-window-no-decision')).toHaveTextContent('The Trustee Panel records one on this page');
    fireEvent.change(screen.getByTestId('disaster-window-label'), { target: { value: 'Flood, test district' } });
    fireEvent.change(screen.getByTestId('disaster-window-cap'), { target: { value: '2' } });
    fireEvent.change(screen.getByTestId('disaster-window-reason'), { target: { value: 'Many members died in the flood.' } });
    expect(screen.getByTestId('disaster-window-propose')).toBeDisabled();
    expect(screen.getByTestId('disaster-window-problem')).toHaveTextContent('Pick the Trustee Panel decision');
  });

  it('several decisions ⇒ the admin PICKS one (⛔ an auto-pick); the picked id is sent', async () => {
    const OTHER = '99999999-9999-4999-8999-999999999999';
    listDisasterWindows.mockResolvedValue({ items: [], limit: 100 });
    listDisasterDecisions.mockResolvedValue({
      items: [decisionOf({}), decisionOf({ decision_id: OTHER, decision_ref: 'Panel minute 15' })],
      available_decision_ids: [DECISION, OTHER],
      limit: 100,
    });
    proposeDisasterWindow.mockResolvedValue(windowOf({ decision_id: OTHER }));
    page();
    fireEvent.change(await screen.findByTestId('disaster-window-label'), { target: { value: 'Flood, test district' } });
    fireEvent.change(screen.getByTestId('disaster-window-cap'), { target: { value: '2' } });
    fireEvent.change(screen.getByTestId('disaster-window-reason'), { target: { value: 'Many members died in the flood.' } });
    expect(screen.getByTestId('disaster-window-propose')).toBeDisabled();
    fireEvent.change(screen.getByTestId('disaster-window-decision'), { target: { value: OTHER } });
    fireEvent.click(screen.getByTestId('disaster-window-propose'));
    await waitFor(() => expect(proposeDisasterWindow).toHaveBeenCalledTimes(1));
    expect((proposeDisasterWindow.mock.calls[0]![1] as { decision_id: string }).decision_id).toBe(OTHER);
  });

  it('⭐ a pending END: the proposer sees “a different account must confirm” (⛔ Confirm the end); another account confirms it — through a step-up round trip (the same act re-sent)', async () => {
    const pendingEnd = windowOf({
      status: 'active',
      activated_at: '2026-12-15T11:00:00.000Z',
      end_proposal: {
        proposal_id: PROPOSAL_ID,
        status: 'open',
        reason: 'The flood waters have gone down.',
        proposed_by_actor_id: ALICE,
        proposed_by_display: 'Alice Admin',
        proposed_at: '2026-12-16T00:00:00.000Z',
        confirmed_by_actor_id: null,
        confirmed_by_display: null,
        confirmed_at: null,
      },
    });
    listDisasterWindows.mockResolvedValue({ items: [pendingEnd], limit: 100 });
    page();
    expect(await screen.findByTestId('disaster-window-end-pending')).toHaveTextContent('Ending proposed by Alice Admin');
    expect(screen.getByTestId('disaster-window-own-end-proposal')).toBeInTheDocument();
    expect(screen.queryByTestId('disaster-window-confirm-end')).toBeNull();
    expect(screen.queryByTestId('disaster-window-propose-end')).toBeNull();
    cleanup();
    me = BOB;
    actOnDisasterWindowEndProposal
      .mockRejectedValueOnce(new ApiError(403, 'auth.step_up_required', 'step up'))
      .mockResolvedValue(windowOf({ status: 'ended', ended_at: '2026-12-16T01:00:00.000Z', end_reason: 'ended_early' }));
    requestStepUp.mockResolvedValue({ sent: true });
    verifyStepUp.mockResolvedValue({ elevated: true });
    page();
    fireEvent.click(await screen.findByTestId('disaster-window-confirm-end'));
    await stepUpThenVerify();
    await waitFor(() => expect(actOnDisasterWindowEndProposal).toHaveBeenCalledTimes(2));
    expect(actOnDisasterWindowEndProposal.mock.calls[1]).toEqual([PARIWAR, PROPOSAL_ID, 'confirm']);
    await waitFor(() => expect(screen.getByTestId('disaster-window-notice')).toHaveTextContent('two accounts signed'));
    fireEvent.click(screen.getByTestId('disaster-window-withdraw-end'));
    await waitFor(() => expect(actOnDisasterWindowEndProposal).toHaveBeenLastCalledWith(PARIWAR, PROPOSAL_ID, 'withdraw'));
  });

  it('⭐ the decisions panel: a pending decision\'s Confirm is HIDDEN from its recorder and shown to another account; Withdraw; a live one is revoked with a reason (≥ 10 code points, trimmed)', async () => {
    me = TARA;
    listDisasterWindows.mockResolvedValue({ items: [], limit: 100 });
    listDisasterDecisions.mockResolvedValue({
      items: [decisionOf({ status: 'pending', confirmed_by_actor_id: null, confirmed_by_display: null, confirmed_at: null })],
      available_decision_ids: [],
      limit: 100,
    });
    page();
    expect(await screen.findByTestId('disaster-decision-own')).toHaveTextContent('a different trustee must confirm it');
    expect(screen.queryByTestId('disaster-decision-confirm')).toBeNull();
    cleanup();
    me = '0d000000-0000-4000-8000-0000000000d2';
    actOnDisasterDecision.mockResolvedValue(decisionOf({}));
    page();
    fireEvent.click(await screen.findByTestId('disaster-decision-confirm'));
    await waitFor(() => expect(actOnDisasterDecision).toHaveBeenCalledWith(PARIWAR, DECISION, 'confirm', {}));
    await waitFor(() => expect(screen.getByTestId('disaster-window-notice')).toHaveTextContent('Decision confirmed'));
    // Every control is disabled while the lists refetch (a second click cannot land on a resolved card) — wait for it.
    await waitFor(() => expect(screen.getByTestId('disaster-decision-withdraw')).toBeEnabled());
    fireEvent.click(screen.getByTestId('disaster-decision-withdraw'));
    await waitFor(() => expect(actOnDisasterDecision).toHaveBeenLastCalledWith(PARIWAR, DECISION, 'withdraw', {}));
    cleanup();
    listDisasterDecisions.mockResolvedValue({ items: [decisionOf({})], available_decision_ids: [DECISION], limit: 100 });
    page();
    fireEvent.change(await screen.findByTestId('disaster-decision-revoke-reason'), { target: { value: 'too short' } });
    expect(screen.getByTestId('disaster-decision-revoke')).toBeDisabled();
    fireEvent.change(screen.getByTestId('disaster-decision-revoke-reason'), { target: { value: '  The Panel lifted its decision.  ' } });
    fireEvent.click(screen.getByTestId('disaster-decision-revoke'));
    await waitFor(() =>
      expect(actOnDisasterDecision).toHaveBeenLastCalledWith(PARIWAR, DECISION, 'revoke', { reason: 'The Panel lifted its decision.' }),
    );
  });

  it('⭐ the record form: the period is read as INDIA time and checked BEFORE the OTP (30 days THEN 12 months); the body is trimmed', async () => {
    fakeNow();
    listDisasterWindows.mockResolvedValue({ items: [], limit: 100 });
    recordDisasterDecision.mockResolvedValue(decisionOf({ status: 'pending' }));
    page();
    fireEvent.change(await screen.findByTestId('disaster-decision-ref'), { target: { value: '  Minute 2026/14  ' } });
    fireEvent.change(screen.getByTestId('disaster-decision-cap'), { target: { value: '3' } });
    fireEvent.change(screen.getByTestId('disaster-decision-from'), { target: { value: '2027-01-31T00:00' } });
    // 31 Jan 2027 IST + 30 days = 2 Mar 2027, + 12 months = 2 Mar 2028 00:00 IST — one minute later is refused here.
    fireEvent.change(screen.getByTestId('disaster-decision-until'), { target: { value: '2028-03-02T00:01' } });
    fireEvent.change(screen.getByTestId('disaster-decision-summary'), { target: { value: '  The Panel decided to pace collections.  ' } });
    expect(screen.getByTestId('disaster-decision-record')).toBeDisabled();
    expect(screen.getByTestId('disaster-decision-problem')).toHaveTextContent('at most 30 days and 12 months');
    fireEvent.change(screen.getByTestId('disaster-decision-until'), { target: { value: '2028-03-02T00:00' } });
    expect(screen.getByTestId('disaster-decision-record')).toBeEnabled();
    fireEvent.click(screen.getByTestId('disaster-decision-record'));
    await waitFor(() => expect(recordDisasterDecision).toHaveBeenCalledTimes(1));
    expect(recordDisasterDecision.mock.calls[0]![1]).toEqual({
      decision_ref: 'Minute 2026/14',
      max_monthly_claim_cap: 3,
      valid_from: '2027-01-30T18:30:00.000Z',
      valid_until: '2028-03-01T18:30:00.000Z',
      summary: 'The Panel decided to pace collections.',
    });
    await waitFor(() => expect(screen.getByTestId('disaster-window-notice')).toHaveTextContent('Decision recorded'));
  });

  it('⭐ a TRUSTEE reads BOTH lists (the windows history admits the Panel\'s key) and sees the decisions, the record form and the history — ⛔ “no access”', async () => {
    me = TARA;
    listDisasterWindows.mockResolvedValue({ items: [windowOf({ status: 'withdrawn' })], limit: 100 });
    page();
    expect(await screen.findByTestId('disaster-decisions')).toBeInTheDocument();
    expect(screen.getByTestId('disaster-decision-record')).toBeInTheDocument();
    expect(await screen.findByTestId('disaster-window-history-row')).toBeInTheDocument();
    expect(screen.queryByText('You do not have access to disaster windows in this Pariwar.')).toBeNull();
  });

  it('a plain 403 on a decision write (a Pariwar Admin pressed a Panel control) says WHOSE act it is — ⛔ the raw code', async () => {
    fakeNow();
    listDisasterWindows.mockResolvedValue({ items: [], limit: 100 });
    recordDisasterDecision.mockRejectedValue(new ApiError(403, 'authz.forbidden', 'denied'));
    page();
    fireEvent.change(await screen.findByTestId('disaster-decision-ref'), { target: { value: 'Minute 14' } });
    fireEvent.change(screen.getByTestId('disaster-decision-cap'), { target: { value: '3' } });
    fireEvent.change(screen.getByTestId('disaster-decision-from'), { target: { value: '2027-01-31T00:00' } });
    fireEvent.change(screen.getByTestId('disaster-decision-until'), { target: { value: '2027-06-30T00:00' } });
    fireEvent.change(screen.getByTestId('disaster-decision-summary'), { target: { value: 'The Panel decided to pace collections.' } });
    fireEvent.click(screen.getByTestId('disaster-decision-record'));
    expect(await screen.findByTestId('disaster-window-error')).toHaveTextContent('Only a Trustee Panel account of this Pariwar can do this.');
    expect(screen.queryByTestId('disaster-window-step-up')).toBeNull();
  });

  it('the history names BOTH accounts that ended a window', async () => {
    listDisasterWindows.mockResolvedValue({
      items: [
        windowOf({
          status: 'ended',
          activated_at: '2026-12-15T11:00:00.000Z',
          ended_at: '2026-12-16T01:00:00.000Z',
          end_reason: 'ended_early',
          end_proposal: {
            proposal_id: PROPOSAL_ID,
            status: 'confirmed',
            reason: 'The flood waters have gone down.',
            proposed_by_actor_id: ALICE,
            proposed_by_display: 'Alice Admin',
            proposed_at: '2026-12-16T00:00:00.000Z',
            confirmed_by_actor_id: BOB,
            confirmed_by_display: 'Bob Admin',
            confirmed_at: '2026-12-16T01:00:00.000Z',
          },
        }),
      ],
      limit: 100,
    });
    page();
    expect(await screen.findByTestId('disaster-window-history-row')).toHaveTextContent('proposed by Alice Admin, confirmed by Bob Admin');
  });

  const ownEnd = (status: 'open' | 'stale') => ({
    proposal_id: PROPOSAL_ID,
    status,
    reason: 'The flood waters have gone down.',
    proposed_by_actor_id: ALICE,
    proposed_by_display: 'Alice Admin',
    proposed_at: '2026-12-16T00:00:00.000Z',
    confirmed_by_actor_id: null,
    confirmed_by_display: null,
    confirmed_at: null,
  });
  const fillPropose = async (): Promise<void> => {
    fireEvent.change(await screen.findByTestId('disaster-window-label'), { target: { value: 'Flood, test district' } });
    fireEvent.change(screen.getByTestId('disaster-window-cap'), { target: { value: '2' } });
    fireEvent.change(screen.getByTestId('disaster-window-reason'), { target: { value: 'Many members died in the flood.' } });
  };
  const OTHER = '99999999-9999-4999-8999-999999999999';

  it('⭐ a PICKED decision that is no longer offered is ⛔ sent: it falls back to the one that is, and with none the form says so and Propose stays disabled (family 12 (a))', async () => {
    listDisasterWindows.mockResolvedValue({ items: [], limit: 100 });
    const both = { items: [decisionOf({}), decisionOf({ decision_id: OTHER, decision_ref: 'Panel minute 15' })], available_decision_ids: [DECISION, OTHER], limit: 100 };
    listDisasterDecisions.mockResolvedValue(both);
    proposeDisasterWindow.mockResolvedValue(windowOf({}));
    const qc = page();
    await fillPropose();
    fireEvent.change(screen.getByTestId('disaster-window-decision'), { target: { value: OTHER } });
    expect(screen.getByTestId('disaster-window-propose')).toBeEnabled();
    // OTHER is taken by another window (or revoked): the refetch offers only DECISION.
    listDisasterDecisions.mockResolvedValue({ ...both, available_decision_ids: [DECISION] });
    await qc.refetchQueries();
    await waitFor(() => expect(screen.getByTestId('disaster-window-propose')).toBeEnabled());
    fireEvent.click(screen.getByTestId('disaster-window-propose'));
    await waitFor(() => expect(proposeDisasterWindow).toHaveBeenCalledTimes(1));
    expect((proposeDisasterWindow.mock.calls[0]![1] as { decision_id: string }).decision_id).toBe(DECISION);
    // …and with NONE offered any more the form says so, ⛔ keeps the stale pick enabled.
    cleanup();
    listDisasterDecisions.mockResolvedValue(both);
    const qc2 = page();
    await fillPropose();
    fireEvent.change(screen.getByTestId('disaster-window-decision'), { target: { value: OTHER } });
    listDisasterDecisions.mockResolvedValue({ ...both, available_decision_ids: [] });
    await qc2.refetchQueries();
    expect(await screen.findByTestId('disaster-window-no-decision')).toBeInTheDocument();
    expect(screen.getByTestId('disaster-window-propose')).toBeDisabled();
  });

  it('⭐ the window is checked against the picked decision BEFORE the OTP: a cap above its cap, and a term past its dates, are refused here', async () => {
    fakeNow();
    listDisasterWindows.mockResolvedValue({ items: [], limit: 100 });
    // The decision: cap 5, in force until 2027-12-15T00:00Z — 12 months from the pinned 2026-12-16 06:00Z ends 2027-12-16 (past it).
    listDisasterDecisions.mockResolvedValue({ items: [decisionOf({ valid_until: '2027-12-15T00:00:00.000Z' })], available_decision_ids: [DECISION], limit: 100 });
    page();
    await fillPropose();
    fireEvent.change(screen.getByTestId('disaster-window-cap'), { target: { value: '6' } });
    expect(screen.getByTestId('disaster-window-propose')).toBeDisabled();
    expect(screen.getByTestId('disaster-window-problem')).toHaveTextContent('allows at most 5 families a month');
    fireEvent.change(screen.getByTestId('disaster-window-cap'), { target: { value: '5' } });
    fireEvent.change(screen.getByTestId('disaster-window-months'), { target: { value: '12' } });
    expect(screen.getByTestId('disaster-window-propose')).toBeDisabled();
    expect(screen.getByTestId('disaster-window-problem')).toHaveTextContent('run past the dates of the Trustee Panel decision');
    fireEvent.change(screen.getByTestId('disaster-window-months'), { target: { value: '11' } });
    expect(screen.getByTestId('disaster-window-propose')).toBeEnabled();
  });

  it('⭐ a decisions read that FAILED is ⛔ “none in force” and ⛔ “no access”: the form says it could not read them; a trustee-less windows 403 + a decisions 5xx is a load error', async () => {
    listDisasterWindows.mockResolvedValue({ items: [], limit: 100 });
    listDisasterDecisions.mockRejectedValue(new ApiError(500, 'internal', 'boom'));
    page();
    expect(await screen.findByTestId('disaster-window-decisions-error')).toHaveTextContent('could not be loaded');
    expect(screen.queryByTestId('disaster-window-no-decision')).toBeNull();
    cleanup();
    listDisasterWindows.mockRejectedValue(new ApiError(403, 'authz.forbidden', 'denied'));
    listDisasterDecisions.mockRejectedValue(new ApiError(500, 'internal', 'boom'));
    page();
    expect(await screen.findByRole('alert')).toHaveTextContent('could not be loaded');
    expect(screen.queryByText('You do not have access to disaster windows in this Pariwar.')).toBeNull();
  });

  it('⭐ the record form refuses what the server refuses on the DATES before the OTP: an end already past, and an instant before 1970', async () => {
    fakeNow();
    listDisasterWindows.mockResolvedValue({ items: [], limit: 100 });
    page();
    fireEvent.change(await screen.findByTestId('disaster-decision-ref'), { target: { value: 'Minute 14' } });
    fireEvent.change(screen.getByTestId('disaster-decision-cap'), { target: { value: '3' } });
    fireEvent.change(screen.getByTestId('disaster-decision-summary'), { target: { value: 'The Panel decided to pace collections.' } });
    fireEvent.change(screen.getByTestId('disaster-decision-from'), { target: { value: '2026-11-01T00:00' } });
    fireEvent.change(screen.getByTestId('disaster-decision-until'), { target: { value: '2026-12-01T00:00' } }); // in the past (now = 16 Dec 2026)
    expect(screen.getByTestId('disaster-decision-record')).toBeDisabled();
    expect(screen.getByTestId('disaster-decision-problem')).toHaveTextContent('has already passed');
    fireEvent.change(screen.getByTestId('disaster-decision-from'), { target: { value: '0202-01-01T00:00' } });
    fireEvent.change(screen.getByTestId('disaster-decision-until'), { target: { value: '0202-06-01T00:00' } });
    expect(screen.getByTestId('disaster-decision-record')).toBeDisabled();
    expect(screen.getByTestId('disaster-decision-problem')).toHaveTextContent('1970 or later');
    fireEvent.change(screen.getByTestId('disaster-decision-from'), { target: { value: '2026-12-01T00:00' } });
    fireEvent.change(screen.getByTestId('disaster-decision-until'), { target: { value: '2027-06-01T00:00' } });
    expect(screen.getByTestId('disaster-decision-record')).toBeEnabled();
  });

  it('⭐ a dates-only slip is ⛔ silent: the message shows once ANY field is touched and is tied to the button (aria-describedby)', async () => {
    fakeNow();
    listDisasterWindows.mockResolvedValue({ items: [], limit: 100 });
    page();
    fireEvent.change(await screen.findByTestId('disaster-decision-from'), { target: { value: '2026-12-10T00:00' } });
    fireEvent.change(screen.getByTestId('disaster-decision-until'), { target: { value: '2026-12-05T00:00' } });
    const problem = screen.getByTestId('disaster-decision-problem');
    expect(screen.getByTestId('disaster-decision-record')).toHaveAttribute('aria-describedby', problem.id);
    expect(problem.id).not.toBe('');
  });

  it('⭐ a STALE end proposal offers Withdraw AND the propose-the-end-again form (the copy says "or propose the end again")', async () => {
    listDisasterWindows.mockResolvedValue({ items: [windowOf({ status: 'active', activated_at: '2026-12-15T11:00:00.000Z', end_proposal: ownEnd('stale') })], limit: 100 });
    actOnDisasterWindow.mockResolvedValue(windowOf({}));
    page();
    expect(await screen.findByTestId('disaster-window-end-pending')).toHaveTextContent('more than 7 days old');
    expect(screen.getByTestId('disaster-window-withdraw-end')).toBeInTheDocument();
    expect(screen.queryByTestId('disaster-window-confirm-end')).toBeNull();
    fireEvent.change(screen.getByTestId('disaster-window-end-reason'), { target: { value: 'The flood waters have gone down.' } });
    expect(screen.getByTestId('disaster-window-propose-end')).toBeEnabled();
    fireEvent.click(screen.getByTestId('disaster-window-propose-end'));
    await waitFor(() => expect(actOnDisasterWindow).toHaveBeenCalledWith(PARIWAR, WINDOW, 'end-proposals', { reason: 'The flood waters have gone down.' }));
  });

  it('⭐ an account holding BOTH roles is not offered what the server refuses: a decision it recorded is left out of the picker; Confirm is hidden on a window resting on it', async () => {
    me = BOB;
    listDisasterWindows.mockResolvedValue({ items: [], limit: 100 });
    listDisasterDecisions.mockResolvedValue({
      items: [decisionOf({ recorded_by_actor_id: BOB }), decisionOf({ decision_id: OTHER, decision_ref: 'Panel minute 15', confirmed_by_actor_id: BOB })],
      available_decision_ids: [DECISION, OTHER],
      limit: 100,
    });
    page();
    expect(await screen.findByTestId('disaster-window-own-decisions-only')).toHaveTextContent('recorded or confirmed by this account');
    expect(screen.queryByTestId('disaster-window-decision')).toBeNull();
    expect(screen.getByTestId('disaster-window-propose')).toBeDisabled();
    cleanup();
    listDisasterWindows.mockResolvedValue({ items: [windowOf({ decision_id: DECISION })], limit: 100 });
    listDisasterDecisions.mockResolvedValue({ items: [decisionOf({ recorded_by_actor_id: BOB })], available_decision_ids: [], limit: 100 });
    page();
    expect(await screen.findByTestId('disaster-window-rests-on-mine')).toBeInTheDocument();
    expect(screen.queryByTestId('disaster-window-confirm')).toBeNull();
  });

  it('only the permission hook\'s 403 reads as “whose act it is”: a 403 with another code (a bad origin) keeps its own words', async () => {
    fakeNow();
    listDisasterWindows.mockResolvedValue({ items: [], limit: 100 });
    recordDisasterDecision.mockRejectedValue(new ApiError(403, 'auth.csrf_origin', 'Origin not allowed'));
    page();
    fireEvent.change(await screen.findByTestId('disaster-decision-ref'), { target: { value: 'Minute 14' } });
    fireEvent.change(screen.getByTestId('disaster-decision-cap'), { target: { value: '3' } });
    fireEvent.change(screen.getByTestId('disaster-decision-from'), { target: { value: '2026-12-01T00:00' } });
    fireEvent.change(screen.getByTestId('disaster-decision-until'), { target: { value: '2027-06-01T00:00' } });
    fireEvent.change(screen.getByTestId('disaster-decision-summary'), { target: { value: 'The Panel decided to pace collections.' } });
    fireEvent.click(screen.getByTestId('disaster-decision-record'));
    expect(await screen.findByTestId('disaster-window-error')).toHaveTextContent('Origin not allowed');
    expect(screen.getByTestId('disaster-window-error')).not.toHaveTextContent('Only a Trustee Panel account');
  });

  it('the history says “ended by two accounts” only for an EARLY end — an expired window whose end proposal was confirmed is not labelled so', async () => {
    const confirmed = { ...ownEnd('open'), status: 'confirmed' as const, confirmed_by_actor_id: BOB, confirmed_by_display: 'Bob Admin', confirmed_at: '2026-12-16T01:00:00.000Z' };
    listDisasterWindows.mockResolvedValue({
      items: [windowOf({ status: 'ended', activated_at: '2026-12-15T11:00:00.000Z', ended_at: '2026-12-16T01:00:00.000Z', end_reason: 'expired', end_proposal: confirmed })],
      limit: 100,
    });
    page();
    expect(await screen.findByTestId('disaster-window-history-row')).not.toHaveTextContent('confirmed by Bob Admin');
  });

  it('⭐ every decision row\'s controls are NAMED by their decision (a screen-reader user with two decisions can tell which row a button acts on)', async () => {
    listDisasterWindows.mockResolvedValue({ items: [], limit: 100 });
    listDisasterDecisions.mockResolvedValue({
      items: [
        decisionOf({}),
        decisionOf({ decision_id: OTHER, decision_ref: 'Panel minute 15', status: 'pending', confirmed_by_actor_id: null, confirmed_by_display: null, confirmed_at: null }),
      ],
      available_decision_ids: [DECISION],
      limit: 100,
    });
    page();
    expect(await screen.findByRole('button', { name: 'Revoke this decision: Panel minute 14' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Confirm this decision: Panel minute 15' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Withdraw: Panel minute 15' })).toBeInTheDocument();
    expect(screen.getByLabelText('Why revoke it: Panel minute 14')).toBeInTheDocument();
  });

  it.each([
    ['withdraw_decision', 'Decision withdrawn'],
    ['revoke_decision', 'Decision revoked'],
    ['withdraw_end', 'proposal to end was withdrawn'],
  ])('⭐ the %s outcome is ANNOUNCED in the always-mounted status line', async (kind, words) => {
    me = BOB;
    const pendingDecision = decisionOf({ status: 'pending', confirmed_by_actor_id: null, confirmed_by_display: null, confirmed_at: null });
    listDisasterWindows.mockResolvedValue({
      items: [windowOf({ status: 'active', activated_at: '2026-12-15T11:00:00.000Z', end_proposal: kind === 'withdraw_end' ? ownEnd('open') : null })],
      limit: 100,
    });
    listDisasterDecisions.mockResolvedValue({ items: [kind === 'withdraw_decision' ? pendingDecision : decisionOf({})], available_decision_ids: [], limit: 100 });
    actOnDisasterDecision.mockResolvedValue(decisionOf({}));
    actOnDisasterWindowEndProposal.mockResolvedValue(windowOf({}));
    page();
    if (kind === 'withdraw_decision') fireEvent.click(await screen.findByTestId('disaster-decision-withdraw'));
    else if (kind === 'revoke_decision') {
      fireEvent.change(await screen.findByTestId('disaster-decision-revoke-reason'), { target: { value: 'The Panel lifted its decision.' } });
      fireEvent.click(screen.getByTestId('disaster-decision-revoke'));
    } else fireEvent.click(await screen.findByTestId('disaster-window-withdraw-end'));
    await waitFor(() => expect(screen.getByTestId('disaster-window-notice')).toHaveTextContent(words));
  });

  it('⭐ a STALE decision: Withdraw is offered while it is still OPEN, ⛔ once the next record has CLOSED it (it reads `stale` too — and the server answers 409 not_pending)', async () => {
    listDisasterWindows.mockResolvedValue({ items: [], limit: 100 });
    const staleOpen = decisionOf({ status: 'stale', decision_id: DECISION, decision_ref: 'Panel minute 14', confirmed_by_actor_id: null, confirmed_by_display: null, confirmed_at: null });
    const staleClosed = decisionOf({
      status: 'stale',
      decision_id: OTHER,
      decision_ref: 'Panel minute 15',
      confirmed_by_actor_id: null,
      confirmed_by_display: null,
      confirmed_at: null,
      withdrawn_at: '2026-12-16T00:00:00.000Z',
      withdraw_reason: 'proposal_stale',
    });
    listDisasterDecisions.mockResolvedValue({ items: [staleOpen, staleClosed], available_decision_ids: [], limit: 100 });
    page();
    expect(await screen.findByRole('button', { name: 'Withdraw: Panel minute 14' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Withdraw: Panel minute 15' })).toBeNull();
  });

  it('⭐ the propose form\'s message is tied to its button (aria-describedby) once ANY field is touched — a start time alone included', async () => {
    fakeNow();
    listDisasterWindows.mockResolvedValue({ items: [], limit: 100 });
    page();
    fireEvent.change(await screen.findByTestId('disaster-window-starts-at'), { target: { value: '2026-12-10T09:30' } }); // in the past
    const problem = await screen.findByTestId('disaster-window-problem');
    expect(problem.id).not.toBe('');
    expect(screen.getByTestId('disaster-window-propose')).toHaveAttribute('aria-describedby', problem.id);
  });
});

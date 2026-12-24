// Story 6.22d (AC11, Task 8) — the fraud register page: the TopBar link (UNGATED inside a Pariwar), the 403 "no access" state, the
// chain with the reasons in the ORIGIN Pariwar only, ONLY the action the server allows, Refer's minted ids (re-sent on a retry), the
// step-up round trip re-sending the SAME act, the actor-excluded sentence, the Impose form's re-confirmation + immediate reason, and the
// appeal-allowed line. Messages are found by role (the 6.22 R2-11 precedent).

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
  FRAUD_BAN_IMPOSE_STEP_UP_CONTEXT,
  FRAUD_BAN_LIFT_STEP_UP_CONTEXT,
  FraudBanImposeRequest,
  FraudBanReferRequest,
  type FraudRegisterBan,
  type FraudRegisterResponse,
} from '@twt/contracts';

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

const PARIWAR = '44444444-4444-4444-8444-444444444444';
const OTHER_PARIWAR = '55555555-5555-4555-8555-555555555555';
const BAN_REFERRED = 'a1000000-0000-4000-8000-000000000001';
const BAN_ELSEWHERE = 'a2000000-0000-4000-8000-000000000002';
const BAN_IMPOSED = 'a3000000-0000-4000-8000-000000000003';
const FINDING_REFERABLE = 'f1000000-0000-4000-8000-000000000001';
const FINDING_NOT_MINE = 'f2000000-0000-4000-8000-000000000002';
const CLAIM = 'c1000000-0000-4000-8000-000000000001';
const MEMBER = 'b1000000-0000-4000-8000-000000000001';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

const getFraudRegister = vi.fn();
const referFraudBan = vi.fn();
const imposeFraudBan = vi.fn();
const actOnFraudBan = vi.fn();
const requestStepUp = vi.fn();
const verifyStepUp = vi.fn();
vi.mock('../src/api/client.js', async (importOriginal) => {
  const actual = await importOriginal<Record<string, unknown>>();
  return {
    ...actual,
    getSession: async () => ({ userId: '0a000000-0000-4000-8000-00000000000a', nationalGrants: [] }),
    getActiveDisasterWindows: async () => ({ items: [], limit: 500, truncated: false }),
    getFraudRegister: (p: string) => getFraudRegister(p),
    referFraudBan: (p: string, f: string, b: unknown) => referFraudBan(p, f, b),
    imposeFraudBan: (p: string, id: string, b: unknown) => imposeFraudBan(p, id, b),
    actOnFraudBan: (p: string, id: string, a: string, b: unknown) => actOnFraudBan(p, id, a, b),
    requestStepUp: (c: string) => requestStepUp(c),
    verifyStepUp: (o: string) => verifyStepUp(o),
  };
});

const { ApiError } = await import('../src/api/client.js');
const { FraudRegisterPage, fraudRegisterEn: t } = await import('../src/modules/fraud-register/index.js');
const { RootLayout } = await import('../src/routes/RootLayout.js');
const { moderationEn } = await import('../src/modules/member-status/i18n-en.js');

const step = (id: string, kind: FraudRegisterBan['steps'][number]['step'], reasons?: FraudRegisterBan['steps'][number]['reasons']) => ({
  step_id: id,
  step: kind,
  actor_display: kind === 'referred' ? 'Priya Pariwar-Admin' : 'Tarun Trustee',
  acted_at: '2026-12-20T05:30:00.000Z',
  ...(reasons !== undefined ? { reasons } : {}),
});

function banOf(over: Partial<FraudRegisterBan>): FraudRegisterBan {
  return {
    ban_id: BAN_REFERRED,
    origin_pariwar_id: PARIWAR,
    is_origin: true,
    subject_member_id: MEMBER,
    finding_id: FINDING_REFERABLE,
    claim_case_id: CLAIM,
    status: 'referred',
    steps: [step('d1000000-0000-4000-8000-000000000001', 'referred', { state: 'readable', value: 'Forged death certificate.' })],
    memberships: [],
    appeal_allowed_awaiting_lift: false,
    allowed_action: null,
    ...over,
  };
}

function registerOf(): FraudRegisterResponse {
  return {
    bans: [
      banOf({ ban_id: BAN_REFERRED, allowed_action: 'impose_or_decline' }),
      banOf({
        ban_id: BAN_ELSEWHERE,
        origin_pariwar_id: OTHER_PARIWAR,
        is_origin: false,
        subject_member_id: null,
        finding_id: null,
        claim_case_id: null,
        status: 'imposed',
        // ⚠ A reasons field on a NON-origin row (the server never sends one): the page must still show ⛔ a word of it.
        steps: [
          step('d2000000-0000-4000-8000-000000000001', 'referred', { state: 'readable', value: 'LEAKED ELSEWHERE' }),
          step('d2000000-0000-4000-8000-000000000002', 'imposed'),
        ],
        memberships: [{ member_id: MEMBER, pariwar_id: PARIWAR }],
      }),
      banOf({
        ban_id: BAN_IMPOSED,
        status: 'imposed',
        steps: [
          step('d3000000-0000-4000-8000-000000000001', 'referred', { state: 'anonymized' }),
          step('d3000000-0000-4000-8000-000000000002', 'imposed', { state: 'unreadable' }),
        ],
        appeal_allowed_awaiting_lift: true,
        allowed_action: 'lift',
      }),
    ],
    awaiting_referral: [
      { finding_id: FINDING_REFERABLE, claim_case_id: CLAIM, subject_member_id: MEMBER, found_at: '2026-12-19T05:30:00.000Z', finder_display: 'Dev District-Admin', can_refer: true },
      { finding_id: FINDING_NOT_MINE, claim_case_id: CLAIM, subject_member_id: MEMBER, found_at: '2026-12-19T05:30:00.000Z', finder_display: 'Dev District-Admin', can_refer: false },
    ],
  };
}

const stepResponse = (
  kind: 'referred' | 'imposed' | 'imposition_declined' | 'lifted',
  banId: string,
  stepId: string,
  memberships: { member_id: string; pariwar_id: string; ended: boolean }[] = [],
  replayed = false,
) => ({
  ban_id: banId,
  step_id: stepId,
  step: kind,
  status: kind === 'imposition_declined' ? 'declined' : kind,
  memberships,
  replayed,
});

function page(): void {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  render(
    <QueryClientProvider client={qc}>
      <FraudRegisterPage pariwarId={PARIWAR} />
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

const INADEQUACY = 'A suspension leaves the member able to file again under another membership of the same person.';
const PROPORTIONALITY = 'The finding proves a forged certificate was used to take the Pariwar members’ money for a living person.';
const IMMEDIATE = 'The fraud is proven by a recorded finding, so waiting out the period would protect nobody at all.';

async function fillImposeForm(opts: { immediate?: boolean; confirm?: boolean } = {}): Promise<void> {
  fireEvent.click(await screen.findByTestId(`fraud-register-impose-open-${BAN_REFERRED}`));
  fireEvent.change(screen.getByTestId('fraud-register-reasons-input'), { target: { value: 'The finding stands; the Panel imposes.' } });
  fireEvent.change(screen.getByTestId('fraud-impose-escalation-inadequacy'), { target: { value: INADEQUACY } });
  fireEvent.change(screen.getByTestId('fraud-impose-escalation-proportionality'), { target: { value: PROPORTIONALITY } });
  if (opts.immediate !== false) fireEvent.change(screen.getByTestId('fraud-register-immediate-reason'), { target: { value: IMMEDIATE } });
  if (opts.confirm !== false) fireEvent.click(screen.getByTestId('fraud-register-confirm-immediate'));
}

beforeEach(() => {
  cleanup();
  params = { pariwarId: PARIWAR };
  for (const f of [getFraudRegister, referFraudBan, imposeFraudBan, actOnFraudBan, requestStepUp, verifyStepUp]) f.mockReset();
  getFraudRegister.mockImplementation(async () => registerOf());
  requestStepUp.mockResolvedValue({ sent: true });
  verifyStepUp.mockResolvedValue({ verified: true });
});

describe('the TopBar link', () => {
  it('shows inside a Pariwar WITHOUT any national grant (the server’s 403 is the gate), the Pariwar id interpolated; absent outside one', async () => {
    layout();
    expect(await screen.findByTestId('nav-fraud-register')).toHaveAttribute('href', `/p/${PARIWAR}/fraud-register`);
    expect(screen.getByTestId('nav-fraud-register')).toHaveTextContent(t.nav);
    cleanup();
    params = {};
    layout();
    await screen.findByText('TWT Admin');
    expect(screen.queryByTestId('nav-fraud-register')).toBeNull();
  });
});

describe('the register read', () => {
  it('a 403 renders the "no access" state (an alert), ⛔ the register', async () => {
    getFraudRegister.mockRejectedValue(new ApiError(403, 'authz.forbidden', 'forbidden'));
    page();
    expect(await screen.findByRole('alert')).toHaveTextContent(t.noAccess);
    expect(screen.queryByTestId(`fraud-register-ban-${BAN_REFERRED}`)).toBeNull();
  });

  it('a non-403 failure is a load error, ⛔ a statement about access', async () => {
    getFraudRegister.mockRejectedValue(new ApiError(500, 'internal', 'boom'));
    page();
    expect(await screen.findByRole('alert')).toHaveTextContent(t.loadError);
  });

  it('origin rows show each step’s reasons (readable / erased / could not be read); a row from another Pariwar shows ⛔ reasons', async () => {
    page();
    const origin = await screen.findByTestId(`fraud-register-ban-${BAN_REFERRED}`);
    expect(within(origin).getByTestId('fraud-register-reasons-d1000000-0000-4000-8000-000000000001')).toHaveTextContent('Forged death certificate.');
    expect(within(origin).getByText(/Priya Pariwar-Admin/)).toBeInTheDocument();
    const imposed = screen.getByTestId(`fraud-register-ban-${BAN_IMPOSED}`);
    expect(within(imposed).getByTestId('fraud-register-reasons-d3000000-0000-4000-8000-000000000001')).toHaveTextContent(t.reasonsErased);
    expect(within(imposed).getByTestId('fraud-register-reasons-d3000000-0000-4000-8000-000000000002')).toHaveTextContent(t.reasonsUnreadable);

    const elsewhere = screen.getByTestId(`fraud-register-ban-${BAN_ELSEWHERE}`);
    expect(within(elsewhere).getByText(t.bans.otherPariwar)).toBeInTheDocument();
    expect(within(elsewhere).queryByText(/LEAKED ELSEWHERE/)).toBeNull();
    expect(within(elsewhere).queryByText(new RegExp(`${t.reasonsLabel}:`))).toBeNull();
    expect(screen.queryByText(/LEAKED ELSEWHERE/)).toBeNull();
    // The chain still shows on the non-origin row: step, who, when.
    expect(within(elsewhere).getByTestId('fraud-register-step-d2000000-0000-4000-8000-000000000002')).toHaveTextContent(t.step.imposed);
    expect(within(elsewhere).getByTestId(`fraud-register-status-${BAN_ELSEWHERE}`)).toHaveTextContent(t.status.imposed);
  });

  it('ONLY the action the server allows renders: impose + decline / lift / nothing; Refer only where `can_refer`', async () => {
    page();
    await screen.findByTestId(`fraud-register-ban-${BAN_REFERRED}`);
    expect(screen.getByTestId(`fraud-register-impose-open-${BAN_REFERRED}`)).toBeInTheDocument();
    expect(screen.getByTestId(`fraud-register-decline-open-${BAN_REFERRED}`)).toBeInTheDocument();
    expect(screen.queryByTestId(`fraud-register-lift-open-${BAN_REFERRED}`)).toBeNull();

    expect(screen.getByTestId(`fraud-register-lift-open-${BAN_IMPOSED}`)).toBeInTheDocument();
    expect(screen.queryByTestId(`fraud-register-impose-open-${BAN_IMPOSED}`)).toBeNull();
    expect(screen.queryByTestId(`fraud-register-decline-open-${BAN_IMPOSED}`)).toBeNull();

    const elsewhere = screen.getByTestId(`fraud-register-ban-${BAN_ELSEWHERE}`);
    expect(within(elsewhere).queryAllByRole('button')).toHaveLength(0);

    expect(screen.getByTestId(`fraud-register-refer-open-${FINDING_REFERABLE}`)).toBeInTheDocument();
    expect(screen.queryByTestId(`fraud-register-refer-open-${FINDING_NOT_MINE}`)).toBeNull();
    expect(within(screen.getByTestId(`fraud-register-awaiting-${FINDING_NOT_MINE}`)).getByText(t.awaiting.status)).toBeInTheDocument();
  });

  it('the appeal-allowed line shows ONLY on the ban that carries it', async () => {
    page();
    expect(await screen.findByTestId(`fraud-register-appeal-${BAN_IMPOSED}`)).toHaveTextContent('Appeal allowed — awaiting the Super Admin');
    expect(screen.queryByTestId(`fraud-register-appeal-${BAN_REFERRED}`)).toBeNull();
    expect(screen.queryByTestId(`fraud-register-appeal-${BAN_ELSEWHERE}`)).toBeNull();
  });
});

describe('Refer', () => {
  it('requires reasons; sends ids minted once per form open, re-sends the SAME ids on a retry, and a new open mints new ones', async () => {
    referFraudBan.mockRejectedValueOnce(new ApiError(409, 'fraud_ban.concurrent', 'busy'));
    page();
    fireEvent.click(await screen.findByTestId(`fraud-register-refer-open-${FINDING_REFERABLE}`));
    fireEvent.click(screen.getByTestId('fraud-register-send'));
    expect(screen.getByRole('alert')).toHaveTextContent(t.form.problems.reasons);
    expect(referFraudBan).not.toHaveBeenCalled();

    fireEvent.change(screen.getByTestId('fraud-register-reasons-input'), { target: { value: '  The finding is final.  ' } });
    fireEvent.click(screen.getByTestId('fraud-register-send'));
    expect(await screen.findByRole('alert')).toHaveTextContent(t.errors['fraud_ban.concurrent']!);
    // A refusal refetches the register.
    await waitFor(() => expect(getFraudRegister).toHaveBeenCalledTimes(2));

    referFraudBan.mockImplementationOnce(async (_p: string, _f: string, b: { ban_id: string; step_id: string }) => stepResponse('referred', b.ban_id, b.step_id));
    fireEvent.click(screen.getByTestId('fraud-register-send'));
    expect(await screen.findByRole('status')).toHaveTextContent(t.notice.refer);

    expect(referFraudBan).toHaveBeenCalledTimes(2);
    const [first, second] = referFraudBan.mock.calls.map((c) => c[2] as FraudBanReferRequest);
    expect(referFraudBan.mock.calls[0]![0]).toBe(PARIWAR);
    expect(referFraudBan.mock.calls[0]![1]).toBe(FINDING_REFERABLE);
    expect(first!.ban_id).toMatch(UUID);
    expect(first!.step_id).toMatch(UUID);
    expect(first!.ban_id).not.toBe(first!.step_id);
    expect(second).toEqual(first);
    expect(first).toEqual({ ban_id: first!.ban_id, step_id: first!.step_id, reasons: 'The finding is final.' });
    expect(FraudBanReferRequest.safeParse(first).success).toBe(true);

    // A NEW form open mints NEW ids.
    fireEvent.click(await screen.findByTestId(`fraud-register-refer-open-${FINDING_REFERABLE}`));
    fireEvent.change(screen.getByTestId('fraud-register-reasons-input'), { target: { value: 'Again.' } });
    referFraudBan.mockImplementationOnce(async (_p: string, _f: string, b: { ban_id: string; step_id: string }) => stepResponse('referred', b.ban_id, b.step_id));
    fireEvent.click(screen.getByTestId('fraud-register-send'));
    await waitFor(() => expect(referFraudBan).toHaveBeenCalledTimes(3));
    const third = referFraudBan.mock.calls[2]![2] as FraudBanReferRequest;
    expect(third.ban_id).not.toBe(first!.ban_id);
    expect(third.step_id).not.toBe(first!.step_id);
  });
});

describe('6.22d-CR1-P2 — whom each row is about', () => {
  it('a membership of THIS Pariwar links to its member page; another Pariwar\'s is named, unlinked; the awaiting row and the origin card name the member found guilty', async () => {
    const withElsewhere = registerOf();
    withElsewhere.bans[0] = { ...withElsewhere.bans[0]!, memberships: [{ member_id: MEMBER, pariwar_id: PARIWAR }, { member_id: CLAIM, pariwar_id: OTHER_PARIWAR }] };
    getFraudRegister.mockImplementation(async () => withElsewhere);
    page();
    const memberHref = `/p/${PARIWAR}/members?member=${MEMBER}`;
    // The awaiting-referral row.
    const awaiting = await screen.findByTestId(`fraud-register-awaiting-member-${FINDING_REFERABLE}`);
    expect(awaiting).toHaveAttribute('href', memberHref);
    expect(awaiting).toHaveTextContent(t.member.here(MEMBER));
    // The origin card: the member found guilty, and each membership its ban keyed.
    expect(screen.getByTestId(`fraud-register-subject-${BAN_REFERRED}`)).toHaveAttribute('href', memberHref);
    expect(screen.getByTestId(`fraud-register-membership-${BAN_REFERRED}-${MEMBER}`)).toHaveAttribute('href', memberHref);
    const elsewhere = screen.getByTestId(`fraud-register-membership-${BAN_REFERRED}-${CLAIM}`);
    expect(elsewhere.tagName).toBe('SPAN'); // ⛔ a cross-Pariwar link
    expect(elsewhere).toHaveTextContent(t.member.elsewhere(CLAIM, OTHER_PARIWAR));
    // A ban made in ANOTHER Pariwar: ⛔ the subject (the server sends none), but the membership it ended HERE, linked.
    expect(screen.queryByTestId(`fraud-register-subject-${BAN_ELSEWHERE}`)).toBeNull();
    expect(screen.getByTestId(`fraud-register-membership-${BAN_ELSEWHERE}-${MEMBER}`)).toHaveAttribute('href', memberHref);
  });
});

describe('Impose / Decline / Lift', () => {
  it('AC4 — one dwell for every affected Pariwar: the ONE sentence names it; memberships already past their waiting period are listed separately', async () => {
    const withContext = registerOf();
    withContext.bans[0] = {
      ...withContext.bans[0]!,
      impose_context: {
        waiting_periods: [
          { pariwar_id: PARIWAR, is_origin: true, dwell_days: 9 },
          { pariwar_id: OTHER_PARIWAR, is_origin: false, dwell_days: 9 },
        ],
        memberships_past_dwell: [{ member_id: MEMBER, pariwar_id: OTHER_PARIWAR }],
      },
    };
    getFraudRegister.mockImplementation(async () => withContext);
    page();
    await fillImposeForm({ immediate: false, confirm: false });
    expect(screen.getByTestId('fraud-register-confirm-immediate-text')).toHaveTextContent(t.form.confirmImmediateWithDays(9));
    expect(screen.getByTestId('fraud-register-confirm-immediate-text')).toHaveTextContent('9-day waiting period');
    expect(screen.getByTestId('fraud-register-past-dwell')).toHaveTextContent(t.form.pastDwellItem(MEMBER, OTHER_PARIWAR));
    expect(screen.queryByTestId('fraud-register-waiting-periods')).toBeNull();
  });

  it('6.22d-CR1-P5 — different dwells: each Pariwar is listed with ITS OWN days (⛔ the origin\'s number for another Pariwar)', async () => {
    const mixed = registerOf();
    mixed.bans[0] = {
      ...mixed.bans[0]!,
      impose_context: {
        waiting_periods: [
          { pariwar_id: PARIWAR, is_origin: true, dwell_days: 7 },
          { pariwar_id: OTHER_PARIWAR, is_origin: false, dwell_days: 14 },
        ],
        memberships_past_dwell: [],
      },
    };
    getFraudRegister.mockImplementation(async () => mixed);
    page();
    await fillImposeForm({ immediate: false, confirm: false });
    const sentence = screen.getByTestId('fraud-register-confirm-immediate-text');
    expect(sentence).toHaveTextContent(t.form.confirmImmediatePerPariwar);
    expect(sentence.textContent).not.toMatch(/\d+-day/);
    const items = within(screen.getByTestId('fraud-register-waiting-periods')).getAllByRole('listitem').map((li) => li.textContent);
    expect(items).toEqual([
      t.form.waitingPeriodItem(t.form.thisPariwar, 7),
      t.form.waitingPeriodItem(t.form.otherPariwar(OTHER_PARIWAR), 14),
    ]);
  });

  it('6.22d-CR1-P5 (fix-diff review) — no Pariwar inside its waiting period: the sentence says NONE is skipped, beside the past-dwell list', async () => {
    const noneOpen = registerOf();
    noneOpen.bans[0] = {
      ...noneOpen.bans[0]!,
      impose_context: { waiting_periods: [], memberships_past_dwell: [{ member_id: MEMBER, pariwar_id: OTHER_PARIWAR }] },
    };
    getFraudRegister.mockImplementation(async () => noneOpen);
    page();
    await fillImposeForm({ immediate: false, confirm: false });
    const sentence = screen.getByTestId('fraud-register-confirm-immediate-text');
    expect(sentence).toHaveTextContent(t.form.confirmImmediateNoneOpen);
    expect(sentence.textContent).not.toMatch(/still open/);
    expect(screen.getByTestId('fraud-register-past-dwell')).toHaveTextContent(t.form.pastDwellItem(MEMBER, OTHER_PARIWAR));
  });

  it('AC4 — with no context (an unprovisioned dwell policy) the sentence names NO number and no past-dwell list renders', async () => {
    const noDays = registerOf();
    noDays.bans[0] = { ...noDays.bans[0]!, impose_context: { waiting_periods: [{ pariwar_id: PARIWAR, is_origin: true, dwell_days: null }], memberships_past_dwell: [] } };
    getFraudRegister.mockImplementation(async () => noDays);
    page();
    await fillImposeForm({ immediate: false, confirm: false });
    expect(screen.getByTestId('fraud-register-confirm-immediate-text')).toHaveTextContent(t.form.confirmImmediate);
    expect(screen.getByTestId('fraud-register-confirm-immediate-text').textContent).not.toMatch(/\d+-day/);
    expect(screen.queryByTestId('fraud-register-past-dwell')).toBeNull();
  });

  it('the Impose form refuses to send without the immediate-termination reason, then without the re-confirmation', async () => {
    page();
    await fillImposeForm({ immediate: false, confirm: false });
    // Escalation-only: the impose request has ⛔ evidence field, so no evidence is collected.
    expect(screen.getByTestId('fraud-impose-escalation')).toBeInTheDocument();
    expect(screen.queryByTestId('fraud-impose-evidence')).toBeNull();
    expect(screen.getByText(t.form.confirmImmediate)).toBeInTheDocument();

    fireEvent.click(screen.getByTestId('fraud-register-send'));
    expect(screen.getByRole('alert')).toHaveTextContent(/Write why each membership is being ended now/);
    fireEvent.change(screen.getByTestId('fraud-register-immediate-reason'), { target: { value: IMMEDIATE } });
    fireEvent.click(screen.getByTestId('fraud-register-send'));
    expect(screen.getByRole('alert')).toHaveTextContent(t.form.problems.confirmImmediate);
    expect(imposeFraudBan).not.toHaveBeenCalled();
  });

  it('the Impose form runs the escalation checks it shares with the moderation strip (a restatement is refused)', async () => {
    page();
    await fillImposeForm();
    fireEvent.change(screen.getByTestId('fraud-impose-escalation-proportionality'), { target: { value: INADEQUACY } });
    fireEvent.click(screen.getByTestId('fraud-register-send'));
    expect(screen.getByRole('alert')).toHaveTextContent(moderationEn.escalationRestatementError);
    expect(imposeFraudBan).not.toHaveBeenCalled();
  });

  it('⭐ a step-up 403 holds the impose; verifying under the IMPOSE context re-sends the SAME act (same step id, same body)', async () => {
    imposeFraudBan.mockRejectedValueOnce(new ApiError(403, 'auth.step_up_required', 'step up'));
    imposeFraudBan.mockImplementationOnce(async (_p: string, banId: string, b: { step_id: string }) =>
      stepResponse('imposed', banId, b.step_id, [{ member_id: MEMBER, pariwar_id: PARIWAR, ended: true }]),
    );
    page();
    await fillImposeForm();
    fireEvent.click(screen.getByTestId('fraud-register-send'));
    const panel = await screen.findByTestId('fraud-register-step-up');
    expect(within(panel).getByTestId('fraud-register-step-up-held')).toHaveTextContent(t.held.impose);
    // A step-up hold is ⛔ a refusal: no error line, no refetch.
    expect(screen.queryByTestId('fraud-register-act-error')).toBeNull();
    fireEvent.click(within(panel).getByRole('button', { name: 'Send the code' }));
    await waitFor(() => expect(requestStepUp).toHaveBeenCalledWith(FRAUD_BAN_IMPOSE_STEP_UP_CONTEXT));
    fireEvent.change(await screen.findByTestId('fraud-register-step-up-code'), { target: { value: '123456' } });
    fireEvent.click(screen.getByTestId('fraud-register-step-up-verify'));
    expect(await screen.findByRole('status')).toHaveTextContent(t.notice.imposeCounts(1, 1));

    expect(imposeFraudBan).toHaveBeenCalledTimes(2);
    const [first, second] = imposeFraudBan.mock.calls;
    expect(first![1]).toBe(BAN_REFERRED);
    expect(second![1]).toBe(BAN_REFERRED);
    expect(second![2]).toEqual(first![2]);
    expect(first![2]).toEqual({
      step_id: (first![2] as { step_id: string }).step_id,
      reasons: 'The finding stands; the Panel imposes.',
      escalation_inadequacy: INADEQUACY,
      escalation_proportionality: PROPORTIONALITY,
      immediate_termination_reason: IMMEDIATE,
      confirm_immediate_termination: true,
    });
    expect(FraudBanImposeRequest.safeParse(first![2]).success).toBe(true);
    expect(screen.queryByTestId('fraud-register-step-up')).toBeNull();
  });

  it('an edit of the form while a step-up is held DROPS the hold (a verify must not send a body the admin has changed)', async () => {
    imposeFraudBan.mockRejectedValueOnce(new ApiError(403, 'auth.step_up_required', 'step up'));
    page();
    await fillImposeForm();
    fireEvent.click(screen.getByTestId('fraud-register-send'));
    await screen.findByTestId('fraud-register-step-up');
    fireEvent.change(screen.getByTestId('fraud-register-reasons-input'), { target: { value: 'Changed my mind on the wording.' } });
    expect(screen.queryByTestId('fraud-register-step-up')).toBeNull();
    expect(imposeFraudBan).toHaveBeenCalledTimes(1);
  });

  it('Lift elevates under the LIFT context and re-sends the same act', async () => {
    actOnFraudBan.mockRejectedValueOnce(new ApiError(403, 'auth.step_up_required', 'step up'));
    actOnFraudBan.mockImplementationOnce(async (_p: string, banId: string, _a: string, b: { step_id: string }) => stepResponse('lifted', banId, b.step_id));
    page();
    fireEvent.click(await screen.findByTestId(`fraud-register-lift-open-${BAN_IMPOSED}`));
    fireEvent.change(screen.getByTestId('fraud-register-reasons-input'), { target: { value: 'The appeal was allowed.' } });
    fireEvent.click(screen.getByTestId('fraud-register-send'));
    const panel = await screen.findByTestId('fraud-register-step-up');
    fireEvent.click(within(panel).getByRole('button', { name: 'Send the code' }));
    await waitFor(() => expect(requestStepUp).toHaveBeenCalledWith(FRAUD_BAN_LIFT_STEP_UP_CONTEXT));
    fireEvent.change(await screen.findByTestId('fraud-register-step-up-code'), { target: { value: '123456' } });
    fireEvent.click(screen.getByTestId('fraud-register-step-up-verify'));
    expect(await screen.findByRole('status')).toHaveTextContent(t.notice.lift);
    expect(actOnFraudBan).toHaveBeenCalledTimes(2);
    expect(actOnFraudBan.mock.calls[0]!.slice(1, 3)).toEqual([BAN_IMPOSED, 'lift']);
    expect(actOnFraudBan.mock.calls[1]![3]).toEqual(actOnFraudBan.mock.calls[0]![3]);
  });

  it('CR2-P16 / T5 — Decline elevates under the IMPOSE context (⛔ the lift\'s) and re-sends the same act', async () => {
    actOnFraudBan.mockRejectedValueOnce(new ApiError(403, 'auth.step_up_required', 'step up'));
    actOnFraudBan.mockImplementationOnce(async (_p: string, banId: string, _a: string, b: { step_id: string }) => stepResponse('imposition_declined', banId, b.step_id));
    page();
    fireEvent.click(await screen.findByTestId(`fraud-register-decline-open-${BAN_REFERRED}`));
    fireEvent.change(screen.getByTestId('fraud-register-reasons-input'), { target: { value: 'The finding does not support a ban.' } });
    fireEvent.click(screen.getByTestId('fraud-register-send'));
    const panel = await screen.findByTestId('fraud-register-step-up');
    fireEvent.click(within(panel).getByRole('button', { name: 'Send the code' }));
    await waitFor(() => expect(requestStepUp).toHaveBeenCalledWith(FRAUD_BAN_IMPOSE_STEP_UP_CONTEXT));
    expect(requestStepUp).not.toHaveBeenCalledWith(FRAUD_BAN_LIFT_STEP_UP_CONTEXT);
    fireEvent.change(await screen.findByTestId('fraud-register-step-up-code'), { target: { value: '123456' } });
    fireEvent.click(screen.getByTestId('fraud-register-step-up-verify'));
    expect(await screen.findByRole('status')).toHaveTextContent(t.notice.decline);
    expect(actOnFraudBan).toHaveBeenCalledTimes(2);
    expect(actOnFraudBan.mock.calls[0]!.slice(1, 3)).toEqual([BAN_REFERRED, 'decline']);
    expect(actOnFraudBan.mock.calls[1]![3]).toEqual(actOnFraudBan.mock.calls[0]![3]);
  });

  it('a 409 `fraud_ban.actor_excluded` shows exactly the separation sentence, and the register is refetched', async () => {
    actOnFraudBan.mockRejectedValueOnce(new ApiError(409, 'fraud_ban.actor_excluded', 'excluded', { role_in_case: 'referrer' }));
    page();
    fireEvent.click(await screen.findByTestId(`fraud-register-decline-open-${BAN_REFERRED}`));
    fireEvent.change(screen.getByTestId('fraud-register-reasons-input'), { target: { value: 'Not proven enough.' } });
    fireEvent.click(screen.getByTestId('fraud-register-send'));
    expect(await screen.findByRole('alert')).toHaveTextContent(/^You took part in this case, so another person must take this step\.$/);
    expect(actOnFraudBan.mock.calls[0]!.slice(1, 3)).toEqual([BAN_REFERRED, 'decline']);
    await waitFor(() => expect(getFraudRegister).toHaveBeenCalledTimes(2));
  });

  it('a 403 `authz.forbidden` on an act says the account cannot take this step here', async () => {
    actOnFraudBan.mockRejectedValueOnce(new ApiError(403, 'authz.forbidden', 'forbidden'));
    page();
    fireEvent.click(await screen.findByTestId(`fraud-register-decline-open-${BAN_REFERRED}`));
    fireEvent.change(screen.getByTestId('fraud-register-reasons-input'), { target: { value: 'Not proven enough.' } });
    fireEvent.click(screen.getByTestId('fraud-register-send'));
    expect(await screen.findByRole('alert')).toHaveTextContent(t.forbiddenAct);
  });
});

// ── Code review round 2 (6.22d-CR2) ─────────────────────────────────────────────────────────────────────────────────────────────

describe('6.22d-CR2 — code review round 2', () => {
  it('CR2-P2 — Refer opens and sends over plain http (no `crypto.randomUUID`): ids are still uuid-shaped', async () => {
    vi.stubGlobal('crypto', { getRandomValues: (b: Uint8Array) => b.map(() => Math.floor(Math.random() * 256)) });
    try {
      referFraudBan.mockImplementationOnce(async (_p: string, _f: string, b: { ban_id: string; step_id: string }) => stepResponse('referred', b.ban_id, b.step_id));
      page();
      fireEvent.click(await screen.findByTestId(`fraud-register-refer-open-${FINDING_REFERABLE}`));
      fireEvent.change(screen.getByTestId('fraud-register-reasons-input'), { target: { value: 'Final.' } });
      fireEvent.click(screen.getByTestId('fraud-register-send'));
      await waitFor(() => expect(referFraudBan).toHaveBeenCalledTimes(1));
      const sent = referFraudBan.mock.calls[0]![2] as FraudBanReferRequest;
      expect(sent.ban_id).toMatch(UUID);
      expect(sent.step_id).toMatch(UUID);
      expect(FraudBanReferRequest.safeParse(sent).success).toBe(true);
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('CR2-P3 — an account with no display name gets the sentence that says so (the code the server sends), ⛔ "please try again"', async () => {
    referFraudBan.mockRejectedValueOnce(new ApiError(409, 'admin.display_name_missing', 'no display name'));
    page();
    fireEvent.click(await screen.findByTestId(`fraud-register-refer-open-${FINDING_REFERABLE}`));
    fireEvent.change(screen.getByTestId('fraud-register-reasons-input'), { target: { value: 'Final.' } });
    fireEvent.click(screen.getByTestId('fraud-register-send'));
    expect(await screen.findByRole('alert')).toHaveTextContent(/no display name/);
    expect(screen.getByRole('alert')).not.toHaveTextContent(/try again/i);
    // …and it proves nothing about the register: no audited, decrypting re-read.
    await new Promise((r) => setTimeout(r, 20));
    expect(getFraudRegister).toHaveBeenCalledTimes(1);
  });

  it('CR2-P9 — the Impose notice states what the response says: a count (some only listed), and a replay wrote nothing', async () => {
    imposeFraudBan.mockImplementationOnce(async (_p: string, banId: string, b: { step_id: string }) =>
      stepResponse('imposed', banId, b.step_id, [
        { member_id: MEMBER, pariwar_id: PARIWAR, ended: true },
        { member_id: 'b2000000-0000-4000-8000-000000000002', pariwar_id: OTHER_PARIWAR, ended: false },
      ]),
    );
    page();
    await fillImposeForm();
    fireEvent.click(screen.getByTestId('fraud-register-send'));
    expect(await screen.findByRole('status')).toHaveTextContent(t.notice.imposeCounts(1, 2));
    expect(screen.getByRole('status')).toHaveTextContent('1 of 2 memberships were ended');

    cleanup();
    imposeFraudBan.mockImplementationOnce(async (_p: string, banId: string, b: { step_id: string }) => stepResponse('imposed', banId, b.step_id, [], true));
    page();
    await fillImposeForm();
    fireEvent.click(screen.getByTestId('fraud-register-send'));
    expect(await screen.findByRole('status')).toHaveTextContent(t.notice.replayed);
  });

  it('CR2-P10 — a refetch that CHANGES the impose confirmation clears a tick made against the old text', async () => {
    const withDwell = (days: number): FraudRegisterResponse => {
      const r = registerOf();
      r.bans[0] = { ...r.bans[0]!, impose_context: { waiting_periods: [{ pariwar_id: PARIWAR, is_origin: true, dwell_days: days }], memberships_past_dwell: [] } };
      return r;
    };
    getFraudRegister.mockImplementationOnce(async () => withDwell(7));
    getFraudRegister.mockImplementation(async () => withDwell(3));
    imposeFraudBan.mockRejectedValueOnce(new ApiError(409, 'fraud_ban.memberships_changed', 'changed'));
    page();
    await fillImposeForm({ confirm: true });
    expect(screen.getByTestId('fraud-register-confirm-immediate')).toBeChecked();
    expect(screen.getByTestId('fraud-register-confirm-immediate-text')).toHaveTextContent('7-day');
    fireEvent.click(screen.getByTestId('fraud-register-send'));
    await waitFor(() => expect(screen.getByTestId('fraud-register-confirm-immediate-text')).toHaveTextContent('3-day'));
    expect(screen.getByTestId('fraud-register-confirm-immediate')).not.toBeChecked();
  });

  it('CR2-P11 / CR3-P4 — the limit is STATED, ⛔ enforced by silently cutting a paste: an over-long text is refused with the limit named, and nothing is sent', async () => {
    page();
    fireEvent.click(await screen.findByTestId(`fraud-register-refer-open-${FINDING_REFERABLE}`));
    const input = screen.getByTestId('fraud-register-reasons-input');
    expect(input).not.toHaveAttribute('maxlength'); // a `maxLength` would drop the tail of a paste with no sign
    expect(screen.getByText(/up to 4000 characters/i)).toBeInTheDocument();
    fireEvent.change(input, { target: { value: 'x'.repeat(4001) } });
    fireEvent.click(screen.getByTestId('fraud-register-send'));
    expect(screen.getByRole('alert')).toHaveTextContent(t.form.problems.tooLong(4000));
    expect(referFraudBan).not.toHaveBeenCalled();
    cleanup();
    page();
    await fillImposeForm();
    expect(screen.getByTestId('fraud-register-immediate-reason')).not.toHaveAttribute('maxlength');
    fireEvent.change(screen.getByTestId('fraud-register-immediate-reason'), { target: { value: 'y'.repeat(4001) } });
    fireEvent.click(screen.getByTestId('fraud-register-send'));
    expect(screen.getByRole('alert')).toHaveTextContent(t.form.problems.tooLong(4000));
    expect(imposeFraudBan).not.toHaveBeenCalled();
  });

  it('CR2-P12 — a refusal that proves nothing (a 403, a 400) triggers NO audited re-read', async () => {
    actOnFraudBan.mockRejectedValueOnce(new ApiError(400, 'request.validation', 'bad'));
    page();
    fireEvent.click(await screen.findByTestId(`fraud-register-decline-open-${BAN_REFERRED}`));
    fireEvent.change(screen.getByTestId('fraud-register-reasons-input'), { target: { value: 'No.' } });
    fireEvent.click(screen.getByTestId('fraud-register-send'));
    expect(await screen.findByRole('alert')).toHaveTextContent(t.genericError);
    await new Promise((r) => setTimeout(r, 30));
    expect(getFraudRegister).toHaveBeenCalledTimes(1);
  });

  it('CR2-P12 — a FAILED re-read after an act says the list may be out of date, offers no step meanwhile, and a retry clears it', async () => {
    actOnFraudBan.mockImplementationOnce(async (_p: string, banId: string, _a: string, b: { step_id: string }) => stepResponse('lifted', banId, b.step_id));
    getFraudRegister.mockImplementationOnce(async () => registerOf());
    getFraudRegister.mockRejectedValueOnce(new ApiError(500, 'internal', 'down'));
    page();
    fireEvent.click(await screen.findByTestId(`fraud-register-lift-open-${BAN_IMPOSED}`));
    fireEvent.change(screen.getByTestId('fraud-register-reasons-input'), { target: { value: 'The appeal stands.' } });
    fireEvent.click(screen.getByTestId('fraud-register-send'));
    const stale = await screen.findByTestId('fraud-register-refresh-error');
    expect(stale).toHaveTextContent(t.refreshFailed);
    expect(screen.getByTestId(`fraud-register-impose-open-${BAN_REFERRED}`)).toBeDisabled();
    expect(screen.getByTestId(`fraud-register-lift-open-${BAN_IMPOSED}`)).toBeDisabled();
    fireEvent.click(screen.getByTestId('fraud-register-refresh-retry'));
    await waitFor(() => expect(screen.queryByTestId('fraud-register-refresh-error')).toBeNull());
    expect(screen.getByTestId(`fraud-register-impose-open-${BAN_REFERRED}`)).toBeEnabled();
  });

  it('CR2-P13 — opening a form puts focus in its first field; Cancel returns it to the button that opened it; a refusal shows IN the form', async () => {
    actOnFraudBan.mockRejectedValueOnce(new ApiError(409, 'fraud_ban.actor_excluded', 'excluded'));
    page();
    const opener = await screen.findByTestId(`fraud-register-decline-open-${BAN_REFERRED}`);
    fireEvent.click(opener);
    await waitFor(() => expect(screen.getByTestId('fraud-register-reasons-input')).toHaveFocus());
    fireEvent.change(screen.getByTestId('fraud-register-reasons-input'), { target: { value: 'No.' } });
    fireEvent.click(screen.getByTestId('fraud-register-send'));
    const err = await screen.findByTestId('fraud-register-act-error');
    expect(within(screen.getByTestId('fraud-register-form-decline')).getByTestId('fraud-register-act-error')).toBe(err);
    fireEvent.click(screen.getByTestId('fraud-register-cancel'));
    await waitFor(() => expect(screen.getByTestId(`fraud-register-decline-open-${BAN_REFERRED}`)).toHaveFocus());
  });

  it('CR2-P19 — in another Pariwar a step names ⛔ who acted (the dates only); in the origin it still does', async () => {
    const register = registerOf();
    const elsewhere = register.bans[1]!;
    register.bans[1] = {
      ...elsewhere,
      // The server sends NO `actor_display` outside the origin (CR2-P19): build the step without the key.
      steps: elsewhere.steps.map((s) => ({ step_id: s.step_id, step: s.step, acted_at: s.acted_at, ...(s.reasons !== undefined ? { reasons: s.reasons } : {}) })),
    };
    getFraudRegister.mockImplementation(async () => register);
    page();
    const row = await screen.findByTestId('fraud-register-step-d2000000-0000-4000-8000-000000000002');
    expect(row).toHaveTextContent(/^Imposed on /);
    expect(row).not.toHaveTextContent(/ by /);
    expect(screen.getByTestId('fraud-register-step-d1000000-0000-4000-8000-000000000001')).toHaveTextContent('by Priya Pariwar-Admin');
  });
  it('⭐ CR3-P1 — a refusal that REMOVES the card\'s action is still shown: the form closes, the page-level line carries the error, focus goes to the heading', async () => {
    const declined = registerOf();
    declined.bans[0] = { ...declined.bans[0]!, status: 'declined', allowed_action: null };
    getFraudRegister.mockImplementationOnce(async () => registerOf());
    getFraudRegister.mockImplementation(async () => declined);
    actOnFraudBan.mockRejectedValueOnce(new ApiError(409, 'fraud_ban.already_decided', 'decided'));
    page();
    fireEvent.click(await screen.findByTestId(`fraud-register-decline-open-${BAN_REFERRED}`));
    fireEvent.change(screen.getByTestId('fraud-register-reasons-input'), { target: { value: 'No.' } });
    fireEvent.click(screen.getByTestId('fraud-register-send'));
    await waitFor(() => expect(screen.queryByTestId('fraud-register-form-decline')).toBeNull()); // the card no longer offers it
    expect(await screen.findByRole('alert')).toHaveTextContent(t.errors['fraud_ban.already_decided']!);
    expect(screen.getByRole('heading', { level: 1 })).toHaveFocus();
  });

  it('CR3-P1 — the same for REFER: another admin referred the finding first', async () => {
    const gone = registerOf();
    gone.awaiting_referral = gone.awaiting_referral.filter((f) => f.finding_id !== FINDING_REFERABLE);
    getFraudRegister.mockImplementationOnce(async () => registerOf());
    getFraudRegister.mockImplementation(async () => gone);
    referFraudBan.mockRejectedValueOnce(new ApiError(409, 'fraud_ban.already_referred', 'referred'));
    page();
    fireEvent.click(await screen.findByTestId(`fraud-register-refer-open-${FINDING_REFERABLE}`));
    fireEvent.change(screen.getByTestId('fraud-register-reasons-input'), { target: { value: 'Final.' } });
    fireEvent.click(screen.getByTestId('fraud-register-send'));
    await waitFor(() => expect(screen.queryByTestId('fraud-register-form-refer')).toBeNull());
    expect(await screen.findByRole('alert')).toHaveTextContent(t.errors['fraud_ban.already_referred']!);
  });

  it('CR3-P5 — what refreshes the register after a failed act: a 409 outside `fraud_ban.*`, a 5xx and a network failure DO; a 403 and a 400 do NOT', async () => {
    const tryAct = async (err: unknown): Promise<number> => {
      cleanup();
      getFraudRegister.mockClear();
      actOnFraudBan.mockReset();
      actOnFraudBan.mockRejectedValueOnce(err);
      page();
      fireEvent.click(await screen.findByTestId(`fraud-register-decline-open-${BAN_REFERRED}`));
      fireEvent.change(screen.getByTestId('fraud-register-reasons-input'), { target: { value: 'No.' } });
      fireEvent.click(screen.getByTestId('fraud-register-send'));
      await screen.findByRole('alert');
      await new Promise((r) => setTimeout(r, 30));
      return getFraudRegister.mock.calls.length;
    };
    expect(await tryAct(new ApiError(409, 'member_moderation.invalid_state', 'moved'))).toBe(2);
    expect(await tryAct(new ApiError(500, 'internal', 'boom'))).toBe(2);
    expect(await tryAct(new TypeError('network'))).toBe(2);
    expect(await tryAct(new ApiError(403, 'authz.forbidden', 'no'))).toBe(1);
    expect(await tryAct(new ApiError(400, 'request.validation', 'bad'))).toBe(1);
    expect(await tryAct(new ApiError(409, 'admin.display_name_missing', 'no name'))).toBe(1);
  });
});

// <CycleFreezePage> — the decision's `opts` forwarding, end to end (Story 6.19b; fourth-pass review 2026-10-01).
//
// ⭐ `PendingCaseCard` clears its inputs ONLY in the `onSuccess` it hands to `onDecision`, and the PAGE owns the
// mutation that must forward it. The card's own suite mocks `onDecision`, so ⛔ nothing proved the page forwards
// `opts` — a page that dropped it left the typed note on screen after a success, and one that called it on every
// settle wiped a failed Return's note. Driven here through the real page, the real hooks and a faked network.

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { CycleFreezeCommitResponse, CycleFreezePendingResponse } from '@twt/contracts';

import { verifierConsoleEn } from '../src/modules/claim-verification/i18n-en.js';

const getCycleFreezePending = vi.fn();
const postCycleFreezeDecision = vi.fn();
const commitCycleFreeze = vi.fn();
vi.mock('../src/api/client.js', async (importOriginal) => {
  const actual = await importOriginal<Record<string, unknown>>();
  return {
    ...actual,
    getCycleFreezePending: (p: string) => getCycleFreezePending(p),
    postCycleFreezeDecision: (p: string, b: unknown) => postCycleFreezeDecision(p, b),
    commitCycleFreeze: (p: string, b: unknown) => commitCycleFreeze(p, b),
  };
});

const { ApiError } = await import('../src/api/client.js');
const { CycleFreezePage } = await import('../src/modules/cycle-freeze/index.js');

const PARIWAR = '44444444-4444-4444-8444-444444444444';
const CLAIM = '11111111-1111-4111-8111-111111111111';

type PendingCase = CycleFreezePendingResponse['ready_to_freeze'][number];

const CASE: PendingCase = {
  claim_case_id: CLAIM,
  deceased_member_id: '22222222-2222-4222-8222-222222222222',
  current_state: 'verifier_approved',
  verifier_decision_id: '33333333-3333-4333-8333-333333333333',
  verifier_actor_display: 'Anita Kumari',
  verifier_reason_code: 'r8_90pct_met',
  verifier_rationale: null,
  verifier_rationale_withheld: null,
  signals_summary: 'state=verifier_approved; intake=app',
  concealment_flags: [],
  routed_to_r9: false,
  r9_approved: false,
  under_correction: false,
  name_difference_reasons: [],
  after_won_appeal: false, // Story 6.43
  family_sent_at: null,
  approval_name_highlight: null,
  nominee_finding: 'none', fraud_flag: { available: true, status: 'none', flagged_at: null, reopened_at: null, closed_at: null, closed_by_display: null, waits_on: null },
  finally_approved_elsewhere: null,
  // Story 6.23b (EA7) — a quiet claim: the block every pending case now carries.
  approval_warnings: {
    available: true,
    kinds: [],
    post_death: 'evaluated',
    waiting_for_district_admin: false,
    own_reason_excluded: false,
    own_visit_pending: false,
  },
};

const PENDING: CycleFreezePendingResponse = {
  pariwar_id: PARIWAR,
  ready_to_freeze: [CASE],
  escalated: [],
  voted_pending_commit: [],
  reason_options: [],
  disaster_throttle: null,
};

beforeEach(() => {
  getCycleFreezePending.mockReset();
  postCycleFreezeDecision.mockReset();
  commitCycleFreeze.mockReset();
  // The card STAYS on the refetch — so its inputs are observable after the decision settles.
  getCycleFreezePending.mockResolvedValue(PENDING);
});

async function renderAndFillRoute(): Promise<{ select: HTMLSelectElement; rationale: HTMLInputElement }> {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  render(
    <QueryClientProvider client={qc}>
      <CycleFreezePage pariwarId={PARIWAR} />
    </QueryClientProvider>,
  );
  const section = await screen.findByRole('region', { name: 'Ready to freeze' });
  const select = within(section).getByRole('combobox') as HTMLSelectElement;
  const rationale = within(section).getByLabelText(/Rationale/) as HTMLInputElement;
  fireEvent.change(select, { target: { value: 'r9_special_case' } });
  fireEvent.change(rationale, { target: { value: 'needs the panel' } });
  fireEvent.click(within(section).getByRole('button', { name: 'Route to R9' }));
  return { select, rationale };
}

describe('<CycleFreezePage> — the decision forwards the card’s `opts`', () => {
  it('⭐ the server ACCEPTS ⇒ the card’s inputs clear', async () => {
    postCycleFreezeDecision.mockResolvedValue({});
    const { select, rationale } = await renderAndFillRoute();
    await waitFor(() => expect(postCycleFreezeDecision).toHaveBeenCalledTimes(1));
    expect(postCycleFreezeDecision.mock.calls[0]![1]).toMatchObject({
      claim_case_id: CLAIM,
      action: 'route_to_r9',
      reason_code: 'r9_special_case',
      rationale: 'needs the panel',
    });
    await waitFor(() => expect(rationale.value).toBe(''));
    expect(select.value).toBe('');
  });

  it('⛔ the server REFUSES ⇒ the inputs STAY (the typed note is ⛔ lost) and the refusal shows as HUMAN copy', async () => {
    // A REAL code the decision route raises (`translateCycleFreezeError`) — ⛔ an invented one pinned as copy.
    postCycleFreezeDecision.mockRejectedValue(new ApiError(409, 'cycle_freeze.not_routable', 'no'));
    const { select, rationale } = await renderAndFillRoute();
    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('This claim cannot be routed to R9 in its current state. Reload the page to see where it stands.');
    // ⛔ The raw code is ⛔ the copy (fifth-pass review 2026-10-01).
    expect(alert.textContent).not.toContain('cycle_freeze.');
    expect(rationale.value).toBe('needs the panel');
    expect(select.value).toBe('r9_special_case');
  });
});

it('<CycleFreezePage> — Story 6.16a (S35): a referral the server refuses because R9 already approved, in the approved words', async () => {
  postCycleFreezeDecision.mockRejectedValue(new ApiError(409, 'cycle_freeze.r9_already_approved', 'server words'));
  await renderAndFillRoute();
  expect((await screen.findByRole('alert')).textContent).toBe('The R9 panel has already approved this claim, so it cannot be sent to R9 again.');
});

describe('<CycleFreezePage> — Story 6.26a (GI11), the ground-inspection WAIT in the trustee\'s words', () => {
  for (const [reason, words] of [
    ['no_completed_inspection', 'This claim is waiting for its ground inspection. It is not refused.'],
    ['certificate_check_required', 'This claim is waiting for an inspector to see the original of its current death certificate. It is not refused.'],
  ] as const) {
    it(`⭐ \`cycle_freeze.ground_inspection_required\` (${reason}) ⇒ "${words}" — ⛔ a raw code, ⛔ "refused"`, async () => {
      postCycleFreezeDecision.mockRejectedValue(new ApiError(409, 'cycle_freeze.ground_inspection_required', 'server words', { reason }));
      const qc = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
      render(
        <QueryClientProvider client={qc}>
          <CycleFreezePage pariwarId={PARIWAR} />
        </QueryClientProvider>,
      );
      const section = await screen.findByRole('region', { name: 'Ready to freeze' });
      fireEvent.click(within(section).getByRole('button', { name: 'Approve' }));
      const alert = await screen.findByRole('alert');
      expect(alert).toHaveTextContent(words);
      expect(alert.textContent).not.toContain('cycle_freeze.');
    });
  }
});

describe('<CycleFreezePage> — Story 6.28 (OP2), the one-payment-per-death STOP in words', () => {
  it('⭐ `cycle_freeze.death_already_finally_approved` ⇒ the staff words — ⛔ not a raw code, ⛔ never the server text', async () => {
    postCycleFreezeDecision.mockRejectedValue(new ApiError(409, 'cycle_freeze.death_already_finally_approved', 'server words', {}));
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
    render(
      <QueryClientProvider client={qc}>
        <CycleFreezePage pariwarId={PARIWAR} />
      </QueryClientProvider>,
    );
    const section = await screen.findByRole('region', { name: 'Ready to freeze' });
    fireEvent.click(within(section).getByRole('button', { name: 'Approve' }));
    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent(verifierConsoleEn.onePaymentPerDeath.approvalGate);
    expect(alert.textContent).not.toContain('cycle_freeze.');
    expect(alert.textContent).not.toContain('server words');
    expect(alert.textContent).not.toMatch(/refused|denied/i);
  });
});

describe('<CycleFreezePage> — Story 6.39 (DL5, DL9, DL12), the membership-check WAIT and the deny reason, in the FINAL VOTE\'s words', () => {
  const mountPage = () => {
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
    render(
      <QueryClientProvider client={qc}>
        <CycleFreezePage pariwarId={PARIWAR} />
      </QueryClientProvider>,
    );
  };
  // ⭐ THROUGH the page, ⛔ the helper alone: removing the page's `.membership_check_required` branch turns these red.
  for (const [reason, words] of [
    ['not_checked', 'Membership check needed before approval.'],
    ['stale', 'The certificate changed since the membership check — check again.'],
    ['identity_not_confirmed', "The person's identity has not been confirmed."],
    [
      'fee_after_death',
      'The membership check found the member had not joined (paid the joining fee, or pressed Submit) before the date of death on the certificate. No drive can open for this claim — refuse it in the final vote with the reason "Fee paid, or Submit pressed, after the death".',
    ],
    // ⭐ Story 6.39b (DL10 items 1b and 2 — `2026-12-01-535` item 2, approved word for word).
    [
      'within_joining_wait',
      'The membership check found the member died within the joining wait. No drive can open for this claim — refuse it in the final vote with the reason "Died within the joining wait".',
    ],
    ['wait_not_checked', 'This membership check was recorded before the joining wait was checked — check again.'],
  ] as const) {
    it(`⭐ \`cycle_freeze.membership_check_required\` (${reason}) ⇒ its approved words — ⛔ a raw code, ⛔ the server text`, async () => {
      postCycleFreezeDecision.mockRejectedValue(new ApiError(409, 'cycle_freeze.membership_check_required', 'server words', { reason }));
      mountPage();
      const section = await screen.findByRole('region', { name: 'Ready to freeze' });
      fireEvent.click(within(section).getByRole('button', { name: 'Approve' }));
      const alert = await screen.findByRole('alert');
      expect(alert).toHaveTextContent(words);
      expect(alert.textContent).not.toContain('cycle_freeze.');
      expect(alert.textContent).not.toContain('server words');
    });
  }

  it('⭐ `cycle_freeze.fee_paid_after_death_not_shown` ⇒ "This reason can be used only when…" — ⛔ a raw code', async () => {
    postCycleFreezeDecision.mockRejectedValue(new ApiError(409, 'cycle_freeze.fee_paid_after_death_not_shown', 'server words'));
    mountPage();
    const section = await screen.findByRole('region', { name: 'Ready to freeze' });
    fireEvent.click(within(section).getByRole('button', { name: 'Approve' }));
    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent(verifierConsoleEn.membershipCheck.feePaidAfterDeathNotShown);
    expect(alert.textContent).not.toContain('cycle_freeze.');
  });

  it('⭐ the final vote\'s reason list offers "Fee paid, or Submit pressed, after the death" IN ITS WORDS on a freeze-ready card', async () => {
    mountPage();
    const section = await screen.findByRole('region', { name: 'Ready to freeze' });
    const option = within(section).getByRole('option', { name: 'Fee paid, or Submit pressed, after the death' }) as HTMLOptionElement;
    expect(option.value).toBe('fee_paid_after_death');
  });

  it('⭐ Story 6.39b — the reason list offers "Died within the joining wait" IN ITS WORDS (`trusteeReasonCodeLabel`, ⛔ the raw code) on a freeze-ready card', async () => {
    mountPage();
    const section = await screen.findByRole('region', { name: 'Ready to freeze' });
    const option = within(section).getByRole('option', { name: 'Died within the joining wait' }) as HTMLOptionElement;
    expect(option.value).toBe('died_within_joining_wait');
    expect(within(section).queryByRole('option', { name: 'died_within_joining_wait' })).toBeNull();
  });

  it('⭐ Story 6.39b — `cycle_freeze.died_within_joining_wait_not_shown` ⇒ its approved words — ⛔ a raw code', async () => {
    postCycleFreezeDecision.mockRejectedValue(new ApiError(409, 'cycle_freeze.died_within_joining_wait_not_shown', 'server words'));
    mountPage();
    const section = await screen.findByRole('region', { name: 'Ready to freeze' });
    fireEvent.click(within(section).getByRole('button', { name: 'Approve' }));
    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toContain('This reason can be used only while the membership check shows the member died within the joining wait.');
    expect(alert.textContent).not.toContain('cycle_freeze.');
    expect(alert.textContent).not.toContain('server words');
  });
});

describe('<CycleFreezePage> — Story 6.24a (RF5), the suspicion-appeal WAIT in words', () => {
  for (const reason of ['appeal_not_filed', 'appeal_open'] as const) {
    it(`⭐ \`cycle_freeze.suspicion_appeal_pending\` (${reason}) ⇒ the words, "It is not refused." — ⛔ not a raw code`, async () => {
      postCycleFreezeDecision.mockRejectedValue(new ApiError(409, 'cycle_freeze.suspicion_appeal_pending', 'server words', { reason }));
      const qc = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
      render(
        <QueryClientProvider client={qc}>
          <CycleFreezePage pariwarId={PARIWAR} />
        </QueryClientProvider>,
      );
      const section = await screen.findByRole('region', { name: 'Ready to freeze' });
      fireEvent.click(within(section).getByRole('button', { name: 'Approve' }));
      const alert = await screen.findByRole('alert');
      expect(alert).toHaveTextContent(verifierConsoleEn.suspicionRefusal.approvalGate[reason]!);
      expect(alert).toHaveTextContent('It is not refused.');
      expect(alert.textContent).not.toContain('cycle_freeze.');
    });
  }
});


// ── Story 14.1 (AC6, AC9, DL8) — the disaster window on the cycle-freeze page ─────────────────────────────────────────────
describe('<CycleFreezePage> — the disaster window: the pacing preview, what a commit held, and the used-up month', () => {
  const COMMITTED: CycleFreezeCommitResponse = {
    commit_id: '55555555-5555-4555-8555-555555555555',
    pariwar_id: PARIWAR,
    actor_display: 'Trustee One',
    committed_claim_ids: [CLAIM],
    trigger_delivered: true,
    committed_at: '2026-12-15T10:00:00.000Z',
    idempotent_replay: false,
    held_count: 3,
    disaster_window_id: '66666666-6666-4666-8666-666666666666',
  };
  const wrap = () => {
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
    render(
      <QueryClientProvider client={qc}>
        <CycleFreezePage pariwarId={PARIWAR} />
      </QueryClientProvider>,
    );
  };

  it('no window ⇒ ⛔ pacing panel; a commit that held nothing says nothing about holding', async () => {
    commitCycleFreeze.mockResolvedValue({ ...COMMITTED, held_count: 0, disaster_window_id: null });
    wrap();
    fireEvent.click(await screen.findByRole('button', { name: 'Commit cycle freeze' }));
    await screen.findByText(/Committed 1 claim/);
    expect(screen.queryByTestId('cycle-freeze-disaster-throttle')).toBeNull();
    expect(screen.queryByTestId('cycle-freeze-held-count')).toBeNull();
  });

  it('a window in force ⇒ the pacing panel (cap, this month, left) and the PREVIEW count; a commit tells the trustee how many it held', async () => {
    getCycleFreezePending.mockResolvedValue({
      ...PENDING,
      disaster_throttle: {
        window_id: COMMITTED.disaster_window_id,
        monthly_claim_cap: 2,
        committed_this_month: 0,
        remaining: 2,
        would_hold_claim_ids: ['77777777-7777-4777-8777-777777777777', '88888888-8888-4888-8888-888888888888', '99999999-9999-4999-8999-999999999999'],
      },
    });
    // DISTINCT numbers on purpose: the preview would hold 3, the commit actually held 2 (one was skipped by a re-check) — a render
    // that swapped the two sources could not pass.
    commitCycleFreeze.mockResolvedValue({ ...COMMITTED, held_count: 2 });
    wrap();
    const panel = await screen.findByTestId('cycle-freeze-disaster-throttle');
    expect(panel).toHaveTextContent('at most 2 approved claim(s)');
    expect(panel).toHaveTextContent('0 committed, 2 left');
    expect(screen.getByTestId('cycle-freeze-would-hold')).toHaveTextContent('would hold 3 approved claim(s)');
    fireEvent.click(screen.getByRole('button', { name: 'Commit cycle freeze' }));
    expect(await screen.findByTestId('cycle-freeze-held-count')).toHaveTextContent('held 2 approved claim(s) back and left them for a later commit');
  });

  it('⭐ the allowance is used up (0 left, 2 waiting) ⇒ the preview says the next commit would be REFUSED — ⛔ “would hold 2”', async () => {
    getCycleFreezePending.mockResolvedValue({
      ...PENDING,
      disaster_throttle: {
        window_id: COMMITTED.disaster_window_id,
        monthly_claim_cap: 2,
        committed_this_month: 2,
        remaining: 0,
        would_hold_claim_ids: ['77777777-7777-4777-8777-777777777777', '88888888-8888-4888-8888-888888888888'],
      },
    });
    wrap();
    const hold = await screen.findByTestId('cycle-freeze-would-hold');
    expect(hold).toHaveTextContent('allowance is used up');
    expect(hold).toHaveTextContent('would be refused');
    expect(hold).not.toHaveTextContent('would hold');
    expect(hold.textContent).not.toMatch(/later month/); // ⛔ a date-shaped promise
  });

  it('a window in force with NOTHING to hold says so — ⛔ “would hold 0 approved claim(s)”', async () => {
    getCycleFreezePending.mockResolvedValue({
      ...PENDING,
      disaster_throttle: { window_id: COMMITTED.disaster_window_id, monthly_claim_cap: 5, committed_this_month: 1, remaining: 4, would_hold_claim_ids: [] },
    });
    wrap();
    const hold = await screen.findByTestId('cycle-freeze-would-hold');
    expect(hold).toHaveTextContent('would not hold any approved claim back');
    expect(hold.textContent).not.toMatch(/would hold 0/);
  });

  it('⭐ the 409 “month used up” REFETCHES the pending view (the preview was stale) — the WORDS are pinned by the API spec, not here', async () => {
    getCycleFreezePending.mockResolvedValue(PENDING);
    commitCycleFreeze.mockRejectedValue(new ApiError(409, 'cycle_freeze.disaster_budget_used', 'used up', { monthly_claim_cap: 2, waiting_count: 3 }));
    wrap();
    fireEvent.click(await screen.findByRole('button', { name: 'Commit cycle freeze' }));
    await screen.findByRole('alert');
    await waitFor(() => expect(getCycleFreezePending.mock.calls.length).toBeGreaterThanOrEqual(2));
  });

  it('⭐ Story 7.20 — no contribution amount: the server’s plain words, ⛔ the raw code; the next press sends the SAME commit id', async () => {
    const words =
      'No contribution amount is set for this Pariwar yet, so no drive can be approved. Nothing was approved and the claims stay as they are. Two trustees must set the amount first; then approve again.';
    commitCycleFreeze.mockRejectedValue(new ApiError(409, 'cycle_freeze.contribution_amount_not_set', words));
    wrap();
    const button = await screen.findByRole('button', { name: 'Commit cycle freeze' });
    fireEvent.click(button);
    const alert = await screen.findByText(words);
    expect(alert).toHaveAttribute('role', 'alert');
    expect(alert.textContent).not.toContain('cycle_freeze.');
    fireEvent.click(button);
    await waitFor(() => expect(commitCycleFreeze).toHaveBeenCalledTimes(2));
    expect(commitCycleFreeze.mock.calls[1]).toEqual(commitCycleFreeze.mock.calls[0]);
  });

  it('the month is used up ⇒ the 409 shows the server’s plain words (⛔ the raw code)', async () => {
    commitCycleFreeze.mockRejectedValue(
      new ApiError(409, 'cycle_freeze.disaster_budget_used', 'A disaster window allows 2 claim(s) a month, and this month’s are already committed. The 3 approved claim(s) waiting stay approved and are left for a later commit.', {
        monthly_claim_cap: 2,
        waiting_count: 3,
      }),
    );
    wrap();
    fireEvent.click(await screen.findByRole('button', { name: 'Commit cycle freeze' }));
    const alert = await screen.findByText(/are left for a later commit/);
    expect(alert).toHaveAttribute('role', 'alert');
    expect(alert.textContent).not.toContain('cycle_freeze.');
  });
});

describe('<CycleFreezePage> — Story 6.39c, a lapse guard in words', () => {
  it('a refused final vote says the approved sentence, ⛔ the server text', async () => {
    postCycleFreezeDecision.mockRejectedValue(new ApiError(409, 'cycle_freeze.membership_check_needed_to_refuse', 'server words'));
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
    render(
      <QueryClientProvider client={qc}>
        <CycleFreezePage pariwarId={PARIWAR} />
      </QueryClientProvider>,
    );
    const section = await screen.findByRole('region', { name: 'Ready to freeze' });
    fireEvent.click(within(section).getByRole('button', { name: 'Approve' }));
    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('The District Admin must record the membership check before this refusal. It shows whether the membership had lapsed before the death.');
    expect(alert.textContent).not.toContain('server words');
  });
});

// <PendingCaseCard> — the Pariwar Admin's RETURN action + the AC8 highlight (Story 6.18, AC8/AC11).
//
// `2026-09-20-227` cl.10: if the Pariwar Admin does not approve, the claim *"goes back to District
// Admin for correction with Note"*.
//
// ⛔⛔ THE LOAD-BEARING ASSERTIONS ARE ABOUT WORDING AND ABSENCE. A return is ⛔ NOT a denial, and the
// surface a Pariwar Admin actually reads is where that distinction survives or dies: if this button
// ever says "reject", or the badge says "denied", the ruling has been reversed in the UI regardless
// of what the domain does.

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import type { CycleFreezePendingResponse } from '@twt/contracts';

// ⭐ The network is faked for the D3 disclosure suite at the bottom; every other test here still
// fetches nothing (the disclosure's query is `enabled` only once its button is pressed).
const getNomineeNameCheck = vi.fn();
vi.mock('../src/api/client.js', async (importOriginal) => {
  const actual = await importOriginal<Record<string, unknown>>();
  return { ...actual, getNomineeNameCheck: (p: string, c: string) => getNomineeNameCheck(p, c) };
});

const { PendingCaseCard } = await import('../src/modules/cycle-freeze/index.js');

type PendingCase = CycleFreezePendingResponse['ready_to_freeze'][number];

const CASE: PendingCase = {
  claim_case_id: '11111111-1111-4111-8111-111111111111',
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

const PARIWAR = '44444444-4444-4444-8444-444444444444';

/**
 * ⚠ A `QueryClientProvider` is needed because the card now carries the ON-DEMAND names disclosure
 * (D3). ⛔ Nothing is fetched here: the disclosure's query is `enabled` only once its button is
 * pressed, so these tests still run without a network and without decrypting anything.
 */
const setup = (overrides: Partial<PendingCase> = {}, bucket: 'ready_to_freeze' | 'escalated' | 'voted_pending_commit' = 'ready_to_freeze') => {
  const onDecision = vi.fn();
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={qc}>
      <ul>
        <PendingCaseCard
          case_={{ ...CASE, ...overrides }}
          bucket={bucket}
          pariwarId={PARIWAR}
          onDecision={onDecision}
          pending={false}
          reasonOptions={[]}
        />
      </ul>
    </QueryClientProvider>,
  );
  return { onDecision };
};

/** Like `setup`, but hands back `unmount` so one test can render several states in turn. */
const renderCard = (overrides: Partial<PendingCase> = {}) => {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <ul>
        <PendingCaseCard
          case_={{ ...CASE, ...overrides }}
          bucket="ready_to_freeze"
          pariwarId={PARIWAR}
          onDecision={vi.fn()}
          pending={false}
          reasonOptions={[]}
        />
      </ul>
    </QueryClientProvider>,
  );
};

describe('<PendingCaseCard> — Story 6.16a (AC19, DL19), a claim the R9 panel has already approved', () => {
  it('⭐ has no "Route to R9" on any bucket; the voted card, whose only act it was, drops the reason and rationale boxes too', () => {
    for (const bucket of ['ready_to_freeze', 'escalated', 'voted_pending_commit'] as const) {
      setup({ r9_approved: true }, bucket);
      expect(screen.queryByRole('button', { name: 'Route to R9' })).toBeNull();
      expect(screen.queryAllByRole('combobox')).toHaveLength(bucket === 'voted_pending_commit' ? 0 : 1);
      cleanup();
    }
  });
  it('control: without it every bucket offers the referral, the voted card with its boxes', () => {
    for (const bucket of ['ready_to_freeze', 'escalated', 'voted_pending_commit'] as const) {
      const { onDecision } = setup({ r9_approved: false }, bucket);
      fireEvent.change(screen.getByRole('combobox'), { target: { value: 'r9_special_case' } });
      fireEvent.click(screen.getByRole('button', { name: 'Route to R9' }));
      expect(onDecision.mock.calls[0]![0]).toMatchObject({ action: 'route_to_r9', reason_code: 'r9_special_case' });
      cleanup();
    }
  });
});

describe('<PendingCaseCard> — AC11, the return to the District Admin', () => {
  // Story 6.27b (PM24; AC6) — the neighbours' answers, ON DEMAND; ⛔ on the voted bucket (it always 404s there).
  it('Story 6.27b — the card carries the neighbours\' answers disclosure (closed); the `voted_pending_commit` card does ⛔ not', () => {
    setup({}, 'ready_to_freeze');
    expect(screen.getByTestId(`pending-case-neighbours-${CASE.claim_case_id}`)).toHaveAttribute('aria-expanded', 'false');
  });
  it('Story 6.27b — ⛔ neighbours\' answers disclosure on a `voted_pending_commit` card', () => {
    setup({}, 'voted_pending_commit');
    expect(screen.queryByTestId(`pending-case-neighbours-${CASE.claim_case_id}`)).toBeNull();
  });

  it('offers a RETURN action, and its label says "return" — never "reject" or "deny"', () => {
    setup();
    const btn = screen.getByTestId('return-to-district-admin');
    const label = btn.textContent?.toLowerCase() ?? '';
    expect(label).toContain('return');
    expect(label).not.toContain('reject');
    expect(label).not.toContain('deny');
    expect(label).not.toContain('denied');
  });

  it('⛔ the return is NOT offered in the pre-commit window (voted_pending_commit) — D1, and this test was REVERSED', () => {
    // ⚠⚠ THIS TEST USED TO ASSERT THE OPPOSITE, and the story reversed itself deliberately
    // (code review 2026-09-20, D1 = option A). The reading behind the old expectation was not
    // silly: cl.4 makes the approval final only once the campaign goes live at commit, so the
    // window between the vote and the commit LOOKED like one the Pariwar Admin could still act in.
    // ⛔ It is not. A return written at `state_trustee_approved` could never be CLEARED — the only
    // code that supersedes a return row lives inside `voteOnFrozenClaim`, which refuses that state,
    // and the District Admin cannot record the fresh check there either. The claim would be stuck
    // with no exit, which is exactly the dead end AC5 forbids. `TRUSTEE_RETURNABLE_STATES` now
    // excludes the state, so offering the button would be offering a guaranteed 409.
    setup({ current_state: 'state_trustee_approved' }, 'voted_pending_commit');
    expect(screen.queryByTestId('return-to-district-admin')).toBeNull();
  });

  it('⛔ a BARE return click posts nothing — `-227` cl.10 requires the note, asked for BEFORE the round trip', () => {
    // ⚠ `reasonCodeValidFor('')` is `true` (an absent selection defers to the server), so a bare
    // click used to POST with no code and no note and rely on a 400 coming back. The note is the
    // ONLY thing the District Admin sees, and with ⛔ no event minted for a return it is the trail.
    const { onDecision } = setup();
    fireEvent.click(screen.getByTestId('return-to-district-admin'));
    expect(onDecision).not.toHaveBeenCalled();
    expect(screen.getByRole('alert').textContent?.toLowerCase()).toContain('note');
  });

  it('⛔ a return with a code but NO note posts nothing either', () => {
    const { onDecision } = setup();
    fireEvent.change(screen.getByRole('combobox'), { target: { value: 'other' } });
    fireEvent.click(screen.getByTestId('return-to-district-admin'));
    expect(onDecision).not.toHaveBeenCalled();
    expect(screen.getByRole('alert').textContent?.toLowerCase()).toContain('note');
  });

  it('posts `return_to_district_admin` with the reason code, the note and WHO MUST ACT (Story 6.19b)', () => {
    const { onDecision } = setup();
    // `other` is the only code valid for a return; the rationale carries cl.10's NOTE.
    fireEvent.change(screen.getByRole('combobox'), { target: { value: 'other' } });
    fireEvent.change(screen.getByRole('textbox'), {
      target: { value: 'the holder name is not the declared nominee' },
    });
    fireEvent.click(screen.getByRole('radio', { name: 'Staff must put it right' }));
    fireEvent.click(screen.getByTestId('return-to-district-admin'));
    expect(onDecision).toHaveBeenCalledTimes(1);
    expect(onDecision.mock.calls[0]![0]).toMatchObject({
      claim_case_id: CASE.claim_case_id,
      action: 'return_to_district_admin',
      reason_code: 'other',
      rationale: 'the holder name is not the declared nominee',
      must_act: 'staff',
    });
  });

  it('⛔ Story 6.19b (AC16) — a return with a code and a note but ⛔ no "who must act" posts nothing, and asks for it', () => {
    const { onDecision } = setup();
    fireEvent.change(screen.getByRole('combobox'), { target: { value: 'other' } });
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'the holder name is not the declared nominee' } });
    // ⛔ No default choice is pre-selected.
    expect(screen.getAllByRole('radio').every((r) => !(r as HTMLInputElement).checked)).toBe(true);
    fireEvent.click(screen.getByTestId('return-to-district-admin'));
    expect(onDecision).not.toHaveBeenCalled();
    expect(screen.getByRole('alert').textContent?.toLowerCase()).toContain('who must put it right');
  });

  it('⭐ a FAILED return keeps the code, the note and who-must-act — they reset only on the server\'s success', () => {
    // ⚠ Regression of the earlier fix (third-pass review 2026-09-30): the inputs were wiped BEFORE the server
    // answered, so a failed Return/Deny lost the typed note. `setup`'s `onDecision` never calls `onSuccess`.
    const { onDecision } = setup();
    fireEvent.change(screen.getByRole('combobox'), { target: { value: 'other' } });
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'the holder name is not the declared nominee' } });
    fireEvent.click(screen.getByRole('radio', { name: 'The family must act' }));
    fireEvent.click(screen.getByTestId('return-to-district-admin'));
    expect(onDecision).toHaveBeenCalledTimes(1);
    expect((screen.getByRole('combobox') as HTMLSelectElement).value).toBe('other');
    expect((screen.getByRole('textbox') as HTMLInputElement).value).toBe('the holder name is not the declared nominee');
    expect((screen.getByRole('radio', { name: 'The family must act' }) as HTMLInputElement).checked).toBe(true);
  });

  it('⭐ …and a SUCCESSFUL return clears them', () => {
    const onDecision = vi.fn((_body: unknown, opts?: { onSuccess?: () => void }) => opts?.onSuccess?.());
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={qc}>
        <ul>
          <PendingCaseCard case_={CASE} bucket="ready_to_freeze" pariwarId={PARIWAR} onDecision={onDecision} pending={false} reasonOptions={[]} />
        </ul>
      </QueryClientProvider>,
    );
    fireEvent.change(screen.getByRole('combobox'), { target: { value: 'other' } });
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'the holder name is not the declared nominee' } });
    fireEvent.click(screen.getByRole('radio', { name: 'Staff must put it right' }));
    fireEvent.click(screen.getByTestId('return-to-district-admin'));
    expect(onDecision).toHaveBeenCalledTimes(1);
    expect((screen.getByRole('combobox') as HTMLSelectElement).value).toBe('');
    expect((screen.getByRole('textbox') as HTMLInputElement).value).toBe('');
    expect(screen.getAllByRole('radio').every((r) => !(r as HTMLInputElement).checked)).toBe(true);
  });

  it('⛔ an approve carries ⛔ no must_act even after a choice was made', () => {
    const { onDecision } = setup();
    fireEvent.click(screen.getByRole('radio', { name: 'The family must act' }));
    fireEvent.click(screen.getByRole('button', { name: 'Approve' }));
    expect(onDecision.mock.calls[0]![0]).not.toHaveProperty('must_act');
  });

  it('⛔ hides the return action on an ESCALATED-state claim — the server always refuses it there', () => {
    // ⭐ 2026-09-23b: the button was offered on every `escalated` card and on routed cards, each a
    // guaranteed 409 (`ClaimNotReturnableError` / the routing exclusion).
    setup({ current_state: 'verifier_review' });
    expect(screen.queryByTestId('return-to-district-admin')).toBeNull();
  });

  it('⛔ hides the return action on a claim routed to R9', () => {
    setup({ routed_to_r9: true });
    expect(screen.queryByTestId('return-to-district-admin')).toBeNull();
  });

  it('⭐ offers the return in each state the server accepts it from', () => {
    for (const state of ['verifier_approved', 'reversed', 'state_trustee_freeze'] as const) {
      const { unmount } = renderCard({ current_state: state });
      expect(screen.getByTestId('return-to-district-admin')).toBeTruthy();
      unmount();
    }
  });

  it('⛔ hides the return action on a claim ALREADY under correction (one open return at a time)', () => {
    setup({ under_correction: true });
    expect(screen.queryByTestId('return-to-district-admin')).toBeNull();
  });

  it('⭐ badges a sent-back claim as "sent back for correction" — ⛔ never as denied or rejected, ⛔ nor "returned" (either half of AC5 sets it)', () => {
    setup({ under_correction: true });
    const badge = screen.getByTestId('under-correction-badge').textContent?.toLowerCase() ?? '';
    expect(badge).toContain('sent back for correction');
    expect(badge).not.toContain('returned');
    expect(badge).not.toContain('denied');
    expect(badge).not.toContain('rejected');
    expect(badge).not.toContain('failed');
  });
});

describe('<PendingCaseCard> — AC8, the name-difference highlight', () => {
  it('renders the reason as a LABEL, ⛔ not the raw code — and the two voting surfaces now agree', () => {
    // ⚠ This printed `married_name` at a Pariwar Admin while the District Admin's own panel showed
    // "A married name" for the same fact — two surfaces disagreeing about one ruling's vocabulary.
    // ⛔ The old assertion (`toContain('married_name')`) PINNED the defect; it is replaced, not
    // merely deleted, so the fix is what is now covered.
    setup({ name_difference_reasons: ['married_name'] });
    const badge = screen.getByTestId('name-difference-badge').textContent ?? '';
    // ⭐ The SHARED headline (code review 2026-09-23) — the card used to hand-copy it in lowercase.
    expect(badge).toContain('Approved with a name difference');
    expect(badge).toContain('A married name');
    expect(badge).not.toContain('married_name');
  });

  it('falls back to the CODE for a reason it does not recognise — ⛔ never the literal "undefined"', () => {
    setup({ name_difference_reasons: ['a_future_reason' as 'initial'] });
    const badge = screen.getByTestId('name-difference-badge').textContent ?? '';
    expect(badge).toContain('a_future_reason');
    expect(badge).not.toContain('undefined');
  });

  it('shows NO highlight when the check recorded no difference', () => {
    setup({ name_difference_reasons: [] });
    expect(screen.queryByTestId('name-difference-badge')).toBeNull();
  });

  it('⭐ Story 6.19c (`-273` §7) — a Super Admin approval made WITHOUT a current passing name check carries its highlight; ⛔ none otherwise', () => {
    setup({ approval_name_highlight: 'approved_despite_name_mismatch' });
    expect(screen.getByTestId('approval-name-highlight')).toHaveTextContent('Approved despite a name mismatch');
  });

  it('⛔ no approval highlight when the server sends none', () => {
    setup({});
    expect(screen.queryByTestId('approval-name-highlight')).toBeNull();
  });

  it('⛔⛔ the card renders NO comparison of its own — the flag is the ONLY difference signal', () => {
    setup({ name_difference_reasons: ['initial'] });
    const text = document.body.textContent?.toLowerCase() ?? '';
    for (const forbidden of ['similar', 'score', 'likely match', 'differs from', 'does not look like']) {
      expect(text, `the card rendered a comparison hint: ${forbidden}`).not.toContain(forbidden);
    }
  });
});

// ── D3 — the Pariwar Admin sees both names, ON DEMAND (code review 2026-09-20) ────────────────
//
// ⭐ The card carries `<NomineeNameCheckDisclosure>` so the surface that owns the FINAL approval and
// the Return decision does ⛔ not decide blind — and ⛔ no test had ever pressed its button.
describe('<PendingCaseCard> — D3, the names disclosure', () => {
  const NAMES = {
    claim_case_id: CASE.claim_case_id,
    claim_state: 'verifier_approved',
    deceased_member_id: CASE.deceased_member_id,
    accounts: [
      { account_rank: 1, account_updated_at: '2026-09-20T10:00:00.000Z', holder_name: { state: 'readable', value: 'Rani Devi' }, name_difference_note: { state: 'readable', value: 'married since' } },
      { account_rank: 2, account_updated_at: '2026-09-20T10:00:01.000Z', holder_name: { state: 'readable', value: 'R. Devi' }, name_difference_note: null },
    ],
    accounts_complete: true,
    declared_nominees: [{ rank: 1, split_pct: 100, relationship: 'spouse', nominee_name: { state: 'readable', value: 'Rani Kumari' } }],
    nominee_declaration_token: 'tok-1',
    nominee_declared_at: '2026-01-01T00:00:00.000Z',
    claim_filed_at: '2026-09-01T00:00:00.000Z',
    current_check: null,
    latest_check_is_stale: false,
    only_person_to_pay: null,
    must_say_no_account_of_found_person: false,
    correction_return: null,
  };

  it('⛔⛔ fetches NOTHING until pressed; then shows both names and the filer note, with ⛔ no verdict control', async () => {
    getNomineeNameCheck.mockReset();
    getNomineeNameCheck.mockResolvedValue(NAMES);
    setup();
    expect(getNomineeNameCheck).not.toHaveBeenCalled();

    fireEvent.click(screen.getByTestId(`pending-case-name-check-${CASE.claim_case_id}`));
    expect(await screen.findByTestId('name-check-account-1')).toHaveTextContent('Rani Devi');
    expect(screen.getByTestId('name-check-nominee-1')).toHaveTextContent('Rani Kumari');
    expect(screen.getByTestId('name-check-note-1')).toHaveTextContent('married since');
    expect(getNomineeNameCheck).toHaveBeenCalledWith(PARIWAR, CASE.claim_case_id);
    // ⛔ `-226` cl.3 — recording the verdict is the District Admin's alone.
    expect(screen.queryByTestId('name-check-form')).toBeNull();
  });

  it('⛔ CLOSING forgets the names — a reopen shows ⛔ no cached name before the new audited read returns (2026-09-23b)', async () => {
    getNomineeNameCheck.mockReset();
    getNomineeNameCheck.mockResolvedValueOnce(NAMES);
    // The second (reopen) read never resolves — so anything shown meanwhile came from the cache.
    getNomineeNameCheck.mockImplementationOnce(() => new Promise(() => {}));
    setup();
    const toggle = screen.getByTestId(`pending-case-name-check-${CASE.claim_case_id}`);

    fireEvent.click(toggle);
    expect(await screen.findByTestId('name-check-account-1')).toHaveTextContent('Rani Devi');
    fireEvent.click(toggle); // close
    fireEvent.click(toggle); // reopen

    expect(await screen.findByTestId('name-check-loading')).toBeInTheDocument();
    expect(screen.queryByText('Rani Devi')).toBeNull();
    expect(screen.queryByText('Rani Kumari')).toBeNull();
    // ⭐ NON-VACUITY: the reopen really asked again — it is a fresh, audited look.
    expect(getNomineeNameCheck).toHaveBeenCalledTimes(2);
  });

  it('⛔ opening the disclosure makes ONE "Nominee name check" landmark — ⛔ not a wrapper and a panel with the same label (2026-09-23b/c)', async () => {
    getNomineeNameCheck.mockReset();
    getNomineeNameCheck.mockResolvedValue(NAMES);
    setup();
    fireEvent.click(screen.getByTestId(`pending-case-name-check-${CASE.claim_case_id}`));
    await screen.findByTestId('name-check-account-1');
    expect(document.querySelectorAll('[aria-label="Nominee name check"]')).toHaveLength(1);
  });
});

describe('<PendingCaseCard> — Story 6.39c (DL6), the lapse reason', () => {
  const codes = () => Array.from(document.querySelectorAll('select option')).map((o) => (o as HTMLOptionElement).value);
  it('is offered for the final vote, in words; ⛔ on an escalation (S15 says the way round)', () => {
    setup();
    expect(codes()).toContain('lapsed_before_death');
    expect(document.querySelector('option[value="lapsed_before_death"]')!.textContent).toBe('Membership lapsed before the death');
    cleanup();
    setup({ current_state: 'verifier_review' }, 'escalated');
    expect(codes()).not.toContain('lapsed_before_death');
    expect(codes()).toContain('other');
  });
});

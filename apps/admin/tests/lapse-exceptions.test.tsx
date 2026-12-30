// Story 6.39c (AC10; Task 5.3) — the trustees' page about lapsed memberships: the 403 words, both lists and their paging, a case opened with every fact in words, the
// form offering ONLY what the server allows, each missing answer named, the step-up round trip re-sending the SAME body, an edit dropping the held act, the number
// behind its own context, refusals as sentences, and focus given back.

import { LAPSE_EXCEPTION_CONTACT_STEP_UP_CONTEXT, LAPSE_EXCEPTION_STEP_UP_CONTEXT, LapseExceptionRequest, type LapseExceptionCaseResponse } from '@twt/contracts';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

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
const CLAIM = 'c1000000-0000-4000-8000-000000000001';
const CLAIM_2 = 'c2000000-0000-4000-8000-000000000002';
const CHECK = 'e1000000-0000-4000-8000-000000000001';
const DECISION = 'd1000000-0000-4000-8000-000000000001';
const AT = '2026-12-20T05:30:00.000Z';

const getLapseCases = vi.fn();
const getLapseCase = vi.fn();
const getLapseClaimantNumber = vi.fn();
const decideLapseException = vi.fn();
const postRenewalReference = vi.fn();
const requestStepUp = vi.fn();
const verifyStepUp = vi.fn();
vi.mock('../src/api/client.js', async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  getSession: async () => ({ userId: '0a000000-0000-4000-8000-00000000000a', nationalGrants: [] }),
  getActiveDisasterWindows: async () => ({ items: [], limit: 500, truncated: false }),
  getLapseCases: (p: string, l: string, c: string | null) => getLapseCases(p, l, c),
  getLapseCase: (p: string, c: string) => getLapseCase(p, c),
  getLapseClaimantNumber: (p: string, c: string) => getLapseClaimantNumber(p, c),
  decideLapseException: (p: string, c: string, b: unknown) => decideLapseException(p, c, b),
  postRenewalReference: (p: string, c: string, b: unknown) => postRenewalReference(p, c, b),
  requestStepUp: (c: string) => requestStepUp(c),
  verifyStepUp: (o: string) => verifyStepUp(o),
}));

const { ApiError } = await import('../src/api/client.js');
const { LapseExceptionsPage, lapseExceptionErrorWords, lapseExceptionsEn: t } = await import('../src/modules/lapse-exceptions/index.js');
const { RootLayout } = await import('../src/routes/RootLayout.js');

const caseOf = (over: Partial<LapseExceptionCaseResponse> = {}): LapseExceptionCaseResponse => ({
  claim_case_id: CLAIM,
  way: 'appeal',
  viewer_had_a_part: false,
  appeal_flow_live: true,
  outcomes: ['allowed', 'refused', 'check_again'],
  membership_check_id: CHECK,
  lapse_outcome: 'lapsed_within_90_days',
  deceased_name: { state: 'readable', value: 'Ram Kumar' },
  date_of_death: '2026-06-15',
  lapsed_on: '2026-05-16',
  days_from_lapse_to_death: 30,
  renewal_bank_date: null,
  renewal_entered_on: null,
  can_enter_renewal_reference: false,
  claimant_name: { state: 'readable', value: 'Sita Devi' },
  claimant_number: 'available',
  counted_decision: null,
  decisions: [],
  refusal: null,
  inspector_visit: null,
  ...over,
});
const waitingRow = (id: string) => ({ claim_case_id: id, way: 'appeal', lapse_outcome: 'lapsed_within_90_days', waiting_since: AT, family_sent_at: null });
const decidedRow = { exception_id: DECISION, claim_case_id: CLAIM_2, decision: 'refused', decided_by_display: 'Tarun Trustee', decided_at: AT };
const stepUpRequired = () => new ApiError(403, 'auth.step_up_required', 'x');

beforeEach(() => {
  cleanup();
  params = { pariwarId: PARIWAR };
  for (const f of [getLapseCases, getLapseCase, getLapseClaimantNumber, decideLapseException, postRenewalReference, requestStepUp, verifyStepUp]) f.mockReset();
  getLapseCases.mockImplementation(async (_p: string, list: string) =>
    list === 'waiting' ? { waiting: [waitingRow(CLAIM)], decided: null, next_cursor: null } : { waiting: null, decided: [decidedRow], next_cursor: null },
  );
  getLapseCase.mockResolvedValue(caseOf());
  requestStepUp.mockResolvedValue({});
  verifyStepUp.mockResolvedValue({});
});

const show = (ui: ReactNode = <LapseExceptionsPage pariwarId={PARIWAR} />) =>
  render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } })}>{ui}</QueryClientProvider>);
async function openCase(): Promise<void> {
  show();
  fireEvent.click(await screen.findByTestId(`lapse-waiting-open-${CLAIM}`));
  await screen.findByTestId('lapse-case-member');
}
const click = (id: string) => fireEvent.click(screen.getByTestId(id));
const type = (id: string, value: string) => fireEvent.change(screen.getByTestId(id), { target: { value } });
function fillAllowed(): void {
  click('lapse-decision-choice-allowed');
  click('lapse-reason-hospital_stay');
  type('lapse-reasons', ' In hospital from May. ');
  type('lapse-proof', 'Discharge papers.');
  click('lapse-contact-asked');
  click('lapse-not-involved');
}
async function passStepUp(): Promise<void> {
  fireEvent.click(within(await screen.findByTestId('lapse-step-up')).getByRole('button', { name: /send/i }));
  fireEvent.change(await screen.findByTestId('lapse-step-up-code'), { target: { value: '123456' } });
  click('lapse-step-up-verify');
}

describe('the page (AC10)', () => {
  it('the navigation links to it inside a Pariwar; a 403 says who can open it', async () => {
    show(<RootLayout />);
    expect((await screen.findByTestId('nav-lapse-exceptions')).getAttribute('href')).toBe(`/p/${PARIWAR}/lapse-exceptions`);
    cleanup();
    getLapseCases.mockRejectedValue(new ApiError(403, 'authz.forbidden', 'x'));
    show();
    expect((await screen.findByTestId('lapse-exceptions-no-access')).textContent).toBe(t.noAccess);
  });

  it('both lists: who waits, who decided and when — opening nothing reads no case; "Show more" asks for the next page', async () => {
    getLapseCases.mockImplementation(async (_p: string, list: string, cursor: string | null) =>
      list === 'decided'
        ? { waiting: null, decided: [decidedRow], next_cursor: null }
        : cursor === null
          ? { waiting: [waitingRow(CLAIM)], decided: null, next_cursor: 'next' }
          : { waiting: [waitingRow(CLAIM_2)], decided: null, next_cursor: null },
    );
    show();
    expect(await screen.findByTestId(`lapse-waiting-open-${CLAIM}`)).toBeInTheDocument();
    expect(within(screen.getByTestId('lapse-decided')).getByText(t.decision.refused)).toBeInTheDocument();
    expect(within(screen.getByTestId('lapse-decided')).getByText(/Tarun Trustee, 20 Dec 2026/)).toBeInTheDocument();
    click('lapse-waiting-more');
    expect(await screen.findByTestId(`lapse-waiting-open-${CLAIM_2}`)).toBeInTheDocument();
    expect(getLapseCases).toHaveBeenLastCalledWith(PARIWAR, 'waiting', 'next');
    expect(screen.queryByTestId('lapse-waiting-more')).toBeNull();
    expect(getLapseCase).not.toHaveBeenCalled();
  });

  it('Close gives focus back to the button that opened the case', async () => {
    await openCase();
    click('lapse-case-close');
    await waitFor(() => expect(document.activeElement).toBe(screen.getByTestId(`lapse-waiting-open-${CLAIM}`)));
  });
});

describe('one case', () => {
  it('the facts in words, and only the outcomes the server allows', async () => {
    getLapseCase.mockResolvedValue(caseOf({ lapse_outcome: 'lapsed_over_90_days', days_from_lapse_to_death: 91, outcomes: ['refused', 'check_again'] }));
    await openCase();
    expect(screen.getByTestId('lapse-case-member').textContent).toBe('Ram Kumar');
    expect(screen.getByTestId('lapse-case-date-of-death').textContent).toBe('2026-06-15');
    expect(screen.getByTestId('lapse-case-lapsed-on').textContent).toBe('2026-05-16');
    expect(screen.getByTestId('lapse-case-days').textContent).toBe('91');
    expect(screen.getByTestId('lapse-case-claimant').textContent).toBe('Sita Devi');
    expect(screen.getByTestId('lapse-case-outcome').textContent).toBe(t.waiting.outcome.lapsed_over_90_days);
    expect(screen.queryByTestId('lapse-decision-choice-allowed')).toBeNull();
    expect(screen.getByTestId('lapse-decision-choice-refused')).toBeInTheDocument();
  });

  it('⛔ a form and ⛔ a number for a trustee who had a part, or while appeals wait for legal review — each says why', async () => {
    getLapseCase.mockResolvedValue(caseOf({ viewer_had_a_part: true, outcomes: [] }));
    await openCase();
    expect(screen.getByTestId('lapse-case-had-a-part').textContent).toBe(t.case.hadAPart);
    expect(screen.queryByTestId('lapse-form')).toBeNull();
    expect(screen.queryByTestId('lapse-case-number')).toBeNull();
    cleanup();
    getLapseCase.mockResolvedValue(caseOf({ appeal_flow_live: false, outcomes: [] }));
    await openCase();
    expect(screen.getByTestId('lapse-case-not-live').textContent).toBe(t.case.appealNotLive);
    expect(screen.queryByTestId('lapse-form')).toBeNull();
  });

  it('an earlier decision is read in full; an erased one and an unreadable one say so, ⛔ a blank', async () => {
    getLapseCase.mockResolvedValue(
      caseOf({
        way: null,
        outcomes: [],
        decisions: [
          { exception_id: DECISION, decision: 'allowed', reason_code: 'erased', reasons: { state: 'anonymized' }, proof: { state: 'unreadable' }, family_contact: 'asked', decided_by_display: 'Tarun Trustee', decided_at: AT },
        ],
      }),
    );
    await openCase();
    const d = screen.getByTestId(`lapse-decision-${DECISION}`);
    expect(d).toHaveTextContent(t.decision.allowed);
    expect(d).toHaveTextContent(t.case.erased);
    expect(d).toHaveTextContent(t.case.unreadable);
    expect(d).toHaveTextContent(t.form.contact.asked);
  });

  it('no number: the page says why and what to do instead', async () => {
    for (const why of ['no_record', 'agreement_not_live', 'nominee_not_cleared', 'nominee_withheld'] as const) {
      getLapseCase.mockResolvedValue(caseOf({ claimant_number: why }));
      await openCase();
      expect(screen.getByTestId('lapse-case-number-none').textContent, why).toBe(t.number.none[why]);
      expect(t.number.none[why].length, why).toBeGreaterThan(20);
      expect(screen.queryByTestId('lapse-case-number-show')).toBeNull();
      // All four end with what to do instead (the approved words), and the server would refuse "could not reach".
      expect(t.number.none[why], why).toMatch(/Ask them another way: in person, by letter or through the helpline\.$/);
      click('lapse-decision-choice-refused');
      expect(screen.getByTestId('lapse-contact-asked')).toBeInTheDocument();
      expect(screen.queryByTestId('lapse-contact-could_not_reach')).toBeNull();
      cleanup();
    }
  });
});

describe('the decision (AC6)', () => {
  it('each missing answer is named and nothing is sent', async () => {
    await openCase();
    const p = t.form.problems;
    const expectProblem = (words: string) => {
      click('lapse-submit');
      expect(screen.getByTestId('lapse-form-problem').textContent).toBe(words);
    };
    expectProblem(p.outcome);
    click('lapse-decision-choice-allowed');
    expectProblem(p.reasonCode);
    click('lapse-reason-payment_failed');
    type('lapse-reasons', '   ');
    expectProblem(p.reasons);
    type('lapse-reasons', 'why');
    expectProblem(p.proof);
    type('lapse-proof', 'papers');
    expectProblem(p.contact);
    click('lapse-contact-could_not_reach');
    expectProblem(p.contactAllowed);
    click('lapse-contact-asked');
    expectProblem(p.notInvolved);
    expect(decideLapseException).not.toHaveBeenCalled();
  });

  it('⭐ a 403 step-up holds the act; the code is asked under ITS context; the SAME body is re-sent; the page says what happened', async () => {
    decideLapseException.mockRejectedValueOnce(stepUpRequired()).mockResolvedValueOnce({ decision: 'allowed', replayed: false });
    await openCase();
    fillAllowed();
    click('lapse-submit');
    await passStepUp();
    await waitFor(() => expect(decideLapseException).toHaveBeenCalledTimes(2));
    expect(requestStepUp).toHaveBeenCalledWith(LAPSE_EXCEPTION_STEP_UP_CONTEXT);
    const [first, second] = decideLapseException.mock.calls.map((c) => c[2] as unknown);
    expect(second).toEqual(first);
    expect(LapseExceptionRequest.parse(first)).toMatchObject({
      membership_check_id: CHECK, decision: 'allowed', reason_code: 'hospital_stay', reasons: 'In hospital from May.', proof: 'Discharge papers.', family_contact: 'asked', not_involved_confirmed: true,
    });
    await waitFor(() => expect(screen.getByTestId('lapse-exceptions-notice').textContent).toBe(t.notice.allowed));
    // The case and both lists are read again.
    await waitFor(() => expect(getLapseCase).toHaveBeenCalledTimes(2));
  });

  it('⭐ an edit drops the held act: its code panel goes and the old body is never sent', async () => {
    decideLapseException.mockRejectedValue(stepUpRequired());
    await openCase();
    fillAllowed();
    click('lapse-submit');
    expect(await screen.findByTestId('lapse-step-up')).toBeInTheDocument();
    expect(screen.getByTestId('lapse-submit')).toBeDisabled();
    type('lapse-reasons', 'Another reason');
    expect(screen.queryByTestId('lapse-step-up')).toBeNull();
    expect(decideLapseException).toHaveBeenCalledTimes(1);
  });

  it('a refusal and a send-back carry ⛔ a reason code and ⛔ a proof typed before the choice changed; a send-back asks nothing about the family', async () => {
    decideLapseException.mockResolvedValue({ decision: 'refused', replayed: false });
    await openCase();
    fillAllowed();
    click('lapse-decision-choice-refused');
    expect(screen.queryByTestId('lapse-proof')).toBeNull();
    click('lapse-submit');
    await waitFor(() => expect(decideLapseException).toHaveBeenCalledTimes(1));
    expect(Object.keys(decideLapseException.mock.calls[0]![2] as object).sort()).toEqual(['decision', 'exception_id', 'family_contact', 'membership_check_id', 'not_involved_confirmed', 'reasons']);
    await waitFor(() => expect(screen.getByTestId('lapse-submit')).not.toBeDisabled());
    click('lapse-decision-choice-check_again');
    expect(screen.queryByTestId('lapse-contact-asked')).toBeNull();
    click('lapse-submit');
    await waitFor(() => expect(decideLapseException).toHaveBeenCalledTimes(2));
    expect(decideLapseException.mock.calls[1]![2]).not.toHaveProperty('family_contact');
  });

  it('each refusal reads as a sentence, ⛔ a code; a stale one reloads the case, the trustee’s own does ⛔ not', async () => {
    // What the API can answer a trustee with — listed here, so a sentence missing from the table fails. (`missing_display` is answered as `admin.display_name_missing`.)
    const codes = [
      ...['not_found', 'invalid_decision', 'not_trustee', 'had_a_part', 'not_waiting', 'check_changed', 'over_90_days', 'refused_before', 'allowed_before', 'family_not_asked', 'id_conflict', 'concurrent', 'no_number', 'number_unavailable'].map((r) => `lapse_exception.${r}`),
      'appeal.pending_legal_review',
      'admin.display_name_missing',
    ];
    for (const code of codes) {
      expect(t.errors[code], code).toBeDefined();
      const words = lapseExceptionErrorWords(new ApiError(409, code, 'server'));
      expect(words, code).toBe(t.errors[code]);
      expect(words, code).not.toMatch(/lapse_exception|appeal\.|admin\./);
    }
    expect(lapseExceptionErrorWords(new ApiError(500, 'internal', 'server'))).toBe(t.genericError);
    decideLapseException.mockRejectedValueOnce(new ApiError(409, 'lapse_exception.family_not_asked', 'x')).mockRejectedValueOnce(new ApiError(409, 'lapse_exception.check_changed', 'x'));
    await openCase();
    fillAllowed();
    click('lapse-submit');
    expect((await screen.findByTestId('lapse-act-error')).textContent).toBe(t.errors['lapse_exception.family_not_asked']);
    expect(getLapseCase).toHaveBeenCalledTimes(1);
    click('lapse-submit');
    await waitFor(() => expect(screen.getByTestId('lapse-act-error').textContent).toBe(t.errors['lapse_exception.check_changed']));
    await waitFor(() => expect(getLapseCase).toHaveBeenCalledTimes(2));
  });
});

describe('the claimant’s number (DL10a)', () => {
  it('⭐ behind its OWN step-up context; then shown; a decision held meanwhile is impossible', async () => {
    getLapseClaimantNumber.mockRejectedValueOnce(stepUpRequired()).mockResolvedValueOnce({ number: '+919876501111' });
    await openCase();
    click('lapse-case-number-show');
    await screen.findByTestId('lapse-step-up');
    expect(screen.getByTestId('lapse-submit')).toBeDisabled();
    await passStepUp();
    expect(await screen.findByTestId('lapse-case-number-value')).toHaveTextContent('+919876501111');
    expect(requestStepUp).toHaveBeenCalledWith(LAPSE_EXCEPTION_CONTACT_STEP_UP_CONTEXT);
    expect(getLapseCase).toHaveBeenCalledTimes(1);
  });
});

describe('a reload, a closed claim and focus (code review)', () => {
  const refusedWith = (code: string, status = 409) => new ApiError(status, code, 'x');

  it.each([
    ['lapse_exception.check_changed', caseOf({ membership_check_id: 'e2000000-0000-4000-8000-000000000002' })],
    ['lapse_exception.not_waiting', caseOf({ way: null, outcomes: [] })],
  ] as const)('⭐ %s: the sentence stays when the reload brings a DIFFERENT case', async (code, next) => {
    getLapseCase.mockResolvedValueOnce(caseOf()).mockResolvedValue(next);
    decideLapseException.mockRejectedValue(refusedWith(code));
    await openCase();
    fillAllowed();
    click('lapse-submit');
    await waitFor(() => expect(getLapseCase).toHaveBeenCalledTimes(2));
    await waitFor(() => (next.outcomes.length === 0 ? expect(screen.queryByTestId('lapse-form')).toBeNull() : expect((screen.getByTestId('lapse-reasons') as HTMLTextAreaElement).value).toBe('')));
    expect(screen.getByTestId('lapse-act-error').textContent).toBe(t.errors[code]);
  });

  it('a "could not reach" choice whose radio goes with a reload is dropped, ⛔ sent', async () => {
    getLapseCase.mockResolvedValueOnce(caseOf()).mockResolvedValue(caseOf({ claimant_number: 'agreement_not_live' }));
    decideLapseException.mockRejectedValue(refusedWith('lapse_exception.concurrent'));
    await openCase();
    click('lapse-decision-choice-refused');
    type('lapse-reasons', 'why');
    click('lapse-contact-could_not_reach');
    click('lapse-not-involved');
    click('lapse-submit');
    await waitFor(() => expect(screen.queryByTestId('lapse-contact-could_not_reach')).toBeNull());
    click('lapse-submit');
    expect(screen.getByTestId('lapse-form-problem').textContent).toBe(t.form.problems.contact);
    expect(decideLapseException).toHaveBeenCalledTimes(1);
  });

  it('a case that 404s on reload is gone from the screen, ⛔ kept as "may be old"', async () => {
    getLapseCase.mockResolvedValueOnce(caseOf()).mockRejectedValue(refusedWith('lapse_exception.not_found', 404));
    decideLapseException.mockRejectedValue(refusedWith('lapse_exception.not_waiting'));
    await openCase();
    fillAllowed();
    screen.getByTestId('lapse-reasons').focus(); // the panel focused its heading on open: move off it, or the check below cannot fail
    click('lapse-submit');
    expect((await screen.findByTestId('lapse-case-load-error')).textContent).toBe(t.errors['lapse_exception.not_found']);
    expect(screen.queryByTestId('lapse-case-member')).toBeNull();
    expect(screen.queryByTestId('lapse-case-refresh-error')).toBeNull();
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole('heading', { level: 2, name: new RegExp(t.case.heading) })));
  });

  it('a decision that CLOSED the claim says so, ⛔ that it goes on to approval', async () => {
    decideLapseException.mockResolvedValue({ decision: 'allowed', replayed: false, claim_state: 'closed' });
    await openCase();
    fillAllowed();
    click('lapse-submit');
    await waitFor(() => expect(screen.getByTestId('lapse-exceptions-notice').textContent).toBe(t.notice.closed));
  });

  it('a list that cannot be reloaded says so, with a way to try again', async () => {
    decideLapseException.mockResolvedValue({ decision: 'allowed', replayed: false, claim_state: 'reversed' });
    await openCase();
    getLapseCases.mockRejectedValue(new ApiError(500, 'internal', 'x'));
    fillAllowed();
    click('lapse-submit');
    expect(await screen.findByTestId('lapse-waiting-refresh-error')).toHaveTextContent(t.listRefreshFailed);
    getLapseCases.mockResolvedValue({ waiting: [], decided: [], next_cursor: null });
    fireEvent.click(within(screen.getByTestId('lapse-waiting-refresh-error')).getByRole('button', { name: t.listRetry }));
    await waitFor(() => expect(screen.queryByTestId('lapse-waiting-refresh-error')).toBeNull());
  });

  it('after a decision, Close leaves focus on the heading, ⛔ the page body', async () => {
    decideLapseException.mockResolvedValue({ decision: 'allowed', replayed: false, claim_state: 'reversed' });
    await openCase();
    fillAllowed();
    click('lapse-submit');
    await waitFor(() => expect(screen.getByTestId('lapse-exceptions-notice').textContent).toBe(t.notice.allowed));
    screen.getByTestId('lapse-case-close').focus();
    click('lapse-case-close');
    await waitFor(() => expect(screen.queryByTestId('lapse-case')).toBeNull());
    expect(document.activeElement).toBe(screen.getByRole('heading', { level: 1 }));
  });

  it('the revealed number takes focus, so it is read out', async () => {
    getLapseClaimantNumber.mockResolvedValue({ number: '+919876501111' });
    await openCase();
    click('lapse-case-number-show');
    const shown = await screen.findByTestId('lapse-case-number-value');
    await waitFor(() => expect(document.activeElement).toBe(shown));
  });

  it('Cancel on the step-up drops the held decision: nothing more is sent, and the form can be sent again', async () => {
    decideLapseException.mockRejectedValue(stepUpRequired());
    await openCase();
    fillAllowed();
    click('lapse-submit');
    const panel = await screen.findByTestId('lapse-step-up');
    fireEvent.click(within(panel).getByRole('button', { name: /cancel/i }));
    expect(screen.queryByTestId('lapse-step-up')).toBeNull();
    expect(screen.getByTestId('lapse-submit')).not.toBeDisabled();
    expect(decideLapseException).toHaveBeenCalledTimes(1);
  });
});

// Story 6.39d (AC3, AC5; T5b, T7, T8a, T9, T9a — `2026-12-29-718` item 4).
describe('Story 6.39d — a yearly fee entered after the lapse', () => {
  const T9 =
    "A yearly fee was entered on 2026-06-20, after the lapse. If the family says it was paid before the death, send the membership check back. The finance officer can then look for it on the Trust's bank statement.";
  const T9A =
    "A yearly fee was entered on 2026-06-20, after the lapse. If the family says it was paid before the death, ask the finance officer to look for it on the Trust's bank statement before you decide.";
  const T5B =
    "The Trust's bank statement shows the yearly fee arrived on 2025-01-04 (recorded by Meera). The year it paid for, and the three months after it, ended before the death. The 90 days for an exception are counted from 2026-05-16.";
  const record = (bank_credit_date: string) => ({ record_id: CHECK, bank_credit_date, reason_code: 'other' as const, recorded_by_display: 'Meera', recorded_at: AT });
  const line = () => screen.queryByTestId('lapse-case-fee-entered')?.textContent ?? null;
  const bank = () => screen.queryByTestId('lapse-case-bank-date')?.textContent ?? null;
  const showCase = async (over: Partial<LapseExceptionCaseResponse>) => {
    cleanup();
    getLapseCase.mockResolvedValue(caseOf(over));
    await openCase();
  };

  it('T9 while the appeal waits, T9a once it is spent, also beside an earlier bank date (`-720`); ⛔ with nothing waiting to be looked at, or for a viewer who is not offered the act', async () => {
    const entered = { renewal_entered_on: '2026-06-20' };
    await showCase(entered);
    expect(line()).toBe(T9);
    await showCase({ ...entered, way: 'after_appeal', outcomes: ['allowed', 'refused'] });
    expect(line()).toBe(T9A);
    // `-720` — the server sends the day only while no recorded bank date has looked at that fee, so the page does not hide it behind an older record.
    await showCase({ ...entered, renewal_bank_date: record('2025-01-04') });
    expect(line()).toBe(T9);
    for (const over of [
      {},
      { renewal_bank_date: record('2025-01-04') }, // looked at: the server sends no day
      { ...entered, outcomes: [], viewer_had_a_part: true }, // ⛔ told to send back what they may not
      { ...entered, outcomes: [], appeal_flow_live: false },
      { ...entered, way: null, outcomes: [] },
    ] as const) {
      await showCase(over as Partial<LapseExceptionCaseResponse>);
      expect(line(), JSON.stringify(over)).toBeNull();
    }
  });

  it("T5b beside the check's own day; ⛔ for money that came on the day of death or later, ⛔ without a record", async () => {
    await showCase({ renewal_bank_date: record('2025-01-04'), renewal_entered_on: '2026-06-20' });
    expect(bank()).toBe(T5B);
    await showCase({ renewal_bank_date: record('2026-06-15'), renewal_entered_on: '2026-06-20' });
    expect(bank()).toBeNull();
    await showCase({});
    expect(bank()).toBeNull();
  });

  it('⭐ the form only where the server says so; saving says T8a, reads the case again, and keeps a decision half written', async () => {
    await showCase({});
    expect(screen.queryByTestId('renewal-reference')).toBeNull();
    await showCase({ can_enter_renewal_reference: true });
    type('lapse-reasons', 'Half a sentence');
    getLapseCase.mockResolvedValue(caseOf({ can_enter_renewal_reference: true, renewal_entered_on: '2026-06-20' }));
    postRenewalReference.mockResolvedValue({ claim_case_id: CLAIM, entered_on: '2026-06-20', new_entry: true, next: 'send_back' });
    type('renewal-reference-input', '123456789012');
    click('renewal-reference-submit');
    expect((await screen.findByTestId('renewal-reference-saved')).textContent).toBe(
      "Saved. Now send the membership check back, so that the finance officer can look for it on the Trust's bank statement.",
    );
    expect(postRenewalReference).toHaveBeenCalledWith(PARIWAR, CLAIM, { request_id: expect.any(String) as unknown, payment_reference: '123456789012', expected_live_check_id: CHECK });
    await waitFor(() => expect(line()).toBe(T9));
    expect(screen.getByTestId('lapse-reasons')).toHaveValue('Half a sentence');
  });
});

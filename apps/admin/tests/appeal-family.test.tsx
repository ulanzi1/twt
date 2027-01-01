// Story 6.43 (AC3, AC4, AC6, AC8 to AC11, AC16, AC17; Task 5) — what a family sent, on the four pages of the people who decide, and on the helpline's page: through the
// RENDERED pages, with only the client mocked. The approved sentences are typed here a second time on purpose (S-numbers: the story's table).
// ⛔ Proven here: who may read. The server decides that (`appeal-family.spec.ts`, `appeal-family-routes.spec.ts`); these pages draw its answer.

import {
  AdminAppealCaseResponse,
  AppealFamilyResponse,
  AppealPaperDarkenRequest,
  AppealPaperReceiversResponse,
  AppealStage3DecideRequest,
  HelplineAppealWordsRequest,
  LapseExceptionCaseResponse,
  LapseExceptionRequest,
  type AppealFamilyPaper,
  type HelplineAppealClaimsResponse,
} from '@twt/contracts';
import { t as i18n } from '@twt/i18n';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { useState, type ReactElement, type ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const PARIWAR = '44444444-4444-4444-8444-444444444444';
const CLAIM = 'c1000000-0000-4000-8000-000000000001';
const CLAIM_2 = 'c2000000-0000-4000-8000-000000000002';
const [P1, P2, S1, S2] = ['b1000000-0000-4000-8000-000000000001', 'b2000000-0000-4000-8000-000000000002', 'd1000000-0000-4000-8000-000000000001', 'd2000000-0000-4000-8000-000000000002'] as const;
const MEMBER = 'a1000000-0000-4000-8000-000000000001';
const AT = '2026-12-20T05:30:00.000Z';
const LATER = '2026-12-21T05:30:00.000Z';

const client = {
  getAppealCases: vi.fn(), getAppealCase: vi.fn(), decideAppealStage3: vi.fn(), getAppealReviewers: vi.fn(),
  getAppealFamily: vi.fn(), getAppealFamilyPaper: vi.fn(), getAppealFamilyPaperPage: vi.fn(), darkenAppealFamilyPaper: vi.fn(), getAppealPaperReceivers: vi.fn(), takeInAppealPaper: vi.fn(),
  sendAppealWordsCode: vi.fn(), saveHelplineAppealWords: vi.fn(), getHelplineAppealClaims: vi.fn(), initiateAppealOnBehalf: vi.fn(),
  getLapseCases: vi.fn(), getLapseCase: vi.fn(), decideLapseException: vi.fn(), getR9Panel: vi.fn(), getSession: vi.fn(),
  requestStepUp: vi.fn(), verifyStepUp: vi.fn(),
};
vi.mock('../src/api/client.js', async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  ...Object.fromEntries(Object.keys(client).map((k) => [k, (...a: unknown[]) => client[k as keyof typeof client](...a)])),
}));

const { ApiError } = await import('../src/api/client.js');
const { isNotAnAuditedOnDemandRead } = await import('../src/api/hooks.js');
const { AppealPage } = await import('../src/modules/claim-appeal/index.js');
const { LapseExceptionsPage } = await import('../src/modules/lapse-exceptions/index.js');
const { PendingCaseCard } = await import('../src/modules/cycle-freeze/index.js');
const { R9CasePanel } = await import('../src/modules/r9-voting/R9CasePanel.js');
const { HelplineAppeal } = await import('../src/modules/helpline-claims/HelplineAppeal.js');
const { boxAfterKey, boxBetween } = await import('../src/modules/appeal-family/DarkenNumber.js');

type Family = AppealFamilyResponse;
type Case = AdminAppealCaseResponse;
const S13 = 'The family has sent something you have not opened. Open it, and each paper in it, before you give a final no.';
const S20 = 'We could not tell whether this was saved. Press again: it is never saved twice.';
const S28 = 'This claim was refused before, and a review changed that.';

const paper = (id: string, over: Partial<AppealFamilyPaper> = {}): AppealFamilyPaper => ({
  paper_id: id, content_type: 'image/jpeg', size_bytes: 10, channel: 'member_app', uploaded_by_display: null, uploaded_at: AT, darkened: null, original_waiting: false, ...over,
});
const family = (over: Partial<Family> = {}): Family => AppealFamilyResponse.parse({ access: 'readable', family_sent_at: null, statements: [], papers: [], ...over });
const SENT = family({
  family_sent_at: LATER,
  statements: [
    { statement_id: S1, text: { state: 'readable', value: 'पिताजी अस्पताल में थे' }, channel: 'member_app', recorded_by_display: null, recorded_at: AT },
    { statement_id: S2, text: { state: 'readable', value: 'He was in hospital' }, channel: 'helpline', recorded_by_display: 'Hema Rao', recorded_at: LATER },
  ],
  papers: [paper(P1), paper(P2, { channel: 'staff', uploaded_by_display: 'Dilip Rao', uploaded_at: LATER })],
});
const REFUSAL: NonNullable<Case['facts']>['refusal'] = { kind: 'one_person', office: 'final_vote', by_display: 'Vani Das', at: AT, reason_code: 'documents_insufficient', note: 'No discharge paper.', note_withheld: null };
function caseOf(over: Partial<Omit<Case, 'viewer'>> & { viewer?: Partial<Case['viewer']> } = {}): Case {
  const { viewer, ...rest } = over;
  return AdminAppealCaseResponse.parse({
    claim_case_id: CLAIM, claim_state: 'appeal_stage_3', trustee_decides: false, trustee_decided: false, next_step: 'final_decision', appeal_flow_live: true, district_on_record: true,
    viewer: {
      display: 'Zoya Khan', for_you: true, took_part: false, barred_from_review: false, on_panel: false, has_voted: false, own_vote: null, own_vote_id: null, may_review: false, may_open_panel: false,
      may_vote: false, may_close_vote: false, may_cancel_panel: false, may_decide_final: true, may_see_paper_form: false, ...viewer,
    },
    facts: { deceased_name: { state: 'readable', value: 'Ram Kumar' }, refusal: REFUSAL, decisions: [] },
    journey: { status: 'open', current_stage: '3', initiated_on_behalf: false }, session: null, votes: [], tally: null,
    sla: { stage: '3', sla_days: 14, elapsed_days: 2, breached: false, stage_entered_at: AT }, suspicion_appeal_limit: null, trustee_answer: null, inspector_visit: null, ...rest,
  });
}
const lapseOf = (over: Partial<LapseExceptionCaseResponse> = {}): LapseExceptionCaseResponse =>
  LapseExceptionCaseResponse.parse({
    claim_case_id: CLAIM, way: 'appeal', viewer_had_a_part: false, appeal_flow_live: true, outcomes: ['allowed', 'refused', 'check_again'], membership_check_id: S1, lapse_outcome: 'lapsed_within_90_days',
    deceased_name: { state: 'readable', value: 'Ram Kumar' }, date_of_death: '2026-06-15', lapsed_on: '2026-05-16', days_from_lapse_to_death: 30, renewal_bank_date: null, renewal_entered_on: null,
    can_enter_renewal_reference: false, claimant_name: { state: 'readable', value: 'Sita Devi' }, claimant_number: 'available', counted_decision: null, decisions: [], refusal: REFUSAL,
    inspector_visit: { visited: false, at: null }, ...over,
  });
const receivers = (over: Partial<AppealPaperReceiversResponse> = {}): AppealPaperReceiversResponse =>
  AppealPaperReceiversResponse.parse({ names: [{ display: 'Dilip Rao', office: 'district_admin' }, { display: 'Mina Pal', office: 'district_admin' }], you: 'can', can_send_in_app: true, member_name: { state: 'readable', value: 'Ram Kumar' }, ...over });
const refused = (status: number, code: string) => new ApiError(status, code, 'server words');

let qc: QueryClient;
beforeEach(() => {
  for (const f of Object.values(client)) f.mockReset();
  client.getSession.mockResolvedValue({ userId: MEMBER, nationalGrants: [] });
  client.getAppealCases.mockImplementation(async (_p: string, part: string) => ({ part, appeal_flow_live: true, may_read_decisions: false, items: [], next_cursor: null }));
  client.getLapseCases.mockResolvedValue({ waiting: [{ claim_case_id: CLAIM, way: 'appeal', lapse_outcome: 'lapsed_within_90_days', waiting_since: AT, family_sent_at: LATER }], decided: null, next_cursor: null });
  client.getAppealCase.mockResolvedValue(caseOf());
  client.getAppealFamily.mockResolvedValue(SENT);
  client.getAppealFamilyPaper.mockImplementation(async (_p: string, _c: string, id: string) => ({ signed_url: `https://files.example/${id}`, content_type: 'image/jpeg', expires_in_seconds: 120 }));
  client.getAppealPaperReceivers.mockResolvedValue(receivers());
  client.takeInAppealPaper.mockResolvedValue({ saved_at: AT, replayed: false });
  client.requestStepUp.mockResolvedValue({});
  client.verifyStepUp.mockResolvedValue({});
  qc = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const show = (ui: ReactNode) => render(<QueryClientProvider client={qc}>{ui}</QueryClientProvider>);
function Appeals({ claim }: { claim: string }): ReactElement {
  const [open, setOpen] = useState<string | null>(claim);
  return <AppealPage pariwarId={PARIWAR} claimCaseId={open} onOpenClaim={setOpen} />;
}
async function openAppeal(c: Case = caseOf()): Promise<void> {
  qc.clear(); // a second page in one test: ⛔ the first one's cache
  client.getAppealCase.mockResolvedValue(c);
  show(<Appeals claim={CLAIM} />);
  await screen.findByTestId('family-words');
}
/**
 * Let everything an event started come to rest: the page draws, a query begins, its answer arrives, the query library tells the page (each on a later turn of the event
 * loop). ⛔ A number of milliseconds: on a busy machine that is a random failure. The REAL clock, also in the leg that fakes it.
 */
const realTimeout = globalThis.setTimeout;
async function settled(): Promise<void> {
  for (let draw = 0; draw < 4; draw += 1) {
    await act(async () => {
      for (let turn = 0; turn < 4; turn += 1) await new Promise<void>((done) => { realTimeout(done, 0); });
    });
  }
}
const click = async (id: string): Promise<void> => {
  fireEvent.click(screen.getByTestId(id));
  await settled();
};
const send = async (form: string): Promise<void> => {
  fireEvent.submit(screen.getByTestId(form));
  await settled();
};
const type = (id: string, value: string) => fireEvent.change(screen.getByTestId(id), { target: { value } });
const text = (id: string) => screen.getByTestId(id).textContent;
const pick = (id: string, file: File) => fireEvent.change(screen.getByTestId(id), { target: { files: [file] } });
const openPaper = async (id: string) => { await click(`family-paper-get-${id}`); await screen.findByTestId(`family-paper-open-${id}`); };
async function sayNo(): Promise<void> {
  fireEvent.click(screen.getByTestId('appeal-final-upheld'));
  type('appeal-final-note', 'It stays.');
  await send('appeal-form-final');
}

// ── Reading ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
describe('AC4, AC9 — opening it', () => {
  it('⭐ asks only when pressed; then every text and paper with who and when; a press is the ONLY thing that asks again', async () => {
    await openAppeal();
    expect(screen.getByRole('heading', { name: 'What the family told us' })).toBeInTheDocument();
    expect(screen.getByText('The family may write to us or send papers during its review. Opening this is recorded.')).toBeInTheDocument();
    expect(client.getAppealFamily).not.toHaveBeenCalled();
    expect(text('family-words-open')).toBe('Open what the family sent');
    await click('family-words-open');
    expect(text(`family-statement-${S1}`)).toBe('Written in the app on 20 Dec 2026पिताजी अस्पताल में थे');
    expect(text(`family-statement-${S2}`)).toBe('Told by phone and written down by Hema Rao on 21 Dec 2026He was in hospital');
    expect(text(`family-paper-${P1}`)).toContain('Sent from the app on 20 Dec 2026');
    expect(text(`family-paper-${P2}`)).toContain('Taken in by Dilip Rao on 21 Dec 2026');
    await act(async () => {
      window.dispatchEvent(new Event('focus'));
      await qc.invalidateQueries({ predicate: isNotAnAuditedOnDemandRead });
    });
    expect(client.getAppealFamily).toHaveBeenCalledTimes(1);
    await click('family-words-open');
    expect(client.getAppealFamily).toHaveBeenCalledTimes(2);
  });

  it.each<[string, Partial<Family>, string]>([
    ['S5: refused before, and ⛔ a word about whether anything came', { access: 'refused_before' }, 'You refused this claim before, so you cannot open what the family may have sent with its review.'],
    ['S6: switched off', { access: 'switched_off', family_sent_at: LATER }, 'This cannot be opened until appeals are switched on in this Pariwar.'],
    ['S4 and S24', { access: 'not_a_reader', family_sent_at: LATER }, 'What a family sends with its review is open only to the people who decide the review, and to those who vote on the request after it.The family sent something on 21 Dec 2026.'],
    ['S4 and S7', { access: 'not_a_reader' }, 'What a family sends with its review is open only to the people who decide the review, and to those who vote on the request after it.The family has not sent anything.'],
    ['S7', {}, 'The family has not sent anything.'],
  ])('%s', async (_, over, words) => {
    // ⛔ A server never sends a paper beside these answers: one is put here so that a page which listed it would be caught.
    client.getAppealFamily.mockResolvedValue({ ...family(over), ...(over.access === undefined ? {} : { papers: [paper(P1)] }) });
    await openAppeal();
    await click('family-words-open');
    expect(screen.getByTestId('family-words').querySelector('[role="status"]')!.textContent).toBe(words);
    expect(screen.queryByTestId(`family-paper-${P1}`)).toBeNull();
  });

  it('a text that was erased or cannot be read says so; a read that failed says so and can be pressed again', async () => {
    client.getAppealFamily.mockRejectedValueOnce(refused(503, 'x'));
    await openAppeal();
    await click('family-words-open');
    expect(text('family-words-error')).toBe('This could not be loaded. Try again.');
    client.getAppealFamily.mockResolvedValue(family({ family_sent_at: AT, statements: [{ statement_id: S1, text: { state: 'unreadable' }, channel: 'member_app', recorded_by_display: null, recorded_at: AT }] }));
    await click('family-words-open');
    expect(text(`family-statement-${S1}`)).toContain('(could not be read just now)');
    expect(screen.queryByTestId('family-words-error')).toBeNull();
  });

  it('⭐ a late answer after a change of claim shows nothing; the other claim starts closed', async () => {
    let settle: (f: Family) => void = () => undefined;
    client.getAppealFamily.mockReturnValueOnce(new Promise((res) => { settle = res; }));
    client.getAppealCases.mockImplementation(async (_p: string, part: string) => ({
      part, appeal_flow_live: true, may_read_decisions: false, next_cursor: null,
      items: part === 'for_you' ? [{ claim_case_id: CLAIM_2, stage: '3', next_step: 'final_decision', panel: null, stage_entered_at: AT, sla_days: 14, late: false, family_sent_at: LATER }] : [],
    }));
    await openAppeal();
    await click('family-words-open');
    client.getAppealCase.mockResolvedValue(caseOf({ claim_case_id: CLAIM_2 }));
    expect(text(`appeals-for_you-family-sent-${CLAIM_2}`)).toBe('The family sent something on 21 Dec 2026.'); // AC6's mark, on the list
    await click(`appeals-for_you-open-${CLAIM_2}`);
    await act(async () => settle(SENT));
    await settled();
    await screen.findByTestId('family-words');
    expect(document.body.textContent).not.toContain('He was in hospital');
  });

  it('a paper opens by its own link, which goes when it is dead; one that is gone says so', async () => {
    await openAppeal();
    await click('family-words-open');
    vi.useFakeTimers();
    await click(`family-paper-get-${P1}`);
    const link = screen.getByTestId(`family-paper-open-${P1}`);
    expect(link).toHaveAttribute('href', `https://files.example/${P1}`);
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
    expect(link).toHaveFocus();
    expect(screen.getByText('The link works for two minutes.')).toBeInTheDocument();
    expect(client.getAppealFamilyPaper.mock.calls).toEqual([[PARIWAR, CLAIM, P1]]);
    act(() => { vi.advanceTimersByTime(120_000); });
    expect(screen.queryByTestId(`family-paper-open-${P1}`)).toBeNull();
    expect(screen.getByTestId(`family-paper-get-${P1}`)).toHaveFocus();
    client.getAppealFamilyPaper.mockRejectedValue(refused(409, 'appeal.paper_unavailable'));
    await click(`family-paper-get-${P2}`);
    expect(text(`family-paper-error-${P2}`)).toBe('This paper can no longer be opened.');
  });
});

// ── AC11 — a final no waits ─────────────────────────────────────────────────────────────────────────────────────────────────────
describe('AC11 — a final no waits', () => {
  it('⭐ says what was opened: nothing, then the list, then each paper, a broken one too; refused ⇒ S13, the typed reasons stay, focus is on the button', async () => {
    client.decideAppealStage3.mockRejectedValue(refused(409, 'appeal.family_unread'));
    await openAppeal();
    await sayNo();
    expect(client.decideAppealStage3.mock.calls[0]![2]).toEqual({ decision: 'upheld', rationale: 'It stays.' });
    await waitFor(() => expect(text('appeal-act-error')).toBe(S13));
    expect(screen.getByTestId('appeal-final-note')).toHaveValue('It stays.');
    expect(screen.getByTestId('family-words-open')).toHaveFocus();

    await click('family-words-open');
    await openPaper(P1);
    client.getAppealFamilyPaper.mockRejectedValue(refused(409, 'appeal.paper_unavailable'));
    await click(`family-paper-get-${P2}`);
    client.decideAppealStage3.mockResolvedValue({ decision_id: S1, stage: '3', decision: 'upheld', disposition_category: null, claim_state: 'denied', reversed: false });
    await waitFor(() => expect(screen.getByTestId('appeal-form-final-submit')).toBeEnabled());
    await send('appeal-form-final');
    const body = client.decideAppealStage3.mock.calls[1]![2];
    expect(AppealStage3DecideRequest.parse(body)).toEqual({ decision: 'upheld', rationale: 'It stays.', family_seen: { statements: 2, opened_paper_ids: [P1, P2] } });
  });

  it('⭐ a list opened again after something came keeps the papers opened before, and counts the new text', async () => {
    client.decideAppealStage3.mockRejectedValue(refused(409, 'appeal.family_unread'));
    client.getAppealFamily.mockResolvedValueOnce(family({ family_sent_at: AT, papers: [paper(P1)] }));
    await openAppeal();
    await click('family-words-open');
    await openPaper(P1);
    await sayNo();
    expect(client.decideAppealStage3.mock.calls[0]![2].family_seen).toEqual({ statements: 0, opened_paper_ids: [P1] });
    await waitFor(() => expect(screen.getByTestId('appeal-form-final-submit')).toBeEnabled());
    await click('family-words-open');
    await send('appeal-form-final');
    expect(client.decideAppealStage3.mock.calls[1]![2].family_seen).toEqual({ statements: 2, opened_paper_ids: [P1] });
  });

  it('a yes sends ⛔ what was opened', async () => {
    client.decideAppealStage3.mockResolvedValue({ decision_id: S1, stage: '3', decision: 'reversed', disposition_category: 'new_evidence_presented', claim_state: 'reversed', reversed: true });
    await openAppeal();
    await click('family-words-open');
    fireEvent.click(screen.getByTestId('appeal-final-reversed'));
    type('appeal-final-disposition', 'new_evidence_presented');
    type('appeal-final-note', 'Seen.');
    await send('appeal-form-final');
    expect(client.decideAppealStage3.mock.calls[0]![2]).toEqual({ decision: 'reversed', rationale: 'Seen.', disposition_category: 'new_evidence_presented' });
  });

  it('the trustees’ page: the mark, the refusal, the visit; "refused" sends it, S13 keeps the form', async () => {
    client.getLapseCase.mockResolvedValue(lapseOf());
    client.decideLapseException.mockRejectedValue(refused(409, 'appeal.family_unread'));
    show(<LapseExceptionsPage pariwarId={PARIWAR} />);
    await screen.findByTestId(`lapse-waiting-open-${CLAIM}`);
    expect(text('lapse-waiting')).toContain('The family sent something on 21 Dec 2026.');
    await click(`lapse-waiting-open-${CLAIM}`);
    expect(text('appeal-refusal')).toContain('Refused by Vani Das on 20 Dec 2026');
    expect(text('appeal-refusal-note')).toBe('No discharge paper.');
    expect(text('inspector-visit')).toBe('No inspector has visited.');
    await click('family-words-open');
    fireEvent.click(screen.getByTestId('lapse-decision-choice-refused'));
    type('lapse-reasons', 'Too late.');
    fireEvent.click(screen.getByTestId('lapse-contact-asked'));
    fireEvent.click(screen.getByTestId('lapse-not-involved'));
    await click('lapse-submit');
    expect(LapseExceptionRequest.parse(client.decideLapseException.mock.calls[0]![2]).family_seen).toEqual({ statements: 2, opened_paper_ids: [] });
    await waitFor(() => expect(text('lapse-act-error')).toBe(S13));
    expect(screen.getByTestId('lapse-reasons')).toHaveValue('Too late.');
    expect(screen.getByTestId('family-words-open')).toHaveFocus();
    expect(screen.getByTestId(`family-statement-${S2}`)).toBeInTheDocument();
  });

  /** The code the server asks for before it takes the act. */
  async function passStepUp(page: 'appeal' | 'lapse' = 'appeal'): Promise<void> {
    fireEvent.click(within(await screen.findByTestId(`${page}-step-up`)).getByRole('button', { name: /send/i }));
    fireEvent.change(await screen.findByTestId(`${page}-step-up-code`), { target: { value: '123456' } });
    await click(`${page}-step-up-verify`);
  }

  it('⭐ a final "no" held for a code goes out with what was opened WHILE the code was waited for', async () => {
    client.decideAppealStage3.mockRejectedValueOnce(refused(403, 'auth.step_up_required')).mockResolvedValue({ decision_id: S1, stage: '3', decision: 'upheld', disposition_category: null, claim_state: 'denied', reversed: false });
    await openAppeal();
    await sayNo();
    expect(client.decideAppealStage3.mock.calls[0]![2]).not.toHaveProperty('family_seen');
    await click('family-words-open');
    await openPaper(P1);
    await openPaper(P2);
    await passStepUp();
    expect(client.decideAppealStage3.mock.calls[1]![2].family_seen).toEqual({ statements: 2, opened_paper_ids: [P1, P2] });
  });

  it('⭐ and a trustee’s "refused" held for a code the same way', async () => {
    client.getLapseCase.mockResolvedValue(lapseOf());
    client.decideLapseException.mockRejectedValueOnce(refused(403, 'auth.step_up_required')).mockResolvedValue({ exception_id: S1, decision: 'refused', claim_state: 'denied', replayed: false });
    show(<LapseExceptionsPage pariwarId={PARIWAR} />);
    await screen.findByTestId(`lapse-waiting-open-${CLAIM}`);
    await click(`lapse-waiting-open-${CLAIM}`);
    fireEvent.click(await screen.findByTestId('lapse-decision-choice-refused'));
    type('lapse-reasons', 'Too late.');
    fireEvent.click(screen.getByTestId('lapse-contact-asked'));
    fireEvent.click(screen.getByTestId('lapse-not-involved'));
    await click('lapse-submit');
    await click('family-words-open');
    await passStepUp('lapse');
    expect(client.decideLapseException.mock.calls[1]![2].family_seen).toEqual({ statements: 2, opened_paper_ids: [] });
  });

  it('a lapse that waits for nobody any more has ⛔ box', async () => {
    client.getLapseCase.mockResolvedValue(lapseOf({ way: null, outcomes: [], refusal: null, inspector_visit: null }));
    show(<LapseExceptionsPage pariwarId={PARIWAR} />);
    await screen.findByTestId(`lapse-waiting-open-${CLAIM}`);
    await click(`lapse-waiting-open-${CLAIM}`);
    await screen.findByTestId('lapse-case-member');
    for (const id of ['family-words', 'appeal-refusal', 'inspector-visit']) expect(screen.queryByTestId(id)).toBeNull();
  });
});

// ── AC10 — darkening ────────────────────────────────────────────────────────────────────────────────────────────────────────────
describe('AC10 — darkening a number', () => {
  const pageOf = (page: number, over: Record<string, unknown> = {}) => ({ page, pages: 2, picture: `data:image/jpeg;base64,cGFnZS${page}`, width: 100, height: 200, darkened_at: null, ...over });
  const box = (id: string) => screen.getByTestId(id);
  /** jsdom has ⛔ PointerEvent: a mouse event of that name carries the place. */
  const pointer = (kind: string, x: number, y: number) =>
    act(() => { box(`family-paper-page-${P1}`).dispatchEvent(new MouseEvent(kind, { bubbles: true, clientX: x, clientY: y })); });
  async function start(): Promise<void> {
    client.getAppealFamilyPaperPage.mockImplementation(async (_p: string, _c: string, _id: string, page: number) => pageOf(page));
    await openAppeal();
    await click('family-words-open');
    await click(`family-paper-darken-${P1}`);
    box(`family-paper-page-${P1}`).getBoundingClientRect = () => ({ left: 0, top: 0, width: 100, height: 200, right: 100, bottom: 200, x: 0, y: 0, toJSON: () => ({}) });
  }
  function draw(): void {
    pointer('pointerdown', 10, 20);
    pointer('pointermove', 40, 40);
    pointer('pointerup', 50, 40);
  }

  it('⭐ drawn, seen black, confirmed, sent as parts of the page; then the last line under the paper, focused; the old link is gone', async () => {
    await start();
    await openPaper(P1);
    expect(screen.getByText('Draw a box over the first 8 digits. Leave the last 4.')).toBeInTheDocument();
    expect(screen.getByAltText('The paper, page 1')).toHaveAttribute('src', pageOf(1).picture);
    await click('family-paper-look');
    expect(text(`family-paper-darken-error-${P1}`)).toBe('Draw a box first.');
    draw();
    expect(box('family-paper-box-1').style.width).toBe('40%');
    await click('family-paper-look');
    expect(text('family-paper-confirm')).toBe('Darken it for good? The first copy is deleted and cannot be brought back.');
    expect(client.darkenAppealFamilyPaper).not.toHaveBeenCalled();
    client.darkenAppealFamilyPaper.mockResolvedValue({ paper: paper(P1, { darkened: { by_display: 'Zoya Khan', at: LATER } }) });
    await click('family-paper-yes');
    const [, , id, body] = client.darkenAppealFamilyPaper.mock.calls[0]!;
    expect(id).toBe(P1);
    expect(AppealPaperDarkenRequest.parse(body)).toEqual({ boxes: [{ page: 1, x: 0.1, y: 0.1, w: 0.4, h: 0.1 }], darkened_at: null });
    await waitFor(() => expect(box(`family-paper-darkened-${P1}`)).toHaveFocus());
    expect(text(`family-paper-darkened-${P1}`)).toBe('An Aadhaar number on this paper was darkened by Zoya Khan on 21 Dec 2026.');
    expect(screen.queryByTestId(`family-paper-open-${P1}`)).toBeNull();
    expect(screen.queryByTestId(`family-paper-draw-${P1}`)).toBeNull();
    expect(client.getAppealFamily).toHaveBeenCalledTimes(1);
  });

  it('⭐ by keyboard: added, moved, sized, ⛔ off the page; on the second page too; taken away again', async () => {
    await start();
    await click('family-paper-next');
    expect(client.getAppealFamilyPaperPage).toHaveBeenLastCalledWith(PARIWAR, CLAIM, P1, 2);
    await click('family-paper-add-box');
    expect(box('family-paper-box-1')).toHaveFocus();
    fireEvent.keyDown(box('family-paper-box-1'), { key: 'ArrowLeft' });
    fireEvent.keyDown(box('family-paper-box-1'), { key: 'ArrowDown', shiftKey: true });
    await click('family-paper-look');
    // Every box with its page, and the pages can still be turned while the question stands.
    expect(text('family-paper-where')).toBe('Box 1: Page 2 of 2');
    await click('family-paper-before');
    expect(client.getAppealFamilyPaperPage).toHaveBeenLastCalledWith(PARIWAR, CLAIM, P1, 1);
    expect(screen.queryByTestId('family-paper-box-1')).toBeNull();
    expect(text('family-paper-where')).toBe('Box 1: Page 2 of 2');
    await click('family-paper-next');
    client.darkenAppealFamilyPaper.mockRejectedValue(refused(500, 'x'));
    await click('family-paper-yes');
    const sent = client.darkenAppealFamilyPaper.mock.calls[0]![3].boxes[0];
    expect(sent.page).toBe(2);
    expect(sent.x).toBeCloseTo(0.34);
    expect(sent.h).toBeCloseTo(0.06);
    expect(text(`family-paper-darken-error-${P1}`)).toBe(S20);
    await click('family-paper-back');
    await click('family-paper-remove-1');
    expect(screen.queryByTestId('family-paper-box-1')).toBeNull();
    await click('family-paper-stop');
    expect(screen.queryByTestId(`family-paper-draw-${P1}`)).toBeNull();
  });

  it('a box stays on its page, and is never nothing', () => {
    expect(boxBetween(1, { x: 0.5, y: 0.5 }, { x: 0.2, y: 1.4 })).toEqual({ page: 1, x: 0.2, y: 0.5, w: 0.3, h: 0.5 });
    expect(boxBetween(1, { x: 0.5, y: 0.5 }, { x: 0.5, y: 0.9 })).toBeNull();
    let b = { page: 1, x: 0.98, y: 0, w: 0.02, h: 0.02 };
    for (let i = 0; i < 5; i += 1) b = boxAfterKey(b, 'ArrowRight', true)!;
    expect(b.x + b.w).toBeLessThanOrEqual(1);
    for (let i = 0; i < 5; i += 1) b = boxAfterKey(b, 'ArrowUp', true)!;
    expect([b.y, b.h]).toEqual([0, 0.01]);
    expect(boxAfterKey(b, 'Enter', false)).toBeNull();
  });

  it('⭐ somebody else darkened it first: the new picture, ⛔ the old boxes; the next try names the new picture', async () => {
    await start();
    await openPaper(P1);
    draw();
    await click('family-paper-look');
    client.darkenAppealFamilyPaper.mockRejectedValueOnce(refused(409, 'appeal.paper_changed'));
    client.getAppealFamilyPaperPage.mockResolvedValue(pageOf(1, { darkened_at: LATER, picture: 'data:image/jpeg;base64,bmV3' }));
    await click('family-paper-yes');
    expect(text(`family-paper-darken-error-${P1}`)).toBe('Somebody else has just darkened this paper. This is the new picture: look at it first.');
    expect(screen.getByAltText('The paper, page 1')).toHaveAttribute('src', 'data:image/jpeg;base64,bmV3');
    expect(screen.queryByTestId('family-paper-box-1')).toBeNull();
    expect(screen.queryByTestId(`family-paper-open-${P1}`)).toBeNull(); // the old file is gone, and its link with it
    expect(client.getAppealFamily).toHaveBeenCalledTimes(1); // DL12: the list is read by a press only — a new text must ⛔ count as opened unseen
    draw();
    await click('family-paper-look');
    client.darkenAppealFamilyPaper.mockResolvedValue({ paper: paper(P1, { darkened: { by_display: 'Zoya Khan', at: LATER } }) });
    await click('family-paper-yes');
    expect(client.darkenAppealFamilyPaper.mock.calls[1]![3].darkened_at).toBe(LATER);
  });

  it('⭐ S12 — the first copy not deleted yet: press again, with ⛔ boxes; ⛔ another darkening until it is gone', async () => {
    client.getAppealFamily.mockResolvedValue(family({ family_sent_at: AT, papers: [paper(P1, { darkened: { by_display: 'Zoya Khan', at: AT }, original_waiting: true })] }));
    await openAppeal();
    await click('family-words-open');
    expect(text(`family-paper-waiting-${P1}`)).toContain('The first copy could not be deleted yet. Press again.');
    expect(screen.queryByTestId(`family-paper-darken-${P1}`)).toBeNull();
    client.darkenAppealFamilyPaper.mockResolvedValue({ paper: paper(P1, { darkened: { by_display: 'Zoya Khan', at: AT } }) });
    await click(`family-paper-again-${P1}`);
    expect(client.darkenAppealFamilyPaper.mock.calls[0]![3]).toEqual({ boxes: [], darkened_at: AT });
    expect(screen.queryByTestId(`family-paper-waiting-${P1}`)).toBeNull();
    expect(screen.getByTestId(`family-paper-darken-${P1}`)).toBeInTheDocument();
  });

  it('⛔ "this is the new picture" beside none: the new one could not be drawn', async () => {
    await start();
    draw();
    await click('family-paper-look');
    client.darkenAppealFamilyPaper.mockRejectedValueOnce(refused(409, 'appeal.paper_changed'));
    client.getAppealFamilyPaperPage.mockRejectedValue(refused(503, 'appeal.paper_busy'));
    await click('family-paper-yes');
    expect(text(`family-paper-darken-error-${P1}`)).toBe('The picture could not be loaded. Try again.');
  });

  it('a page that arrives after "Stop" is ⛔ kept: the next opening shows nothing until its own answer', async () => {
    let settle: (v: unknown) => void = () => undefined;
    let next: (v: unknown) => void = () => undefined;
    client.getAppealFamilyPaperPage
      .mockReturnValueOnce(new Promise((res) => { settle = res; }))
      .mockReturnValueOnce(new Promise((res) => { next = res; }));
    await openAppeal();
    await click('family-words-open');
    await click(`family-paper-darken-${P1}`);
    await click('family-paper-stop');
    await act(async () => settle(pageOf(1)));
    await settled();
    await click(`family-paper-darken-${P1}`);
    expect(screen.queryByAltText('The paper, page 1')).toBeNull(); // ⛔ the page asked for before the Stop
    await act(async () => next(pageOf(1, { picture: 'data:image/jpeg;base64,c2Vjb25k' })));
    await settled();
    expect(screen.getByAltText('The paper, page 1')).toHaveAttribute('src', 'data:image/jpeg;base64,c2Vjb25k');
  });

  it('somebody else darkened it and a page is turned: the old boxes are gone, ⛔ put on the new picture', async () => {
    await start();
    await openPaper(P1);
    draw();
    await click('family-paper-look');
    client.getAppealFamilyPaperPage.mockImplementation(async (_p: string, _c: string, _id: string, page: number) => pageOf(page, { darkened_at: LATER }));
    await click('family-paper-next');
    expect(text(`family-paper-darken-error-${P1}`)).toBe('Somebody else has just darkened this paper. This is the new picture: look at it first.');
    expect(screen.queryByTestId('family-paper-confirm')).toBeNull();
    expect(screen.queryByTestId('family-paper-where')).toBeNull();
    expect(screen.queryByTestId(`family-paper-open-${P1}`)).toBeNull();
    await click('family-paper-look');
    expect(text(`family-paper-darken-error-${P1}`)).toBe('Draw a box first.');
  });

  it('and with nothing drawn yet, the link in hand still goes: it opens the file that was replaced', async () => {
    await start();
    await openPaper(P1);
    client.getAppealFamilyPaperPage.mockImplementation(async (_p: string, _c: string, _id: string, page: number) => pageOf(page, { darkened_at: LATER }));
    await click('family-paper-next');
    expect(screen.queryByTestId(`family-paper-open-${P1}`)).toBeNull();
    expect(screen.queryByTestId(`family-paper-darken-error-${P1}`)).toBeNull();
  });

  it('the first page asked for is already a newer picture than the list’s: the link goes too', async () => {
    client.getAppealFamilyPaperPage.mockResolvedValue(pageOf(1, { darkened_at: LATER }));
    await openAppeal();
    await click('family-words-open');
    await openPaper(P1);
    await click(`family-paper-darken-${P1}`);
    expect(screen.queryByTestId(`family-paper-open-${P1}`)).toBeNull();
    expect(screen.queryByTestId(`family-paper-darken-error-${P1}`)).toBeNull();
  });

  it('the first copy could not be deleted: the panel goes, and focus is on "try again"', async () => {
    await start();
    await openPaper(P1);
    draw();
    await click('family-paper-look');
    client.darkenAppealFamilyPaper.mockRejectedValue(refused(409, 'appeal.paper_original_waiting'));
    await click('family-paper-yes');
    await waitFor(() => expect(screen.getByTestId(`family-paper-again-${P1}`)).toHaveFocus());
    expect(screen.queryByTestId(`family-paper-open-${P1}`)).toBeNull(); // the link in hand opened the copy with the number
  });

  it('a file the server cannot draw says so', async () => {
    client.getAppealFamilyPaperPage.mockRejectedValue(refused(409, 'appeal.paper_not_drawable'));
    await openAppeal();
    await click('family-words-open');
    await click(`family-paper-darken-${P1}`);
    expect(text(`family-paper-darken-error-${P1}`)).toBe('This paper cannot be shown as a picture here, so it cannot be darkened. Tell the Super Admin.');
  });
});

// ── AC8 — a paper taken in by hand ──────────────────────────────────────────────────────────────────────────────────────────────
describe('AC8 — taking a paper in', () => {
  const opened = async (r: AppealPaperReceiversResponse, c: Partial<Case> = {}) => {
    client.getAppealPaperReceivers.mockResolvedValue(r);
    await openAppeal(caseOf({ ...c, viewer: { ...caseOf().viewer, may_decide_final: false, may_see_paper_form: true } } as Parameters<typeof caseOf>[0]));
    expect(client.getAppealPaperReceivers).not.toHaveBeenCalled();
    await click('take-in-paper-open');
  };
  const PAPER = new File(['x'], 'a.jpg', { type: 'image/jpeg' });

  it('⛔ a form for a person the server gives none', async () => {
    await openAppeal();
    expect(screen.queryByTestId('take-in-paper')).toBeNull();
  });

  it('⭐ the member’s name first, then the file; saved once and said once; the next file is another paper', async () => {
    await opened(receivers());
    expect(text('take-in-paper-member')).toBe('Member who died: Ram Kumar. Check with the family that this is the right person.');
    expect(screen.getByText('Take a photo or choose a file, then give the paper back. If it shows an Aadhaar number, cover the first 8 digits first. You cannot open it here afterwards unless you decide this review.')).toBeInTheDocument();
    await click('take-in-paper-save');
    expect(text('take-in-paper-problem')).toBe('Choose a photo or a file first.');
    pick('take-in-paper-file', PAPER);
    client.takeInAppealPaper.mockRejectedValueOnce(new TypeError('network'));
    await click('take-in-paper-save');
    expect(text('take-in-paper-problem')).toBe(S20);
    await click('take-in-paper-save');
    expect(text('take-in-paper-saved')).toBe('The paper is saved.');
    expect(screen.getByTestId('take-in-paper-saved')).toHaveFocus();
    await click('take-in-paper-save');
    expect(text('take-in-paper-problem')).toBe('Choose a photo or a file first.');
    pick('take-in-paper-file', PAPER);
    await click('take-in-paper-save');
    const ids = client.takeInAppealPaper.mock.calls.map((a) => a[2]);
    expect(ids).toHaveLength(3);
    expect(ids[1]).toBe(ids[0]);
    expect(ids[2]).not.toBe(ids[0]);
  });

  it.each<[string, Partial<AppealPaperReceiversResponse>, string]>([
    ['S15', { you: 'refused' }, 'You refused this claim before, so you cannot take this paper. It can be given to: Dilip Rao (District Admin), Mina Pal (District Admin).'],
    ['S22', { you: 'not_on_the_list' }, "Only a District Admin of this member's district can take this paper. It can be given to: Dilip Rao (District Admin), Mina Pal (District Admin)."],
    ['S22, a Super Admin named', { you: 'not_on_the_list', names: [{ display: 'R. Singh', office: 'super_admin' }] }, "Only a District Admin of this member's district can take this paper. It can be given to: R. Singh (Super Admin)."],
    ['S15 with nobody, then S16', { you: 'refused', names: [] }, 'You refused this claim before, so you cannot take this paper. No District Admin of this district can take this paper. The family can send it in the app, on the phone where the request was made.'],
    ['S22 with nobody, then S16', { you: 'not_on_the_list', names: [], can_send_in_app: false }, "Only a District Admin of this member's district can take this paper. No District Admin of this district can take this paper. This request was not made in the app, so the family cannot send it there either."],
  ])('%s, and ⛔ form', async (_, over, words) => {
    await opened(receivers(over));
    expect(text('take-in-paper-not-you')).toBe(words);
    expect(screen.getByTestId('take-in-paper-not-you')).toHaveFocus(); // it arrives already filled: focus is what reads it out
    expect(screen.queryByTestId('take-in-paper-form')).toBeNull();
  });

  it('the box cannot be closed while a paper is on its way', async () => {
    let settle: (v: unknown) => void = () => undefined;
    client.takeInAppealPaper.mockReturnValue(new Promise((res) => { settle = res; }));
    await opened(receivers());
    pick('take-in-paper-file', PAPER);
    await click('take-in-paper-save');
    expect(screen.getByTestId('take-in-paper-open')).toHaveAttribute('aria-disabled', 'true');
    await click('take-in-paper-open');
    expect(screen.getByTestId('take-in-paper-form')).toBeInTheDocument();
    await act(async () => settle({ saved_at: AT, replayed: false }));
    await settled();
    expect(text('take-in-paper-saved')).toBe('The paper is saved.');
  });

  it('⭐ Story 7.23 — refused by the safety scan, in the words approved for statements; not checked just now ⇒ what an unsure save says', async () => {
    await opened(receivers());
    for (const [status, code, words] of [
      [415, 'appeal.paper_refused', 'This file was refused by the safety scan. Get a fresh copy and try again.'],
      [503, 'upload.scanner_unavailable', 'We could not tell whether this was saved. Press again: it is never saved twice.'],
    ] as const) {
      client.takeInAppealPaper.mockRejectedValueOnce(refused(status, code));
      pick('take-in-paper-file', PAPER);
      await click('take-in-paper-save');
      expect(text('take-in-paper-problem')).toBe(words);
    }
  });

  it('on a trustee’s appeal too; a review that ended meanwhile, and a full one, say so', async () => {
    await opened(receivers(), { trustee_decides: true, facts: null, journey: null, next_step: null, sla: null });
    expect(screen.getByTestId('appeal-trustee-decides')).toBeInTheDocument();
    for (const [code, words] of [['appeal.review_finished', 'This review is finished, so nothing can be added.'], ['appeal.family_full', 'No more papers can be taken in for this review.'], ['appeal.paper_receiver_refused', 'This was not accepted. Reload the page and try again.']]) {
      client.takeInAppealPaper.mockRejectedValueOnce(refused(409, code!));
      pick('take-in-paper-file', PAPER);
      await click('take-in-paper-save');
      expect(text('take-in-paper-problem')).toBe(words);
    }
  });
});

// ── AC16, AC17 — both sides, and the visit ──────────────────────────────────────────────────────────────────────────────────────
describe('AC16, AC17 — both sides', () => {
  const quiet = { available: true, kinds: [], post_death: 'evaluated' as const, waiting_for_district_admin: false, own_reason_excluded: false, own_visit_pending: false };
  const flag = { available: true, status: 'none' as const, flagged_at: null, reopened_at: null, closed_at: null, closed_by_display: null, waits_on: null };
  type Pending = Parameters<typeof PendingCaseCard>[0]['case_'];
  const pending = (over: Partial<Pending>): Pending => ({
    claim_case_id: CLAIM, deceased_member_id: MEMBER, current_state: 'reversed', verifier_decision_id: S1, verifier_actor_display: 'Anita Kumari', verifier_reason_code: 'r8_90pct_met', verifier_rationale: null,
    verifier_rationale_withheld: null, signals_summary: 'x', concealment_flags: [], routed_to_r9: false, r9_approved: false, under_correction: false, name_difference_reasons: [], after_won_appeal: false,
    family_sent_at: null, approval_name_highlight: null, nominee_finding: 'none', fraud_flag: flag, finally_approved_elsewhere: null, approval_warnings: quiet, ...over,
  });
  const card = (over: Partial<Pending>) => show(<ul><PendingCaseCard case_={pending(over)} bucket="ready_to_freeze" pariwarId={PARIWAR} onDecision={vi.fn()} pending={false} reasonOptions={[]} /></ul>);
  const r9 = (over: Record<string, unknown>) => ({
    claim_case_id: CLAIM, deceased_member_id: MEMBER, current_state: 'reversed', session: null, votes: [], tally: null, name_difference_reasons: [], after_won_appeal: false, family_sent_at: null, nominee_finding: 'none',
    fraud_flag: flag, finally_approved_elsewhere: null, approval_warnings: quiet, reason_options: [], ...over,
  });
  const link = () => screen.getByTestId('after-won-appeal-link');

  it.each([
    ['the final-vote card', () => { card({ after_won_appeal: true, family_sent_at: LATER }); }],
    ['the R9 case', () => { client.getR9Panel.mockResolvedValue(r9({ after_won_appeal: true, family_sent_at: LATER })); show(<R9CasePanel pariwarId={PARIWAR} claimCaseId={CLAIM} />); }],
  ])('⭐ %s after a won review: S28 with its link in a new tab, the mark, and the family’s words on a press', async (_, open) => {
    open();
    expect((await screen.findByTestId('after-won-appeal')).textContent).toBe(`${S28} See the refusal and the review`);
    expect(link()).toHaveAttribute('href', `/p/${PARIWAR}/claim-appeals?claim=${CLAIM}`);
    expect(link()).toHaveAttribute('target', '_blank');
    expect(text('family-sent-mark')).toBe('The family sent something on 21 Dec 2026.');
    expect(client.getAppealFamily).not.toHaveBeenCalled();
    await click('family-words-open');
    expect(screen.getByTestId(`family-statement-${S2}`)).toBeInTheDocument();
  });

  it('⛔ any of it on a claim that never had a review', async () => {
    card({});
    for (const id of ['after-won-appeal', 'family-words', 'family-sent-mark']) expect(screen.queryByTestId(id)).toBeNull();
    cleanup();
    client.getR9Panel.mockResolvedValue(r9({}));
    show(<R9CasePanel pariwarId={PARIWAR} claimCaseId={CLAIM} />);
    await screen.findByText(/deceased member/);
    for (const id of ['after-won-appeal', 'family-words', 'family-sent-mark']) expect(screen.queryByTestId(id)).toBeNull();
  });

  const ANSWER: NonNullable<Case['trustee_answer']>['answer'] = {
    exception_id: S1, decision: 'allowed', decided_by_display: 'Tarun Trustee', decided_at: LATER, reason_code: 'hospital_stay', reasons: { state: 'readable', value: 'In hospital from May.' },
    proof: { state: 'withheld', reason: 'own_visit' }, family_contact: 'asked',
  };
  const decided = { trustee_decided: true, facts: null, journey: null, next_step: null, sla: null, claim_state: 'reversed' as const };

  it('⭐ a review a trustee decided: S33, the refusal and the whole answer for the next voter, a withheld note said as such; S33 alone for anybody else', async () => {
    await openAppeal(caseOf({ ...decided, trustee_answer: { refusal: REFUSAL, answer: ANSWER }, inspector_visit: { visited: true, at: AT } }));
    expect(text('appeal-trustee-decided')).toBe('A trustee decided this appeal.');
    expect(text('appeal-refusal')).toContain('Refused by Vani Das');
    const answer = text(`lapse-decision-${S1}`)!;
    for (const words of ['Tarun Trustee, 21 Dec 2026', 'In hospital from May.']) expect(answer).toContain(words);
    expect(screen.getByTestId('note-withheld')).toBeInTheDocument();
    expect(text('inspector-visit')).toBe('An inspector visited on 20 Dec 2026.');
    cleanup();
    await openAppeal(caseOf(decided));
    expect(text('appeal-trustee-decided')).toBe('A trustee decided this appeal.');
    for (const id of ['appeal-refusal', `lapse-decision-${S1}`, 'inspector-visit']) expect(screen.queryByTestId(id)).toBeNull();
  });

  it('S29, S30, and neither when it could not be read', async () => {
    for (const [visit, words] of [[{ visited: true, at: AT }, 'An inspector visited on 20 Dec 2026.'], [{ visited: false, at: null }, 'No inspector has visited.'], [null, null]] as const) {
      await openAppeal(caseOf({ inspector_visit: visit }));
      expect(screen.queryByTestId('inspector-visit')?.textContent ?? null).toBe(words);
      cleanup();
    }
  });
});

// ── AC3 — by phone ──────────────────────────────────────────────────────────────────────────────────────────────────────────────
describe('AC3 — the helpline writes it down', () => {
  type Row = HelplineAppealClaimsResponse['claims'][number];
  const claimRow = (id: string, over: Partial<Row> = {}): Row => ({ claim_case_id: id, claim_state: 'appeal_stage_1', created_at: AT, eligibility: 'under_appeal', appeal_until: null, closed_holder_refused: false, closed_member_alive: false, ...over });
  const id = (what: string, claim = CLAIM) => `helpline-words-${what}-${claim}`;
  const CODE = id('code');
  async function openBox(r = receivers({ you: 'not_on_the_list', member_name: null })) {
    client.getAppealPaperReceivers.mockReset().mockResolvedValue(r);
    client.getHelplineAppealClaims.mockImplementation(async (_p: string, m: string) => ({ member_id: m, claims: [claimRow(m === MEMBER ? CLAIM : CLAIM_2)] }));
    const view = show(<HelplineAppeal pariwarId={PARIWAR} memberId={MEMBER} identityConfirmed />);
    await screen.findByTestId(id('open'));
    expect(client.getAppealPaperReceivers).not.toHaveBeenCalled();
    await click(id('open'));
    return view;
  }
  async function saveWith(code = '123456') {
    client.sendAppealWordsCode.mockResolvedValue({ sent: true, mobile_masked: '+91·····1111' });
    await click(`${CODE}-send`);
    type(`${CODE}-field`, code);
    await click(`${CODE}-check`);
  }

  it('⭐ S25, S17, the family’s line in both languages, S18; ⛔ the paper line, ⛔ a PAN or Aadhaar box', async () => {
    await openBox();
    expect(text(id('before'))).toBe('Only the person who made the request can tell us by phone. Before you start, check that they have their phone with them: you will send it a code at the end.');
    expect(screen.getByText('Read this to the caller, write down what they say, and read it back to them before you save. You cannot open it again.')).toBeInTheDocument();
    for (const locale of ['en', 'hi'] as const) {
      expect(text(id('line'))).toContain(i18n('appeal.tell_why', undefined, { locale, namespace: 'claim' }));
      expect(document.body.textContent).not.toContain(i18n('appeal.send_paper', undefined, { locale, namespace: 'claim' }));
    }
    expect(text(id('papers'))).toBe(`A paper can be sent in the app, on the phone where the request was made, or given to: Dilip Rao (District Admin), Mina Pal (District Admin). Ask the caller not to send an Aadhaar card. Pass this claim number to the District Admin: ${CLAIM}.`);
    expect(screen.queryAllByRole('textbox')).toHaveLength(1);
  });

  it('S18 for a claim made by phone only; S16 where nobody can take a paper; ⛔ a box on a claim that is not under appeal', async () => {
    await openBox(receivers({ you: 'not_on_the_list', member_name: null, can_send_in_app: false }));
    expect(text(id('papers'))).toBe(`A paper can be given to: Dilip Rao (District Admin), Mina Pal (District Admin). Ask the caller not to send an Aadhaar card. Pass this claim number to the District Admin: ${CLAIM}.`);
    cleanup();
    qc.clear();
    await openBox(receivers({ you: 'not_on_the_list', member_name: null, can_send_in_app: false, names: [{ display: 'R. Singh', office: 'super_admin' }] }));
    expect(text(id('papers'))).toBe(`A paper can be given to: R. Singh (Super Admin). Ask the caller not to send an Aadhaar card. Pass this claim number to them: ${CLAIM}.`);
    cleanup();
    qc.clear();
    await openBox(receivers({ you: 'not_on_the_list', member_name: null, names: [] }));
    expect(text(id('papers'))).toBe('No District Admin of this district can take this paper. The family can send it in the app, on the phone where the request was made.');
    cleanup();
    qc.clear();
    client.getHelplineAppealClaims.mockResolvedValue({ member_id: MEMBER, claims: [claimRow(CLAIM, { claim_state: 'denied', eligibility: 'can_appeal' }), claimRow(CLAIM_2, { claim_state: 'denied', eligibility: 'already_appealed' })] });
    show(<HelplineAppeal pariwarId={PARIWAR} memberId={MEMBER} identityConfirmed />);
    await screen.findByTestId(`helpline-appeal-claim-${CLAIM}`);
    expect(screen.queryByTestId(id('open'))).toBeNull();
    expect(screen.queryByTestId(id('open', CLAIM_2))).toBeNull();
  });

  it('⭐ ⛔ a code for an empty box; a wrong code keeps the words; a lost answer repeats the SAME save; then they are gone from the page', async () => {
    await openBox();
    await click(`${CODE}-send`);
    expect(client.sendAppealWordsCode).not.toHaveBeenCalled();
    expect(text(id('empty'))).toBe('Write down what the caller says first.');
    type(id('text'), ' वे अस्पताल में थे ');
    client.saveHelplineAppealWords.mockResolvedValueOnce({ verified: false });
    await saveWith();
    expect(text(`${CODE}-note`)).toBe('That code is not right. Nothing was saved, and the words are still here.');
    expect(screen.getByTestId(id('text'))).toHaveValue(' वे अस्पताल में थे ');
    client.saveHelplineAppealWords.mockRejectedValueOnce(new TypeError('network'));
    await click(`${CODE}-check`);
    expect(text(`${CODE}-note`)).toBe(S20);
    client.saveHelplineAppealWords.mockResolvedValue({ verified: true });
    await click(`${CODE}-check`);
    const bodies = client.saveHelplineAppealWords.mock.calls.map((a) => HelplineAppealWordsRequest.parse(a[2]));
    expect(bodies[2]).toEqual({ statement_id: bodies[0]!.statement_id, text: 'वे अस्पताल में थे', code: '123456' });
    expect(bodies[1]).toEqual(bodies[2]);
    expect(text(id('saved'))).toBe('Saved.');
    expect(screen.getByTestId(id('saved'))).toHaveFocus();
    expect(screen.getByTestId(id('text'))).toHaveValue('');
    expect(document.body.textContent).not.toContain('अस्पताल');
    expect(screen.queryByTestId(`${CODE}-field`)).toBeNull();
    type(id('text'), 'वे अस्पताल में थे'); // the same words told again are another entry
    await saveWith('654321');
    expect(client.saveHelplineAppealWords.mock.calls[3]![2].statement_id).not.toBe(bodies[0]!.statement_id);
  });

  it.each([
    ['nobody to send it to', () => client.sendAppealWordsCode.mockResolvedValue({ sent: false, mobile_masked: null })],
    ['codes are not available', () => client.sendAppealWordsCode.mockRejectedValue(refused(409, 'helpline_code.not_available'))],
  ])('S26 — %s', async (_, given) => {
    given();
    await openBox();
    type(id('text'), 'x');
    await click(`${CODE}-send`);
    expect(text(`${CODE}-note`)).toBe('No code can be sent for this request, so nothing can be written down by phone. The family can write in the app, on the phone where the request was made.');
    expect(screen.queryByTestId(`${CODE}-field`)).toBeNull();
  });

  it('while the words are on their way they cannot be typed into, and the box cannot be closed', async () => {
    let settle: (v: { verified: boolean }) => void = () => undefined;
    client.saveHelplineAppealWords.mockReturnValue(new Promise((res) => { settle = res; }));
    await openBox();
    type(id('text'), 'x');
    await saveWith();
    expect(screen.getByTestId(id('text'))).toHaveAttribute('readonly');
    await click(id('open'));
    expect(screen.getByTestId(id('text'))).toBeInTheDocument();
    await act(async () => settle({ verified: true }));
    await settled();
    expect(screen.getByTestId(id('text'))).not.toHaveAttribute('readonly');
    expect(text(id('saved'))).toBe('Saved.');
  });

  it('a missing display name is said as that, ⛔ as a code that could not be checked', async () => {
    await openBox();
    type(id('text'), 'x');
    client.saveHelplineAppealWords.mockRejectedValue(refused(403, 'admin.display_name_missing'));
    await saveWith();
    expect(text(`${CODE}-note`)).toBe('Your account has no display name. Please ask the Super Admin to add one.');
  });

  it('S21 — the review ended; a full one says so; the words stay', async () => {
    await openBox();
    type(id('text'), 'x');
    client.saveHelplineAppealWords.mockRejectedValueOnce(refused(409, 'appeal.review_finished'));
    await saveWith();
    expect(text(`${CODE}-note`)).toBe('This review is finished, so nothing can be added.');
    client.saveHelplineAppealWords.mockRejectedValueOnce(refused(409, 'appeal.family_full'));
    await click(`${CODE}-check`);
    expect(text(`${CODE}-note`)).toBe('No more can be written down by phone for this review.');
    expect(screen.getByTestId(id('text'))).toHaveValue('x');
  });

  it('⭐ another member: the words are gone, a late answer never appears, and coming back starts empty', async () => {
    const view = await openBox();
    type(id('text'), 'private words');
    let settle: (v: { verified: boolean }) => void = () => undefined;
    client.saveHelplineAppealWords.mockReturnValue(new Promise((res) => { settle = res; }));
    await saveWith();
    const other = 'a2000000-0000-4000-8000-000000000002';
    const at = (m: string) => <QueryClientProvider client={qc}><HelplineAppeal pariwarId={PARIWAR} memberId={m} identityConfirmed /></QueryClientProvider>;
    view.rerender(at(other));
    await screen.findByTestId(id('open', CLAIM_2));
    await act(async () => settle({ verified: true }));
    await settled();
    expect(document.body.textContent).not.toContain('Saved.');
    view.rerender(at(MEMBER));
    await screen.findByTestId(id('open'));
    expect(screen.queryByTestId(id('text'))).toBeNull();
  });
});

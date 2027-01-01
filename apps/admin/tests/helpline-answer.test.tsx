// Story 6.46 — the card with an answer that is ⛔ a refusal (AC1, AC3 to AC5, AC8, AC9). The api client module is mocked; the real hooks, components and `t()` run.
// The words are asserted against the catalogue, in English AND Hindi. The code box itself is 6.41's (`helpline-caller-code.test.tsx`).

import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClientProvider } from '@tanstack/react-query';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { HelplineAnswersResponse, HelplineCodeSendResponse, HelplineToldAnswer, MemberSearchResultItem, RequestAnswerVerifyResponse } from '@twt/contracts';
import { t } from '@twt/i18n';

import * as api from '../src/api/client.js';
import { ApiError } from '../src/api/client.js';
import { createQueryClient, helplineAnswersKey } from '../src/api/hooks.js';
import { HelplineAnswer } from '../src/modules/helpline-claims/HelplineAnswer.js';
import { HelplineClaimPage } from '../src/modules/helpline-claims/HelplineClaimPage.js';
import { resolveEn } from '../src/modules/helpline-claims/i18n-en.js';
import { renderWithClient } from './_helpers.js';

vi.mock('../src/api/client.js', async () => {
  const actual = await vi.importActual<typeof import('../src/api/client.js')>('../src/api/client.js');
  return {
    ...actual,
    getHelplineAnswers: vi.fn(),
    sendRequestAnswerCode: vi.fn(),
    verifyRequestAnswerCode: vi.fn(),
    getHelplineAppealClaims: vi.fn(async (_p: string, m: string) => ({ member_id: m, claims: [] })),
    searchMembers: vi.fn(),
    recordHelplineOperatorEvent: vi.fn(async () => ({ recorded: true })),
    getNomineeBankStatusHelpline: vi.fn(async () => ({ accounts: [], correctionNeeded: false })),
    getHelplinePeerRequests: vi.fn(async () => ({ items: [] })),
  };
});
const mocked = vi.mocked(api);

const P = '99999999-9999-4999-8999-999999999999';
const A = '11111111-1111-4111-8111-111111111111';
const B = '22222222-2222-4222-8222-222222222222';
const C1 = '33333333-3333-4333-8333-333333333333';
const C2 = '44444444-4444-4444-8444-444444444444';
const NAME = 'Asha Devi';
type Row = HelplineAnswersResponse['requests'][number];
const row = (id: string, over: Partial<Row> = {}): Row => ({ claim_case_id: id, created_at: '2026-09-01T00:00:00.000Z', needs_code: true, ...over });
const SENT: HelplineCodeSendResponse = { sent: true, mobile_masked: '+91·····1111' };
const words = (key: string, params?: Record<string, string>) => (['en', 'hi'] as const).map((locale) => t(key, params, { locale, namespace: 'claim' }));
const SHORT = words('answer_helpline.short_line');
/** Exactly these lines, in this order, each in both languages — ⛔ any other. */
function expectLines(testId: string, ...lines: string[][]): void {
  const said = [...screen.getByTestId(testId).querySelectorAll('[lang]')].map((p) => p.textContent);
  expect(said).toEqual(lines.flat());
}
function held<T>() {
  let settle!: (v: T) => void;
  let refuse!: (e: unknown) => void;
  const promise = new Promise<T>((resolve, reject) => { settle = resolve; refuse = reject; });
  return { promise, settle: (v: T) => act(async () => { settle(v); await promise; }), refuse: (e: unknown) => act(async () => { refuse(e); await promise.catch(() => undefined); }) };
}
const LINES = `helpline-answer-lines-${C1}`;
const CODE = `helpline-answer-code-${C1}`;
const told = (answer: HelplineToldAnswer) => mocked.verifyRequestAnswerCode.mockResolvedValue({ verified: true, answer });
const lists = (...requests: Row[]) => mocked.getHelplineAnswers.mockImplementation(async (_p, m) => ({ member_id: m, requests }));
async function readBack(at = CODE) {
  fireEvent.click(screen.getByTestId(`${at}-send`));
  fireEvent.change(await screen.findByTestId(`${at}-field`), { target: { value: '123456' } });
  fireEvent.click(screen.getByTestId(`${at}-check`));
}

beforeEach(() => {
  for (const fn of [mocked.getHelplineAnswers, mocked.sendRequestAnswerCode, mocked.verifyRequestAnswerCode]) fn.mockReset();
  mocked.sendRequestAnswerCode.mockResolvedValue(SENT);
});

describe('the card', () => {
  /** With its own client, so a test can have the list read again. */
  async function show(memberName: string | null, ...requests: Row[]) {
    lists(...requests);
    const client = createQueryClient();
    const view = render(<QueryClientProvider client={client}><HelplineAnswer pariwarId={P} memberId={A} memberName={memberName} identityConfirmed={true} /></QueryClientProvider>);
    await screen.findByTestId(requests.length === 0 ? 'helpline-answer-none' : `helpline-answer-request-${requests[0]!.claim_case_id}`);
    const readAgain = () => act(async () => { await client.invalidateQueries({ queryKey: helplineAnswersKey(P, A) }); });
    return { ...view, client, readAgain };
  }

  it('⭐ AC1 — before a code: the filing date, the short line in both languages, a code offered; ⛔ which answer', async () => {
    await show(NAME, row(C1));
    expect(screen.getByRole('heading', { name: 'Answer on a request for support' })).toBeInTheDocument();
    expect(screen.getByTestId(`helpline-answer-request-${C1}`)).toHaveTextContent(/Request filed 0?1/);
    expectLines(LINES, SHORT);
    expect(SHORT).toEqual(['There is an answer. We can tell it only to the person who made the request.', 'उत्तर आ गया है। इसे हम केवल उसी व्यक्ति को बता सकते हैं जिसने यह अनुरोध किया है।']);
    expect(screen.getByTestId(CODE)).toHaveTextContent('To tell the answer, send a code to the person who made the request.');
  });

  it.each([
    ['approved', 'status_line.approved'],
    ['collection_open', 'status_line.collection_open'],
    ['collection_closed', 'status_line.collection_closed'],
    ['closed_paid_elsewhere', 'answer_helpline.closed_paid_elsewhere'],
    ['closed_other_goes_ahead', 'answer_helpline.closed_other_goes_ahead'],
    ['closed_can_file_again', 'answer_helpline.closed_can_file_again'],
    ['review_won', 'appeal.reversed'],
  ] as const)('⭐ AC3 — %s: its own line in place of the short one, in both languages; the focus goes there; the code box goes', async (answer, key) => {
    told(answer);
    await show(NAME, row(C1));
    await readBack();
    const line = words(key, key.startsWith('answer_helpline.closed') ? { member: NAME } : undefined);
    await waitFor(() => expectLines(LINES, line));
    expect(line.join()).not.toMatch(/[{}]/);
    if (answer === 'closed_paid_elsewhere' || answer === 'closed_other_goes_ahead') for (const said of line) expect(said).toContain(NAME);
    expect(screen.getByTestId(LINES)).toHaveFocus();
    expect(screen.queryByTestId(CODE)).toBeNull();
    expect(mocked.sendRequestAnswerCode).toHaveBeenCalledWith(P, C1, 'hi');
    expect(mocked.verifyRequestAnswerCode).toHaveBeenCalledWith(P, C1, '123456');
  });

  it('⭐ DL7 — closed, and ⛔ name on record: a staff sentence in place of the line, with the focus; the line that names nobody is read as it is', async () => {
    for (const answer of ['closed_paid_elsewhere', 'closed_other_goes_ahead'] as const) {
      told(answer);
      const { unmount } = await show(null, row(C1));
      await readBack();
      const said = await screen.findByTestId(`helpline-answer-no-name-${C1}`);
      expect(said).toHaveTextContent("The request was closed. The line to read out needs the member's name, and no name is on record.");
      expect(said).toHaveFocus();
      expect(screen.queryByTestId(LINES)).toBeNull();
      expect(screen.queryByTestId(CODE)).toBeNull();
      unmount();
    }
    told('closed_can_file_again');
    await show(null, row(C1));
    await readBack();
    await waitFor(() => expectLines(LINES, words('answer_helpline.closed_can_file_again')));
  });

  it('⭐ DL6 — a won review still being looked at: the review line for any caller, ⛔ short line, ⛔ code', async () => {
    await show(NAME, row(C1, { needs_code: false }));
    expectLines(LINES, words('appeal.status_stage1'));
    expect(screen.queryByTestId(CODE)).toBeNull();
    expect(document.body.textContent).not.toContain('Good news');
  });

  it('a wrong code: in words, the short line stays', async () => {
    mocked.verifyRequestAnswerCode.mockResolvedValue({ verified: false });
    await show(NAME, row(C1));
    await readBack();
    expect(await screen.findByTestId(`${CODE}-note`)).toHaveTextContent('That code is not right, or it is no longer valid.');
    expectLines(LINES, SHORT);
  });

  it.each([
    ['nobody to send it to', () => mocked.sendRequestAnswerCode.mockResolvedValue({ sent: false, mobile_masked: null }), 'No code can be sent for this request. Read the short line.'],
    ['⛔ template', () => mocked.sendRequestAnswerCode.mockRejectedValue(new ApiError(503, 'helpline_code.not_available', 'RAW')), 'Codes cannot be sent just now. Read the short line.'],
    ['the gateway', () => mocked.sendRequestAnswerCode.mockRejectedValue(new ApiError(503, 'helpline_code.send_failed', 'RAW')), 'The code could not be sent. Try again.'],
    ['too many', () => mocked.sendRequestAnswerCode.mockRejectedValue(new ApiError(429, 'rate_limit.exceeded', 'RAW')), 'Too many codes or tries for this request. Wait 15 minutes, then try again.'],
  ] as const)('AC9 — a send refused (%s), in words on the card', async (_l, arrange, said) => {
    arrange();
    await show(NAME, row(C1));
    fireEvent.click(screen.getByTestId(`${CODE}-send`));
    expect((await screen.findByTestId(`${CODE}-note`)).textContent).toBe(said);
    expectLines(LINES, SHORT);
  });

  it('⭐ AC4 — nothing left to tell ⇒ "This request has changed.", with the focus, and the list is read again (the row can go)', async () => {
    await show(NAME, row(C1));
    fireEvent.click(screen.getByTestId(`${CODE}-send`));
    fireEvent.change(await screen.findByTestId(`${CODE}-field`), { target: { value: '123456' } });
    mocked.verifyRequestAnswerCode.mockRejectedValue(new ApiError(409, 'helpline_code.nothing_to_tell', 'RAW'));
    lists();
    fireEvent.click(screen.getByTestId(`${CODE}-check`));
    expect(await screen.findByTestId('helpline-answer-none')).toBeInTheDocument();
    const said = screen.getByText('This request has changed.');
    expect(said).toHaveAttribute('role', 'status');
    expect(said).toHaveFocus();
    expect(mocked.getHelplineAnswers).toHaveBeenCalledTimes(2);
  });

  it('⭐ AC8 — a refresh that FAILS keeps the line being read out, and says so', async () => {
    told('approved');
    const { readAgain } = await show(NAME, row(C1));
    await readBack();
    await waitFor(() => expectLines(LINES, words('status_line.approved')));
    mocked.getHelplineAnswers.mockRejectedValue(new Error('network down'));
    await readAgain();
    expect(await screen.findByTestId('helpline-answer-error')).toHaveTextContent('The answers could not be loaded just now.');
    expectLines(LINES, words('status_line.approved'));
  });

  it('⭐ AC8 — a refresh that SUCCEEDS takes the line: the request left the list, or needs ⛔ code any more; back again ⇒ the short line', async () => {
    told('approved');
    const { readAgain } = await show(NAME, row(C1), row(C2));
    await readBack();
    await waitFor(() => expectLines(LINES, words('status_line.approved')));
    // The same list again: it stays.
    await readAgain();
    expectLines(LINES, words('status_line.approved'));
    lists(row(C2));
    await readAgain();
    await waitFor(() => expect(screen.queryByTestId(LINES)).toBeNull());
    expect(document.body.textContent).not.toContain(words('status_line.approved')[0]);
    lists(row(C1), row(C2));
    await readAgain();
    await waitFor(() => expectLines(LINES, SHORT));

    await readBack();
    await waitFor(() => expectLines(LINES, words('status_line.approved')));
    lists(row(C1, { needs_code: false }), row(C2));
    await readAgain();
    await waitFor(() => expectLines(LINES, words('appeal.status_stage1')));
    lists(row(C1), row(C2));
    await readAgain();
    await waitFor(() => expectLines(LINES, SHORT));
  });

  it('⭐ two requests: what was told for one says ⛔ about the other', async () => {
    told('closed_other_goes_ahead');
    await show(NAME, row(C1), row(C2));
    await readBack();
    await waitFor(() => expectLines(LINES, words('answer_helpline.closed_other_goes_ahead', { member: NAME })));
    expectLines(`helpline-answer-lines-${C2}`, SHORT);
    expect(screen.getByTestId(`helpline-answer-code-${C2}`)).toBeInTheDocument();
  });

  it('⛔ selected or ⛔ confirmed: a staff sentence and ⛔ request to the server; nothing to read out; the first read failing, and tried again', async () => {
    const { unmount } = renderWithClient(<HelplineAnswer pariwarId={P} memberId={A} memberName={NAME} identityConfirmed={false} />);
    expect(screen.getByTestId('helpline-answer-need-member')).toHaveTextContent('Select the member and confirm the read-back to see whether there is an answer.');
    expect(mocked.getHelplineAnswers).not.toHaveBeenCalled();
    unmount();
    const empty = await show(NAME);
    expect(screen.getByTestId('helpline-answer-none')).toHaveTextContent('There is nothing to read out here for this member. Refused requests are in the next card.');
    empty.unmount();
    mocked.getHelplineAnswers.mockRejectedValue(new ApiError(404, 'member.not_found', 'RAW'));
    renderWithClient(<HelplineAnswer pariwarId={P} memberId={A} memberName={NAME} identityConfirmed={true} />);
    const error = await screen.findByTestId('helpline-answer-error', {}, { timeout: 8000 });
    expect(error).toHaveAttribute('role', 'alert');
    expect(error.textContent).not.toContain('RAW');
    lists(row(C1));
    fireEvent.click(screen.getByRole('button', { name: resolveEn('helpline.appeal.retry') }));
    await screen.findByTestId(LINES);
  }, 15_000);

  it('⭐ a list that answers for ANOTHER member is ⛔ shown', async () => {
    mocked.getHelplineAnswers.mockResolvedValue({ member_id: B, requests: [row(C1)] });
    renderWithClient(<HelplineAnswer pariwarId={P} memberId={A} memberName={NAME} identityConfirmed={true} />);
    await screen.findByTestId('helpline-answer-none');
    expect(screen.queryByTestId(LINES)).toBeNull();
  });

  it('⭐ what a code opened is ⛔ kept in the client’s cache once the card is gone', async () => {
    told('approved');
    const { client, unmount } = await show(NAME, row(C1));
    await readBack();
    await waitFor(() => expectLines(LINES, words('status_line.approved')));
    unmount();
    await waitFor(() => expect(client.getMutationCache().getAll()).toHaveLength(0));
  });
});

describe('⭐ AC8 — on the page: it belongs to one member', () => {
  const MEMBER: MemberSearchResultItem = {
    memberId: A, state: 'active', name: NAME, maskedMobile: '+91·····4210', aadhaarMasked: 'XXXX1234', verificationStrength: 'aadhaar_kyc', designation: null, nomineeSummary: [],
    contributionSection: { status: 'producer_unavailable', producer: 'story-10-24' }, claimSection: { status: 'producer_unavailable', producer: 'epic-6' },
  };
  /** B has ⛔ name on record: the page's stand-in must ⛔ reach the line. */
  async function open() {
    mocked.searchMembers.mockResolvedValue({ results: [MEMBER, { ...MEMBER, memberId: B, name: '  ' }] } as never);
    mocked.getHelplineAnswers.mockImplementation(async (_p, m) => ({ member_id: m, requests: [row(m === A ? C1 : C2)] }));
    const user = userEvent.setup();
    renderWithClient(<HelplineClaimPage pariwarId={P} />);
    await user.selectOptions(screen.getByLabelText('Search by'), 'pariwar');
    await user.click(screen.getByTestId('member-search-submit'));
    const pick = async (id: string) => {
      await user.click(await screen.findByTestId(`member-row-${id}`));
      await user.click(screen.getByTestId('readback-confirm-identity'));
    };
    return { user, pick };
  }

  it('it stands before the refused-claims card and asks ⛔ before the read-back is confirmed', async () => {
    const { user, pick } = await open();
    await user.click(await screen.findByTestId(`member-row-${A}`));
    expect(screen.getByTestId('helpline-answer-need-member')).toBeInTheDocument();
    expect(mocked.getHelplineAnswers).not.toHaveBeenCalled();
    await pick(A);
    await screen.findByTestId(LINES);
    expect(screen.getByTestId('helpline-answer').compareDocumentPosition(screen.getByTestId('helpline-appeal')) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  }, 15_000);

  it('a told line goes on an unconfirmed read-back, on another member, and on a new search; the other member’s missing name is said, ⛔ replaced', async () => {
    const { user, pick } = await open();
    told('closed_paid_elsewhere');
    const line = words('answer_helpline.closed_paid_elsewhere', { member: NAME });
    await pick(A);
    await screen.findByTestId(LINES);
    await readBack();
    await waitFor(() => expectLines(LINES, line));
    // Taken back, and confirmed again.
    await user.click(screen.getByTestId('readback-confirm-identity'));
    expect(document.body.textContent).not.toContain(line[0]);
    await user.click(screen.getByTestId('readback-confirm-identity'));
    await waitFor(() => expectLines(LINES, SHORT));
    await readBack();
    await waitFor(() => expectLines(LINES, line));
    // Another member, and back.
    await pick(B);
    await screen.findByTestId(`helpline-answer-lines-${C2}`);
    expect(document.body.textContent).not.toContain(line[0]);
    await readBack(`helpline-answer-code-${C2}`);
    expect(await screen.findByTestId(`helpline-answer-no-name-${C2}`)).toBeInTheDocument();
    await pick(A);
    await screen.findByTestId(LINES);
    expectLines(LINES, SHORT);
    await readBack();
    await waitFor(() => expectLines(LINES, line));
    // A new search.
    await user.click(screen.getByTestId('member-search-submit'));
    await waitFor(() => expect(document.body.textContent).not.toContain(line[0]));
  }, 30_000);

  it('⭐ the member changes while a check, a send and a refusal are in flight ⇒ ⛔ of it appears, there or on coming back', async () => {
    const { pick } = await open();
    const check = held<RequestAnswerVerifyResponse>();
    mocked.verifyRequestAnswerCode.mockReturnValueOnce(check.promise);
    await pick(A);
    await screen.findByTestId(LINES);
    await readBack();
    await waitFor(() => expect(mocked.verifyRequestAnswerCode).toHaveBeenCalled());
    await pick(B);
    await screen.findByTestId(`helpline-answer-lines-${C2}`);
    await check.settle({ verified: true, answer: 'approved' });
    expectLines(`helpline-answer-lines-${C2}`, SHORT);
    const send = held<HelplineCodeSendResponse>();
    mocked.sendRequestAnswerCode.mockReturnValueOnce(send.promise);
    fireEvent.click(screen.getByTestId(`helpline-answer-code-${C2}-send`));
    await pick(A);
    await screen.findByTestId(LINES);
    await send.settle(SENT);
    expectLines(LINES, SHORT);
    expect(screen.queryByTestId(`${CODE}-sent`)).toBeNull();
    // A late "nothing to tell" for A asks ⛔ again and says ⛔ on B's card.
    const refused = held<HelplineCodeSendResponse>();
    mocked.sendRequestAnswerCode.mockReturnValueOnce(refused.promise);
    fireEvent.click(screen.getByTestId(`${CODE}-send`));
    await pick(B);
    await screen.findByTestId(`helpline-answer-lines-${C2}`);
    await refused.refuse(new ApiError(409, 'helpline_code.nothing_to_tell', 'RAW'));
    expect(screen.queryByText('This request has changed.')).toBeNull();
  }, 30_000);
});

// Story 6.41 — what the operator reads out about a refused claim, the caller's code, and the check before filing (AC1, AC3, AC5 to AC8, AC11).
// The api client module is mocked; the real hooks, components and `t()` run. The words are asserted against the catalogue, in English AND Hindi.

import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { onlineManager, QueryClientProvider } from '@tanstack/react-query';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { HelplineAppealClaimsResponse, HelplineCodeSendResponse, MemberSearchResultItem, PrefileCheckResponse, RefusalReasonVerifyResponse } from '@twt/contracts';
import { t } from '@twt/i18n';

import * as api from '../src/api/client.js';
import { ApiError } from '../src/api/client.js';
import { createQueryClient } from '../src/api/hooks.js';
import { HelplineAppeal } from '../src/modules/helpline-claims/HelplineAppeal.js';
import { HelplineClaimPage } from '../src/modules/helpline-claims/HelplineClaimPage.js';
import { HelplinePrefileCheck } from '../src/modules/helpline-claims/HelplinePrefileCheck.js';
import { resolveEn } from '../src/modules/helpline-claims/i18n-en.js';
import { renderWithClient } from './_helpers.js';

vi.mock('../src/api/client.js', async () => {
  const actual = await vi.importActual<typeof import('../src/api/client.js')>('../src/api/client.js');
  return {
    ...actual,
    getHelplineAppealClaims: vi.fn(),
    initiateAppealOnBehalf: vi.fn(),
    sendRefusalReasonCode: vi.fn(),
    verifyRefusalReasonCode: vi.fn(),
    checkBeforeFiling: vi.fn(),
    sendPrefileCode: vi.fn(),
    verifyPrefileCode: vi.fn(),
    searchMembers: vi.fn(),
    initiateHelplineClaim: vi.fn(),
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
type Claim = HelplineAppealClaimsResponse['claims'][number];
const row = (id: string, over: Partial<Claim> = {}): Claim => ({
  claim_case_id: id, claim_state: 'denied', created_at: '2026-09-01T00:00:00.000Z', eligibility: 'can_appeal', appeal_until: null, closed_holder_refused: false, closed_member_alive: false, ...over,
});
const SENT: HelplineCodeSendResponse = { sent: true, mobile_masked: '+91·····1111' };
const words = (key: string, params?: Record<string, string>) => (['en', 'hi'] as const).map((locale) => t(key, params, { locale, namespace: 'claim' }));
/** Exactly these lines, in this order, each in both languages — ⛔ any other. */
function expectLines(testId: string, ...lines: string[][]): void {
  const said = [...screen.getByTestId(testId).querySelectorAll('[lang]')].map((p) => p.textContent);
  expect(said).toEqual(lines.flat());
}
function held<T>() {
  let settle!: (v: T) => void;
  const promise = new Promise<T>((resolve) => { settle = resolve; });
  return { promise, settle: (v: T) => act(async () => { settle(v); await promise; }) };
}

beforeEach(() => {
  for (const fn of [mocked.getHelplineAppealClaims, mocked.initiateAppealOnBehalf, mocked.sendRefusalReasonCode, mocked.verifyRefusalReasonCode, mocked.checkBeforeFiling, mocked.sendPrefileCode, mocked.verifyPrefileCode]) fn.mockReset();
  mocked.sendRefusalReasonCode.mockResolvedValue(SENT);
  mocked.sendPrefileCode.mockResolvedValue(SENT);
});

describe('after a refusal', () => {
  const LINES = `helpline-appeal-lines-${C1}`;
  const CODE = `helpline-appeal-code-${C1}`;
  async function show(...claims: Claim[]) {
    mocked.getHelplineAppealClaims.mockResolvedValue({ member_id: A, claims });
    const view = renderWithClient(<HelplineAppeal pariwarId={P} memberId={A} identityConfirmed={true} />);
    await screen.findByTestId(`helpline-appeal-claim-${claims[0]!.claim_case_id}`);
    return view;
  }
  async function readBack(code = '123456', at = CODE) {
    fireEvent.click(screen.getByTestId(`${at}-send`));
    fireEvent.change(await screen.findByTestId(`${at}-field`), { target: { value: code } });
    fireEvent.click(screen.getByTestId(`${at}-check`));
  }
  const told = (refusal_reason: Extract<RefusalReasonVerifyResponse, { verified: true }>['refusal_reason'], claim_state: 'denied' | 'appeal_stage_1' = 'denied') =>
    mocked.verifyRefusalReasonCode.mockResolvedValue({ verified: true, refusal_reason, claim_state });

  it('⭐ AC1 — can be appealed: the short line, a code offered, filing beside it', async () => {
    await show(row(C1));
    expectLines(LINES, words('appeal_helpline.short_line'));
    expect(screen.getByTestId(CODE)).toHaveTextContent(resolveEn('helpline.code.toTell'));
    expect(screen.getByTestId(`helpline-appeal-file-${C1}`)).toBeEnabled();
  });

  it.each([['appeal_stage_1', 'appeal.status_stage1'], ['appeal_stage_2', 'appeal.status_stage2'], ['appeal_stage_3', 'appeal.status_stage3']] as const)(
    'AC1 — under appeal (%s): the short line, then the stage line; a code offered', async (claim_state, stage) => {
      await show(row(C1, { claim_state, eligibility: 'under_appeal' }));
      expectLines(LINES, words('appeal_helpline.short_line'), words(stage));
      expect(screen.getByTestId(CODE)).toBeInTheDocument();
    });

  it('AC5 — on suspicion: its date line and ⛔ short line, ⛔ code; under appeal the stage line only', async () => {
    await show(row(C1, { appeal_until: '2026-12-30' }), row(C2, { appeal_until: '2026-12-30', claim_state: 'appeal_stage_1', eligibility: 'under_appeal' }));
    expect(screen.getByTestId(`helpline-appeal-readback-${C1}`)).toHaveTextContent('Can be appealed until 2026-12-30.');
    expect(screen.queryByTestId(LINES)).toBeNull();
    expectLines(`helpline-appeal-lines-${C2}`, words('appeal.status_stage1'));
    for (const id of [C1, C2]) expect(screen.queryByTestId(`helpline-appeal-code-${id}`)).toBeNull();
    expect(document.body.textContent).not.toContain(words('appeal_helpline.short_line')[0]);
  });

  it('AC5 — after a final no: the final words and the help outside, ⛔ code (a refusal on suspicion too); not appealable ⇒ as before', async () => {
    await show(row(C1, { eligibility: 'already_appealed' }), row(C2, { eligibility: 'already_appealed', appeal_until: '2026-12-30' }), row(B, { eligibility: 'not_appealable' }));
    for (const id of [C1, C2]) {
      expectLines(`helpline-appeal-lines-${id}`, words('appeal.upheld_final'), words('appeal.external_remedy'));
      expect(screen.queryByTestId(`helpline-appeal-code-${id}`)).toBeNull();
    }
    expect(screen.queryByTestId(`helpline-appeal-lines-${B}`)).toBeNull();
    expect(screen.queryByTestId(`helpline-appeal-code-${B}`)).toBeNull();
  });

  it.each([
    ['not_a_member_when_died', 'appeal.refused_not_member', 'appeal.reason_not_member'],
    ['not_through_joining_wait', 'appeal.refused_within_wait', 'appeal.reason_within_wait'],
    ['membership_had_lapsed', 'appeal.refused_lapsed', 'appeal.reason_lapsed'],
    ['membership_had_lapsed_within_90', 'appeal.refused_lapsed_within_90', 'appeal.reason_lapsed'],
  ] as const)('⭐ AC3 — %s: the app’s whole line; under appeal its first sentence, then the stage line; the focus goes there', async (reason, whole, first) => {
    told(reason);
    const { unmount } = await show(row(C1));
    await readBack();
    await waitFor(() => expectLines(LINES, words(whole)));
    expect(screen.getByTestId(LINES)).toHaveFocus();
    expect(screen.queryByTestId(CODE)).toBeNull();
    expect(screen.queryByTestId(`helpline-appeal-no-reason-${C1}`)).toBeNull();
    unmount();
    told(reason, 'appeal_stage_1');
    await show(row(C1, { claim_state: 'appeal_stage_1', eligibility: 'under_appeal' }));
    await readBack();
    await waitFor(() => expectLines(LINES, words(first), words('appeal.status_stage1')));
  });

  it('DL6 — ⛔ told reason: the plain line and a staff hint; under appeal the stage line and the hint', async () => {
    told(null);
    const { unmount } = await show(row(C1));
    await readBack();
    await waitFor(() => expectLines(LINES, words('appeal.eligible')));
    expect(screen.getByTestId(`helpline-appeal-no-reason-${C1}`)).toHaveTextContent('No reason is given for this kind of refusal.');
    unmount();
    told(null, 'appeal_stage_1');
    await show(row(C1, { claim_state: 'appeal_stage_1', eligibility: 'under_appeal' }));
    await readBack();
    await waitFor(() => expectLines(LINES, words('appeal.status_stage1')));
    expect(screen.getByTestId(`helpline-appeal-no-reason-${C1}`)).toBeInTheDocument();
  });

  it('the appeal is filed AFTER the reason was told ⇒ its first sentence, then the stage line: the reason stays', async () => {
    told('membership_had_lapsed');
    await show(row(C1));
    await readBack();
    await waitFor(() => expectLines(LINES, words('appeal.refused_lapsed')));
    mocked.getHelplineAppealClaims.mockResolvedValue({ member_id: A, claims: [row(C1, { claim_state: 'appeal_stage_1', eligibility: 'under_appeal' })] });
    mocked.initiateAppealOnBehalf.mockResolvedValue({ appeal_id: B, claim_case_id: C1, current_stage: '1', status: 'open', initiated_on_behalf: true, claim_state: 'appeal_stage_1' });
    fireEvent.click(screen.getByTestId(`helpline-appeal-file-${C1}`));
    await waitFor(() => expectLines(LINES, words('appeal.reason_lapsed'), words('appeal.status_stage1')));
  });

  it('the list cannot be read again ⇒ it says so, and the reason being read out STAYS (it would need another code)', async () => {
    told('membership_had_lapsed');
    await show(row(C1));
    await readBack();
    await waitFor(() => expectLines(LINES, words('appeal.refused_lapsed')));
    mocked.getHelplineAppealClaims.mockRejectedValue(new Error('network down'));
    mocked.initiateAppealOnBehalf.mockRejectedValue(new Error('network down'));
    fireEvent.click(screen.getByTestId(`helpline-appeal-file-${C1}`));
    expect(await screen.findByTestId('helpline-appeal-error')).toBeInTheDocument();
    expectLines(LINES, words('appeal.refused_lapsed'));
  });

  it('somebody else filed the appeal meanwhile: the code’s own answer says so, and the list is read again', async () => {
    told('membership_had_lapsed', 'appeal_stage_1');
    await show(row(C1));
    await readBack();
    await waitFor(() => expectLines(LINES, words('appeal.reason_lapsed'), words('appeal.status_stage1')));
    await waitFor(() => expect(mocked.getHelplineAppealClaims).toHaveBeenCalledTimes(2));
  });

  it('the code box: Hindi first; the number’s end and its warning; a new code; ⛔ the server’s words', async () => {
    await show(row(C1));
    fireEvent.click(screen.getByTestId(`${CODE}-send`));
    expect(await screen.findByTestId(`${CODE}-sent`)).toHaveTextContent('Sent to the number ending 1111. Do not read this number out.');
    expect(mocked.sendRefusalReasonCode).toHaveBeenLastCalledWith(P, C1, 'hi');
    expect(screen.getByTestId(`${CODE}-send`)).toHaveTextContent('Send a new code');
    fireEvent.change(screen.getByLabelText('Language of the text'), { target: { value: 'en' } });
    fireEvent.click(screen.getByTestId(`${CODE}-send`));
    await waitFor(() => expect(mocked.sendRefusalReasonCode).toHaveBeenLastCalledWith(P, C1, 'en'));
    // ⭐ A second send changes the words, so it is spoken.
    await waitFor(() => expect(screen.getByTestId(`${CODE}-sent`)).toHaveTextContent('A new code was sent. Only the new one works. Sent to the number ending 1111.'));
  });

  it.each([
    ['nobody to send it to', () => mocked.sendRefusalReasonCode.mockResolvedValue({ sent: false, mobile_masked: null }), 'No code can be sent for this request. Read the short line.'],
    ['⛔ template', () => mocked.sendRefusalReasonCode.mockRejectedValue(new ApiError(503, 'helpline_code.not_available', 'RAW')), 'Codes cannot be sent just now. Read the short line.'],
    ['the gateway', () => mocked.sendRefusalReasonCode.mockRejectedValue(new ApiError(503, 'helpline_code.send_failed', 'RAW')), 'The code could not be sent. Try again.'],
    ['offline', () => mocked.sendRefusalReasonCode.mockRejectedValue(new TypeError('Failed to fetch')), 'The code could not be sent. Try again.'],
    ['too many', () => mocked.sendRefusalReasonCode.mockRejectedValue(new ApiError(429, 'rate_limit.exceeded', 'RAW')), 'Too many codes or tries for this request. Wait 15 minutes, then try again.'],
  ] as const)('AC11 — a send refused (%s) in words; the short line stays, and the operator can try again', async (_l, arrange, said) => {
    arrange();
    await show(row(C1));
    fireEvent.click(screen.getByTestId(`${CODE}-send`));
    const note = await screen.findByTestId(`${CODE}-note`);
    expect(note).toHaveAttribute('role', 'alert');
    expect(note).toHaveTextContent(said);
    expect(note.textContent).toBe(said);
    expect(screen.queryByTestId(`${CODE}-field`)).toBeNull();
    expectLines(LINES, words('appeal_helpline.short_line'));
    mocked.sendRefusalReasonCode.mockResolvedValue(SENT);
    fireEvent.click(screen.getByTestId(`${CODE}-send`));
    expect(await screen.findByTestId(`${CODE}-field`)).toBeInTheDocument();
    expect(screen.queryByTestId(`${CODE}-note`)).toBeNull();
  });

  it.each(['helpline_code.send_failed', 'helpline_code.not_available'])('⭐ a resend that fails (%s) takes the dead code’s box away', async (errorCode) => {
    await show(row(C1));
    fireEvent.click(screen.getByTestId(`${CODE}-send`));
    await screen.findByTestId(`${CODE}-field`);
    mocked.sendRefusalReasonCode.mockRejectedValue(new ApiError(503, errorCode, 'RAW'));
    fireEvent.click(screen.getByTestId(`${CODE}-send`));
    await screen.findByTestId(`${CODE}-note`);
    expect(screen.queryByTestId(`${CODE}-field`)).toBeNull();
    expect(screen.queryByTestId(`${CODE}-sent`)).toBeNull();
  });

  it('a resend stopped by the limit leaves the earlier code usable, and ⛔ says a new one was sent', async () => {
    await show(row(C1));
    fireEvent.click(screen.getByTestId(`${CODE}-send`));
    await screen.findByTestId(`${CODE}-field`);
    fireEvent.click(screen.getByTestId(`${CODE}-send`));
    await waitFor(() => expect(screen.getByTestId(`${CODE}-sent`)).toHaveTextContent('A new code was sent.'));
    mocked.sendRefusalReasonCode.mockRejectedValue(new ApiError(429, 'rate_limit.exceeded', 'RAW'));
    fireEvent.click(screen.getByTestId(`${CODE}-send`));
    await screen.findByTestId(`${CODE}-note`);
    expect(screen.getByTestId(`${CODE}-field`)).toBeInTheDocument();
    expect(screen.getByTestId(`${CODE}-sent`)).not.toHaveTextContent('A new code was sent.');
  });

  it('⭐ filed, and the list cannot be read again ⇒ the lines are the appeal’s, ⛔ "you can ask us again"', async () => {
    told('membership_had_lapsed');
    await show(row(C1));
    await readBack();
    await waitFor(() => expectLines(LINES, words('appeal.refused_lapsed')));
    mocked.getHelplineAppealClaims.mockRejectedValue(new Error('network down'));
    mocked.initiateAppealOnBehalf.mockResolvedValue({ appeal_id: B, claim_case_id: C1, current_stage: '1', status: 'open', initiated_on_behalf: true, claim_state: 'appeal_stage_1' });
    fireEvent.click(screen.getByTestId(`helpline-appeal-file-${C1}`));
    await screen.findByTestId('helpline-appeal-error');
    expectLines(LINES, words('appeal.reason_lapsed'), words('appeal.status_stage1'));
    // …and the row's own two lines say the same.
    expect(screen.getByTestId(`helpline-appeal-state-${C1}`)).toHaveTextContent(resolveEn('helpline.appeal.state.under_appeal'));
    expect(screen.getByTestId(`helpline-appeal-claim-${C1}`)).not.toHaveTextContent('Refused');
  });

  it('⭐ offline, a send is tried at once (⛔ held to become a second text later)', async () => {
    await show(row(C1));
    onlineManager.setOnline(false);
    try {
      fireEvent.click(screen.getByTestId(`${CODE}-send`));
      await waitFor(() => expect(mocked.sendRefusalReasonCode).toHaveBeenCalledTimes(1));
    } finally {
      onlineManager.setOnline(true);
    }
  });

  it('⭐ what a code opened is ⛔ kept in the client’s cache once the card is gone', async () => {
    told('membership_had_lapsed');
    mocked.getHelplineAppealClaims.mockResolvedValue({ member_id: A, claims: [row(C1)] });
    const client = createQueryClient();
    const view = render(<QueryClientProvider client={client}><HelplineAppeal pariwarId={P} memberId={A} identityConfirmed={true} /></QueryClientProvider>);
    await screen.findByTestId(CODE);
    await readBack();
    await waitFor(() => expectLines(LINES, words('appeal.refused_lapsed')));
    view.unmount();
    await waitFor(() => expect(client.getMutationCache().getAll()).toHaveLength(0));
  });

  it('AC3, AC8 — a wrong code: words, ⛔ reason, and the appeal can still be filed; six digits are asked for before a call', async () => {
    mocked.verifyRefusalReasonCode.mockResolvedValue({ verified: false });
    await show(row(C1));
    await readBack('12 34');
    expect(await screen.findByTestId(`${CODE}-note`)).toHaveTextContent('The code has six digits.');
    expect(mocked.verifyRefusalReasonCode).not.toHaveBeenCalled();
    fireEvent.change(screen.getByTestId(`${CODE}-field`), { target: { value: '123 456' } });
    fireEvent.click(screen.getByTestId(`${CODE}-check`));
    await waitFor(() => expect(screen.getByTestId(`${CODE}-note`)).toHaveTextContent('That code is not right, or it is no longer valid.'));
    expect(mocked.verifyRefusalReasonCode).toHaveBeenCalledWith(P, C1, '123456');
    expectLines(LINES, words('appeal_helpline.short_line'));
    mocked.initiateAppealOnBehalf.mockResolvedValue({ appeal_id: B, claim_case_id: C1, current_stage: '1', status: 'open', initiated_on_behalf: true, claim_state: 'appeal_stage_1' });
    fireEvent.click(screen.getByTestId(`helpline-appeal-file-${C1}`));
    expect(await screen.findByTestId('helpline-appeal-filed')).toBeInTheDocument();
  });

  it('the server says there is nothing to tell any more ⇒ the list is read again, and shows what is true', async () => {
    await show(row(C1));
    mocked.sendRefusalReasonCode.mockRejectedValue(new ApiError(409, 'helpline_code.nothing_to_tell', 'RAW'));
    mocked.getHelplineAppealClaims.mockResolvedValue({ member_id: A, claims: [row(C1, { eligibility: 'already_appealed' })] });
    fireEvent.click(screen.getByTestId(`${CODE}-send`));
    await waitFor(() => expectLines(LINES, words('appeal.upheld_final'), words('appeal.external_remedy')));
    // ⭐ …and says why the box went, with the focus there.
    const said = screen.getByText('This request has changed.');
    expect(said).toHaveAttribute('role', 'status');
    expect(said).toHaveFocus();
  });

  it('⭐ the claim leaves the list on the re-read ⇒ the words stay, with the focus', async () => {
    await show(row(C1));
    mocked.sendRefusalReasonCode.mockRejectedValue(new ApiError(409, 'helpline_code.nothing_to_tell', 'RAW'));
    mocked.getHelplineAppealClaims.mockResolvedValue({ member_id: A, claims: [] });
    fireEvent.click(screen.getByTestId(`${CODE}-send`));
    await screen.findByTestId('helpline-appeal-none');
    expect(screen.getByText('This request has changed.')).toHaveFocus();
  });

  it('⭐ a refusal on suspicion filed, and the list cannot be read again ⇒ ⛔ "can be appealed until"', async () => {
    await show(row(C1, { appeal_until: '2026-12-30' }));
    expect(screen.getByTestId(`helpline-appeal-readback-${C1}`)).toBeInTheDocument();
    mocked.getHelplineAppealClaims.mockRejectedValue(new Error('network down'));
    mocked.initiateAppealOnBehalf.mockResolvedValue({ appeal_id: B, claim_case_id: C1, current_stage: '1', status: 'open', initiated_on_behalf: true, claim_state: 'appeal_stage_1' });
    fireEvent.click(screen.getByTestId(`helpline-appeal-file-${C1}`));
    await screen.findByTestId('helpline-appeal-error');
    expect(screen.queryByTestId(`helpline-appeal-readback-${C1}`)).toBeNull();
    expectLines(LINES, words('appeal.status_stage1'));
  });

  it('two presses at once send ONE text', async () => {
    const h = held<HelplineCodeSendResponse>();
    mocked.sendRefusalReasonCode.mockReturnValue(h.promise);
    await show(row(C1));
    const button = screen.getByTestId(`${CODE}-send`);
    fireEvent.click(button);
    fireEvent.click(button);
    await waitFor(() => expect(button).toHaveAttribute('aria-disabled', 'true'));
    fireEvent.click(button);
    await h.settle(SENT);
    expect(mocked.sendRefusalReasonCode).toHaveBeenCalledTimes(1);
  });

  it('⭐ two claims: a code told for one says ⛔ about the other', async () => {
    told('membership_had_lapsed');
    await show(row(C1), row(C2));
    await readBack();
    await waitFor(() => expectLines(LINES, words('appeal.refused_lapsed')));
    expectLines(`helpline-appeal-lines-${C2}`, words('appeal_helpline.short_line'));
    expect(screen.getByTestId(`helpline-appeal-code-${C2}`)).toBeInTheDocument();
  });

  it('⭐ the member changes while a send and a check are in flight ⇒ ⛔ of it appears, for the next member or on coming back', async () => {
    mocked.getHelplineAppealClaims.mockImplementation(async (_p, m) => ({ member_id: m, claims: [row(m === A ? C1 : C2)] }));
    const client = createQueryClient();
    const at = (memberId: string, identityConfirmed = true) => (
      <QueryClientProvider client={client}><HelplineAppeal pariwarId={P} memberId={memberId} identityConfirmed={identityConfirmed} /></QueryClientProvider>
    );
    const view = render(at(A));
    const check = held<RefusalReasonVerifyResponse>();
    mocked.verifyRefusalReasonCode.mockReturnValue(check.promise);
    await screen.findByTestId(CODE);
    await readBack();
    await waitFor(() => expect(mocked.verifyRefusalReasonCode).toHaveBeenCalled());
    view.rerender(at(B));
    await screen.findByTestId(`helpline-appeal-lines-${C2}`);
    await check.settle({ verified: true, refusal_reason: 'membership_had_lapsed', claim_state: 'denied' });
    // …and a SEND still on its way.
    const send = held<HelplineCodeSendResponse>();
    mocked.sendRefusalReasonCode.mockReturnValueOnce(send.promise);
    fireEvent.click(screen.getByTestId(`helpline-appeal-code-${C2}-send`));
    view.rerender(at(A));
    await screen.findByTestId(LINES);
    await send.settle(SENT);
    expect(screen.queryByTestId(`${CODE}-sent`)).toBeNull();
    view.rerender(at(B));
    await screen.findByTestId(`helpline-appeal-lines-${C2}`);
    expect(screen.queryByTestId(`helpline-appeal-code-${C2}-sent`)).toBeNull();
    expectLines(`helpline-appeal-lines-${C2}`, words('appeal_helpline.short_line'));
    view.rerender(at(A));
    await screen.findByTestId(LINES);
    expectLines(LINES, words('appeal_helpline.short_line'));
    expect(screen.queryByTestId(`${CODE}-sent`)).toBeNull();
    // Told, then the read-back is taken back: gone.
    told('membership_had_lapsed');
    await readBack();
    await waitFor(() => expectLines(LINES, words('appeal.refused_lapsed')));
    view.rerender(at(A, false));
    view.rerender(at(A));
    await screen.findByTestId(LINES);
    expectLines(LINES, words('appeal_helpline.short_line'));
  });
});

describe('before filing', () => {
  const NAME = 'Asha Devi';
  const show = (memberName: string | null = NAME) => renderWithClient(<HelplinePrefileCheck pariwarId={P} memberId={A} memberName={memberName} />);
  const check = (date: string) => {
    fireEvent.change(screen.getByTestId('helpline-prefile-date'), { target: { value: date } });
    fireEvent.click(screen.getByTestId('helpline-prefile-check'));
  };
  const needs = (code_useful = true): PrefileCheckResponse => ({ needs_checking: true, code_useful });
  async function readBack() {
    fireEvent.click(await screen.findByTestId('helpline-prefile-code-send'));
    fireEvent.change(await screen.findByTestId('helpline-prefile-code-field'), { target: { value: '123456' } });
    fireEvent.click(screen.getByTestId('helpline-prefile-code-check'));
  }

  it('AC6 — nothing to say: the date that was checked and ONE staff sentence; ⛔ line, ⛔ code', async () => {
    mocked.checkBeforeFiling.mockResolvedValue({ needs_checking: false, code_useful: false });
    show();
    expect(screen.getByTestId('helpline-prefile')).toHaveTextContent('Ask for the date of death, then check our records before you file.');
    check('2026-06-15');
    expect(await screen.findByTestId('helpline-prefile-result')).toHaveTextContent('Checked for a death on 15 June 2026. There is nothing to read out. You can file now.');
    expect(mocked.checkBeforeFiling).toHaveBeenCalledWith(P, A, '2026-06-15');
    expect(screen.queryByTestId('helpline-prefile-general')).toBeNull();
    expect(screen.queryByTestId('helpline-prefile-code')).toBeNull();
  });

  it.each(['joining_fee', 'joining_wait', 'lapse'] as const)('⭐ AC7 — %s: the general line; after the nominee’s code, that line with the name and the "always" line', async (problem) => {
    mocked.checkBeforeFiling.mockResolvedValue(needs());
    mocked.verifyPrefileCode.mockResolvedValue({ verified: true, problem });
    show();
    check('2026-06-15');
    await screen.findByTestId('helpline-prefile-general');
    expectLines('helpline-prefile-general', words('prefile_helpline.general'));
    expect(screen.getByTestId('helpline-prefile-result')).not.toHaveTextContent('nothing to read out');
    await readBack();
    await waitFor(() => expectLines('helpline-prefile-told', words(`prefile_helpline.${problem}`, { member: NAME }), words('prefile_helpline.always')));
    expect(screen.getByTestId('helpline-prefile-told')).toHaveFocus();
    expect(mocked.sendPrefileCode).toHaveBeenCalledWith(P, A, '2026-06-15', 'hi');
    expect(mocked.verifyPrefileCode).toHaveBeenCalledWith(P, A, '2026-06-15', '123456');
    expect(screen.queryByTestId('helpline-prefile-code')).toBeNull();
  });

  it('DL11 and ⛔ name on record: the general line only, ⛔ code', async () => {
    mocked.checkBeforeFiling.mockResolvedValue(needs(false));
    const { unmount } = show();
    check('2026-06-15');
    await screen.findByTestId('helpline-prefile-general');
    expect(screen.queryByTestId('helpline-prefile-code')).toBeNull();
    unmount();
    mocked.checkBeforeFiling.mockResolvedValue(needs(true));
    show(null);
    check('2026-06-15');
    await screen.findByTestId('helpline-prefile-general');
    expect(screen.queryByTestId('helpline-prefile-code')).toBeNull();
  });

  it('AC11 — before filing the refusals send the operator back to the line above', async () => {
    mocked.checkBeforeFiling.mockResolvedValue(needs());
    mocked.sendPrefileCode.mockResolvedValueOnce({ sent: false, mobile_masked: null });
    show();
    check('2026-06-15');
    fireEvent.click(await screen.findByTestId('helpline-prefile-code-send'));
    expect(await screen.findByTestId('helpline-prefile-code-note')).toHaveTextContent('No code can be sent for this request. Read only the line above.');
    mocked.sendPrefileCode.mockRejectedValueOnce(new ApiError(503, 'helpline_code.not_available', 'RAW'));
    fireEvent.click(screen.getByTestId('helpline-prefile-code-send'));
    await waitFor(() => expect(screen.getByTestId('helpline-prefile-code-note')).toHaveTextContent('Codes cannot be sent just now. Read only the line above.'));
  });

  it('⭐ the date is changed ⇒ the result, the code and what was told are gone; a late answer for the old date ⛔ appears', async () => {
    mocked.checkBeforeFiling.mockResolvedValueOnce(needs());
    mocked.verifyPrefileCode.mockResolvedValueOnce({ verified: true, problem: 'lapse' });
    show();
    check('2026-06-15');
    await readBack();
    await screen.findByTestId('helpline-prefile-told');
    fireEvent.change(screen.getByTestId('helpline-prefile-date'), { target: { value: '2026-06-14' } });
    for (const id of ['result', 'general', 'told', 'code']) expect(screen.queryByTestId(`helpline-prefile-${id}`), id).toBeNull();
    const late = held<PrefileCheckResponse>();
    mocked.checkBeforeFiling.mockReturnValueOnce(late.promise);
    fireEvent.click(screen.getByTestId('helpline-prefile-check'));
    fireEvent.change(screen.getByTestId('helpline-prefile-date'), { target: { value: '2026-06-13' } });
    await late.settle(needs());
    expect(screen.queryByTestId('helpline-prefile-result')).toBeNull();
    // …and a code checked for the old date.
    mocked.checkBeforeFiling.mockResolvedValue(needs());
    const lateCode = held<Awaited<ReturnType<typeof api.verifyPrefileCode>>>();
    mocked.verifyPrefileCode.mockReturnValueOnce(lateCode.promise);
    fireEvent.click(screen.getByTestId('helpline-prefile-check'));
    await readBack();
    await waitFor(() => expect(mocked.verifyPrefileCode).toHaveBeenCalledTimes(2));
    check('2026-06-12');
    await screen.findByTestId('helpline-prefile-general');
    await lateCode.settle({ verified: true, problem: 'lapse' });
    expect(screen.queryByTestId('helpline-prefile-told')).toBeNull();
  });

  it('⭐ the result is spoken (its region is there before it) and the focus goes to the line to read', async () => {
    mocked.checkBeforeFiling.mockResolvedValue(needs());
    show();
    const region = screen.getByTestId('helpline-prefile').querySelector('[role="status"]')!;
    expect(region).toBeEmptyDOMElement();
    check('2026-06-15');
    await waitFor(() => expect(region).toHaveTextContent('Checked for a death on 15 June 2026.'));
    expect(screen.getByTestId('helpline-prefile-general')).toHaveFocus();
  });

  it('⭐ "Check our records" again for the same date takes ⛔ nothing away', async () => {
    mocked.checkBeforeFiling.mockResolvedValue(needs());
    mocked.verifyPrefileCode.mockResolvedValue({ verified: true, problem: 'lapse' });
    show();
    check('2026-06-15');
    await readBack();
    await screen.findByTestId('helpline-prefile-told');
    fireEvent.click(screen.getByTestId('helpline-prefile-check'));
    expect(screen.getByTestId('helpline-prefile-told')).toBeInTheDocument();
    expect(mocked.checkBeforeFiling).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['⛔ code worth sending', false, NAME],
    ['⛔ name on record', true, null],
  ] as const)('⭐ the general line alone (%s) is ⛔ asked for again either', async (_l, codeUseful, memberName) => {
    mocked.checkBeforeFiling.mockResolvedValue(needs(codeUseful));
    show(memberName);
    check('2026-06-15');
    await screen.findByTestId('helpline-prefile-general');
    fireEvent.click(screen.getByTestId('helpline-prefile-check'));
    expect(screen.getByTestId('helpline-prefile-general')).toBeInTheDocument();
    expect(mocked.checkBeforeFiling).toHaveBeenCalledTimes(1);
  });

  it('⭐ a late "nothing to tell" for the OLD date asks ⛔ again and leaves the new date’s result', async () => {
    mocked.checkBeforeFiling.mockResolvedValue(needs());
    let refuse!: (err: unknown) => void;
    mocked.sendPrefileCode.mockReturnValueOnce(new Promise((_resolve, reject) => { refuse = reject; }));
    show();
    check('2026-06-15');
    fireEvent.click(await screen.findByTestId('helpline-prefile-code-send'));
    check('2026-06-14');
    await waitFor(() => expect(screen.getByTestId('helpline-prefile-result')).toHaveTextContent('14 June 2026'));
    await act(async () => { refuse(new ApiError(409, 'helpline_code.nothing_to_tell', 'RAW')); });
    expect(mocked.checkBeforeFiling.mock.calls.map((c) => c[2])).toEqual(['2026-06-15', '2026-06-14']);
    expect(screen.getByTestId('helpline-prefile-result')).toHaveTextContent('14 June 2026');
  });

  it('too many checks ⇒ wait, ⛔ "try again"', async () => {
    mocked.checkBeforeFiling.mockRejectedValue(new ApiError(429, 'rate_limit.exceeded', 'RAW'));
    show();
    check('2026-06-15');
    expect(await screen.findByTestId('helpline-prefile-error')).toHaveTextContent('Too many checks for this member. Wait 15 minutes, then try again.');
  });

  it('a date after today is said, ⛔ sent; the check failing is said; a request filed meanwhile ⇒ the records are asked again', async () => {
    show();
    check('2999-01-01');
    expect(await screen.findByTestId('helpline-prefile-error')).toHaveTextContent('The date of death is after today. Check it with the caller.');
    expect(mocked.checkBeforeFiling).not.toHaveBeenCalled();
    mocked.checkBeforeFiling.mockRejectedValueOnce(new ApiError(500, 'internal.error', 'RAW'));
    check('2026-06-15');
    await waitFor(() => expect(screen.getByTestId('helpline-prefile-error')).toHaveTextContent('That could not be checked just now. Try again.'));
    mocked.checkBeforeFiling.mockResolvedValueOnce(needs()).mockResolvedValueOnce({ needs_checking: false, code_useful: false });
    mocked.sendPrefileCode.mockRejectedValueOnce(new ApiError(409, 'helpline_code.nothing_to_tell', 'RAW'));
    fireEvent.click(screen.getByTestId('helpline-prefile-check'));
    fireEvent.click(await screen.findByTestId('helpline-prefile-code-send'));
    await waitFor(() => expect(screen.getByTestId('helpline-prefile-result')).toHaveTextContent('There is nothing to read out. You can file now.'));
  });
});

describe('⭐ AC8 — on the page: ⛔ part of filing', () => {
  const MEMBER: MemberSearchResultItem = {
    memberId: A, state: 'active', name: 'Asha Devi', maskedMobile: '+91·····4210', aadhaarMasked: 'XXXX1234', verificationStrength: 'aadhaar_kyc', designation: null, nomineeSummary: [],
    contributionSection: { status: 'producer_unavailable', producer: 'story-10-24' }, claimSection: { status: 'producer_unavailable', producer: 'epic-6' },
  };

  it('it shows once the read-back is confirmed and leaves when it is taken back or a claim is filed; filing works after a wrong code, and with ⛔ check at all', async () => {
    mocked.searchMembers.mockResolvedValue({ results: [MEMBER, { ...MEMBER, memberId: B, name: 'Bina Kaur' }] } as never);
    mocked.getHelplineAppealClaims.mockResolvedValue({ member_id: A, claims: [] });
    mocked.initiateHelplineClaim.mockResolvedValue({ claimCaseId: C1, state: 'intake_pending', created: true } as never);
    mocked.checkBeforeFiling.mockResolvedValue({ needs_checking: true, code_useful: true });
    mocked.verifyPrefileCode.mockResolvedValue({ verified: false });
    const user = userEvent.setup();
    renderWithClient(<HelplineClaimPage pariwarId={P} />);
    await user.selectOptions(screen.getByLabelText('Search by'), 'pariwar');
    await user.click(screen.getByTestId('member-search-submit'));
    await user.click(await screen.findByTestId(`member-row-${A}`));
    expect(screen.queryByTestId('helpline-prefile')).toBeNull();
    await user.click(screen.getByTestId('readback-confirm-identity'));
    await user.selectOptions(screen.getByTestId('helpline-relationship'), 'spouse');
    // ⛔ check yet: filing is already possible.
    expect(screen.getByTestId('helpline-submit-intake')).toBeEnabled();
    // The read-back taken back: the box goes, and what was typed with it.
    fireEvent.change(screen.getByTestId('helpline-prefile-date'), { target: { value: '2026-06-01' } });
    await user.click(screen.getByTestId('readback-confirm-identity'));
    expect(screen.queryByTestId('helpline-prefile')).toBeNull();
    await user.click(screen.getByTestId('readback-confirm-identity'));
    expect(screen.getByTestId('helpline-prefile-date')).toHaveValue('');
    const box = within(screen.getByTestId('helpline-prefile'));
    fireEvent.change(box.getByTestId('helpline-prefile-date'), { target: { value: '2026-06-15' } });
    await user.click(box.getByTestId('helpline-prefile-check'));
    await user.click(await box.findByTestId('helpline-prefile-code-send'));
    await user.type(await box.findByTestId('helpline-prefile-code-field'), '123456');
    await user.click(box.getByTestId('helpline-prefile-code-check'));
    expect(await box.findByTestId('helpline-prefile-code-note')).toBeInTheDocument();
    expect(screen.getByTestId('helpline-submit-intake')).toBeEnabled();
    // Another member: nothing typed or shown for this one is left.
    await user.click(screen.getByTestId(`member-row-${B}`));
    expect(screen.queryByTestId('helpline-prefile')).toBeNull();
    await user.click(screen.getByTestId('readback-confirm-identity'));
    expect(screen.getByTestId('helpline-prefile-date')).toHaveValue('');
    expect(screen.queryByTestId('helpline-prefile-result')).toBeNull();
    await user.selectOptions(screen.getByTestId('helpline-relationship'), 'spouse');
    await user.click(screen.getByTestId('helpline-submit-intake'));
    expect(await screen.findByTestId('helpline-intake-result')).toBeInTheDocument();
    expect(screen.queryByTestId('helpline-prefile')).toBeNull();
  }, 15_000);
});

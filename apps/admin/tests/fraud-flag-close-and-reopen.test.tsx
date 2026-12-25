// Story 6.22f (AC4, AC5a, AC6, AC15; DL3, DL4, DL12) — the investigation panel's two new acts and the approvers' line. The api client
// is mocked; the real hooks run.
//
//   · the CLOSE: offered on the server's word; disabled WITH its reason; a note required; its OWN step-up context; every refusal in
//     words; the result takes focus; a lost response offers the check, which re-sends the SAME step;
//   · the RE-OPEN: the approved words; the closer and the already-re-opened lines; its own step-up context;
//   · one act at a time; a close does ⛔ remove another District Admin's finding form, and ⛔ reads as a finding;
//   · `<FraudFlagLine>`: the approved sentences, word for word; the helpline's two new statuses.

import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
  FRAUD_FLAG_CLOSE_STEP_UP_CONTEXT,
  FRAUD_FLAG_REOPEN_STEP_UP_CONTEXT,
  FRAUD_INVESTIGATION_ERROR_CODES,
  type FraudFlagHistory,
  type FraudInvestigationResponse,
} from '@twt/contracts';

import * as api from '../src/api/client.js';
import { ApiError } from '../src/api/client.js';
import { FraudFlagLine, fraudFlagBlockedReason } from '../src/modules/claim-verification/FraudFlagLine.js';
import { FraudFlagStepForm } from '../src/modules/claim-verification/FraudFlagStepForm.js';
import { fraudFlagClosureRequiredMessage } from '../src/modules/claim-verification/nominee-errors.js';
import { FraudInvestigationPanel, NOT_AWAITING_APPROVAL_STATES } from '../src/modules/claim-verification/FraudInvestigationPanel.js';
import { fraudInvestigationEn as t } from '../src/modules/claim-verification/i18n-en.js';
import { resolveEn } from '../src/modules/helpline-claims/i18n-en.js';
import { stepUpEn } from '../src/modules/workplaces/i18n-en.js';
import { FRAUD_FLAG_CLOSE_ONLY_CODES, FRAUD_FLAG_REOPEN_ONLY_CODES } from './_fraud-flag-codes.js';
import { renderWithClient } from './_helpers.js';

const CLAIM = '22222222-2222-4222-8222-222222222222';
const STEP = '33333333-3333-4333-8333-333333333333';
const AT = '2026-10-01T05:30:00.000Z';
const CLOSED_AT = '2026-10-04T05:30:00.000Z';

vi.mock('../src/api/client.js', async () => {
  const actual = await vi.importActual<typeof import('../src/api/client.js')>('../src/api/client.js');
  return {
    ...actual,
    getFraudInvestigation: vi.fn(),
    postFraudFinding: vi.fn(),
    postFraudFlagClose: vi.fn(),
    postFraudFlagReopen: vi.fn(),
    requestStepUp: vi.fn(),
    verifyStepUp: vi.fn(),
  };
});
const mocked = vi.mocked(api);

type Step = FraudInvestigationResponse['steps'][number];
const step = (kind: Step['step'], at = AT): Step => ({ step: kind, actor_display: 'Ravi (District Admin)', acted_at: at, alive_confirmation: null, note: { state: 'withheld' } });
const FLAGGED = [step('flagged')];
const CLOSED = [step('flagged'), step('death_confirmed', CLOSED_AT)];

function investigation(steps: Step[], viewer: Partial<FraudInvestigationResponse['viewer']> = {}): FraudInvestigationResponse {
  return {
    claim_case_id: CLAIM,
    claim_state: 'verifier_review',
    steps,
    viewer: { can_record_finding: false, is_flagger: false, can_close_flag: false, close_blocked: null, is_reopener: false, can_reopen: false, reopen_blocked: null, can_release_hold: false, ...viewer },
    refile_hold: null,
  };
}

async function openPanel(first: FraudInvestigationResponse): Promise<void> {
  mocked.getFraudInvestigation.mockResolvedValue(first);
  renderWithClient(<FraudInvestigationPanel pariwarId="p1" claimCaseId={CLAIM} />);
  fireEvent.click(screen.getByTestId('fraud-investigation-disclosure'));
  await screen.findByTestId('fraud-investigation-steps');
}

const closed = (over = {}) => ({ claim_case_id: CLAIM, step_id: STEP, step: 'death_confirmed' as const, claim_state: 'verifier_review', replayed: false, ...over });
const reopened = (over = {}) => ({ claim_case_id: CLAIM, step_id: STEP, claim_state: 'verifier_review', replayed: false, ...over });
const write = (act: 'close' | 'reopen', note = 'I went to the house.') => {
  fireEvent.change(screen.getByTestId(`fraud-flag-${act}-note`), { target: { value: note } });
  fireEvent.click(screen.getByTestId(`fraud-flag-${act}-submit`));
};

beforeEach(() => {
  for (const f of [mocked.getFraudInvestigation, mocked.postFraudFinding, mocked.postFraudFlagClose, mocked.postFraudFlagReopen, mocked.requestStepUp, mocked.verifyStepUp]) f.mockReset();
});

describe('the close — "Confirm the death is real" (AC4)', () => {
  it('offered on the server\'s word only; a blank note is refused in words, ⛔ sent', async () => {
    await openPanel(investigation(FLAGGED, { can_close_flag: true }));
    expect(screen.queryByTestId('fraud-flag-reopen')).toBeNull();
    fireEvent.click(screen.getByTestId('fraud-flag-close-submit'));
    expect(screen.getByRole('alert')).toHaveTextContent(t.close.incomplete);
    expect(screen.getByTestId('fraud-flag-close-note')).toHaveAttribute('aria-invalid', 'true');
    expect(mocked.postFraudFlagClose).not.toHaveBeenCalled();
  });

  it('a viewer the server did ⛔ admit sees the steps and ⛔ form', async () => {
    await openPanel(investigation(FLAGGED));
    expect(screen.queryByTestId('fraud-flag-close')).toBeNull();
  });

  it.each(['certificate_not_accepted', 'inspection_not_complete'] as const)('⭐ `%s` — the button is disabled and DESCRIBED by why', async (why) => {
    await openPanel(investigation(FLAGGED, { can_close_flag: true, close_blocked: why }));
    const submit = screen.getByTestId('fraud-flag-close-submit');
    expect(submit).toBeDisabled();
    expect(document.getElementById(submit.getAttribute('aria-describedby')!)).toHaveTextContent(t.close.blocked[why]!);
  });

  it('⭐ a 403 step-up HOLDS it under the CLOSE\'s own context; verified ⇒ the SAME step is sent, the result takes focus, and the refreshed panel shows the step', async () => {
    await openPanel(investigation(FLAGGED, { can_close_flag: true, can_record_finding: true }));
    mocked.postFraudFlagClose.mockRejectedValueOnce(new ApiError(403, 'auth.step_up_required', 'x')).mockResolvedValueOnce(closed());
    mocked.requestStepUp.mockResolvedValueOnce({ sent: true, expiresInSeconds: 300 });
    mocked.verifyStepUp.mockResolvedValueOnce({ elevated: true, elevatedUntil: AT });
    write('close');
    const hold = await screen.findByTestId('fraud-flag-close-step-up');
    expect(screen.getByTestId('fraud-finding-form')).toBeDisabled(); // ONE act at a time
    fireEvent.click(within(hold).getByRole('button', { name: stepUpEn.send }));
    fireEvent.change(await screen.findByTestId('fraud-flag-close-step-up-code'), { target: { value: '123456' } });
    mocked.getFraudInvestigation.mockResolvedValue(investigation(CLOSED, { can_record_finding: false, reopen_blocked: 'reopener_is_closer' }));
    fireEvent.click(screen.getByTestId('fraud-flag-close-step-up-verify'));
    await waitFor(() => expect(screen.getByTestId('fraud-finding-status')).toHaveTextContent(t.close.done));
    expect(screen.getByTestId('fraud-finding-status')).toHaveFocus();
    expect(mocked.requestStepUp).toHaveBeenCalledWith(FRAUD_FLAG_CLOSE_STEP_UP_CONTEXT);
    const [first, second] = mocked.postFraudFlagClose.mock.calls.map((c) => c[2]);
    expect(second).toEqual(first);
    expect(await screen.findByTestId('fraud-investigation-step-death_confirmed')).toHaveTextContent(t.step['death_confirmed']!);
    expect(screen.queryByTestId('fraud-flag-close')).toBeNull();
    expect(screen.getByTestId('fraud-investigation-reopen-blocked')).toHaveTextContent('You confirmed this death, so someone else must open the doubt again.');
  });

  it('⭐ a close is ⛔ a finding: another District Admin still has the finding form, and "you flagged" is gone (the flag is settled)', async () => {
    await openPanel(investigation(CLOSED, { can_record_finding: true, is_flagger: false }));
    expect(screen.getByTestId('fraud-finding-form')).toBeEnabled();
  });

  it('the flagger is told someone else must settle it while the flag is OPEN, ⛔ once it is closed', async () => {
    await openPanel(investigation(FLAGGED, { is_flagger: true }));
    expect(screen.getByTestId('fraud-investigation-you-flagged')).toHaveTextContent(t.youFlagged);
    document.body.innerHTML = '';
    await openPanel(investigation(CLOSED, { is_flagger: true }));
    expect(screen.queryByTestId('fraud-investigation-you-flagged')).toBeNull();
  });

  it('⭐ a lost response offers ONE check that re-sends the SAME step — even after the refresh took the form away', async () => {
    await openPanel(investigation(FLAGGED, { can_close_flag: true }));
    mocked.postFraudFlagClose.mockRejectedValueOnce(new Error('network down')).mockResolvedValueOnce(closed({ replayed: true }));
    mocked.getFraudInvestigation.mockResolvedValue(investigation(CLOSED));
    write('close');
    await screen.findByTestId('fraud-investigation-step-death_confirmed');
    expect(screen.queryByTestId('fraud-flag-close-form')).toBeNull();
    // ⛔ "could not be recorded" under a history that shows the step; the check stays.
    expect(screen.queryByTestId('fraud-flag-close-refused')).toBeNull();
    // … and the alert that went is ⛔ the last thing heard: the check's help lands in a live region (family 13 (d), CR2-P10).
    const said = screen.getByTestId('fraud-flag-close-check-said');
    expect(said).toHaveAttribute('role', 'status');
    // … and what it says is that the step IS recorded (`6.22f-CR3-W5`; approved — `2026-12-25-635`, dated line, its line 63).
    expect(said.textContent).toBe('This step is now recorded.');
    expect(within(screen.getByTestId('fraud-flag-close-check')).getAllByText(t.stepCheckHelp)).toHaveLength(1); // the help, once, as plain text
    fireEvent.click(screen.getByTestId('fraud-flag-close-check-button'));
    await waitFor(() => expect(screen.getByTestId('fraud-finding-status')).toHaveTextContent(t.stepReplayed));
    const [first, second] = mocked.postFraudFlagClose.mock.calls.map((c) => c[2]);
    expect(second).toEqual(first);
    expect(screen.queryByTestId('fraud-flag-close-refused')).toBeNull();
  });

  it('a lost response and the refresh shows ⛔ close: the generic line stays beside the check', async () => {
    await openPanel(investigation(FLAGGED, { can_close_flag: true }));
    mocked.postFraudFlagClose.mockRejectedValueOnce(new Error('network down'));
    write('close');
    await waitFor(() => expect(mocked.getFraudInvestigation).toHaveBeenCalledTimes(2));
    expect(screen.getByTestId('fraud-flag-close-refused')).toHaveTextContent(t.stepGeneric);
    expect(screen.getByTestId('fraud-flag-close-check-button')).toBeInTheDocument();
    // The live region is there and EMPTY (the alert is what was heard); the help is plain text beside the button.
    expect(screen.getByTestId('fraud-flag-close-check-said')).toBeEmptyDOMElement();
    expect(screen.getByTestId('fraud-flag-close-check')).toHaveTextContent(t.stepCheckHelp);
  });

  it.each([
    [400, 'http.validation'],
    [429, 'rate_limit.exceeded'],
    [409, 'some.code_this_form_does_not_know'],
  ] as const)('⭐ a %s with ⛔ words of its own was answered BEFORE a write: the generic line, ⛔ check, and the form stays as typed (CR2-P7)', async (status, code) => {
    await openPanel(investigation(FLAGGED, { can_close_flag: true, can_record_finding: true }));
    mocked.postFraudFlagClose.mockRejectedValueOnce(new ApiError(status, code, 'x'));
    write('close', 'A note that took a while to write.');
    expect(await screen.findByTestId('fraud-flag-close-refused')).toHaveTextContent(t.stepGeneric);
    await waitFor(() => expect(mocked.getFraudInvestigation).toHaveBeenCalledTimes(2));
    expect(screen.queryByTestId('fraud-flag-close-check')).toBeNull();
    expect(screen.getByTestId('fraud-flag-close-form')).toBeEnabled();
    expect(screen.getByTestId('fraud-flag-close-note')).toHaveValue('A note that took a while to write.');
    expect(screen.getByTestId('fraud-finding-form')).toBeEnabled(); // ⛔ the other acts locked on a write that never was
    expect(document.body.textContent).not.toContain(code);
  });

  it.each([408, 502] as const)('the CONTROL — a %s says ⛔ either way: it stays a lost response, with its check', async (status) => {
    await openPanel(investigation(FLAGGED, { can_close_flag: true }));
    mocked.postFraudFlagClose.mockRejectedValueOnce(new ApiError(status, 'http.upstream', 'x'));
    write('close');
    expect(await screen.findByTestId('fraud-flag-close-check-button')).toBeInTheDocument();
    expect(screen.getByTestId('fraud-flag-close-form')).toBeDisabled();
  });

  it.each([429, 401, 400] as const)('⭐ CR3-P1 — after a LOST response, a "check" answered %s keeps the check: the first send may have been written', async (status) => {
    await openPanel(investigation(FLAGGED, { can_close_flag: true }));
    mocked.postFraudFlagClose
      .mockRejectedValueOnce(new Error('network down'))
      .mockRejectedValueOnce(new ApiError(status, 'x.y', 'x'))
      .mockResolvedValueOnce(closed({ replayed: true }));
    // The refresh shows the step: the first send WAS written.
    mocked.getFraudInvestigation.mockResolvedValue(investigation(CLOSED));
    write('close');
    fireEvent.click(await screen.findByTestId('fraud-flag-close-check-button'));
    await waitFor(() => expect(mocked.postFraudFlagClose).toHaveBeenCalledTimes(2));
    await waitFor(() => expect(screen.getByTestId('fraud-flag-close-check-button')).toBeEnabled());
    // ⛔ "could not be recorded" beside the recorded step, and the check is still there to learn what happened.
    expect(screen.queryByTestId('fraud-flag-close-refused')).toBeNull();
    fireEvent.click(screen.getByTestId('fraud-flag-close-check-button'));
    await waitFor(() => expect(screen.getByTestId('fraud-finding-status')).toHaveTextContent(t.stepReplayed));
    const sent = mocked.postFraudFlagClose.mock.calls.map((c) => c[2]);
    expect(sent[1]).toEqual(sent[0]);
    expect(sent[2]).toEqual(sent[0]);
  });

  it('a form that goes away while busy tells its parent it is ⛔ busy any more (CR2-P6\'s other half)', async () => {
    const onBusy = vi.fn();
    mocked.postFraudFlagClose.mockRejectedValueOnce(new ApiError(403, 'auth.step_up_required', 'x'));
    const view = renderWithClient(
      <FraudFlagStepForm act="close" pariwarId="p1" claimCaseId={CLAIM} offered recorded={false} intro="" blockedReason={null} locked={false} onBusy={onBusy} onDone={() => undefined} />,
    );
    write('close');
    await screen.findByTestId('fraud-flag-close-step-up');
    expect(onBusy).toHaveBeenLastCalledWith(true);
    view.unmount();
    expect(onBusy).toHaveBeenLastCalledWith(false);
  });

  it('⭐ CR3-P2 — the done line follows the state the WRITE answered with, ⛔ the one the page read: refused meanwhile ⇒ the first sentence alone', async () => {
    await openPanel(investigation(FLAGGED, { can_close_flag: true }));
    mocked.postFraudFlagClose.mockResolvedValueOnce(closed({ claim_state: 'denied' }));
    write('close');
    await waitFor(() => expect(screen.getByTestId('fraud-finding-status').textContent).toBe('Recorded: the death is real.'));
  });

  it.each([
    [403, t.refusalForbidden],
    [500, t.refreshError],
  ] as const)('CR3-P3 — a REFRESH answered %s with the steps still on screen: a 403 says they can no longer act here, ⛔ "just now"', async (status, words) => {
    await openPanel(investigation(FLAGGED, { can_close_flag: true }));
    mocked.postFraudFlagClose.mockRejectedValueOnce(new ApiError(409, 'fraud_investigation.district_admin_available', 'x'));
    mocked.getFraudInvestigation.mockRejectedValue(new ApiError(status, 'x.y', 'x'));
    write('close');
    expect((await screen.findByTestId('fraud-investigation-refresh-error')).textContent).toBe(words);
    expect(screen.getByTestId('fraud-investigation-steps')).toBeInTheDocument();
  });

  it('⭐ while a close is held for its step-up the panel cannot be hidden — hiding would unmount the form and drop the step (CR2-P6)', async () => {
    await openPanel(investigation(FLAGGED, { can_close_flag: true }));
    const disclosure = screen.getByTestId('fraud-investigation-disclosure');
    expect(disclosure).toBeEnabled();
    expect(screen.queryByTestId('fraud-investigation-hide-blocked')).toBeNull();
    mocked.postFraudFlagClose.mockRejectedValueOnce(new ApiError(403, 'auth.step_up_required', 'x'));
    write('close');
    await screen.findByTestId('fraud-flag-close-step-up');
    expect(disclosure).toBeDisabled();
    // … and it says why (`6.22f-CR3-W3`; approved — `2026-12-25-635`, dated line, its line 64), as the button's description.
    expect(screen.getByTestId('fraud-investigation-hide-blocked').textContent).toBe('Finish the step below before hiding this.');
    expect(disclosure).toHaveAccessibleDescription('Finish the step below before hiding this.');
    fireEvent.click(disclosure);
    expect(screen.getByTestId('fraud-flag-close-step-up')).toBeInTheDocument();
  });

  it('a lost response keeps the panel open until its check has answered (CR2-P6)', async () => {
    await openPanel(investigation(FLAGGED, { can_close_flag: true }));
    mocked.postFraudFlagClose.mockRejectedValueOnce(new Error('network down')).mockResolvedValueOnce(closed({ replayed: true }));
    mocked.getFraudInvestigation.mockResolvedValue(investigation(CLOSED));
    write('close');
    const check = await screen.findByTestId('fraud-flag-close-check-button');
    expect(screen.getByTestId('fraud-investigation-disclosure')).toBeDisabled();
    fireEvent.click(check);
    await waitFor(() => expect(screen.getByTestId('fraud-finding-status')).toHaveTextContent(t.stepReplayed));
    expect(screen.getByTestId('fraud-investigation-disclosure')).toBeEnabled();
  });

  it.each(['approved', 'settled', 'denied', 'closed'])('⭐ a `%s` claim was ⛔ waiting: once recorded, the done line is its first sentence ALONE (CR2-P9)', async (state) => {
    await openPanel({ ...investigation(FLAGGED, { can_close_flag: true }), claim_state: state });
    mocked.postFraudFlagClose.mockResolvedValueOnce(closed({ claim_state: state }));
    write('close');
    await waitFor(() => expect(screen.getByTestId('fraud-finding-status').textContent).toBe('Recorded: the death is real.'));
  });

  it('a claim still awaiting approval keeps both sentences of the done line', async () => {
    await openPanel(investigation(FLAGGED, { can_close_flag: true }));
    mocked.postFraudFlagClose.mockResolvedValueOnce(closed());
    write('close');
    await waitFor(() => expect(screen.getByTestId('fraud-finding-status').textContent).toBe('Recorded: the death is real. The claim no longer waits.'));
  });

  it('⭐ the admin\'s "not awaiting approval" states ARE the domain\'s `FRAUD_FLAG_NOT_REOPENABLE_STATES` (the admin app cannot import it — CR2-P16)', () => {
    const source = readFileSync(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../packages/domain/src/claim/fraud-flag-approval.ts'), 'utf8');
    const list = /export const FRAUD_FLAG_NOT_REOPENABLE_STATES = \[([^\]]+)\] as const;/.exec(source)?.[1];
    expect(list).toBeDefined();
    const domain = [...list!.matchAll(/'([a-z_0-9]+)'/g)].map((m) => m[1]!);
    expect(domain.length).toBeGreaterThan(0);
    expect([...NOT_AWAITING_APPROVAL_STATES].sort()).toEqual([...domain].sort());
  });

  it.each(['approved', 'settled', 'denied', 'closed'])('a `%s` claim is awaiting ⛔ approval: the first approved sentence ALONE', async (state) => {
    await openPanel({ ...investigation(FLAGGED, { can_close_flag: true }), claim_state: state });
    const form = screen.getByTestId('fraud-flag-close-form');
    expect(form).toHaveTextContent('Use this only when you have checked that the member has died.');
    expect(form).not.toHaveTextContent('goes on to approval');
  });

  it('a claim still awaiting approval keeps both sentences', async () => {
    await openPanel(investigation(FLAGGED, { can_close_flag: true }));
    expect(screen.getByTestId('fraud-flag-close-form')).toHaveTextContent(
      'Use this only when you have checked that the member has died. The claim stops waiting and goes on to approval.',
    );
  });

  it('a 403 that is ⛔ a step-up says a retry cannot succeed', async () => {
    await openPanel(investigation(FLAGGED, { can_close_flag: true }));
    mocked.postFraudFlagClose.mockRejectedValueOnce(new ApiError(403, 'authz.forbidden', 'x'));
    write('close');
    expect(await screen.findByTestId('fraud-flag-close-refused')).toHaveTextContent(t.refusalForbidden);
    expect(screen.queryByTestId('fraud-flag-close-check')).toBeNull();
  });
});

describe('the one-time re-open (AC15; the words are approved — `2026-12-25-638`, dated line)', () => {
  it('⭐ the button and the sentence beside it, word for word; sent under its OWN context; the result is announced', async () => {
    await openPanel(investigation(CLOSED, { can_reopen: true }));
    expect(screen.getByRole('button', { name: 'Open this doubt again' })).toBe(screen.getByTestId('fraud-flag-reopen-submit'));
    expect(screen.getByTestId('fraud-flag-reopen-form')).toHaveTextContent(
      /The death was confirmed on 4 Oct 2026\. If you now have reason to think the member is alive, you can open the doubt again, once\. The claim will wait until it is settled\./,
    );
    mocked.postFraudFlagReopen.mockRejectedValueOnce(new ApiError(403, 'auth.step_up_required', 'x')).mockResolvedValueOnce(reopened());
    mocked.requestStepUp.mockResolvedValueOnce({ sent: true, expiresInSeconds: 300 });
    mocked.verifyStepUp.mockResolvedValueOnce({ elevated: true, elevatedUntil: AT });
    write('reopen', 'The niece says she met him.');
    const hold = await screen.findByTestId('fraud-flag-reopen-step-up');
    fireEvent.click(within(hold).getByRole('button', { name: stepUpEn.send }));
    fireEvent.change(await screen.findByTestId('fraud-flag-reopen-step-up-code'), { target: { value: '123456' } });
    mocked.getFraudInvestigation.mockResolvedValue(investigation([...CLOSED, step('reopened')], { is_reopener: true, can_record_finding: true }));
    fireEvent.click(screen.getByTestId('fraud-flag-reopen-step-up-verify'));
    await waitFor(() => expect(screen.getByTestId('fraud-finding-status')).toHaveTextContent(t.reopen.done));
    expect(mocked.requestStepUp).toHaveBeenCalledWith(FRAUD_FLAG_REOPEN_STEP_UP_CONTEXT);
    expect(await screen.findByTestId('fraud-investigation-you-reopened')).toHaveTextContent(t.youReopened);
    expect(screen.queryByTestId('fraud-flag-close')).toBeNull();
  });

  // This sentence is the first half of an approved line shown ALONE (CR2-P8) — approved in this place too (`2026-12-25-635`, dated line, its line 61).
  it('⭐ the ORIGINAL flagger who opened the doubt again may ⛔ record the finding — and is ⛔ told they can: the first sentence alone (CR2-P8)', async () => {
    await openPanel(investigation([...CLOSED, step('reopened')], { is_flagger: true, is_reopener: true, can_record_finding: false }));
    expect(screen.getByTestId('fraud-investigation-you-reopened').textContent).toBe('You opened this doubt again, so someone else must confirm the death is real.');
    expect(screen.getByTestId('fraud-investigation-you-flagged')).toHaveTextContent(t.youFlagged);
    expect(screen.queryByTestId('fraud-finding-form')).toBeNull();
    expect(document.body.textContent).not.toContain('You can still record a finding');
  });

  it('already opened again once — said word for word, ⛔ form; the finding form stays', async () => {
    await openPanel(investigation([...CLOSED, step('reopened'), step('death_reconfirmed')], { can_record_finding: true, reopen_blocked: 'already_reopened' }));
    expect(screen.getByTestId('fraud-investigation-reopen-blocked')).toHaveTextContent(
      'This doubt has already been opened again once. If the member is alive, a District Admin can still record a finding.',
    );
    expect(screen.queryByTestId('fraud-flag-reopen')).toBeNull();
    expect(screen.getByTestId('fraud-finding-form')).toBeEnabled();
  });
});

describe('every refusal has words (⛔ a raw code, ⛔ the generic line)', () => {
  const flagOnly = ['fraud_investigation.already_flagged'];
  const findingOnly = ['fraud_investigation.finder_is_flagger', 'fraud_investigation.finder_is_closer', 'fraud_investigation.missing_alive_confirmation'];
  it.each([
    ['close', FRAUD_FLAG_REOPEN_ONLY_CODES],
    ['reopen', FRAUD_FLAG_CLOSE_ONLY_CODES],
  ] as const)('⭐ the %s form', (act, others) => {
    const skip = new Set<string>([...flagOnly, ...findingOnly, ...others]);
    const words = { ...t.stepRefusal, ...t[act].refusal };
    for (const code of [...FRAUD_INVESTIGATION_ERROR_CODES.filter((c) => !skip.has(c)), 'admin.display_name_missing']) {
      expect(Object.prototype.hasOwnProperty.call(words, code), code).toBe(true);
    }
  });

  it('⭐ `no_longer_yours` (a doubt someone else ended) reads as any act that is no longer theirs — ⛔ a raw code, ⛔ "just now" (`6.22f-CR3-W1`)', async () => {
    await openPanel(investigation(FLAGGED, { can_close_flag: true }));
    mocked.postFraudFlagClose.mockRejectedValue(new ApiError(409, 'fraud_investigation.no_longer_yours', 'x'));
    write('close');
    expect((await screen.findByTestId('fraud-flag-close-refused')).textContent).toBe('You can no longer act on this claim here. Reload the page.');
    expect(t.close.refusal['fraud_investigation.no_longer_yours']).toBe(t.refusalForbidden);
    expect(screen.queryByTestId('fraud-flag-close-check')).toBeNull();
  });

  it('a typed refusal is shown and the panel refreshes; a note edited after it goes out under the SAME step id', async () => {
    await openPanel(investigation(FLAGGED, { can_close_flag: true }));
    mocked.postFraudFlagClose.mockRejectedValue(new ApiError(409, 'fraud_investigation.district_admin_available', 'x'));
    write('close');
    expect(await screen.findByTestId('fraud-flag-close-refused')).toHaveTextContent(t.close.refusal['fraud_investigation.district_admin_available']!);
    await waitFor(() => expect(mocked.getFraudInvestigation).toHaveBeenCalledTimes(2));
    write('close', 'I went to the house and met the family.');
    await waitFor(() => expect(mocked.postFraudFlagClose).toHaveBeenCalledTimes(2));
    const [first, second] = mocked.postFraudFlagClose.mock.calls.map((c) => c[2] as { step_id: string; note: string });
    expect(second!.step_id).toBe(first!.step_id);
    expect([first!.note, second!.note]).toEqual(['I went to the house.', 'I went to the house and met the family.']);
  });

  it.each([
    [403, t.refusalForbidden],
    [500, t.loadError],
  ] as const)('a read answered %s: a 403 says a retry cannot succeed, anything else "just now" (CR2-P12)', async (status, words) => {
    mocked.getFraudInvestigation.mockRejectedValue(new ApiError(status, 'x.y', 'x'));
    renderWithClient(<FraudInvestigationPanel pariwarId="p1" claimCaseId={CLAIM} />);
    fireEvent.click(screen.getByTestId('fraud-investigation-disclosure'));
    expect((await screen.findByTestId('fraud-investigation-error')).textContent).toBe(words);
  });

  it('in a list of rows the disclosure is named for ITS row, and the name still starts with what is on the button (CR2-P13)', () => {
    renderWithClient(<FraudInvestigationPanel pariwarId="p1" claimCaseId={CLAIM} rowLabel="Under review, Filed on 1 Oct 2026" />);
    const button = screen.getByTestId('fraud-investigation-disclosure');
    expect(button).toHaveAccessibleName(`${button.textContent} : Under review, Filed on 1 Oct 2026`.replace(' : ', ': '));
  });

  it('⛔ row ⇒ the button\'s own text is its name (the verifier console)', () => {
    renderWithClient(<FraudInvestigationPanel pariwarId="p1" claimCaseId={CLAIM} />);
    expect(screen.getByTestId('fraud-investigation-disclosure')).not.toHaveAttribute('aria-label');
  });
});

describe('<FraudFlagLine> — the approvers\' line (DL4; approved words)', () => {
  const flag = (over: Partial<Extract<FraudFlagHistory, { available: true }>> = {}): FraudFlagHistory => ({
    available: true, status: 'none', flagged_at: null, reopened_at: null, closed_at: null, closed_by_display: null, waits_on: null, ...over,
  });
  const cases: [string, FraudFlagHistory, string, boolean][] = [
    ['open', flag({ status: 'flagged', flagged_at: AT, waits_on: 'district_admin' }), 'Waiting — a District Admin must record a finding or confirm the death is real.', true],
    // Review round 2, CR2-D1 — the three lines approved on `2026-12-25-635`'s dated line (its 58–60), word for word.
    ['open, on a claim that is ⛔ awaiting approval', flag({ status: 'flagged', flagged_at: AT, waits_on: 'nothing' }), 'Flagged by the helpline on 1 Oct 2026. The investigation is still open. This claim is not waiting for approval.', true],
    ['open; the only District Admin raised the doubt', flag({ status: 'flagged', flagged_at: AT, waits_on: 'pariwar_admin_or_super_admin' }), 'Waiting — the only District Admin for this district raised the doubt. The Pariwar Admin or the Super Admin must confirm the death is real, or the Super Admin must record a finding.', true],
    [
      'opened again; the only District Admin cannot confirm', flag({ status: 'flagged', flagged_at: AT, reopened_at: CLOSED_AT, waits_on: 'pariwar_admin_or_super_admin' }),
      'Waiting — the doubt was opened again on 4 Oct 2026. This district’s only District Admin cannot confirm the death, so the Pariwar Admin or the Super Admin must confirm it again, or a finding must be recorded.', true,
    ],
    // Follow-up `6.22f-CR3-W2` — a district with ⛔ active District Admin (approved — that dated line's 65–66).
    ['open; the district has ⛔ District Admin', flag({ status: 'flagged', flagged_at: AT, waits_on: 'super_admin' }), 'Waiting — this district has no District Admin. The Super Admin must record a finding or confirm the death is real.', true],
    ['opened again; the district has ⛔ District Admin', flag({ status: 'flagged', flagged_at: AT, reopened_at: CLOSED_AT, waits_on: 'super_admin' }), 'Waiting — the doubt was opened again on 4 Oct 2026. This district has no District Admin, so the Super Admin must record a finding or confirm the death again.', true],
    ['opened again, on a claim that is ⛔ awaiting approval (it was refused meanwhile)', flag({ status: 'flagged', flagged_at: AT, reopened_at: CLOSED_AT, waits_on: 'nothing' }), 'Flagged by the helpline on 1 Oct 2026. The investigation is still open. This claim is not waiting for approval.', true],
    [
      'opened again', flag({ status: 'flagged', flagged_at: AT, reopened_at: CLOSED_AT, waits_on: 'district_admin' }),
      'Waiting — the doubt was opened again on 4 Oct 2026. A District Admin must record a finding, or the death must be confirmed again.', true,
    ],
    [
      'closed', flag({ status: 'closed_death_confirmed', flagged_at: AT, closed_at: CLOSED_AT, closed_by_display: 'Ravi' }),
      'Flagged by the helpline on 1 Oct 2026; Ravi confirmed the death is real on 4 Oct 2026.', false,
    ],
    [
      'closed twice', flag({ status: 'closed_death_confirmed', flagged_at: AT, reopened_at: CLOSED_AT, closed_at: '2026-10-09T05:30:00.000Z', closed_by_display: 'Ravi' }),
      'Flagged by the helpline on 1 Oct 2026; opened again on 4 Oct 2026; Ravi confirmed the death is real on 9 Oct 2026.', false,
    ],
    ['found', flag({ status: 'found', flagged_at: AT }), t.approver.found, false],
    ['a failed read', { available: false }, t.approver.unavailable, true],
  ];
  it.each(cases)('%s', (_label, f, words, blocks) => {
    renderWithClient(<FraudFlagLine flag={f} claimCaseId={CLAIM} />);
    expect(screen.getByTestId(`fraud-flag-${CLAIM}`).textContent).toBe(words);
    expect(fraudFlagBlockedReason(f)).toBe(blocks ? words : null);
  });
  it('⭐ CR2-D1 — the warning colours say "this claim WAITS": ⛔ on a claim that is not awaiting approval', () => {
    const { unmount } = renderWithClient(<FraudFlagLine flag={flag({ status: 'flagged', flagged_at: AT, waits_on: 'nothing' })} claimCaseId={CLAIM} />);
    expect(screen.getByTestId(`fraud-flag-${CLAIM}`).className).not.toContain('status-warn');
    unmount();
    for (const waits_on of ['district_admin', 'pariwar_admin_or_super_admin', 'super_admin'] as const) {
      const view = renderWithClient(<FraudFlagLine flag={flag({ status: 'flagged', flagged_at: AT, waits_on })} claimCaseId={CLAIM} />);
      expect(screen.getByTestId(`fraud-flag-${CLAIM}`).className, waits_on).toContain('status-warn');
      view.unmount();
    }
  });

  it('⭐ CR2-D1 — the raced 409 reads as the line does: by WHO it waits on and whether the doubt was opened again; an unknown reason is the first line', () => {
    const refused = (details?: Record<string, unknown>) => fraudFlagClosureRequiredMessage(new ApiError(409, 'cycle_freeze.fraud_flag_closure_required', 'server words', details));
    expect(refused({ reason: 'flag_open' })).toBe('Waiting — a District Admin must record a finding or confirm the death is real.');
    expect(refused({ reason: 'flag_open', reopened_at: CLOSED_AT })).toBe(
      'Waiting — the doubt was opened again on 4 Oct 2026. A District Admin must record a finding, or the death must be confirmed again.',
    );
    expect(refused({ reason: 'flag_open_no_district_admin' })).toBe('Waiting — the only District Admin for this district raised the doubt. The Pariwar Admin or the Super Admin must confirm the death is real, or the Super Admin must record a finding.');
    expect(refused({ reason: 'flag_open_no_district_admin', reopened_at: CLOSED_AT })).toBe('Waiting — the doubt was opened again on 4 Oct 2026. This district’s only District Admin cannot confirm the death, so the Pariwar Admin or the Super Admin must confirm it again, or a finding must be recorded.');
    expect(refused({ reason: 'flag_open_super_admin_only' })).toBe('Waiting — this district has no District Admin. The Super Admin must record a finding or confirm the death is real.');
    expect(refused({ reason: 'flag_open_super_admin_only', reopened_at: CLOSED_AT })).toBe('Waiting — the doubt was opened again on 4 Oct 2026. This district has no District Admin, so the Super Admin must record a finding or confirm the death again.');
    for (const odd of [undefined, {}, { reason: 'something_new' }, { reason: 'flag_open', reopened_at: 7 }]) expect(refused(odd)).toBe(t.approver.waiting);
    expect(fraudFlagClosureRequiredMessage()).toBe(t.approver.waiting);
  });

  it('⛔ flag ⇒ ⛔ line, and nothing blocks', () => {
    renderWithClient(<FraudFlagLine flag={flag()} claimCaseId={CLAIM} />);
    expect(screen.queryByTestId(`fraud-flag-${CLAIM}`)).toBeNull();
    expect(fraudFlagBlockedReason(flag())).toBeNull();
  });
});

describe('the helpline\'s two new statuses (AC6, AC15; approved words)', () => {
  it('each has its own words, ⛔ a raw key', () => {
    expect(resolveEn('helpline.fraud.status.closed')).toBe('Closed — the death was confirmed');
    expect(resolveEn('helpline.fraud.status.reopened')).toBe('Doubt opened again — waiting for a District Admin');
  });
});

// Story 6.22f (AC10, AC11; DL7, H6) — the hold on a new claim, on staff screens. The api client is mocked; the real hooks run.
//
//   · the District Admin's RELEASE in the investigation panel: on the server's word, the approved words, a required note, every refusal in
//     words, the outcome takes focus, and a waiting release replaces the form;
//   · the HELPLINE's card by the 409's reason: text with the claim id and ⛔ form on the found-alive hold; the 6.19c card otherwise.

import { fireEvent, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { CORRECTION_CLOSURE_NOTE_MAX_CHARS, RefileConfirmationRequest, type FraudInvestigationResponse, type MemberSearchResultItem } from '@twt/contracts';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import * as api from '../src/api/client.js';
import { ApiError } from '../src/api/client.js';
import { FraudInvestigationPanel } from '../src/modules/claim-verification/FraudInvestigationPanel.js';
import { fraudInvestigationEn } from '../src/modules/claim-verification/i18n-en.js';
import { HelplineClaimPage } from '../src/modules/helpline-claims/HelplineClaimPage.js';
import { renderWithClient } from './_helpers.js';

const t = fraudInvestigationEn.release;
const CLAIM = '22222222-2222-4222-8222-222222222222';
const PARIWAR = '99999999-9999-4999-8999-999999999999';
const AT = '2026-10-01T05:30:00.000Z';
const MEMBER: MemberSearchResultItem = {
  memberId: '11111111-1111-4111-8111-111111111111', state: 'active', name: 'Asha Devi', designation: null, maskedMobile: '+91·····4210', aadhaarMasked: 'XXXX1234',
  verificationStrength: 'aadhaar_kyc', nomineeSummary: [],
  contributionSection: { status: 'producer_unavailable', producer: 'story-10-24' }, claimSection: { status: 'producer_unavailable', producer: 'epic-6' },
};

vi.mock('../src/api/client.js', async () => {
  const actual = await vi.importActual<typeof import('../src/api/client.js')>('../src/api/client.js');
  return {
    ...actual,
    getFraudInvestigation: vi.fn(),
    recordRefileConfirmation: vi.fn(),
    searchMembers: vi.fn(async () => ({ results: [MEMBER] })),
    initiateHelplineClaim: vi.fn(),
    recordHelplineOperatorEvent: vi.fn(async () => ({ recorded: true })),
    getNomineeBankStatusHelpline: vi.fn(async () => ({ accounts: [], correctionNeeded: false })),
    getNomineeNameCheck: vi.fn(async () => ({ accounts: [], nomineeNames: [] })),
    getHelplinePeerRequests: vi.fn(async () => ({ items: [] })),
  };
});
const mocked = vi.mocked(api);

const step = (kind: 'flagged' | 'found_innocent') => ({
  step: kind, actor_display: 'Ravi (District Admin)', acted_at: AT, alive_confirmation: kind === 'flagged' ? null : ('in_person' as const), note: { state: 'withheld' as const },
});
const held = (over: { can?: boolean; waiting?: boolean; none?: boolean } = {}): FraudInvestigationResponse => ({
  claim_case_id: CLAIM,
  claim_state: 'closed',
  steps: [step('flagged'), step('found_innocent')],
  viewer: {
    can_record_finding: false, is_flagger: false, can_close_flag: false, close_blocked: null, is_reopener: false, can_reopen: false, reopen_blocked: null,
    can_release_hold: over.can ?? true,
  },
  refile_hold: over.none === true ? null : { open_confirmation: over.waiting ?? false },
});
async function openPanel(first: FraudInvestigationResponse): Promise<void> {
  mocked.getFraudInvestigation.mockResolvedValueOnce(first);
  renderWithClient(<FraudInvestigationPanel pariwarId={PARIWAR} claimCaseId={CLAIM} />);
  fireEvent.click(screen.getByTestId('fraud-investigation-disclosure'));
  await screen.findByTestId('fraud-investigation-steps');
}
const release = (note = 'The death certificate is real this time.') => {
  fireEvent.change(screen.getByTestId('refile-hold-note'), { target: { value: note } });
  fireEvent.click(screen.getByTestId('refile-hold-submit'));
};

beforeEach(() => {
  mocked.getFraudInvestigation.mockReset();
  mocked.recordRefileConfirmation.mockReset();
  mocked.initiateHelplineClaim.mockReset();
});

describe('the District Admin lets one new claim through (H6)', () => {
  it('⭐ the approved words; a blank note is refused in words, ⛔ sent', async () => {
    await openPanel(held());
    expect(screen.getByTestId('refile-hold-form')).toHaveTextContent(
      'The member was found alive on this claim. A new claim for them cannot be filed until you let it through.',
    );
    expect(screen.getByTestId('refile-hold-submit')).toHaveTextContent(/^Let one new claim through$/);
    release('  ');
    expect(screen.getByRole('alert')).toHaveTextContent(t.incomplete);
    expect(screen.getByTestId('refile-hold-note')).toHaveAttribute('aria-invalid', 'true');
    expect(mocked.recordRefileConfirmation).not.toHaveBeenCalled();
  });

  it('⭐ recorded against THIS claim; the outcome takes focus; the refreshed panel says one is waiting and offers ⛔ form', async () => {
    await openPanel(held());
    mocked.recordRefileConfirmation.mockResolvedValueOnce({ confirmation_id: CLAIM, closed_claim_case_id: CLAIM, via: 'district_admin' });
    mocked.getFraudInvestigation.mockResolvedValue(held({ waiting: true }));
    release();
    await waitFor(() => expect(mocked.recordRefileConfirmation).toHaveBeenCalledWith(PARIWAR, CLAIM, 'The death certificate is real this time.'));
    expect(await screen.findByTestId('refile-hold-waiting')).toHaveTextContent(t.waiting);
    expect(screen.queryByTestId('refile-hold-form')).toBeNull();
    const status = screen.getByTestId('fraud-finding-status');
    expect(status).toHaveTextContent(t.done);
    expect(status).toHaveFocus();
  });

  it('offered on the server\'s word only: a verifier sees ⛔ form; a claim that holds nothing shows ⛔ trace', async () => {
    await openPanel(held({ can: false }));
    expect(screen.queryByTestId('refile-hold')).toBeNull();
  });

  it('a claim that holds nothing', async () => {
    await openPanel(held({ can: false, none: true }));
    expect(screen.queryByTestId('refile-hold')).toBeNull();
  });

  // ⛔ Built from the copy map (a code the route answers and the map lacks would lose its leg — CR2-P16): the six codes
  // `claims.refile-confirmation.handlers.ts` answers with, and the display-name refusal, WRITTEN OUT.
  it.each([
    ['refile_confirmation.already_confirmed', 409],
    ['refile_confirmation.not_most_recent', 409],
    ['refile_confirmation.district_admin_only', 409],
    ['refile_confirmation.role_not_recordable', 403],
    ['refile_confirmation.not_closed', 409],
    ['refile_confirmation.not_found', 404],
    ['admin.display_name_missing', 409],
  ] as const)('`%s` (its own status, %s) is said in words, ⛔ the code, ⛔ the generic line', async (code, status) => {
    await openPanel(held());
    mocked.getFraudInvestigation.mockResolvedValue(held());
    mocked.recordRefileConfirmation.mockRejectedValueOnce(new ApiError(status, code, 'server words'));
    release();
    const refused = await screen.findByTestId('refile-hold-refused');
    expect(Object.prototype.hasOwnProperty.call(t.refusal, code), code).toBe(true);
    expect(refused).toHaveTextContent(t.refusal[code]!);
    expect(refused).not.toHaveTextContent(t.generic);
    expect(document.body.textContent).not.toContain(code);
  });

  it('the copy map names ⛔ code the route does not answer (the list above is the whole of it)', () => {
    expect(Object.keys(t.refusal)).toHaveLength(7);
  });

  it('⭐ the note takes what the ROUTE takes — its own cap, ⛔ the investigation notes\' 2,000 (CR2-P4)', async () => {
    await openPanel(held());
    const cap = Number(screen.getByTestId('refile-hold-note').getAttribute('maxlength'));
    expect(cap).toBe(CORRECTION_CLOSURE_NOTE_MAX_CHARS);
    // The route's OWN schema, at the cap and one past it — ⛔ a constant compared with itself.
    expect(RefileConfirmationRequest.safeParse({ note: 'x'.repeat(cap) }).success).toBe(true);
    expect(RefileConfirmationRequest.safeParse({ note: 'x'.repeat(cap + 1) }).success).toBe(false);
  });

  it('⭐ a SECOND release from the same panel, in the same words, takes the focus again (family 13 (d); CR2-P11)', async () => {
    await openPanel(held());
    mocked.recordRefileConfirmation.mockResolvedValue({ confirmation_id: CLAIM, closed_claim_case_id: CLAIM, via: 'district_admin' });
    // The release is used up by a filing before the refresh: the form is offered again.
    mocked.getFraudInvestigation.mockResolvedValue(held());
    release();
    const status = screen.getByTestId('fraud-finding-status');
    await waitFor(() => expect(status).toHaveFocus());
    await waitFor(() => expect(screen.getByTestId('refile-hold-form')).toBeEnabled());
    const note = screen.getByTestId('refile-hold-note');
    note.focus();
    expect(note).toHaveFocus();
    release('A second claim, a second reason.');
    await waitFor(() => expect(mocked.recordRefileConfirmation).toHaveBeenCalledTimes(2));
    await waitFor(() => expect(status).toHaveFocus());
    expect(status).toHaveTextContent(t.done);
  });

  it('a lost response: the refresh — ⛔ a blind re-send — says one is waiting, and ⛔ "could not be recorded" beside it', async () => {
    await openPanel(held());
    mocked.getFraudInvestigation.mockResolvedValue(held({ waiting: true }));
    mocked.recordRefileConfirmation.mockRejectedValueOnce(new TypeError('Failed to fetch'));
    const waiting = screen.getByTestId('refile-hold-waiting');
    // Mounted and EMPTY before: what lands in it is a change a screen reader hears (family 13 (d), CR2-P10).
    expect(waiting).toHaveAttribute('role', 'status');
    expect(waiting).toBeEmptyDOMElement();
    release();
    await waitFor(() => expect(waiting).toHaveTextContent(t.waiting));
    expect(screen.queryByTestId('refile-hold-refused')).toBeNull();
    expect(mocked.recordRefileConfirmation).toHaveBeenCalledTimes(1);
  });

  it('a lost response and the refresh shows ⛔ release waiting: the generic line', async () => {
    await openPanel(held());
    mocked.getFraudInvestigation.mockResolvedValue(held());
    mocked.recordRefileConfirmation.mockRejectedValueOnce(new TypeError('Failed to fetch'));
    release();
    expect(await screen.findByTestId('refile-hold-refused')).toHaveTextContent(t.generic);
  });
});

describe('the helpline operator\'s card, by the 409\'s reason (AC11)', () => {
  const refusal = (details: Record<string, unknown>) => new ApiError(409, 'claim.refile_requires_confirmation', 'server words', details);
  async function file(user: ReturnType<typeof userEvent.setup>): Promise<void> {
    await user.selectOptions(screen.getByLabelText('Search by'), 'pariwar');
    await user.click(screen.getByTestId('member-search-submit'));
    await screen.findByTestId(`member-row-${MEMBER.memberId}`);
    await user.click(await screen.findByTestId('readback-confirm-identity'));
    await user.selectOptions(screen.getByTestId('helpline-relationship'), 'spouse');
    await user.click(screen.getByTestId('helpline-submit-intake'));
  }

  it('⭐ found alive: the approved words with the claim id, announced, and ⛔ form; gone once the claim is filed', async () => {
    mocked.initiateHelplineClaim.mockRejectedValueOnce(refusal({ closed_claim_case_id: CLAIM, reason: 'member_found_alive' }));
    const user = userEvent.setup();
    renderWithClient(<HelplineClaimPage pariwarId={PARIWAR} />);
    await file(user);
    const card = await screen.findByTestId('refile-held-card');
    expect(screen.getByTestId('refile-held-announce')).toHaveAttribute('role', 'alert');
    expect(screen.getByTestId('refile-held-announce')).toHaveTextContent(
      `A District Admin must let this claim through before it can be filed — the member was found alive after an earlier claim. Give them this claim id: ${CLAIM}.`,
    );
    expect(card.querySelector('button, textarea, input')).toBeNull();
    expect(screen.queryByTestId('refile-confirmation-card')).toBeNull();
    mocked.initiateHelplineClaim.mockResolvedValueOnce({ claimCaseId: CLAIM, state: 'intake_converged', created: true } as never);
    await user.click(screen.getByTestId('helpline-submit-intake'));
    await screen.findByTestId('helpline-intake-result');
    expect(screen.queryByTestId('refile-held-card')).toBeNull();
  });

  // Review round 3 WITHDREW round 2's CR2-P14 (the card cleared when a new attempt starts): an attempt that fails for another
  // reason does not say whether the claim is still held, and the card is where the operator reads the claim id to pass on.
  it('⭐ an attempt that fails for ANOTHER reason keeps the card and its claim id — it does not say the hold is over', async () => {
    mocked.initiateHelplineClaim.mockRejectedValueOnce(refusal({ closed_claim_case_id: CLAIM, reason: 'member_found_alive' }));
    const user = userEvent.setup();
    renderWithClient(<HelplineClaimPage pariwarId={PARIWAR} />);
    await file(user);
    await screen.findByTestId('refile-held-card');
    mocked.initiateHelplineClaim.mockRejectedValueOnce(new ApiError(500, 'http.internal', 'x'));
    await user.click(screen.getByTestId('helpline-submit-intake'));
    await waitFor(() => expect(mocked.initiateHelplineClaim).toHaveBeenCalledTimes(2));
    expect(screen.getByTestId('refile-held-announce')).toHaveTextContent(CLAIM);
  });

  it('closed for no response (⛔ `reason`): the 6.19c card and its form, unchanged', async () => {
    mocked.initiateHelplineClaim.mockRejectedValueOnce(refusal({ closed_claim_case_id: CLAIM }));
    const user = userEvent.setup();
    renderWithClient(<HelplineClaimPage pariwarId={PARIWAR} />);
    await file(user);
    expect(await screen.findByTestId('refile-confirmation-card')).toBeInTheDocument();
    expect(screen.queryByTestId('refile-held-card')).toBeNull();
  });
});

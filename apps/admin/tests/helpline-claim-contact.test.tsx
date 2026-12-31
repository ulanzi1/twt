// `<HelplineClaimContact>` — Story 6.19a (AC1 / AC8a) container tests. The api client module is mocked (the
// `helpline-certificate-replacement.test.tsx` pattern); the real hooks + Query cache run via `renderWithClient`.

import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { ClaimContactPresenceResponse } from '@twt/contracts';

import * as api from '../src/api/client.js';
import { ApiError } from '../src/api/client.js';
import { HelplineClaimContact } from '../src/modules/helpline-claims/HelplineClaimContact.js';
import { renderWithClient } from './_helpers.js';

const MEMBER_ID = '11111111-1111-1111-1111-111111111111';
const CLAIM_A = '22222222-2222-2222-2222-222222222222';
const V1 = '44444444-4444-4444-4444-444444444444';

function presence(over: Partial<ClaimContactPresenceResponse> = {}): ClaimContactPresenceResponse {
  return {
    claimCaseId: CLAIM_A,
    recorded: false,
    determination: 'not_effective',
    writeMode: 'full',
    nominees: [{ rank: 1, nomineeVersionId: V1, addressPresent: false, relationshipPresent: false, row: 'none' }],
    claimantSide: 'none',
    claimantNomineeVersionId: null,
    claimantIsAnAllowedNominee: false,
    claimantBlockNeeded: false,
    claimantMustBeAuthorisedPerson: false,
    agreement: 'none',
    contactLocale: null,
    missing: 'no_record',
    ...over,
  };
}

vi.mock('../src/api/client.js', async () => {
  const actual = await vi.importActual<typeof import('../src/api/client.js')>('../src/api/client.js');
  return {
    ...actual,
    getDeathCertificateClaimsForMember: vi.fn(),
    getClaimContactPresence: vi.fn(),
    getClaimContactDetails: vi.fn(),
    recordHelplineClaimContact: vi.fn(),
  };
});
const mocked = vi.mocked(api);

function renderCard(onStepUpRequired = vi.fn()) {
  renderWithClient(
    <HelplineClaimContact
      pariwarId="p1"
      memberId={MEMBER_ID}
      identityConfirmed
      onStepUpRequired={onStepUpRequired}
      stepUpRequired={false}
    />,
  );
  return onStepUpRequired;
}

describe('<HelplineClaimContact>', () => {
  beforeEach(() => {
    for (const fn of [
      mocked.getDeathCertificateClaimsForMember,
      mocked.getClaimContactPresence,
      mocked.getClaimContactDetails,
      mocked.recordHelplineClaimContact,
    ]) fn.mockReset();
    mocked.getDeathCertificateClaimsForMember.mockResolvedValue({
      member_id: MEMBER_ID,
      claims: [
        {
          claim_case_id: CLAIM_A,
          claim_state: 'verification_in_progress',
          created_at: '2026-09-01T00:00:00.000Z',
          status: 'awaiting_review',
          replacement_reason: null,
          upload_allowed: false,
          reassurance: null,
          closed_holder_refused: false, closed_member_alive: false,
        },
      ],
    });
    mocked.getClaimContactPresence.mockResolvedValue(presence());
  });

  it('self-suppresses before the member is selected and the read-back confirmed — ⛔ no read fires', () => {
    renderWithClient(
      <HelplineClaimContact pariwarId="p1" memberId={null} identityConfirmed={false} onStepUpRequired={vi.fn()} stepUpRequired={false} />,
    );
    expect(screen.getByTestId('helpline-contact-need-member')).toBeInTheDocument();
    expect(mocked.getClaimContactPresence).not.toHaveBeenCalled();
  });

  it('code review round 2 (6.24a): a CLOSED claim beside the one live claim is ⛔ never listed — the live claim stays the lone auto-pick', async () => {
    mocked.getDeathCertificateClaimsForMember.mockResolvedValue({
      member_id: MEMBER_ID,
      claims: [
        { claim_case_id: CLAIM_A, claim_state: 'verification_in_progress', created_at: '2026-09-01T00:00:00.000Z', status: 'awaiting_review', replacement_reason: null, upload_allowed: false, reassurance: null, closed_holder_refused: false, closed_member_alive: false },
        { claim_case_id: '33333333-3333-3333-3333-333333333333', claim_state: 'closed', created_at: '2026-08-01T00:00:00.000Z', status: 'closed', replacement_reason: null, upload_allowed: false, reassurance: null, closed_holder_refused: false, closed_member_alive: false },
      ],
    });
    renderCard();
    expect(await screen.findByTestId('helpline-contact-missing')).toBeInTheDocument();
    expect(mocked.getClaimContactPresence).toHaveBeenCalledWith('p1', CLAIM_A);
    expect(mocked.getClaimContactPresence).not.toHaveBeenCalledWith('p1', '33333333-3333-3333-3333-333333333333');
  });

  it('⭐ Story 6.22 (DL10 (iii)) — the picker reads `closed_member_alive` (a LISTED claim carrying it says so; the site filters out closed claims, so the argument is wiring, not a reachable state)', async () => {
    const LIVE_B = '44444444-4444-4444-8444-444444444444';
    const row = (id: string, alive: boolean) => ({
      claim_case_id: id, claim_state: 'verification_in_progress', created_at: '2026-09-01T00:00:00.000Z', status: 'awaiting_review' as const,
      replacement_reason: null, upload_allowed: false, reassurance: null, closed_holder_refused: false, closed_member_alive: alive,
    });
    mocked.getDeathCertificateClaimsForMember.mockResolvedValue({ member_id: MEMBER_ID, claims: [row(CLAIM_A, false), row(LIVE_B, true)] });
    renderCard();
    expect((await screen.findByTestId(`helpline-contact-claim-${LIVE_B}`)).closest('label')).toHaveTextContent('Closed — the member was found alive');
    expect(screen.getByTestId(`helpline-contact-claim-${CLAIM_A}`).closest('label')!.textContent).not.toContain('found alive');
  });

  it('⭐ shows what the approval still needs, and ⛔ never fetches the plaintext until asked', async () => {
    renderCard();
    expect(await screen.findByTestId('helpline-contact-missing')).toHaveTextContent(/has not yet given the nominees’ postal addresses/);
    expect(screen.getByTestId('helpline-contact-nominee-1')).toHaveTextContent('address missing');
    expect(mocked.getClaimContactDetails).not.toHaveBeenCalled();
  });

  it('⭐ the agreement is read aloud from the SAME copy the app shows — in Hindi and English', async () => {
    renderCard();
    const box = await screen.findByTestId('helpline-contact-agreement');
    expect(box).toHaveTextContent('मैं सहमति देता/देती हूँ कि ट्रस्ट सहायता के इस अनुरोध के बारे में');
    expect(box).toHaveTextContent(
      'I agree that the Trust may contact me by text message, WhatsApp, phone call or post, about this request for support.',
    );
    // Story 6.37d (`-367` decision 2 / `-368` Q2 A): the old words are gone — ⛔ the nominees, ⛔ "any other means".
    expect(box).not.toHaveTextContent(/the nominees and the claimant named here/);
    expect(box).not.toHaveTextContent(/any other means/);
    expect(box).toHaveTextContent('व्हाट्सएप');
  });

  it.each([
    ['full', true],
    ['add_only', true],
    ['not_writable', false],
  ] as const)('⭐ Story 6.42 (`-714`) — an agreement an EARLIER claimant gave is ⛔ called "on file"; asked again only where the page can record it (%s)', async (writeMode, canAsk) => {
    mocked.getClaimContactPresence.mockResolvedValue(presence({ writeMode, recorded: true, agreement: 'other_claimant', missing: null, claimantSide: 'claimant' }));
    renderCard();
    const line = await screen.findByTestId('helpline-contact-agreement-state');
    expect(line).toHaveTextContent('The agreement on file was given by an earlier claimant. The claimant now on file has not agreed to be contacted, so no text will tell them when there is an answer. If an answer was given and no text went out, it may not be sent later, so please call the claimant.');
    if (canAsk) expect(line).toHaveTextContent('Read the agreement aloud to the claimant now on file. Tick the box only if they are the one on the call.');
    else expect(line).not.toHaveTextContent('Tick the box');
    expect(line).not.toHaveTextContent('agreement to be contacted is on file');
  });

  it('Story 6.42 — the control: an agreement the claimant gave ⇒ the plain line, ⛔ asked again', async () => {
    mocked.getClaimContactPresence.mockResolvedValue(presence({ recorded: true, agreement: 'live', missing: null, claimantSide: 'claimant' }));
    renderCard();
    expect(await screen.findByTestId('helpline-contact-agreement-state')).toHaveTextContent(/^The family’s agreement to be contacted is on file\.$/);
  });

  it('⭐ Story 6.37d (§3.4 "never pre-ticked"): the agreement box starts UNTICKED', async () => {
    renderCard();
    expect(await screen.findByTestId('helpline-contact-agreed')).not.toBeChecked();
  });

  it('⭐ Story 6.37d (WS2 (iii)): a tick over an agreement on the EARLIER wording says the wording did not move', async () => {
    mocked.getClaimContactPresence.mockResolvedValue(presence({ writeMode: 'add_only', recorded: true, agreement: 'live' }));
    mocked.recordHelplineClaimContact.mockResolvedValue({
      presence: presence({ writeMode: 'add_only', recorded: true, agreement: 'live' }),
      agreementRecorded: false,
      agreementIgnored: true,
      agreementOnFileEarlierWording: true,
    });
    renderCard();
    const user = userEvent.setup();
    await user.click(await screen.findByTestId('helpline-contact-agreed'));
    await user.click(screen.getByTestId('helpline-contact-save'));
    expect(await screen.findByTestId('helpline-contact-saved')).toHaveTextContent(
      'Saved. The agreement was already on file, so the tick was not recorded again (the agreement on file is the earlier wording).',
    );
  });

  it('a tick over an agreement on the CURRENT wording keeps the plain ignored line', async () => {
    mocked.getClaimContactPresence.mockResolvedValue(presence({ writeMode: 'add_only', recorded: true, agreement: 'live' }));
    mocked.recordHelplineClaimContact.mockResolvedValue({
      presence: presence({ writeMode: 'add_only', recorded: true, agreement: 'live' }),
      agreementRecorded: false,
      agreementIgnored: true,
      agreementOnFileEarlierWording: false,
    });
    renderCard();
    const user = userEvent.setup();
    await user.click(await screen.findByTestId('helpline-contact-agreed'));
    await user.click(screen.getByTestId('helpline-contact-save'));
    const line = await screen.findByTestId('helpline-contact-saved');
    expect(line).toHaveTextContent('Saved. The agreement was already on file, so the tick was not recorded again.');
    expect(line).not.toHaveTextContent(/earlier wording/);
  });

  it('a first save sends the address BY VERSION ID, the claimant side and the agreement — then announces "saved"', async () => {
    mocked.recordHelplineClaimContact.mockResolvedValue({
      presence: presence({ recorded: true, missing: null, agreement: 'live', claimantSide: 'nominee' }),
      agreementRecorded: true,
      agreementIgnored: false,
      agreementOnFileEarlierWording: false,
    });
    renderCard();
    const user = userEvent.setup();
    await user.type(await screen.findByTestId('helpline-contact-address-1'), '12 Station Road, Kanpur');
    await user.click(screen.getByTestId('helpline-contact-claimant-nominee'));
    await user.selectOptions(screen.getByTestId('helpline-contact-claimant-version'), V1);
    await user.click(screen.getByTestId('helpline-contact-agreed'));
    await user.click(screen.getByTestId('helpline-contact-save'));
    await waitFor(() => expect(mocked.recordHelplineClaimContact).toHaveBeenCalledTimes(1));
    expect(mocked.recordHelplineClaimContact).toHaveBeenCalledWith('p1', CLAIM_A, {
      locale: 'hi',
      nominees: [{ nomineeVersionId: V1, address: '12 Station Road, Kanpur' }],
      claimantNomineeVersionId: V1,
      agreed: true,
    });
    expect(await screen.findByTestId('helpline-contact-saved')).toHaveAttribute('role', 'status');
  });

  it('⭐ a step-up 403 opens the page’s step-up panel and says so — ⛔ never a raw code', async () => {
    mocked.recordHelplineClaimContact.mockRejectedValue(new ApiError(403, 'auth.step_up_required', 'step up'));
    const onStepUp = renderCard();
    const user = userEvent.setup();
    await user.click(await screen.findByTestId('helpline-contact-agreed'));
    await user.click(screen.getByTestId('helpline-contact-save'));
    await waitFor(() => expect(onStepUp).toHaveBeenCalled());
    expect(await screen.findByTestId('helpline-contact-error')).toHaveTextContent(/step-up/);
  });

  it('⭐ an add-only refusal is its own line (the claim was verified; only missing details can be added)', async () => {
    mocked.getClaimContactPresence.mockResolvedValue(presence({ writeMode: 'add_only', recorded: true }));
    mocked.recordHelplineClaimContact.mockRejectedValue(new ApiError(409, 'claim_contact.add_only', 'x'));
    renderCard();
    const user = userEvent.setup();
    expect(await screen.findByTestId('helpline-contact-mode')).toHaveTextContent(/only add what is missing/);
    await user.type(screen.getByTestId('helpline-contact-address-1'), 'Another address');
    await user.click(screen.getByTestId('helpline-contact-save'));
    expect(await screen.findByTestId('helpline-contact-error')).toHaveTextContent(/cannot be changed here/);
  });

  it('an incomplete claimant block is refused locally — ⛔ no request', async () => {
    renderCard();
    const user = userEvent.setup();
    await user.click(await screen.findByTestId('helpline-contact-claimant-someone_else'));
    await user.type(screen.getByTestId('helpline-contact-claimant-name'), 'सुनीता देवी');
    await user.click(screen.getByTestId('helpline-contact-save'));
    expect(await screen.findByTestId('helpline-contact-local-error')).toHaveAttribute('role', 'alert');
    expect(mocked.recordHelplineClaimContact).not.toHaveBeenCalled();
  });

  it('the plaintext read-back fires ONLY on request', async () => {
    mocked.getClaimContactPresence.mockResolvedValue(presence({ recorded: true }));
    mocked.getClaimContactDetails.mockResolvedValue({
      claimCaseId: CLAIM_A,
      nominees: [{ rank: 1, nomineeVersionId: V1, row: 'own', address: '12 Station Road', relationship: null }],
      claimantNomineeVersionId: V1,
      claimant: null,
    });
    renderCard();
    const user = userEvent.setup();
    await user.click(await screen.findByTestId('helpline-contact-show-details'));
    expect(await screen.findByTestId('helpline-contact-details')).toHaveTextContent('12 Station Road');
    expect(mocked.getClaimContactDetails).toHaveBeenCalledTimes(1);
  });

  it('⭐ review 2026-09-29: hiding then re-showing details re-fetches (and so re-AUDITS) — ⛔ never served stale', async () => {
    mocked.getClaimContactPresence.mockResolvedValue(presence({ recorded: true }));
    mocked.getClaimContactDetails.mockResolvedValue({
      claimCaseId: CLAIM_A,
      nominees: [{ rank: 1, nomineeVersionId: V1, row: 'own', address: '12 Station Road', relationship: null }],
      claimantNomineeVersionId: V1,
      claimant: null,
    });
    renderCard();
    const user = userEvent.setup();
    await user.click(await screen.findByTestId('helpline-contact-show-details'));
    await screen.findByTestId('helpline-contact-details');
    await user.click(screen.getByTestId('helpline-contact-hide-details'));
    expect(await screen.findByTestId('helpline-contact-show-details')).toBeInTheDocument();
    await user.click(screen.getByTestId('helpline-contact-show-details'));
    await screen.findByTestId('helpline-contact-details');
    expect(mocked.getClaimContactDetails).toHaveBeenCalledTimes(2);
  });

  it('⭐ review 2026-09-29: "one of the nominees" with none picked is refused locally — ⛔ no silent drop', async () => {
    renderCard();
    const user = userEvent.setup();
    await user.click(await screen.findByTestId('helpline-contact-claimant-nominee'));
    await user.click(screen.getByTestId('helpline-contact-save'));
    expect(await screen.findByTestId('helpline-contact-local-error')).toHaveTextContent('Pick which nominee');
    expect(mocked.recordHelplineClaimContact).not.toHaveBeenCalled();
  });

  it('⭐ review 2026-09-29: the language radio is seeded from what is already on file, ⛔ never a bare Hindi default', async () => {
    mocked.getClaimContactPresence.mockResolvedValue(presence({ contactLocale: 'en' }));
    renderCard();
    await screen.findByTestId('helpline-contact-form');
    await waitFor(() => expect(screen.getByLabelText('English')).toBeChecked());
    expect(screen.getByLabelText('Hindi')).not.toBeChecked();
  });

  it('⭐ review 2026-09-29: an unmapped `missing` reason renders a fallback, ⛔ never blank', async () => {
    mocked.getClaimContactPresence.mockResolvedValue(
      presence({ missing: 'a_future_reason_this_ui_does_not_know_yet' as unknown as ClaimContactPresenceResponse['missing'] }),
    );
    renderCard();
    const node = await screen.findByTestId('helpline-contact-missing');
    expect(node.textContent).not.toBe('');
    expect(node).toHaveTextContent(/still waiting/);
  });

  it('⭐ review 2026-09-29: a non-step-up 403 gets its OWN message — ⛔ never the misleading generic "try again"', async () => {
    mocked.recordHelplineClaimContact.mockRejectedValue(new ApiError(403, 'rbac.geo_scope_denied', 'x'));
    renderCard();
    const user = userEvent.setup();
    await user.click(await screen.findByTestId('helpline-contact-agreed'));
    await user.click(screen.getByTestId('helpline-contact-save'));
    expect(await screen.findByTestId('helpline-contact-error')).toHaveTextContent(/do not have permission/);
  });

  it('⭐ review 2026-09-29: fields are disabled while a save is in flight — no unrelated edit races the reset', async () => {
    let resolveSave!: (v: {
      presence: ClaimContactPresenceResponse;
      agreementRecorded: boolean;
      agreementIgnored: boolean;
      agreementOnFileEarlierWording: boolean;
    }) => void;
    mocked.recordHelplineClaimContact.mockReturnValue(
      new Promise((resolve) => {
        resolveSave = resolve;
      }),
    );
    renderCard();
    const user = userEvent.setup();
    await user.click(await screen.findByTestId('helpline-contact-agreed'));
    await user.click(screen.getByTestId('helpline-contact-save'));
    await waitFor(() => expect(screen.getByTestId('helpline-contact-address-1')).toBeDisabled());
    expect(screen.getByTestId('helpline-contact-agreed')).toBeDisabled();
    resolveSave({
      presence: presence({ recorded: true }),
      agreementRecorded: true,
      agreementIgnored: false,
      agreementOnFileEarlierWording: false,
    });
    await waitFor(() => expect(screen.getByTestId('helpline-contact-address-1')).not.toBeDisabled());
  });
});

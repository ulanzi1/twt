// Story 6.39 — the District Admin's MEMBERSHIP CHECK on the console (Task 6; AC12; DL8, DL9, DL10, DL12).
//
// ⭐ The load-bearing ones:
//   · the control SHOWS the two dates and the comparison the system made — it has ⛔ field to type either, and ⛔
//     control to change the result (N3);
//   · the identity judgment has ⛔ nothing pre-selected; "cannot confirm yet" needs a reason AND a note, and says the
//     claim WAITS — ⛔ never that it is refused;
//   · the control mounts ONLY for `membershipCheckGate.viewer.canCheckMembership` (judged server-side), and is
//     disabled WITH A LINE until a certificate is accepted;
//   · the preview (it opens the date of death — audited) is fetched ONLY when the control is opened;
//   · every refusal is WORDS — the gate's reason on each of the four surfaces, in the copy BigDev approved word for
//     word (`2026-11-21-472` DL12) — ⛔ never a raw code; a `closure.*` refusal shows the API's own plain message;
//   · a stale 409 refetches the preview and the console packet.
// The network is the only thing faked (`api/client.js`, function by function).

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { MEMBERSHIP_CHECK_FEE_OUTCOMES } from '@twt/contracts';
import type { MembershipCheckGateStatus, MembershipCheckPreviewResponse, VerifierConsolePacket, VerifierReviewItem } from '@twt/contracts';

const PARIWAR = '44444444-4444-4444-8444-444444444444';
const CLAIM = '11111111-1111-4111-8111-111111111111';
const CLAIM_2 = '11111111-1111-4111-8111-222222222222';
const REVIEW = '00000000-0000-4000-8000-0000000000ac';
const CHECK = '00000000-0000-4000-8000-0000000000c1';

const routeParams = vi.hoisted(() => ({ claimCaseId: '11111111-1111-4111-8111-111111111111' }));
vi.mock('@tanstack/react-router', () => ({
  useParams: () => ({ pariwarId: PARIWAR, claimCaseId: routeParams.claimCaseId }),
  useNavigate: () => vi.fn(),
}));

const getSession = vi.fn();
const getVerifierConsole = vi.fn();
const getMembershipCheckPreview = vi.fn();
const postMembershipCheck = vi.fn();
const postRenewalReference = vi.fn();
vi.mock('../src/api/client.js', async (importOriginal) => {
  const actual = await importOriginal<Record<string, unknown>>();
  return {
    ...actual,
    getSession: () => getSession(),
    getVerifierConsole: (p: string, c: string) => getVerifierConsole(p, c),
    getMembershipCheckPreview: (p: string, c: string) => getMembershipCheckPreview(p, c),
    postMembershipCheck: (p: string, c: string, b: unknown) => postMembershipCheck(p, c, b),
    postRenewalReference: (p: string, c: string, b: unknown) => postRenewalReference(p, c, b),
  };
});

const { VerifierConsoleRoute, decisionErrorMessage, membershipCheckLoadErrorMessage } = await import('../src/routes/VerifierConsoleRoute.js');
const { MembershipCheckControl, membershipCheckGateWords } = await import('../src/modules/claim-verification/MembershipCheckControl.js');
const { ReasonCodeDropdown, verifierConsoleEn } = await import('../src/modules/claim-verification/index.js');
const { ApiError } = await import('../src/api/client.js');
const { diedWithinJoiningWaitNotShownMessage, feePaidAfterDeathNotShownMessage, lapseGuardMessage, membershipCheckErrorMessage, membershipCheckRequiredMessage } = await import(
  '../src/modules/claim-verification/nominee-errors.js'
);
const { closureErrorText } = await import('../src/modules/correction-closure/errors.js');
const { MEMBERSHIP_CHECK_STALE_CODES } = await import('../src/api/hooks.js');
const t = verifierConsoleEn.membershipCheck;

// ── DL12 — the copy BigDev approved word for word (`2026-11-21-472`). Pinned HERE as literals, so a reword of the
// copy file fails this test rather than silently changing what staff read. ─────────────────────────────────────────
const DL12 = {
  notChecked: 'Membership check needed before approval.',
  stale: 'The certificate changed since the membership check — check again.',
  identity: "The person's identity has not been confirmed.",
  feeConsole:
    'The membership check found the member had not joined (paid the joining fee, or pressed Submit) before the date of death on the certificate. No drive can open for this claim — deny it with the reason "Fee paid, or Submit pressed, after the death".',
  feeFinalVote:
    'The membership check found the member had not joined (paid the joining fee, or pressed Submit) before the date of death on the certificate. No drive can open for this claim — refuse it in the final vote with the reason "Fee paid, or Submit pressed, after the death".',
  feeR9AndClosure: 'The membership check found the member had not joined (paid the joining fee, or pressed Submit) before the date of death on the certificate. No drive can open for this claim.',
  paidBefore: 'Paid before the death',
  paidSameDay: 'Paid on the day of death',
  paidAfter: 'Paid after the death',
  typedIn: 'Typed in at joining, never checked',
  digilocker: 'Checked through DigiLocker',
  reasonLabel: 'Fee paid, or Submit pressed, after the death',
  notShown: 'This reason can be used only when the membership check found the fee was not paid before the date of death, or — for a member judged by the day of Submit — that Submit was on or after the date of death.',
} as const;

/** Story 6.39a (DL7 — `2026-11-27-510`, approved word for word) — the new wait reason's sentence, the same on every surface. */
const BANK_WAIT = "The finance officer recorded the bank's date for a fee — check again.";

/** ⭐ Story 6.39b (DL10 — `2026-12-01-535` item 2, approved word for word). Pinned HERE as literals (a reword fails this test). */
const DL10 = {
  withinConsole:
    'The membership check found the member died within the joining wait. No drive can open for this claim — deny it with the reason "Died within the joining wait".',
  withinFinalVote:
    'The membership check found the member died within the joining wait. No drive can open for this claim — refuse it in the final vote with the reason "Died within the joining wait".',
  withinR9AndClosure: 'The membership check found the member died within the joining wait. No drive can open for this claim.',
  waitNotChecked: 'This membership check was recorded before the joining wait was checked — check again.',
  completed: 'Joining wait: over before the death (the wait was {days} days; its last day was {lastDay}).',
  within: 'Joining wait: the member died within it (the wait was {days} days; its last day was {lastDay}).',
  note: 'The system compares the two dates. You cannot change the result. Record the check; the claim then cannot be approved, and the first approver or the final voter can refuse it with the reason "Died within the joining wait".',
  label: 'Died within the joining wait',
  unreadable: "The member's joining wait could not be read. Please tell the Super Admin.",
  notShown: 'This reason can be used only while the membership check shows the member died within the joining wait.',
} as const;

/**
 * Story 3.17 (DL11 item 3; Decision `2026-11-28-524` item 9, amending `-472` DL12) — the words for a member who joined WITHOUT paying
 * (judged by the day they pressed Submit), and the lines reworded to "joined (paid, or pressed Submit)". Pinned HERE as literals, so a
 * reword of the copy file fails this test rather than silently changing what staff read (code review 2026-11-28, R4).
 */
const SUBMIT = {
  intro:
    'Before any drive opens, check that the member joined (paid the joining fee, or pressed Submit) before the date of death — and, if nobody has checked the identity the member typed in, that the person who died is the member. If you cannot confirm it yet, the claim waits. It is not refused.',
  needsCertificate: 'Accept the death certificate first. The membership check compares its date of death with the day the member joined.',
  heading: 'Joining and date of death',
  pressedOn: 'Submit pressed on',
  before: 'Submit before the death',
  sameDay: 'Submit on the day of death',
  after: 'Submit after the death',
  afterDeathNote: 'No drive can open for this claim. Record the check, then deny the claim with the reason "Fee paid, or Submit pressed, after the death".',
} as const;

type Gate = MembershipCheckGateStatus;
const gate = (over: Partial<Gate> = {}): Gate => ({ available: true, passed: false, reason: 'not_checked', viewer: { canCheckMembership: true }, ...over });

const preview = (over: Partial<MembershipCheckPreviewResponse> = {}): MembershipCheckPreviewResponse => ({
  claim_case_id: CLAIM,
  window_open: true,
  expected_live_review_id: REVIEW,
  date_of_death: '2026-05-01',
  // ⭐ Story 6.39b (TR2) — RE-DATED from 30 April: with the 15-day wait below the default passing claim's death is AFTER the wait.
  fee_paid_on: '2026-04-01',
  submitted_on: null, // Story 3.17 — AC 13 kind (iii)
  fee_receipt_found: true,
  fee_outcome: 'before_death',
  fee_blocks_approval: false,
  identity_required: true,
  kyc_route: 'typed_in_unchecked',
  latest_posting_district: 'Patna',
  latest_designation: 'सहायक अध्यापक', // Story 3.20
  live_check: null,
  gate: { passed: false, reason: 'not_checked' },
  // Story 6.39a — AC5 kind (iii): the two new REQUIRED preview fields (the recorded date; ⛔ bank-date record).
  fee_date_source: 'recorded',
  fee_bank_date: null,
  // ⭐ Story 6.39b (DL7) — the joining wait: over before the death by default.
  joining_wait_found: true,
  joining_wait_days: 15,
  joining_wait_last_day: '2026-04-15',
  joining_wait_outcome: 'wait_completed',
  wait_blocks_approval: false,
  // ⭐ Story 6.39c (AC2) — the lapse: read, and there was none, by default.
  lapse_found: true,
  lapse_outcome: 'not_lapsed',
  lapsed_on: null,
  days_from_lapse_to_death: null,
  lapse_blocks_approval: false,
  lapse_exception_allowed_on: null,
  // Story 6.39d — the app's own records answered; ⛔ a yearly fee.
  lapse_date_source: 'recorded',
  renewal_bank_date: null,
  renewal_entered_on: null,
  lapse_recorded_on: null,
  ...over,
});

const DOCS = [
  { key: 'd1', kind: 'death_certificate', signedUrl: 'https://example.test/cert', contentType: 'image/png' },
  { key: 'd2', kind: 'hospital_record', signedUrl: 'https://example.test/hospital', contentType: 'application/pdf' },
  { key: 'p1', kind: 'ground_inspection_photo', signedUrl: 'https://example.test/photo', contentType: 'image/jpeg' },
] as const;

function renderControl(over: Partial<Parameters<typeof MembershipCheckControl>[0]> = {}) {
  const onSubmit = vi.fn().mockResolvedValue(true);
  const onOpenChange = vi.fn();
  const utils = render(
    <MembershipCheckControl
      gate={gate()}
      certificateAccepted
      open
      onOpenChange={onOpenChange}
      preview={preview()}
      memberRecord={{ name: 'Suresh Patel', dateOfBirth: '1955-03-01' }}
      documents={DOCS}
      onSubmit={onSubmit}
      {...over}
    />,
  );
  return { ...utils, onSubmit, onOpenChange };
}

afterEach(() => {
  cleanup();
  routeParams.claimCaseId = CLAIM;
});

describe('<MembershipCheckControl> — what the staff member is shown (DL8, N3)', () => {
  it('⭐ the two dates, the fee line, the KYC route, the posting, the details on record and EVERY document on the claim', () => {
    renderControl();
    expect(screen.getByTestId('membership-check-date-of-death')).toHaveTextContent('2026-05-01');
    expect(screen.getByTestId('membership-check-fee-paid-on')).toHaveTextContent('2026-04-01'); // Story 6.39b — the re-dated fixture
    expect(screen.getByTestId('membership-check-fee-outcome')).toHaveTextContent(DL12.paidBefore);
    expect(screen.getByTestId('membership-check-kyc-route')).toHaveTextContent(DL12.typedIn);
    expect(screen.getByTestId('membership-check-record-posting')).toHaveTextContent('Patna');
    expect(screen.getByTestId('membership-check-record-name')).toHaveTextContent('Suresh Patel');
    expect(screen.getByTestId('membership-check-record-dob')).toHaveTextContent('1955-03-01');
    const docs = screen.getAllByTestId('membership-check-document');
    expect(docs.map((d) => d.getAttribute('data-kind'))).toEqual(['death_certificate', 'hospital_record', 'ground_inspection_photo']);
    // Each through the console's existing <DocumentPreview>, named by its kind.
    expect(within(docs[0]!).getByTestId('document-preview')).toHaveTextContent(t.documentLabel.death_certificate!);
    expect(within(docs[1]!).getByTestId('document-preview')).toHaveTextContent(t.documentLabel.hospital_record!);
  });

  it('⭐ a KNOWN document kind shows its WORDS even when the packet names the file by its raw type (found in the real-browser pass); an unknown kind falls back to its filename', () => {
    renderControl({
      documents: [
        // The console packet's `preview.filename` IS the raw document type.
        { key: 'd1', kind: 'death_certificate', signedUrl: 'https://example.test/cert', contentType: 'image/png', filename: 'death_certificate' },
        { key: 'd2', kind: 'police_report', signedUrl: 'https://example.test/other', contentType: 'application/pdf', filename: 'FIR-scan.pdf' },
      ],
    });
    const docs = screen.getAllByTestId('membership-check-document');
    expect(within(docs[0]!).getByRole('heading')).toHaveTextContent('Death certificate');
    expect(within(docs[0]!).getByRole('heading').textContent).not.toContain('death_certificate');
    expect(within(docs[1]!).getByRole('heading')).toHaveTextContent('FIR-scan.pdf');
  });

  it.each([
    ['before_death', DL12.paidBefore],
    ['same_day', DL12.paidSameDay],
    ['after_death', DL12.paidAfter],
  ] as const)('the fee line for `%s` is "%s" (DL12) — AC8: the day of death has its OWN words', (fee_outcome, words) => {
    renderControl({ preview: preview({ fee_outcome }) });
    expect(screen.getByTestId('membership-check-fee-outcome')).toHaveTextContent(words);
    expect(screen.getByTestId('membership-check-fee-outcome').getAttribute('data-outcome')).toBe(fee_outcome);
  });

  it('⭐ N3 — the comparison is the SYSTEM\'s: ⛔ date input, ⛔ control that changes the result, and the control says so', () => {
    const { container } = renderControl({ preview: preview({ fee_outcome: 'after_death', fee_blocks_approval: true }) });
    expect(container.querySelectorAll('input[type="date"]')).toHaveLength(0);
    // The ONLY inputs are the identity radios and the note.
    const inputs = [...container.querySelectorAll('input, select, textarea')].map((el) => el.getAttribute('data-testid'));
    expect(inputs).toEqual(['membership-check-identity-confirmed', 'membership-check-identity-not_confirmed', 'membership-check-note']);
    expect(screen.getByTestId('membership-check-body')).toHaveTextContent(t.feeComputed);
    // A fee paid after the death: the control says what follows (record, then deny with the reason) — ⛔ a refusal of its own.
    // ⚠ Story 6.39a: from the RECORDED date (this fixture) the note is the amended one (`2026-11-27-510` DL11, amending
    // `-474` item 3 — record the check, then ask the finance officer or deny); the same exact-text assertion.
    expect(screen.getByTestId('membership-check-fee-after-death-note')).toHaveTextContent(t.feeAfterDeathNoteRecorded);
  });

  it.each([
    ['after_death', true],
    ['same_day', true],
    ['before_death', false],
  ] as const)('AC15 — the record-then-deny note for `%s`: shown %s (`-473` Q1 B — the day of death counts as after; `-474` item 3)', (fee_outcome, shown) => {
    // The server's `fee_blocks_approval` is what the API sends for each outcome (pinned in the API spec's preview leg).
    renderControl({ preview: preview({ fee_outcome, fee_blocks_approval: shown }) });
    const note = screen.queryByTestId('membership-check-fee-after-death-note');
    if (shown) expect(note).toHaveTextContent(t.feeAfterDeathNoteRecorded); // Story 6.39a — the amended note (the recorded date; `-510` DL11)
    else expect(note).toBeNull();
  });

  it('N1 (code review 2026-11-21) — the note follows the SERVER\'s `fee_blocks_approval`, ⛔ a second definition of the blocking outcomes in the console', () => {
    renderControl({ preview: preview({ fee_outcome: 'same_day', fee_blocks_approval: false }) });
    expect(screen.queryByTestId('membership-check-fee-after-death-note')).toBeNull();
    cleanup();
    renderControl({ preview: preview({ fee_outcome: 'before_death', fee_blocks_approval: true }) });
    expect(screen.getByTestId('membership-check-fee-after-death-note')).toHaveTextContent(t.feeAfterDeathNoteRecorded); // Story 6.39a — the amended note (`-510` DL11)
  });

  it('the KYC route in words — DigiLocker (DL12), and the fail-closed routes', () => {
    renderControl({ preview: preview({ kyc_route: 'digilocker', identity_required: false }) });
    expect(screen.getByTestId('membership-check-kyc-route')).toHaveTextContent(DL12.digilocker);
    cleanup();
    renderControl({ preview: preview({ kyc_route: 'no_record' }) });
    expect(screen.getByTestId('membership-check-kyc-route')).toHaveTextContent(t.kycRoute.no_record!);
  });

  it('a posting or a detail that is absent says so (⛔ a blank)', () => {
    renderControl({ preview: preview({ latest_posting_district: null }), memberRecord: { name: null, dateOfBirth: null }, documents: [] });
    for (const id of ['membership-check-record-posting', 'membership-check-record-name', 'membership-check-record-dob']) {
      expect(screen.getByTestId(id)).toHaveTextContent(t.recordUnknown);
    }
    expect(screen.getByTestId('membership-check-documents')).toHaveTextContent(t.documentsNone);
  });

  it('Story 3.20 (`-633` Q3 B) — the latest designation on record; "not on record" when none', () => {
    renderControl({ preview: preview() });
    expect(screen.getByText(t.recordDesignation)).toBeInTheDocument();
    expect(screen.getByTestId('membership-check-record-designation')).toHaveTextContent('सहायक अध्यापक');
    cleanup();
    renderControl({ preview: preview({ latest_designation: null }) });
    expect(screen.getByTestId('membership-check-record-designation')).toHaveTextContent(t.recordUnknown);
  });

  it('the recorded check is shown in words, with who and when', () => {
    renderControl({
      preview: preview({
        live_check: {
          check_id: CHECK,
          fee_outcome: 'same_day',
          joining_wait_outcome: 'within_wait', // Story 6.39b
          lapse_outcome: 'not_lapsed', // Story 6.39c
          identity_required: true,
          identity_outcome: 'not_confirmed',
          identity_reason: 'name_differs',
          has_note: true,
          decided_by_display: 'Anita (District Admin)',
          decided_at: '2026-11-21T06:00:00.000Z',
        },
      }),
    });
    const live = screen.getByTestId('membership-check-live');
    expect(live).toHaveTextContent(DL12.paidSameDay);
    expect(live).toHaveTextContent(t.liveIdentity.not_confirmed!);
    expect(live).toHaveTextContent(t.reasons.name_differs!);
    expect(live).toHaveTextContent('Anita (District Admin)');
  });
});

// ── Story 3.17 (DL8, DL11 item 3; AC 7's console clause) — a member who joined WITHOUT paying (`fee_date_source: 'submitted'`) ──────
// Code review 2026-11-28 (R4): no test rendered this branch, so dropping `|| submitted` from `recordable`, showing the no-payment alert
// for such a member, or reading the outcome words from the wrong map all stayed green.
describe('<MembershipCheckControl> — a member who joined WITHOUT paying (Story 3.17)', () => {
  const submittedPreview = (over: Partial<MembershipCheckPreviewResponse> = {}) =>
    preview({
      fee_date_source: 'submitted',
      fee_receipt_found: false,
      fee_paid_on: null,
      submitted_on: '2026-04-30',
      fee_outcome: 'before_death',
      fee_blocks_approval: false,
      ...over,
    });

  it('⭐ the record form IS shown (the check is recordable), and ⛔ the no-payment alert that tells staff to escalate', () => {
    renderControl({ preview: submittedPreview() });
    expect(screen.getByTestId('membership-check-form')).toBeInTheDocument();
    expect(screen.getByTestId('membership-check-submit')).toBeInTheDocument();
    // The alert is for a joining act that CANNOT be identified — ⛔ for a member who simply joined without paying.
    expect(screen.queryByTestId('membership-check-no-joining-fee')).toBeNull();
    expect(screen.getByTestId('membership-check-body')).not.toHaveTextContent(t.noFeeReceipt);
  });

  it('⭐ the Submit heading, the "Submit pressed on" row with the DAY — ⛔ the fee heading, ⛔ the "paid on" row', () => {
    renderControl({ preview: submittedPreview() });
    expect(screen.getByRole('heading', { name: SUBMIT.heading })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: t.feeHeading })).toBeNull();
    const day = screen.getByTestId('membership-check-submitted-on');
    expect(day).toHaveTextContent('2026-04-30');
    expect(day.previousElementSibling).toHaveTextContent(SUBMIT.pressedOn);
    expect(screen.queryByTestId('membership-check-fee-paid-on')).toBeNull();
    expect(screen.queryByText(t.feePaidOn)).toBeNull();
    // The date of death stays, and the system still makes the comparison (N3).
    expect(screen.getByTestId('membership-check-date-of-death')).toHaveTextContent('2026-05-01');
    expect(screen.getByTestId('membership-check-body')).toHaveTextContent(t.feeComputed);
  });

  it('⭐ ⛔ a fee-date note of any kind: ⛔ the bank-date result note, ⛔ the bank-date line, ⛔ the finance officer\'s record-first note', () => {
    renderControl({ preview: submittedPreview() });
    expect(screen.queryByTestId('membership-check-fee-bank-result-note')).toBeNull();
    expect(screen.queryByTestId('membership-check-fee-bank-date')).toBeNull();
    expect(screen.queryByTestId('membership-check-fee-after-death-note')).toBeNull();
    cleanup();
    // …and with a blocking outcome the ONE note is the Submit note — ⛔ the finance officer's (that officer's list never shows this claim).
    renderControl({ preview: submittedPreview({ fee_outcome: 'after_death', fee_blocks_approval: true }) });
    expect(screen.queryByTestId('membership-check-fee-bank-result-note')).toBeNull();
    expect(screen.queryByTestId('membership-check-fee-bank-date')).toBeNull();
    expect(screen.getByTestId('membership-check-body')).not.toHaveTextContent(t.feeAfterDeathNoteRecorded);
    expect(screen.getByTestId('membership-check-body')).not.toHaveTextContent('finance officer');
  });

  it.each([
    ['before_death', SUBMIT.before, DL12.paidBefore],
    ['same_day', SUBMIT.sameDay, DL12.paidSameDay],
    ['after_death', SUBMIT.after, DL12.paidAfter],
  ] as const)('the outcome line AND the recorded-check line for `%s` are "%s" — ⛔ "%s" (the Submit words, ⛔ the fee words)', (fee_outcome, words, feeWords) => {
    renderControl({
      preview: submittedPreview({
        fee_outcome,
        fee_blocks_approval: fee_outcome !== 'before_death',
        live_check: {
          check_id: CHECK,
          fee_outcome,
          joining_wait_outcome: fee_outcome === 'before_death' ? 'wait_completed' : 'within_wait', // Story 6.39b
          lapse_outcome: 'not_lapsed', // Story 6.39c
          identity_required: true,
          identity_outcome: 'confirmed',
          identity_reason: null,
          has_note: false,
          decided_by_display: 'Anita (District Admin)',
          decided_at: '2026-11-21T06:00:00.000Z',
        },
      }),
    });
    const line = screen.getByTestId('membership-check-fee-outcome');
    expect(line.textContent).toBe(words);
    expect(line.getAttribute('data-outcome')).toBe(fee_outcome);
    const live = screen.getByTestId('membership-check-live');
    expect(live).toHaveTextContent(words);
    expect(live).not.toHaveTextContent(feeWords);
  });

  it.each([
    ['after_death', true],
    ['same_day', true],
    ['before_death', false],
  ] as const)('the after-death note for `%s`: shown %s — the SUBMIT note (⛔ the recorded-date note, whatever the bank-date record says), following the SERVER\'s `fee_blocks_approval`', (fee_outcome, shown) => {
    renderControl({ preview: submittedPreview({ fee_outcome, fee_blocks_approval: shown }) });
    const note = screen.queryByTestId('membership-check-fee-after-death-note');
    if (!shown) {
      expect(note).toBeNull();
      return;
    }
    expect(note!.textContent).toBe(SUBMIT.afterDeathNote);
    expect(note!.textContent).not.toBe(t.feeAfterDeathNoteRecorded); // `fee_bank_date` is `null` here — the recorded-date branch must NOT win
    expect(note!.getAttribute('data-source')).toBe('submitted');
  });

  it('⭐ the form is USABLE: confirming the identity and pressing the button sends the judgment (the submit path re-checks `recordable` too)', async () => {
    const { onSubmit } = renderControl({ preview: submittedPreview() });
    fireEvent.click(screen.getByTestId('membership-check-identity-confirmed'));
    fireEvent.click(screen.getByTestId('membership-check-submit'));
    await waitFor(() => expect(onSubmit).toHaveBeenCalledWith({ identity_outcome: 'confirmed' }));
    expect(screen.queryByTestId('membership-check-incomplete')).toBeNull();
  });

  it('a Submit day that is NOT on record says so (⛔ a blank), and a comparison with ⛔ outcome has ⛔ form (fail closed)', () => {
    renderControl({ preview: submittedPreview({ submitted_on: null, fee_outcome: null }) });
    expect(screen.getByRole('heading', { name: SUBMIT.heading })).toBeInTheDocument();
    expect(screen.getByTestId('membership-check-submitted-on')).toHaveTextContent(t.recordUnknown);
    expect(screen.queryByTestId('membership-check-fee-outcome')).toBeNull();
    expect(screen.queryByTestId('membership-check-form')).toBeNull();
    // The no-payment alert is still ⛔ shown: this is a Submit-joiner whose day is missing, ⛔ a joining act that cannot be identified.
    expect(screen.queryByTestId('membership-check-no-joining-fee')).toBeNull();
  });

  it('⭐ the control for the OTHER branch: a member who joined by paying still reads the fee words, and a joining act that cannot be identified still alerts', () => {
    renderControl({ preview: preview({ fee_outcome: 'after_death', fee_blocks_approval: true }) });
    expect(screen.getByRole('heading', { name: t.feeHeading })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: SUBMIT.heading })).toBeNull();
    expect(screen.getByTestId('membership-check-fee-outcome').textContent).toBe(DL12.paidAfter);
    expect(screen.queryByTestId('membership-check-submitted-on')).toBeNull();
    cleanup();
    renderControl({ preview: preview({ fee_receipt_found: false, fee_paid_on: null, fee_outcome: null }) });
    expect(screen.getByTestId('membership-check-no-joining-fee')).toHaveTextContent(t.noFeeReceipt);
    expect(screen.queryByTestId('membership-check-form')).toBeNull();
  });

  it('⭐ the Submit words are in the copy file WORD FOR WORD, and the two outcome maps have the SAME keys — and those are the contract\'s three outcomes', () => {
    expect(t.submitHeading).toBe(SUBMIT.heading);
    expect(t.submitPressedOn).toBe(SUBMIT.pressedOn);
    expect(t.submitOutcome).toEqual({ before_death: SUBMIT.before, same_day: SUBMIT.sameDay, after_death: SUBMIT.after });
    expect(t.submitAfterDeathNote).toBe(SUBMIT.afterDeathNote);
    // Both maps are `Record<string, string>`: a key added to one (or dropped from the other) would type-check and read as `undefined`.
    expect(Object.keys(t.submitOutcome).sort()).toEqual(Object.keys(t.feeOutcome).sort());
    expect(Object.keys(t.submitOutcome).sort()).toEqual([...MEMBERSHIP_CHECK_FEE_OUTCOMES].sort());
  });

  it('⭐ the reworded lines — the intro, "Accept the death certificate first" (shown AND as the refusal) — are in the copy file word for word, and on the screen', () => {
    expect(t.intro).toBe(SUBMIT.intro);
    expect(t.needsCertificate).toBe(SUBMIT.needsCertificate);
    expect(t.refused.certificate_not_accepted).toBe(SUBMIT.needsCertificate);
    expect(membershipCheckErrorMessage(new ApiError(409, 'membership_check.certificate_not_accepted', 'server'))).toBe(SUBMIT.needsCertificate);
    renderControl({ certificateAccepted: false, open: false, preview: undefined });
    expect(screen.getByTestId('membership-check-control')).toHaveTextContent(SUBMIT.intro);
    expect(screen.getByTestId('membership-check-needs-certificate').textContent).toBe(SUBMIT.needsCertificate);
  });
});

describe('<MembershipCheckControl> — the identity judgment (DL8)', () => {
  it('⭐ ⛔ nothing is pre-selected; the advisory criterion is shown; an empty submit is REFUSED IN WORDS and sends nothing', () => {
    const { onSubmit } = renderControl();
    expect((screen.getByTestId('membership-check-identity-confirmed') as HTMLInputElement).checked).toBe(false);
    expect((screen.getByTestId('membership-check-identity-not_confirmed') as HTMLInputElement).checked).toBe(false);
    expect(screen.getByTestId('membership-check-criterion')).toHaveTextContent(t.identityCriterion);
    // The criterion DESCRIBES the group (it is read with the question).
    expect(screen.getByTestId('membership-check-identity').getAttribute('aria-describedby')).toBe('membership-check-criterion');
    fireEvent.click(screen.getByTestId('membership-check-submit'));
    const alert = screen.getByTestId('membership-check-incomplete');
    expect(alert.getAttribute('role')).toBe('alert');
    expect(alert).toHaveTextContent(t.incompleteIdentity);
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('⭐ `confirmed` submits exactly that — ⛔ a date, ⛔ an outcome of the comparison; a note is optional', async () => {
    const { onSubmit } = renderControl();
    fireEvent.click(screen.getByTestId('membership-check-identity-confirmed'));
    fireEvent.click(screen.getByTestId('membership-check-submit'));
    await waitFor(() => expect(onSubmit).toHaveBeenCalledWith({ identity_outcome: 'confirmed' }));
    cleanup();
    const second = renderControl();
    fireEvent.click(screen.getByTestId('membership-check-identity-confirmed'));
    fireEvent.change(screen.getByTestId('membership-check-note'), { target: { value: '  Seen with the certificate.  ' } });
    fireEvent.click(screen.getByTestId('membership-check-submit'));
    await waitFor(() => expect(second.onSubmit).toHaveBeenCalledWith({ identity_outcome: 'confirmed', note: 'Seen with the certificate.' }));
  });

  it('⭐ "cannot confirm yet" offers EXACTLY the four reasons (⛔ none pre-selected), needs one AND a note, and says the claim WAITS', async () => {
    const { onSubmit } = renderControl();
    expect(screen.queryByTestId('membership-check-reasons')).toBeNull();
    fireEvent.click(screen.getByTestId('membership-check-identity-not_confirmed'));
    const reasons = within(screen.getByTestId('membership-check-reasons')).getAllByRole('radio') as HTMLInputElement[];
    expect(reasons.map((r) => r.value)).toEqual(['name_differs', 'age_or_birth_date_differs', 'document_unreadable', 'other']);
    expect(reasons.every((r) => !r.checked)).toBe(true);
    const help = screen.getByTestId('membership-check-not-confirmed-help');
    expect(help).toHaveTextContent(t.notConfirmedHelp);
    expect(help.textContent).toMatch(/waits/);
    expect(help.textContent).toMatch(/not refused/);

    // ⛔ reason, ⛔ note ⇒ refused in words.
    fireEvent.click(screen.getByTestId('membership-check-submit'));
    expect(screen.getByTestId('membership-check-incomplete')).toHaveTextContent(t.incompleteNotConfirmed);
    // A reason alone is ⛔ enough…
    fireEvent.click(screen.getByTestId('membership-check-reason-age_or_birth_date_differs'));
    fireEvent.click(screen.getByTestId('membership-check-submit'));
    expect(onSubmit).not.toHaveBeenCalled();
    // …nor is a whitespace note.
    fireEvent.change(screen.getByTestId('membership-check-note'), { target: { value: '   ' } });
    fireEvent.click(screen.getByTestId('membership-check-submit'));
    expect(onSubmit).not.toHaveBeenCalled();
    fireEvent.change(screen.getByTestId('membership-check-note'), { target: { value: 'The certificate gives 1962; the record says 1955.' } });
    // The refusal clears itself once the form is valid.
    expect(screen.queryByTestId('membership-check-incomplete')).toBeNull();
    fireEvent.click(screen.getByTestId('membership-check-submit'));
    await waitFor(() =>
      expect(onSubmit).toHaveBeenCalledWith({
        identity_outcome: 'not_confirmed',
        identity_reason: 'age_or_birth_date_differs',
        note: 'The certificate gives 1962; the record says 1955.',
      }),
    );
  });

  it('an identity that is ALREADY checked has nothing to judge: ⛔ radios, a line saying so, and the submit sends `not_required`', async () => {
    const { onSubmit } = renderControl({ preview: preview({ identity_required: false, kyc_route: 'digilocker' }) });
    expect(screen.queryByTestId('membership-check-identity')).toBeNull();
    expect(screen.getByTestId('membership-check-identity-not-required')).toHaveTextContent(t.identityNotRequired);
    fireEvent.click(screen.getByTestId('membership-check-submit'));
    await waitFor(() => expect(onSubmit).toHaveBeenCalledWith({ identity_outcome: 'not_required' }));
  });

  it('a different certificate review is a different judgement: the form starts again', () => {
    const { rerender, onSubmit, onOpenChange } = renderControl();
    fireEvent.click(screen.getByTestId('membership-check-identity-not_confirmed'));
    fireEvent.change(screen.getByTestId('membership-check-note'), { target: { value: 'half-typed' } });
    rerender(
      <MembershipCheckControl
        gate={gate()}
        certificateAccepted
        open
        onOpenChange={onOpenChange}
        preview={preview({ expected_live_review_id: '00000000-0000-4000-8000-0000000000ad' })}
        memberRecord={{ name: 'Suresh Patel', dateOfBirth: '1955-03-01' }}
        documents={DOCS}
        onSubmit={onSubmit}
      />,
    );
    expect((screen.getByTestId('membership-check-identity-not_confirmed') as HTMLInputElement).checked).toBe(false);
    expect((screen.getByTestId('membership-check-note') as HTMLTextAreaElement).value).toBe('');
  });

  it('⭐ 6.39a (K3) — a different BANK-DATE record is a different judgement (the comparison it feeds changed): the form starts again; the SAME record in a fresh preview object is ⛔ a reset', () => {
    const bank = (id: string) => ({ record_id: id, bank_credit_date: '2026-04-28', reason_code: 'other' as const, recorded_by_display: 'Meera', recorded_at: '2026-06-01T05:30:00.000Z' });
    const first = '00000000-0000-4000-8000-0000000000b1';
    const second = '00000000-0000-4000-8000-0000000000b2';
    const { rerender, onSubmit, onOpenChange } = renderControl({ preview: preview({ fee_date_source: 'bank', fee_bank_date: bank(first) }) });
    const ui = (p: MembershipCheckPreviewResponse) => (
      <MembershipCheckControl
        gate={gate()}
        certificateAccepted
        open
        onOpenChange={onOpenChange}
        preview={p}
        memberRecord={{ name: 'Suresh Patel', dateOfBirth: '1955-03-01' }}
        documents={DOCS}
        onSubmit={onSubmit}
      />
    );
    fireEvent.click(screen.getByTestId('membership-check-identity-not_confirmed'));
    fireEvent.change(screen.getByTestId('membership-check-note'), { target: { value: 'half-typed' } });
    // The control: a background refetch hands back a NEW preview object for the SAME record — the half-typed judgement stays.
    rerender(ui(preview({ fee_date_source: 'bank', fee_bank_date: bank(first) })));
    expect((screen.getByTestId('membership-check-identity-not_confirmed') as HTMLInputElement).checked).toBe(true);
    expect((screen.getByTestId('membership-check-note') as HTMLTextAreaElement).value).toBe('half-typed');
    // A DIFFERENT record: start again.
    rerender(ui(preview({ fee_date_source: 'bank', fee_bank_date: bank(second) })));
    expect((screen.getByTestId('membership-check-identity-not_confirmed') as HTMLInputElement).checked).toBe(false);
    expect((screen.getByTestId('membership-check-note') as HTMLTextAreaElement).value).toBe('');
    // ⭐ 6.39d — the same for a YEARLY fee's record.
    rerender(ui(preview({ renewal_bank_date: bank(first) })));
    fireEvent.click(screen.getByTestId('membership-check-identity-not_confirmed'));
    fireEvent.change(screen.getByTestId('membership-check-note'), { target: { value: 'half-typed' } });
    expect((screen.getByTestId('membership-check-identity-not_confirmed') as HTMLInputElement).checked).toBe(true);
    rerender(ui(preview({ renewal_bank_date: bank(second) })));
    expect((screen.getByTestId('membership-check-identity-not_confirmed') as HTMLInputElement).checked).toBe(false);
    expect((screen.getByTestId('membership-check-note') as HTMLTextAreaElement).value).toBe('');
  });
});

// ── ⭐ Story 6.39b (AC10; DL7, DL10) — the joining wait in the console ───────────────────────────────────────────────
describe('<MembershipCheckControl> — the joining wait (Story 6.39b)', () => {
  it('⭐ the wait is OVER: the completed line with the member\'s days and the last day — ⛔ the wait note', () => {
    renderControl();
    const line = screen.getByTestId('membership-check-joining-wait');
    expect(line.textContent).toBe('Joining wait: over before the death (the wait was 15 days; its last day was 2026-04-15).');
    expect(line.getAttribute('data-outcome')).toBe('wait_completed');
    expect(screen.queryByTestId('membership-check-joining-wait-note')).toBeNull();
  });

  it('⭐ the death WITHIN the wait (the fee passes): the within line and the approved note', () => {
    renderControl({ preview: preview({ joining_wait_last_day: '2026-05-09', joining_wait_outcome: 'within_wait', wait_blocks_approval: true }) });
    expect(screen.getByTestId('membership-check-joining-wait').textContent).toBe(
      'Joining wait: the member died within it (the wait was 15 days; its last day was 2026-05-09).',
    );
    expect(screen.getByTestId('membership-check-joining-wait-note').textContent).toBe(DL10.note);
    // The form is still offered — the staff member RECORDS the check; a person then refuses the claim (N7).
    expect(screen.getByTestId('membership-check-form')).toBeInTheDocument();
  });

  it('⭐ TR11 — a death ON the joining day: within the wait, but the FEE blocks — the fee note shows and ⛔ the wait note (it keys on `wait_blocks_approval`, ⛔ the outcome)', () => {
    renderControl({
      preview: preview({ fee_outcome: 'same_day', fee_blocks_approval: true, joining_wait_outcome: 'within_wait', joining_wait_last_day: '2026-05-15', wait_blocks_approval: false }),
    });
    expect(screen.getByTestId('membership-check-fee-after-death-note')).toBeInTheDocument();
    expect(screen.getByTestId('membership-check-joining-wait').getAttribute('data-outcome')).toBe('within_wait');
    expect(screen.queryByTestId('membership-check-joining-wait-note')).toBeNull();
  });

  it('⭐ the wait cannot be read (`joining_wait_found: false`): an ALERT telling staff to tell the Super Admin, ⛔ wait line and ⛔ form (fail closed — the POST would refuse)', () => {
    renderControl({ preview: preview({ joining_wait_found: false, joining_wait_days: null, joining_wait_last_day: null, joining_wait_outcome: null, wait_blocks_approval: null }) });
    const alert = screen.getByTestId('membership-check-joining-wait-unreadable');
    expect(alert.getAttribute('role')).toBe('alert');
    expect(alert.textContent).toBe(DL10.unreadable);
    expect(screen.queryByTestId('membership-check-joining-wait')).toBeNull();
    expect(screen.queryByTestId('membership-check-form')).toBeNull();
  });

  it('a date of death not yet known (outcome null): ⛔ wait line, ⛔ note', () => {
    renderControl({ preview: preview({ joining_wait_outcome: null, wait_blocks_approval: null }) });
    expect(screen.queryByTestId('membership-check-joining-wait')).toBeNull();
    expect(screen.queryByTestId('membership-check-joining-wait-note')).toBeNull();
  });
});

// ── Story 6.39c — the approved words (`2026-12-26-654` item 3), S1–S11, S14, S15, S17, S18 ────────────────────────────────
const LAPSE = {
  console: 'The membership check found the membership had lapsed before the death. No drive can open for this claim — deny it with the reason "Membership lapsed before the death".',
  finalVote: 'The membership check found the membership had lapsed before the death. No drive can open for this claim — refuse it in the final vote with the reason "Membership lapsed before the death".',
  r9: 'The membership check found the membership had lapsed before the death. No drive can open for this claim.',
  notChecked: 'This membership check was recorded before lapses were checked — check again.',
  note: 'The system works this out from the member\'s record. You cannot change the result. Record the check; the claim then cannot be approved, and the first approver or the final voter can refuse it with the reason "Membership lapsed before the death".',
  unreadable: "The member's record of fees and lapses could not be read. Please tell the Super Admin.",
  label: 'Membership lapsed before the death',
  guard: {
    lapsed_before_death_not_shown: 'This reason can be used only while the membership check shows the membership had lapsed before the death.',
    lapse_reason_required: 'The membership check shows the membership had lapsed before the death. Use the reason "Membership lapsed before the death".',
    lapse_reason_required_escalation:
      'The membership check shows the membership had lapsed before the death. Approve the escalation, then refuse the claim in the final vote with the reason "Membership lapsed before the death".',
    lapse_reason_after_appeal: 'The reason cannot be changed to this one after an appeal.',
    lapse_recheck_pending: 'A trustee asked for a new membership check. The District Admin must record it first.',
    lapse_exception_undecided: 'This family has already used its appeal. A trustee must first decide whether to make an exception.',
    // `2026-12-26-665` — approved word for word.
    membership_check_needed_to_refuse: 'The District Admin must record the membership check before this refusal. It shows whether the membership had lapsed before the death.',
  },
} as const;

describe('Story 6.39c — the lapse on the check, and its refusals (AC2; S1–S18)', () => {
  const lapsed = (over: Partial<MembershipCheckPreviewResponse> = {}) =>
    preview({ lapse_outcome: 'lapsed_within_90_days', lapsed_on: '2026-03-22', days_from_lapse_to_death: 40, lapse_blocks_approval: true, ...over });

  it('S5 — the three result lines; S6 — the note only when the LAPSE is what blocks', () => {
    const { unmount } = renderControl();
    expect(screen.getByTestId('membership-check-lapse').textContent).toBe('Membership: not lapsed on the day of death.');
    expect(screen.queryByTestId('membership-check-lapse-note')).toBeNull();
    unmount();
    const many = renderControl({ preview: lapsed() });
    expect(screen.getByTestId('membership-check-lapse').textContent).toBe('Membership: lapsed on 2026-03-22, 40 days before the death.');
    expect(screen.getByTestId('membership-check-lapse-note').textContent).toBe(LAPSE.note);
    expect(screen.getByTestId('membership-check-form')).toBeInTheDocument(); // staff still RECORD it
    many.unmount();
    const one = renderControl({ preview: lapsed({ lapsed_on: '2026-04-30', days_from_lapse_to_death: 1 }) });
    expect(screen.getByTestId('membership-check-lapse').textContent).toBe('Membership: lapsed on 2026-04-30, the day before the death.');
    one.unmount();
    renderControl({ preview: lapsed({ fee_outcome: 'after_death', fee_blocks_approval: true, lapse_blocks_approval: false }) });
    expect(screen.queryByTestId('membership-check-lapse-note')).toBeNull();
  });

  it('S11 — a trustee\'s exception says so, and the note goes', () => {
    renderControl({ preview: lapsed({ lapse_blocks_approval: false, lapse_exception_allowed_on: '2026-06-02' }) });
    expect(screen.getByTestId('membership-check-lapse-exception').textContent).toBe('A trustee allowed an exception on 2026-06-02. The lapse no longer stops this claim.');
    expect(screen.queryByTestId('membership-check-lapse-note')).toBeNull();
  });

  it('S10 — a record that cannot answer: an alert, ⛔ a result line, ⛔ a form', () => {
    renderControl({ preview: preview({ lapse_found: false, lapse_outcome: null, lapse_blocks_approval: null }) });
    expect(screen.getByRole('alert').textContent).toBe(LAPSE.unreadable);
    expect(screen.queryByTestId('membership-check-lapse')).toBeNull();
    expect(screen.queryByTestId('membership-check-form')).toBeNull();
    expect(t.refused.lapse_unreadable).toBe(LAPSE.unreadable);
  });

  it('S7 — the reason is offered for a denial only', () => {
    const { rerender } = render(<ReasonCodeDropdown outcome="denied" value="" onChange={() => undefined} />);
    expect(screen.getByTestId('reason-option-lapsed_before_death')).toHaveTextContent(LAPSE.label);
    for (const outcome of ['approved', 'escalated'] as const) {
      rerender(<ReasonCodeDropdown outcome={outcome} value="" onChange={() => undefined} />);
      expect(screen.queryByTestId('reason-option-lapsed_before_death')).toBeNull();
    }
  });

  it('S8, S9, S14, S15, S17, S18 — each guard in the approved words on every surface; ⛔ for another status or code', () => {
    expect(t.lapseGuard).toEqual(LAPSE.guard);
    for (const [key, words] of Object.entries(LAPSE.guard)) {
      for (const prefix of ['verifier_decision', 'cycle_freeze', 'r9_voting', 'closure']) expect(lapseGuardMessage(new ApiError(409, `${prefix}.${key}`, 'server')), key).toBe(words);
      expect(decisionErrorMessage(new ApiError(409, `verifier_decision.${key}`, 'server')), key).toBe(words);
    }
    expect(lapseGuardMessage(new ApiError(409, 'cycle_freeze.constructor', 'x'))).toBeUndefined();
    expect(lapseGuardMessage(new ApiError(500, 'cycle_freeze.lapse_recheck_pending', 'x'))).toBeUndefined();
  });
});

describe('<MembershipCheckControl> — when the check cannot be recorded, it says why', () => {
  it('⭐ ⛔ accepted certificate ⇒ DISABLED WITH A LINE: ⛔ disclosure, ⛔ form', () => {
    renderControl({ certificateAccepted: false, open: false, preview: undefined });
    expect(screen.getByTestId('membership-check-needs-certificate')).toHaveTextContent(t.needsCertificate);
    expect(screen.queryByTestId('membership-check-disclosure')).toBeNull();
    expect(screen.queryByTestId('membership-check-form')).toBeNull();
  });

  it('the joining receipt cannot be identified ⇒ an ALERT that says to escalate, and ⛔ form (fail closed)', () => {
    renderControl({ preview: preview({ fee_receipt_found: false, fee_paid_on: null, fee_outcome: null }) });
    const alert = screen.getByTestId('membership-check-no-joining-fee');
    expect(alert.getAttribute('role')).toBe('alert');
    expect(alert).toHaveTextContent(t.noFeeReceipt);
    expect(screen.queryByTestId('membership-check-form')).toBeNull();
    expect(screen.queryByTestId('membership-check-fee-outcome')).toBeNull();
  });

  it('outside the window ⇒ the line, ⛔ form', () => {
    renderControl({ preview: preview({ window_open: false }) });
    expect(screen.getByTestId('membership-check-window-closed')).toHaveTextContent(t.windowClosed);
    expect(screen.queryByTestId('membership-check-form')).toBeNull();
  });

  it('⭐ the lines are ANNOUNCED: loading and "recorded" are `role="status"`; a load error and a refusal are `role="alert"`', () => {
    renderControl({ preview: undefined, loading: true });
    expect(screen.getByTestId('membership-check-loading').getAttribute('role')).toBe('status');
    cleanup();
    renderControl({ preview: undefined, loadError: t.loadError });
    expect(screen.getByTestId('membership-check-load-error').getAttribute('role')).toBe('alert');
    cleanup();
    renderControl({ error: t.refused.stale! });
    const err = screen.getByTestId('membership-check-error');
    expect(err.getAttribute('role')).toBe('alert');
    expect(err).toHaveTextContent(t.refused.stale!);
    cleanup();
    renderControl({ recorded: true });
    const ok = screen.getByTestId('membership-check-recorded');
    expect(ok.getAttribute('role')).toBe('status');
    expect(ok).toHaveTextContent(t.recorded);
    // A refusal is never shown beside "recorded".
    cleanup();
    renderControl({ recorded: true, error: t.refusedGeneric });
    expect(screen.queryByTestId('membership-check-recorded')).toBeNull();
  });

  it('the disclosure has an accessible state, and toggles through the route', () => {
    const { onOpenChange } = renderControl({ open: false, preview: undefined });
    const toggle = screen.getByTestId('membership-check-disclosure');
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(toggle).toHaveTextContent(t.show);
    fireEvent.click(toggle);
    expect(onOpenChange).toHaveBeenCalledWith(true);
    expect(screen.queryByTestId('membership-check-body')).toBeNull();
  });
});

describe('the words of every refusal — ⛔ never a raw code (DL12, G16)', () => {
  const required = (prefix: string, reason: string | undefined) =>
    new ApiError(409, `${prefix}.membership_check_required`, 'server message', reason === undefined ? undefined : { reason });

  it('⭐ the approved copy is in the copy file word for word (DL12)', () => {
    // ⭐ Story 6.39b (TR9) — `approveBlocked` pinned `toEqual` now, `unavailable` included: a missing reason would read as `not_checked`.
    expect(t.approveBlocked).toEqual({
      not_checked: DL12.notChecked, stale: DL12.stale, identity_not_confirmed: DL12.identity, fee_after_death: DL12.feeConsole, bank_date_recorded: BANK_WAIT,
      wait_not_checked: DL10.waitNotChecked, within_joining_wait: DL10.withinConsole,
      lapse_not_checked: LAPSE.notChecked, lapsed_before_death: LAPSE.console, unavailable: t.approveBlocked.unavailable,
    });
    expect(t.approveBlocked.unavailable).toBe('Whether the membership check has passed could not be checked. Reload the page — approval stays unavailable until it can be checked.');
    expect(t.finalVoteGate).toEqual({ not_checked: DL12.notChecked, stale: DL12.stale, identity_not_confirmed: DL12.identity, fee_after_death: DL12.feeFinalVote, bank_date_recorded: BANK_WAIT, wait_not_checked: DL10.waitNotChecked, within_joining_wait: DL10.withinFinalVote, lapse_not_checked: LAPSE.notChecked, lapsed_before_death: LAPSE.finalVote }); // Story 6.39a — kind (v); 6.39b; 6.39c
    expect(t.r9Gate).toEqual({ not_checked: DL12.notChecked, stale: DL12.stale, identity_not_confirmed: DL12.identity, fee_after_death: DL12.feeR9AndClosure, bank_date_recorded: BANK_WAIT, wait_not_checked: DL10.waitNotChecked, within_joining_wait: DL10.withinR9AndClosure, lapse_not_checked: LAPSE.notChecked, lapsed_before_death: LAPSE.r9 }); // Story 6.39a — kind (v); 6.39b; 6.39c
    // ⭐ Story 6.39b — the console's lines, the note, the label, the unreadable line and the guard's words.
    expect(t.joiningWaitOutcome).toEqual({ wait_completed: DL10.completed, within_wait: DL10.within });
    expect(t.joiningWaitNote).toBe(DL10.note);
    expect(t.joiningWaitUnreadable).toBe(DL10.unreadable);
    expect(t.refused.joining_wait_unreadable).toBe(DL10.unreadable);
    expect(verifierConsoleEn.reasonCodes.died_within_joining_wait).toBe(DL10.label);
    expect(t.diedWithinJoiningWaitNotShown).toBe(DL10.notShown);
    expect(t.feeOutcome).toEqual({ before_death: DL12.paidBefore, same_day: DL12.paidSameDay, after_death: DL12.paidAfter });
    expect(t.kycRoute).toMatchObject({ typed_in_unchecked: DL12.typedIn, digilocker: DL12.digilocker });
    expect(verifierConsoleEn.reasonCodes.fee_paid_after_death).toBe(DL12.reasonLabel);
    expect(t.feePaidAfterDeathNotShown).toBe(DL12.notShown);
  });

  it('⭐ the CONSOLE (P1): `decisionErrorMessage` words each reason; a fee paid after the death says to DENY with the reason', () => {
    expect(decisionErrorMessage(required('verifier_decision', 'not_checked'))).toBe(DL12.notChecked);
    expect(decisionErrorMessage(required('verifier_decision', 'stale'))).toBe(DL12.stale);
    expect(decisionErrorMessage(required('verifier_decision', 'identity_not_confirmed'))).toBe(DL12.identity);
    expect(decisionErrorMessage(required('verifier_decision', 'fee_after_death'))).toBe(DL12.feeConsole);
    // An unknown or missing reason falls back to words — ⛔ the code, ⛔ the server's raw message.
    for (const err of [required('verifier_decision', 'something_new'), required('verifier_decision', undefined)]) {
      expect(decisionErrorMessage(err)).toBe(DL12.notChecked);
    }
    expect(decisionErrorMessage(new ApiError(409, 'verifier_decision.fee_paid_after_death_not_shown', 'x'))).toBe(DL12.notShown);
    // ⭐ Story 6.39b — the two new reasons and the twin guard.
    expect(decisionErrorMessage(required('verifier_decision', 'within_joining_wait'))).toBe(DL10.withinConsole);
    expect(decisionErrorMessage(required('verifier_decision', 'wait_not_checked'))).toBe(DL10.waitNotChecked);
    expect(decisionErrorMessage(new ApiError(409, 'verifier_decision.died_within_joining_wait_not_shown', 'x'))).toBe(DL10.notShown);
  });

  it('⭐ the CYCLE-FREEZE page and the R9 panel — the same reasons, each surface\'s own instruction for a fee paid after the death', () => {
    expect(membershipCheckRequiredMessage(required('cycle_freeze', 'fee_after_death'), 'final_vote')).toBe(DL12.feeFinalVote);
    expect(membershipCheckRequiredMessage(required('cycle_freeze', 'stale'), 'final_vote')).toBe(DL12.stale);
    expect(membershipCheckRequiredMessage(required('cycle_freeze', 'not_checked'), 'final_vote')).toBe(DL12.notChecked);
    // The R9 panel's denial does not take the reason ⇒ ⛔ instruction.
    expect(membershipCheckRequiredMessage(required('r9_voting', 'fee_after_death'), 'r9')).toBe(DL12.feeR9AndClosure);
    expect(membershipCheckRequiredMessage(required('r9_voting', 'identity_not_confirmed'), 'r9')).toBe(DL12.identity);
    expect(membershipCheckRequiredMessage(required('r9_voting', undefined), 'r9')).toBe(DL12.notChecked);
    expect(feePaidAfterDeathNotShownMessage()).toBe(DL12.notShown);
    // ⭐ Story 6.39b — each surface's own words for the wait (1a / 1b / 1c) and the shared re-check line.
    expect(membershipCheckRequiredMessage(required('cycle_freeze', 'within_joining_wait'), 'final_vote')).toBe(DL10.withinFinalVote);
    expect(membershipCheckRequiredMessage(required('r9_voting', 'within_joining_wait'), 'r9')).toBe(DL10.withinR9AndClosure);
    expect(membershipCheckRequiredMessage(required('verifier_decision', 'within_joining_wait'), 'console')).toBe(DL10.withinConsole);
    for (const surface of ['console', 'final_vote', 'r9'] as const) {
      expect(membershipCheckRequiredMessage(required('x', 'wait_not_checked'), surface), surface).toBe(DL10.waitNotChecked);
    }
    expect(diedWithinJoiningWaitNotShownMessage()).toBe(DL10.notShown);
    // ⛔ None of them is a raw code.
    for (const surface of ['console', 'final_vote', 'r9'] as const) {
      for (const reason of ['not_checked', 'stale', 'bank_date_recorded', 'fee_after_death', 'wait_not_checked', 'within_joining_wait', 'lapse_not_checked', 'lapsed_before_death', 'identity_not_confirmed']) {
        const words = membershipCheckRequiredMessage(required('x', reason), surface);
        expect(words, `${surface} / ${reason}`).not.toMatch(/membership_check|_required|server message/);
        expect(words.endsWith('.'), `${surface} / ${reason}`).toBe(true);
      }
    }
  });

  it('⭐ a `closure.*` refusal shows the API\'s OWN plain message (the staff copy there) — ⛔ the code', () => {
    const err = new ApiError(409, 'closure.membership_check_required', DL12.feeR9AndClosure, { reason: 'fee_after_death' });
    expect(closureErrorText(err)).toBe(DL12.feeR9AndClosure);
    expect(closureErrorText(new ApiError(409, 'closure.membership_check_required', DL12.notChecked, { reason: 'not_checked' }))).toBe(DL12.notChecked);
  });

  it('recording the check: each typed refusal has its instruction; a session or permission failure says so; anything else is the generic line', () => {
    for (const reason of ['stale', 'concurrent', 'no_fee_receipt', 'certificate_not_accepted', 'certificate_date_unreadable', 'window_closed', 'invalid_outcome', 'not_found', 'joining_wait_unreadable', 'lapse_unreadable']) {
      const words = membershipCheckErrorMessage(new ApiError(reason === 'invalid_outcome' ? 400 : reason === 'not_found' ? 404 : 409, `membership_check.${reason}`, 'server'));
      expect(words, reason).toBe(t.refused[reason]);
      expect(words, reason).not.toContain('membership_check.');
    }
    expect(membershipCheckErrorMessage(new ApiError(401, 'auth.session_required', 'x'))).toBe(t.sessionExpired);
    expect(membershipCheckErrorMessage(new ApiError(403, 'rbac.denied', 'x'))).toBe(t.forbidden);
    expect(membershipCheckErrorMessage(new ApiError(409, 'admin.display_name_missing', 'x'))).toBe(verifierConsoleEn.decision.displayNameMissing);
    expect(membershipCheckErrorMessage(new ApiError(500, 'internal', 'x'))).toBe(t.refusedGeneric);
    expect(membershipCheckErrorMessage(new Error('network'))).toBe(t.refusedGeneric);
    // The preview's own failures: a typed refusal keeps its words, anything else is the load-error line.
    expect(membershipCheckLoadErrorMessage(new ApiError(409, 'membership_check.certificate_date_unreadable', 'x'))).toBe(t.refused.certificate_date_unreadable);
    expect(membershipCheckLoadErrorMessage(new Error('network'))).toBe(t.loadError);
  });

  it('the gate\'s state in words: passed, each reason, and an unknown is ⛔ "passed"', () => {
    expect(membershipCheckGateWords(gate({ passed: true, reason: null }))).toBe(t.passed);
    expect(membershipCheckGateWords(gate({ reason: 'stale' }))).toBe(DL12.stale);
    expect(membershipCheckGateWords(gate({ available: false, passed: false, reason: null }))).toBe(t.approveBlocked.unavailable);
    // ⭐ Story 6.39b — the console's own words for the two new reasons (⛔ the `not_checked` fallback).
    expect(membershipCheckGateWords(gate({ reason: 'within_joining_wait' }))).toBe(DL10.withinConsole);
    expect(membershipCheckGateWords(gate({ reason: 'wait_not_checked' }))).toBe(DL10.waitNotChecked);
  });

  it('⭐ Story 6.39b — "Died within the joining wait" is offered in the DENY dropdown with its label, and ⛔ for an approval or an escalation', () => {
    const { rerender } = render(<ReasonCodeDropdown outcome="denied" value="" onChange={() => undefined} />);
    expect(screen.getByTestId('reason-option-died_within_joining_wait')).toHaveTextContent(DL10.label);
    rerender(<ReasonCodeDropdown outcome="approved" value="" onChange={() => undefined} />);
    expect(screen.queryByTestId('reason-option-died_within_joining_wait')).toBeNull();
    rerender(<ReasonCodeDropdown outcome="escalated" value="" onChange={() => undefined} />);
    expect(screen.queryByTestId('reason-option-died_within_joining_wait')).toBeNull();
  });

  it('⭐ AC6 — "Fee paid, or Submit pressed, after the death" is offered in the DENY dropdown with its label, and ⛔ for an approval or an escalation', () => {
    const { rerender } = render(<ReasonCodeDropdown outcome="denied" value="" onChange={() => undefined} />);
    expect(screen.getByTestId('reason-option-fee_paid_after_death')).toHaveTextContent(DL12.reasonLabel);
    rerender(<ReasonCodeDropdown outcome="approved" value="" onChange={() => undefined} />);
    expect(screen.queryByTestId('reason-option-fee_paid_after_death')).toBeNull();
    rerender(<ReasonCodeDropdown outcome="escalated" value="" onChange={() => undefined} />);
    expect(screen.queryByTestId('reason-option-fee_paid_after_death')).toBeNull();
  });

  it('the stale codes that refetch are the ones that mean "what the check was opened against has moved"', () => {
    for (const code of ['membership_check.stale', 'membership_check.concurrent', 'membership_check.window_closed', 'membership_check.certificate_not_accepted']) {
      expect(MEMBERSHIP_CHECK_STALE_CODES.has(code), code).toBe(true);
    }
  });
});

// ── The route ──────────────────────────────────────────────────────────────────────────────────────────────────────

type Review = NonNullable<VerifierReviewItem['review']>;
const acceptedCertificate = (over: Partial<Review> = {}): VerifierReviewItem => ({
  documentType: 'death_certificate',
  parityOutcome: 'match',
  verifierReviewRequired: false,
  ocrConfidence: 0.9,
  parityFlags: {},
  extracted: { deceasedName: null, dateOfBirth: null, dateOfDeath: '2026-05-01', issuingAuthority: null, certificateNumber: null },
  memberRecord: null,
  preview: { signedUrl: 'https://example.test/cert', contentType: 'image/png' },
  review: {
    status: 'accepted',
    rejectionReason: null,
    registerCheck: 'matches',
    decidedByDisplay: 'Anita (District Admin)',
    decidedAt: '2026-11-20T06:00:00.000Z',
    liveReviewId: REVIEW,
    certificateToken: '00000000-0000-4000-8000-0000000000ab',
    determinationStale: false,
    viewer: { canReview: true },
    ...over,
  },
});

const packet = (membershipCheckGate: Gate, items: VerifierReviewItem[] = [acceptedCertificate()]): VerifierConsolePacket =>
  ({
    claimCaseId: routeParams.claimCaseId,
    pariwarId: PARIWAR,
    claimState: 'verifier_review',
    deceasedMemberId: '22222222-2222-4222-8222-222222222222',
    identity: { deceasedName: 'Suresh Patel', deceasedDateOfBirth: '1955-03-01' },
    validity: { status: 'unavailable' },
    concealment: { status: 'not_evaluated', detailVisibility: 'indicator_only' },
    documentReview: { status: 'present', reviews: items },
    peerMesh: { status: 'unavailable' },
    groundInspection: { status: 'empty' },
    priorVerifierComments: { status: 'not_available_yet' },
    recentPrecedents: { status: 'not_available_yet' },
    shepherd: { status: 'empty' },
    nomineeNameCheck: { available: true, accountsComplete: true, currentAndPassing: true, differenceReasons: [] },
    groundInspectionGate: { available: true, complete: true, waitReason: null },
    fraudFlag: { available: true, status: 'none', flagged_at: null, reopened_at: null, closed_at: null, closed_by_display: null, waits_on: null },
    membershipCheckGate,
    suspicionRefusal: { available: true, keptApartFrom: [], finalApprovalWaits: null },
    otherClaimsForDeath: { available: true, total: 0, claims: [] },
    finallyApprovedElsewhere: null,
    approvalWarnings: {
      available: true,
      kinds: [],
      postDeath: 'evaluated',
      uncoveredSinceApproval: 0,
      reviseBlocked: null,
      viewerCanRecordLateReason: false,
      lateKeysUncoveredForViewer: 0,
      ownVisitPending: false,
      reasonOptions: [],
    },
  }) as VerifierConsolePacket;

let qc: QueryClient;
const ui = () => (
  <QueryClientProvider client={qc}>
    <VerifierConsoleRoute />
  </QueryClientProvider>
);
const mount = async (g: Gate, items?: VerifierReviewItem[]) => {
  getVerifierConsole.mockImplementation(() => Promise.resolve({ packet: packet(g, items) }));
  const utils = render(ui());
  await screen.findByTestId('name-check-disclosure');
  return utils;
};

describe('<VerifierConsoleRoute> — the membership check (DL10, DL12)', () => {
  beforeEach(() => {
    for (const f of [getSession, getVerifierConsole, getMembershipCheckPreview, postMembershipCheck]) f.mockReset();
    getSession.mockResolvedValue({ userId: '33333333-3333-4333-8333-333333333333', nationalGrants: [] });
    getMembershipCheckPreview.mockResolvedValue(preview());
    qc = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  });

  it('⭐ the control mounts ONLY for `viewer.canCheckMembership` — a verifier sees ⛔ control, but STILL sees why approval waits', async () => {
    await mount(gate());
    expect(screen.getByTestId('membership-check-control')).toBeTruthy();
    cleanup();
    await mount(gate({ viewer: { canCheckMembership: false } }));
    expect(screen.queryByTestId('membership-check-section')).toBeNull();
    expect(screen.queryByTestId('membership-check-control')).toBeNull();
    expect(screen.getByTestId('action-approve')).toBeDisabled();
    expect(screen.getByTestId('approve-blocked-reason')).toHaveTextContent(DL12.notChecked);
  });

  it.each([
    ['not_checked', DL12.notChecked],
    ['stale', DL12.stale],
    ['identity_not_confirmed', DL12.identity],
    ['fee_after_death', DL12.feeConsole],
  ] as const)('⭐ the approve-blocked line for `%s` is its words, and Approve is DISABLED — known from the PACKET, the control unopened', async (reason, words) => {
    await mount(gate({ reason }));
    expect(screen.getByTestId('action-approve')).toBeDisabled();
    expect(screen.getByTestId('approve-blocked-reason')).toHaveTextContent(words);
    expect(screen.getByTestId('membership-check-gate')).toHaveTextContent(words);
    // ⛔ The audited preview is not fetched for this.
    expect(getMembershipCheckPreview).not.toHaveBeenCalled();
  });

  it('a section that could ⛔ be read disables Approve with "could not be checked" — ⛔ never "passed"; a passing check enables it', async () => {
    await mount(gate({ available: false, passed: false, reason: null }));
    expect(screen.getByTestId('action-approve')).toBeDisabled();
    expect(screen.getByTestId('approve-blocked-reason')).toHaveTextContent(t.approveBlocked.unavailable!);
    expect(screen.getByTestId('membership-check-gate')).not.toHaveTextContent(t.passed);
    cleanup();
    await mount(gate({ passed: true, reason: null }));
    expect(screen.getByTestId('action-approve')).not.toBeDisabled();
    expect(screen.getByTestId('membership-check-gate')).toHaveTextContent(t.passed);
  });

  it('the order is the gate\'s: an unaccepted certificate is named FIRST — and the control is disabled with its line', async () => {
    await mount(gate(), [acceptedCertificate({ status: 'not_reviewed', liveReviewId: null, decidedByDisplay: null, decidedAt: null })]);
    expect(screen.getByTestId('approve-blocked-reason')).toHaveTextContent(verifierConsoleEn.deathCertificate.approveBlocked.not_reviewed!);
    expect(screen.getByTestId('membership-check-needs-certificate')).toHaveTextContent(t.needsCertificate);
    expect(screen.queryByTestId('membership-check-disclosure')).toBeNull();
  });

  it('⭐ the audited preview is fetched ONLY when the control is OPENED; the claim\'s documents and the details on record come from the packet', async () => {
    await mount(gate());
    expect(getMembershipCheckPreview).not.toHaveBeenCalled();
    fireEvent.click(screen.getByTestId('membership-check-disclosure'));
    await screen.findByTestId('membership-check-body');
    expect(getMembershipCheckPreview).toHaveBeenCalledTimes(1);
    expect(getMembershipCheckPreview).toHaveBeenCalledWith(PARIWAR, CLAIM);
    expect(screen.getByTestId('membership-check-record-name')).toHaveTextContent('Suresh Patel');
    expect(screen.getByTestId('membership-check-record-dob')).toHaveTextContent('1955-03-01');
    expect(screen.getAllByTestId('membership-check-document').map((d) => d.getAttribute('data-kind'))).toEqual(['death_certificate']);
  });

  it('⭐ a recorded check sends the review the preview was computed against + the judgment — ⛔ a date — and says "recorded"', async () => {
    postMembershipCheck.mockResolvedValue({
      claim_case_id: CLAIM,
      check_id: CHECK,
      death_certificate_review_id: REVIEW,
      fee_outcome: 'before_death',
      identity_required: true,
      identity_outcome: 'confirmed',
      identity_reason: null,
      superseded_check_id: null,
      event_version: 9,
    });
    await mount(gate());
    fireEvent.click(screen.getByTestId('membership-check-disclosure'));
    await screen.findByTestId('membership-check-form');
    fireEvent.click(screen.getByTestId('membership-check-identity-confirmed'));
    const consoleReads = getVerifierConsole.mock.calls.length;
    fireEvent.click(screen.getByTestId('membership-check-submit'));
    // ⛔ live check in the preview ⇒ the token says so (`null`) — code review 2026-11-21.
    await waitFor(() =>
      expect(postMembershipCheck).toHaveBeenCalledWith(PARIWAR, CLAIM, { expected_live_review_id: REVIEW, expected_live_check_id: null, expected_fee_bank_date_id: null, identity_outcome: 'confirmed' }),
    );
    expect(await screen.findByTestId('membership-check-recorded')).toHaveTextContent(t.recorded);
    // The console packet (its gate section, the approve gate) is refreshed.
    await waitFor(() => expect(getVerifierConsole.mock.calls.length).toBeGreaterThan(consoleReads));
  });

  it('⭐ a re-check sends the LIVE check the preview showed — the writer refuses `check_changed` if another was recorded since (code review 2026-11-21)', async () => {
    getMembershipCheckPreview.mockResolvedValue(
      preview({
        live_check: {
          check_id: CHECK,
          fee_outcome: 'before_death',
          joining_wait_outcome: 'wait_completed', // Story 6.39b
          lapse_outcome: 'not_lapsed', // Story 6.39c
          identity_required: true,
          identity_outcome: 'not_confirmed',
          identity_reason: 'name_differs',
          has_note: true,
          decided_by_display: 'Anita (District Admin)',
          decided_at: '2026-11-21T06:00:00.000Z',
        },
      }),
    );
    postMembershipCheck.mockRejectedValue(new ApiError(409, 'membership_check.check_changed', 'server words'));
    await mount(gate());
    fireEvent.click(screen.getByTestId('membership-check-disclosure'));
    await screen.findByTestId('membership-check-form');
    fireEvent.click(screen.getByTestId('membership-check-identity-confirmed'));
    const previewReads = getMembershipCheckPreview.mock.calls.length;
    fireEvent.click(screen.getByTestId('membership-check-submit'));
    await waitFor(() =>
      expect(postMembershipCheck).toHaveBeenCalledWith(PARIWAR, CLAIM, { expected_live_review_id: REVIEW, expected_live_check_id: CHECK, expected_fee_bank_date_id: null, identity_outcome: 'confirmed' }),
    );
    const alert = await screen.findByTestId('membership-check-error');
    expect(alert.getAttribute('role')).toBe('alert');
    expect(alert).toHaveTextContent(t.refused.check_changed!);
    // `check_changed` is a staleness code: the preview is read again, so the staff member sees the other check.
    await waitFor(() => expect(getMembershipCheckPreview.mock.calls.length).toBeGreaterThan(previewReads));
  });

  it('⭐ 6.39a (code review, second pass, K3) — a re-check sends the BANK-DATE record the preview showed, ⛔ `null` — a console that always sent `null` would be refused `bank_date_changed` for ever against a claim with a live record', async () => {
    const BANK_RECORD = '00000000-0000-4000-8000-0000000000b1';
    getMembershipCheckPreview.mockResolvedValue(
      preview({
        fee_date_source: 'bank',
        fee_bank_date: { record_id: BANK_RECORD, bank_credit_date: '2026-04-28', reason_code: 'other', recorded_by_display: 'Meera', recorded_at: '2026-06-01T05:30:00.000Z' },
      }),
    );
    postMembershipCheck.mockResolvedValue({
      claim_case_id: CLAIM,
      check_id: CHECK,
      death_certificate_review_id: REVIEW,
      fee_outcome: 'before_death',
      identity_required: true,
      identity_outcome: 'confirmed',
      identity_reason: null,
      superseded_check_id: null,
      event_version: 9,
    });
    await mount(gate());
    fireEvent.click(screen.getByTestId('membership-check-disclosure'));
    await screen.findByTestId('membership-check-form');
    fireEvent.click(screen.getByTestId('membership-check-identity-confirmed'));
    fireEvent.click(screen.getByTestId('membership-check-submit'));
    await waitFor(() =>
      expect(postMembershipCheck).toHaveBeenCalledWith(PARIWAR, CLAIM, {
        expected_live_review_id: REVIEW,
        expected_live_check_id: null,
        expected_fee_bank_date_id: BANK_RECORD,
        identity_outcome: 'confirmed',
      }),
    );
  });

  it("⭐ 6.39d — a re-check sends the YEARLY fee's bank record too (F6: a console that sent `null` would be refused for ever)", async () => {
    const BANK_RECORD = '00000000-0000-4000-8000-0000000000b2';
    getMembershipCheckPreview.mockResolvedValue(
      preview({
        lapse_date_source: 'bank',
        lapse_recorded_on: '2026-01-05',
        renewal_bank_date: { record_id: BANK_RECORD, bank_credit_date: '2025-12-30', reason_code: 'other', recorded_by_display: 'Meera', recorded_at: '2026-06-01T05:30:00.000Z' },
      }),
    );
    postMembershipCheck.mockRejectedValue(new ApiError(409, 'membership_check.stale', 'x'));
    await mount(gate());
    fireEvent.click(screen.getByTestId('membership-check-disclosure'));
    await screen.findByTestId('membership-check-form');
    fireEvent.click(screen.getByTestId('membership-check-identity-confirmed'));
    fireEvent.click(screen.getByTestId('membership-check-submit'));
    await waitFor(() => expect(postMembershipCheck).toHaveBeenCalledTimes(1));
    expect((postMembershipCheck.mock.calls[0]![2] as { expected_fee_bank_date_id: unknown }).expected_fee_bank_date_id).toBe(BANK_RECORD);
  });

  it('⭐ 6.39d — the form for a payment reference: against the RECORDED check that says lapsed; ⛔ before one is recorded, ⛔ outside the window, ⛔ when the lapse does not hold the claim', async () => {
    const recorded = (lapse_outcome: 'not_lapsed' | 'lapsed_within_90_days') =>
      ({
        check_id: CHECK, fee_outcome: 'before_death', joining_wait_outcome: 'wait_completed', lapse_outcome, identity_required: true, identity_outcome: 'confirmed',
        identity_reason: null, has_note: false, decided_by_display: 'Anita', decided_at: '2026-05-09T05:30:00.000Z',
      }) as const;
    const lapsed = { lapse_outcome: 'lapsed_within_90_days', lapsed_on: '2026-03-22', days_from_lapse_to_death: 40, lapse_blocks_approval: true } as const;
    const shown = async (over: Partial<MembershipCheckPreviewResponse>) => {
      cleanup();
      qc.clear();
      getMembershipCheckPreview.mockResolvedValue(preview(over));
      await mount(gate());
      fireEvent.click(screen.getByTestId('membership-check-disclosure'));
      await screen.findByTestId('membership-check-body');
      return screen.queryByTestId('renewal-reference') !== null;
    };
    expect(await shown({ ...lapsed, live_check: null })).toBe(false);
    expect(await shown({ ...lapsed, live_check: recorded('not_lapsed') })).toBe(false);
    expect(await shown({ ...lapsed, live_check: recorded('lapsed_within_90_days'), window_open: false })).toBe(false);
    expect(await shown({ live_check: recorded('lapsed_within_90_days') })).toBe(false);
    expect(await shown({ ...lapsed, live_check: recorded('lapsed_within_90_days') })).toBe(true);
    postRenewalReference.mockResolvedValue({ claim_case_id: CLAIM, entered_on: '2026-05-08', new_entry: true, next: 'bank_check' });
    fireEvent.change(screen.getByTestId('renewal-reference-input'), { target: { value: '123456789012' } });
    fireEvent.click(screen.getByTestId('renewal-reference-submit'));
    expect((await screen.findByTestId('renewal-reference-saved')).textContent).toBe("Saved. The finance officer can now look for it on the Trust's bank statement.");
    expect(postRenewalReference).toHaveBeenCalledWith(PARIWAR, CLAIM, expect.objectContaining({ payment_reference: '123456789012', expected_live_check_id: CHECK }));
  });

  it('⭐ a STALE 409 says so in words (`role="alert"`) AND refetches the preview and the console packet', async () => {
    postMembershipCheck.mockRejectedValue(new ApiError(409, 'membership_check.stale', 'server words'));
    await mount(gate());
    fireEvent.click(screen.getByTestId('membership-check-disclosure'));
    await screen.findByTestId('membership-check-form');
    fireEvent.click(screen.getByTestId('membership-check-identity-confirmed'));
    const consoleReads = getVerifierConsole.mock.calls.length;
    const previewReads = getMembershipCheckPreview.mock.calls.length;
    fireEvent.click(screen.getByTestId('membership-check-submit'));
    const alert = await screen.findByTestId('membership-check-error');
    expect(alert.getAttribute('role')).toBe('alert');
    expect(alert).toHaveTextContent(t.refused.stale!);
    expect(alert.textContent).not.toContain('membership_check.');
    await waitFor(() => expect(getVerifierConsole.mock.calls.length).toBeGreaterThan(consoleReads));
    await waitFor(() => expect(getMembershipCheckPreview.mock.calls.length).toBeGreaterThan(previewReads));
    expect(screen.queryByTestId('membership-check-recorded')).toBeNull();
  });

  it('a refusal that is ⛔ stale (a 403) says so and does ⛔ refetch the audited preview', async () => {
    postMembershipCheck.mockRejectedValue(new ApiError(403, 'rbac.denied', 'x'));
    await mount(gate());
    fireEvent.click(screen.getByTestId('membership-check-disclosure'));
    await screen.findByTestId('membership-check-form');
    fireEvent.click(screen.getByTestId('membership-check-identity-confirmed'));
    const previewReads = getMembershipCheckPreview.mock.calls.length;
    fireEvent.click(screen.getByTestId('membership-check-submit'));
    expect(await screen.findByTestId('membership-check-error')).toHaveTextContent(t.forbidden);
    expect(getMembershipCheckPreview.mock.calls.length).toBe(previewReads);
  });

  it('a preview that fails to load says why in words — the certificate\'s date cannot be read', async () => {
    getMembershipCheckPreview.mockRejectedValue(new ApiError(409, 'membership_check.certificate_date_unreadable', 'server'));
    await mount(gate());
    fireEvent.click(screen.getByTestId('membership-check-disclosure'));
    const err = await screen.findByTestId('membership-check-load-error');
    expect(err).toHaveTextContent(t.refused.certificate_date_unreadable!);
    expect(screen.queryByTestId('membership-check-form')).toBeNull();
  });

  it('⭐ CLOSING forgets the date (⛔ merely hides it): a RE-OPEN is a fresh, recorded look — "Each look is recorded" stays true', async () => {
    await mount(gate());
    fireEvent.click(screen.getByTestId('membership-check-disclosure'));
    await screen.findByTestId('membership-check-body');
    expect(getMembershipCheckPreview).toHaveBeenCalledTimes(1);
    // Close: the body is gone AND the decrypted preview is dropped from the cache.
    fireEvent.click(screen.getByTestId('membership-check-disclosure'));
    await waitFor(() => expect(screen.queryByTestId('membership-check-body')).toBeNull());
    expect(qc.getQueryData(['membership-check', PARIWAR, CLAIM])).toBeUndefined();
    // Re-open: a second read (each one writes an audit line server-side), ⛔ a silent render from the cache.
    fireEvent.click(screen.getByTestId('membership-check-disclosure'));
    await screen.findByTestId('membership-check-body');
    expect(getMembershipCheckPreview).toHaveBeenCalledTimes(2);
  });

  it('⭐ a same-route CLAIM CHANGE closes the control and does ⛔ fetch the next claim\'s audited preview', async () => {
    const utils = await mount(gate());
    fireEvent.click(screen.getByTestId('membership-check-disclosure'));
    await screen.findByTestId('membership-check-body');
    expect(getMembershipCheckPreview).toHaveBeenCalledTimes(1);
    routeParams.claimCaseId = CLAIM_2;
    utils.rerender(ui());
    await waitFor(() => expect(getVerifierConsole).toHaveBeenCalledWith(PARIWAR, CLAIM_2));
    await waitFor(() => expect(screen.getByTestId('membership-check-disclosure').getAttribute('aria-expanded')).toBe('false'));
    expect(screen.queryByTestId('membership-check-body')).toBeNull();
    expect(getMembershipCheckPreview).toHaveBeenCalledTimes(1);
    expect(getMembershipCheckPreview).not.toHaveBeenCalledWith(PARIWAR, CLAIM_2);
    // ⭐ The previous claim's decrypted preview is FORGOTTEN (the A→B→A posture), ⛔ kept for a silent return.
    expect(qc.getQueryData(['membership-check', PARIWAR, CLAIM])).toBeUndefined();
  });
});

// Story 6.39d (AC3; T5, T5a, T5b, T6, T6a — `2026-12-29-718` item 4) — each line in its own state AND absent in the others.
describe("Story 6.39d — the bank's date for a yearly fee, on the check", () => {
  const WORDS = {
    lifted:
      "Membership: not lapsed on the day of death. The app recorded a lapse on 2026-01-05, but the Trust's bank statement shows the yearly fee arrived on 2025-12-30 (recorded by Meera).",
    tooLate:
      "The Trust's bank statement shows the yearly fee arrived on 2026-05-01 (recorded by Meera). The lapse still stands: the money came on or after the day of death.",
    ranOut:
      "The Trust's bank statement shows the yearly fee arrived on 2024-12-30 (recorded by Meera). The year it paid for, and the three months after it, ended before the death. The 90 days for an exception are counted from 2026-03-22.",
    entered:
      "A yearly fee was entered on 2026-05-08, after the lapse. Record this check. Then ask the finance officer to look for it on the Trust's bank statement before anyone refuses the claim.",
    enteredAgain:
      "A yearly fee was entered on 2026-05-08, after the lapse. Ask the finance officer to look for it on the Trust's bank statement first. Record this check again only after they have looked.",
  };
  const record = (bank_credit_date: string) => ({
    record_id: '00000000-0000-4000-8000-0000000000bd', bank_credit_date, reason_code: 'recorded_by_family_after_death' as const, recorded_by_display: 'Meera', recorded_at: '2026-06-01T05:30:00.000Z',
  });
  const lapsed = (over: Partial<MembershipCheckPreviewResponse> = {}) =>
    preview({ lapse_outcome: 'lapsed_within_90_days', lapsed_on: '2026-03-22', days_from_lapse_to_death: 40, lapse_blocks_approval: true, ...over });
  const liveCheck = (lapse_outcome: 'not_lapsed' | 'lapsed_within_90_days' | 'lapsed_over_90_days' | null) =>
    ({
      check_id: '00000000-0000-4000-8000-0000000000cc', fee_outcome: 'before_death', joining_wait_outcome: 'wait_completed', lapse_outcome, identity_required: false, identity_outcome: 'not_required',
      identity_reason: null, has_note: false, decided_by_display: 'Anita', decided_at: '2026-05-09T05:30:00.000Z',
    }) as const;
  const note = () => screen.queryByTestId('membership-check-lapse-note')?.textContent ?? null;
  const bankLine = () => screen.queryByTestId('membership-check-lapse-bank-date')?.textContent ?? null;

  it("T5 — the bank's date lifted the lapse; ⛔ in a plain \"not lapsed\", also when a record exists that changed nothing", () => {
    renderControl({ preview: preview({ lapse_date_source: 'bank', lapse_recorded_on: '2026-01-05', renewal_bank_date: record('2025-12-30') }) });
    expect(screen.getByTestId('membership-check-lapse').textContent).toBe(WORDS.lifted);
    expect([note(), bankLine()]).toEqual([null, null]);
    cleanup();
    renderControl({ preview: preview({ renewal_bank_date: record('2025-12-30') }) });
    expect(screen.getByTestId('membership-check-lapse').textContent).toBe('Membership: not lapsed on the day of death.');
    expect(bankLine()).toBeNull();
  });

  it("T5a / T5b — chosen by the bank date against the day of death, ⛔ by what the answer rests on; today's note comes back once a bank date was considered", () => {
    renderControl({ preview: lapsed({ renewal_bank_date: record('2026-05-01') }) }); // ON the day of death
    expect(bankLine()).toBe(WORDS.tooLate);
    expect(note()).toBe(LAPSE.note);
    cleanup();
    // The paid time ran out before the RECORDED lapse: the source is still `recorded`, and the line is T5b.
    renderControl({ preview: lapsed({ renewal_bank_date: record('2024-12-30'), lapse_date_source: 'recorded' }) });
    expect(bankLine()).toBe(WORDS.ranOut);
    expect(note()).toBe(LAPSE.note);
    cleanup();
    // The bank moved the day: the same line, and the day and days above it are the moved ones.
    renderControl({ preview: lapsed({ renewal_bank_date: record('2024-12-30'), lapse_date_source: 'bank', lapse_recorded_on: '2025-04-12' }) });
    expect(bankLine()).toBe(WORDS.ranOut);
    expect(screen.getByTestId('membership-check-lapse').textContent).toBe('Membership: lapsed on 2026-03-22, 40 days before the death.');
  });

  it('T6 / T6a — a fee entered after the lapse that no bank date has looked at: the first round says record then ask, the second says ask first; each REPLACES the note that would have the claim refused', () => {
    for (const recorded of [null, liveCheck('not_lapsed'), liveCheck(null)]) {
      renderControl({ preview: lapsed({ renewal_entered_on: '2026-05-08', live_check: recorded }) });
      expect(note()).toBe(WORDS.entered);
      cleanup();
    }
    for (const recorded of [liveCheck('lapsed_within_90_days'), liveCheck('lapsed_over_90_days')]) {
      renderControl({ preview: lapsed({ renewal_entered_on: '2026-05-08', live_check: recorded }) });
      expect(note()).toBe(WORDS.enteredAgain);
      cleanup();
    }
    renderControl({ preview: lapsed({ live_check: liveCheck('lapsed_within_90_days') }) }); // nothing entered
    expect(note()).toBe(LAPSE.note);
    cleanup();
    renderControl({ preview: lapsed({ renewal_entered_on: '2026-05-08', lapse_blocks_approval: false, lapse_exception_allowed_on: '2026-06-02' }) });
    expect(note()).toBeNull();
  });

  it('⭐ `-720` — a fee no recorded bank date has looked at shows T6 / T6a also beside an earlier record, whose line stays', () => {
    renderControl({ preview: lapsed({ renewal_bank_date: record('2026-05-01'), renewal_entered_on: '2026-05-08' }) });
    expect([bankLine(), note()]).toEqual([WORDS.tooLate, WORDS.entered]);
    cleanup();
    renderControl({ preview: lapsed({ renewal_bank_date: record('2026-05-01'), renewal_entered_on: '2026-05-08', live_check: liveCheck('lapsed_within_90_days') }) });
    expect([bankLine(), note()]).toEqual([WORDS.tooLate, WORDS.enteredAgain]);
  });

  it('the form for a payment reference is the route\'s: shown where it is given, inside the lapse part; ⛔ otherwise', () => {
    renderControl({ preview: lapsed(), renewalReference: <p data-testid="slot">form</p> });
    expect(screen.getByTestId('membership-check-lapse-note').nextElementSibling).toBe(screen.getByTestId('slot'));
  });
});

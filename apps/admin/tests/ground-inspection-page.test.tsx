// `<GroundInspectionPage>` container tests — Story 6.7 (Task 6/7).
//
// Covers the operator affordances: loading a claim's assignments in a district, the
// absence-is-a-signal empty state (AC5), scheduling a new assignment (AC1), and the mandatory-photo
// completion guard being reflected in the UI (AC4 — the Complete button is disabled with 0 photos).
// The api client module is mocked (mirrors helpline-claim-page.test.tsx); the real hooks + Query
// cache are exercised via `renderWithClient`.

import { focusManager } from '@tanstack/react-query';
import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import * as api from '../src/api/client.js';
import { GroundInspectionPage } from '../src/modules/ground-inspection/GroundInspectionPage.js';
import { renderWithClient } from './_helpers.js';

vi.mock('../src/api/client.js', async () => {
  const actual = await vi.importActual<typeof import('../src/api/client.js')>('../src/api/client.js');
  return {
    ...actual,
    listGroundInspection: vi.fn(),
    scheduleGroundInspection: vi.fn(),
    // Story 6.26a — the certificate read, the completion and the photo upload.
    getGroundInspectionCertificate: vi.fn(),
    completeGroundInspection: vi.fn(),
    uploadGroundInspectionPhoto: vi.fn(),
    // ⭐ Story 6.27e (AC11) — the scheduler's briefing update.
    updateGroundInspectionBriefing: vi.fn(),
    // ⭐ Story 6.32 (IQ12) — ⛔ questionnaire for these visits (404) ⇒ ⛔ panel: the page this file pins, byte for byte.
    getGroundInspectionQuestionnaire: vi.fn(() =>
      Promise.reject(new actual.ApiError(404, 'ground_inspection.questionnaire_unavailable', 'There is no questionnaire for this visit')),
    ),
  };
});

const PARIWAR = '11111111-1111-1111-1111-111111111111';
const CLAIM = '22222222-2222-2222-2222-222222222222';

function makeAssignment(over: Partial<api.GroundInspectionAssignmentT> = {}): api.GroundInspectionAssignmentT {
  return {
    groundInspectionId: '33333333-3333-3333-3333-333333333333',
    district: 'Patna',
    block: null,
    inspectionStage: 'initial',
    inspectionSiteType: 'family_residence',
    inspectorActorId: 'inspector-1',
    scheduledAt: '2026-07-10T12:00:00.000Z',
    status: 'scheduled',
    refusalReason: null,
    supersedesGroundInspectionId: null,
    completedAt: null,
    structuredFindings: null,
    locationDetail: null,
    familyContact: null,
    notes: null,
    notesWithheld: null,
    briefingEditable: false, // ⭐ Story 6.27e (AC11) — REQUIRED on the wire
    photos: [],
    // Story 6.26a (GI4 / GI5) — the inspector's record (none until completion).
    originalCertificateVerdict: null,
    comparedCertificateToken: null,
    deathDateSource: null,
    deathDate: null,
    deathTime: null,
    ...over,
  };
}

/** Load by DISTRICT — the legacy locator, unchanged by Story 6.17. */
async function loadScope(): Promise<void> {
  const user = userEvent.setup();
  await user.type(screen.getByLabelText('Claim case id'), CLAIM);
  await user.type(screen.getByLabelText('District (your jurisdiction)'), 'Patna');
  await user.click(screen.getByRole('button', { name: 'Load assignments' }));
}

/** Load by BLOCK — the Story 6.17 locator, the one a block_admin can actually satisfy. */
async function loadScopeByBlock(): Promise<void> {
  const user = userEvent.setup();
  await user.type(screen.getByLabelText('Claim case id'), CLAIM);
  await user.type(screen.getByLabelText('Block (optional)'), 'Block-1');
  await user.click(screen.getByRole('button', { name: 'Load assignments' }));
}

describe('<GroundInspectionPage>', () => {
  // The api-client mock is module-level, so its call log accumulates across tests. Clearing it makes
  // every `mock.calls[n]` index below mean what it reads as — the call THIS test made.
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders the absence-is-a-signal empty state when a claim has no assignments in the district (AC5)', async () => {
    vi.mocked(api.listGroundInspection).mockResolvedValue({ assignments: [] });
    renderWithClient(<GroundInspectionPage pariwarId={PARIWAR} />);
    await loadScope();
    await waitFor(() => expect(screen.getByText(/absence of a completed inspection/i)).toBeInTheDocument());
    expect(api.listGroundInspection).toHaveBeenCalledWith(PARIWAR, CLAIM, { district: 'Patna' });
  });

  it('Story 6.28 (OP14 (d)) — the other claims of this death: count, references + stages, the visited lines (⛔ a name, ⛔ a date)', async () => {
    vi.mocked(api.listGroundInspection).mockResolvedValue({
      assignments: [makeAssignment()],
      otherClaimsForDeath: { count: 2, claims: [{ reference: 'A1B2C3D4', stage: 'paid' }, { reference: 'E5F6A7B8', stage: 'open' }], visitedElsewhere: true, alreadyVisited: true },
    });
    renderWithClient(<GroundInspectionPage pariwarId={PARIWAR} />);
    await loadScope();
    expect(await screen.findByTestId('gi-other-claims')).toHaveTextContent('Other claims for this death: 2');
    expect(screen.getByTestId('gi-other-claim-A1B2C3D4')).toHaveTextContent('Claim A1B2C3D4 — paid');
    expect(screen.getByTestId('gi-visited-elsewhere')).toBeInTheDocument();
    expect(screen.getByTestId('gi-already-visited')).toHaveTextContent(/already visited for another claim with the same date of death/);
  });

  it('Story 6.28 (OP14 (d)) — `null` (⛔ an in-scope assignment) or ⛔ other claims ⇒ ⛔ the section', async () => {
    vi.mocked(api.listGroundInspection).mockResolvedValue({ assignments: [makeAssignment()], otherClaimsForDeath: null });
    renderWithClient(<GroundInspectionPage pariwarId={PARIWAR} />);
    await loadScope();
    await waitFor(() => expect(api.listGroundInspection).toHaveBeenCalled());
    expect(screen.queryByTestId('gi-other-claims')).not.toBeInTheDocument();
  });

  it('lists an assignment and DISABLES Complete when it has zero photos (AC4 mandatory-photo)', async () => {
    vi.mocked(api.listGroundInspection).mockResolvedValue({ assignments: [makeAssignment({ photos: [] })] });
    renderWithClient(<GroundInspectionPage pariwarId={PARIWAR} />);
    await loadScope();
    await waitFor(() => expect(screen.getByText('inspector-1')).toBeInTheDocument());
    const completeBtn = screen.getByRole('button', { name: 'Complete inspection' });
    expect(completeBtn).toBeDisabled();
    expect(screen.getByText(/At least one photo is required to complete/i)).toBeInTheDocument();
  });

  it('schedules a new assignment through the form (AC1)', async () => {
    vi.mocked(api.listGroundInspection).mockResolvedValue({ assignments: [] });
    vi.mocked(api.scheduleGroundInspection).mockResolvedValue({ groundInspectionId: 'gi-1', status: 'scheduled', created: true });
    const user = userEvent.setup();
    renderWithClient(<GroundInspectionPage pariwarId={PARIWAR} />);
    await loadScope();

    await user.type(screen.getByLabelText(/Assigned inspector/i), 'inspector-1');
    // datetime-local input — fill via fireEvent-style typing.
    const dt = screen.getByLabelText(/Scheduled date & time/i);
    await user.type(dt, '2026-07-10T12:00');
    await user.click(screen.getByRole('button', { name: 'Schedule assignment' }));

    await waitFor(() => expect(api.scheduleGroundInspection).toHaveBeenCalled());
    const [, claimArg, bodyArg, idemArg] = vi.mocked(api.scheduleGroundInspection).mock.calls[0]!;
    expect(claimArg).toBe(CLAIM);
    expect(bodyArg).toMatchObject({ district: 'Patna', inspectionStage: 'initial', inspectorActorId: 'inspector-1' });
    expect(typeof idemArg).toBe('string');
    expect(idemArg.length).toBeGreaterThan(0);
  });

  // ── Story 6.17 (Escalation 1) — the optional block, asserted in BOTH directions ───────────────
  //
  // ⭐ BOTH DIRECTIONS OR NEITHER. "The block field renders" proves nothing on its own: the failure
  // this guards against is a UI that silently sends a block-shaped locator for a district operator
  // (re-gating every read) or a district-shaped one for a block operator (leaving block_admin with a
  // read it still cannot pass — the inert-capability failure this whole story exists to end).

  it('Story 6.17 — the scope form sends the DISTRICT locator when the operator supplied a district', async () => {
    vi.mocked(api.listGroundInspection).mockResolvedValue({ assignments: [] });
    renderWithClient(<GroundInspectionPage pariwarId={PARIWAR} />);
    await loadScope();
    await waitFor(() => expect(api.listGroundInspection).toHaveBeenCalled());
    expect(api.listGroundInspection).toHaveBeenCalledWith(PARIWAR, CLAIM, { district: 'Patna' });
    // ⛔ Never both — the server answers 400, and the client must not be the thing that discovers it.
    expect(vi.mocked(api.listGroundInspection).mock.calls[0]![2]).not.toHaveProperty('block');
  });

  it('Story 6.17 — the scope form sends the BLOCK locator when the operator supplied a block', async () => {
    vi.mocked(api.listGroundInspection).mockResolvedValue({ assignments: [] });
    renderWithClient(<GroundInspectionPage pariwarId={PARIWAR} />);
    await loadScopeByBlock();
    await waitFor(() => expect(api.listGroundInspection).toHaveBeenCalled());
    expect(api.listGroundInspection).toHaveBeenCalledWith(PARIWAR, CLAIM, { block: 'Block-1' });
    expect(vi.mocked(api.listGroundInspection).mock.calls[0]![2]).not.toHaveProperty('district');
  });

  it('Story 6.17 — Load is DISABLED until exactly one locator is supplied (neither, and both, are refused)', async () => {
    vi.mocked(api.listGroundInspection).mockResolvedValue({ assignments: [] });
    const user = userEvent.setup();
    renderWithClient(<GroundInspectionPage pariwarId={PARIWAR} />);
    await user.type(screen.getByLabelText('Claim case id'), CLAIM);

    // NEITHER — the D4 "never degrade into return-everything" rule, surfaced before the round-trip.
    expect(screen.getByRole('button', { name: 'Load assignments' })).toBeDisabled();
    expect(screen.getByText(/exactly one/i)).toBeInTheDocument();

    // ONE — allowed.
    await user.type(screen.getByLabelText('District (your jurisdiction)'), 'Patna');
    expect(screen.getByRole('button', { name: 'Load assignments' })).toBeEnabled();

    // BOTH — refused again.
    await user.type(screen.getByLabelText('Block (optional)'), 'Block-1');
    expect(screen.getByRole('button', { name: 'Load assignments' })).toBeDisabled();
    expect(api.listGroundInspection).not.toHaveBeenCalled();
  });

  it('Story 6.17 — the schedule form OMITS `block` when left blank, and sends it when filled', async () => {
    vi.mocked(api.listGroundInspection).mockResolvedValue({ assignments: [] });
    vi.mocked(api.scheduleGroundInspection).mockResolvedValue({ groundInspectionId: 'gi-1', status: 'scheduled', created: true });
    const user = userEvent.setup();
    renderWithClient(<GroundInspectionPage pariwarId={PARIWAR} />);
    await loadScope();

    const form = screen.getByRole('form', { name: 'Schedule a new assignment' });
    await user.type(within(form).getByLabelText(/Assigned inspector/i), 'inspector-1');
    await user.type(within(form).getByLabelText(/Scheduled date & time/i), '2026-07-10T12:00');
    await user.click(screen.getByRole('button', { name: 'Schedule assignment' }));

    await waitFor(() => expect(api.scheduleGroundInspection).toHaveBeenCalled());
    // ⛔ OMITTED, not sent as '' — the null path means the row carries NO block at all, and an empty
    // string would be a 400 (`z.string().min(1)`) rather than a district-level assignment.
    expect(vi.mocked(api.scheduleGroundInspection).mock.calls[0]![2]).not.toHaveProperty('block');

    // Now fill it in and schedule again — the block must ride the body.
    // Story 6.17 (review fix) — the ScheduleForm's block field carries its OWN label
    // ('Assignment block (optional)'), distinct from the scope-load form's 'Block (optional)' above,
    // so this no longer needs `within(form)` to disambiguate — it is the only match.
    await user.type(within(form).getByLabelText('Assignment block (optional)'), 'Block-1');
    await user.click(screen.getByRole('button', { name: 'Schedule assignment' }));
    await waitFor(() => expect(vi.mocked(api.scheduleGroundInspection).mock.calls).toHaveLength(2));
    expect(vi.mocked(api.scheduleGroundInspection).mock.calls[1]![2]).toMatchObject({ block: 'Block-1' });
  });

  it('Story 6.17 — the assignment card names the jurisdiction, and says so when there is no block', async () => {
    vi.mocked(api.listGroundInspection).mockResolvedValue({
      assignments: [makeAssignment({ block: 'Block-1' }), makeAssignment({ groundInspectionId: 'gi-2', block: null })],
    });
    renderWithClient(<GroundInspectionPage pariwarId={PARIWAR} />);
    await loadScope();
    await waitFor(() => expect(screen.getByText('Block-1')).toBeInTheDocument());
    // ⭐ Absence is RENDERED, not blank: a blank field reads as "unknown", which is a different claim
    // from "this assignment is authorized at district level".
    expect(screen.getByText('District level (no block)')).toBeInTheDocument();
  });

  it("blocks scheduling when site type is 'other' without a location description", async () => {
    vi.mocked(api.listGroundInspection).mockResolvedValue({ assignments: [] });
    const user = userEvent.setup();
    renderWithClient(<GroundInspectionPage pariwarId={PARIWAR} />);
    await loadScope();

    await user.type(screen.getByLabelText(/Assigned inspector/i), 'inspector-1');
    await user.type(screen.getByLabelText(/Scheduled date & time/i), '2026-07-10T12:00');
    await user.selectOptions(screen.getByLabelText('Site type'), 'other');

    expect(screen.getByRole('button', { name: 'Schedule assignment' })).toBeDisabled();
    expect(screen.getByText(/'other' requires a location description/i)).toBeInTheDocument();
  });

  // ── Story 6.26a (GI4 / GI5 / GI12) — the original certificate, the dates, the certificate check ───────────────
  describe('Story 6.26a — the original certificate and the date of death', () => {
    // `2026-10-07-286` H1 — an original's photo carries the certificate it was taken for; a site photo ⛔ none.
    const originalPhoto = {
      photoId: 'p-orig', contentType: 'image/jpeg', byteSize: 1, caption: null, captionWithheld: null, signedUrl: 'https://x/p',
      photoKind: 'original_certificate' as const, certificateToken: 'tok-current' as string | null,
    };
    const sitePhoto = { ...originalPhoto, photoId: 'p-site', photoKind: 'site' as const, certificateToken: null };
    const CERT = { certificateToken: 'tok-current', contentType: 'application/pdf', signedUrl: 'https://x/certificate', expiresInSeconds: 300 };

    async function openAndFill(opts: { verdict?: 'It matches' | 'It does not match'; date?: string; time?: string } = {}) {
      const user = userEvent.setup();
      await user.click(screen.getByRole('button', { name: 'Compare with the certificate we hold' }));
      await screen.findByRole('link', { name: 'Open the uploaded certificate' });
      if (opts.verdict) await user.click(screen.getByLabelText(opts.verdict));
      if (opts.date) fireEvent.change(screen.getByLabelText(/Date of death/), { target: { value: opts.date } });
      if (opts.time) fireEvent.change(screen.getByLabelText(/Time of death/), { target: { value: opts.time } });
      return user;
    }

    it('⭐ a FULL visit: open the uploaded copy, record the verdict + the family\'s date and time ⇒ the completion carries them, with the copy\'s token', async () => {
      vi.mocked(api.listGroundInspection).mockResolvedValue({ assignments: [makeAssignment({ photos: [originalPhoto] })] });
      vi.mocked(api.getGroundInspectionCertificate).mockResolvedValue(CERT);
      vi.mocked(api.completeGroundInspection).mockResolvedValue({ groundInspectionId: 'gi', status: 'completed', discrepancy: null });
      renderWithClient(<GroundInspectionPage pariwarId={PARIWAR} />);
      await loadScope();
      await screen.findByText('inspector-1');
      const complete = screen.getByRole('button', { name: 'Complete inspection' });
      expect(complete).toBeDisabled(); // ⛔ copy opened yet
      expect(screen.getByText(/Open the uploaded certificate before you record/)).toBeInTheDocument();
      const user = await openAndFill({ verdict: 'It matches', date: '2026-06-01', time: '14:30' });
      expect(api.getGroundInspectionCertificate).toHaveBeenCalledWith(PARIWAR, CLAIM, '33333333-3333-3333-3333-333333333333');
      expect(screen.getByRole('link', { name: 'Open the uploaded certificate' })).toHaveAttribute('href', CERT.signedUrl);
      expect(complete).toBeEnabled();
      await user.click(complete);
      await waitFor(() => expect(api.completeGroundInspection).toHaveBeenCalled());
      expect(vi.mocked(api.completeGroundInspection).mock.calls[0]![3]).toEqual({
        originalCertificateVerdict: 'matches',
        comparedCertificateToken: 'tok-current',
        deathDate: '2026-06-01',
        deathTime: '14:30',
      });
    });

    // Story 6.27b review Y5 (c) — the two withheld flags are REQUIRED on the wire (as the contract): a row WITHOUT them is
    // refused by the client schema, ⛔ silently read as "not withheld".
    it('the client schema REQUIRES `notesWithheld` and `captionWithheld` (`null` accepted; a missing flag refused)', () => {
      const row = makeAssignment({ photos: [{ ...sitePhoto }] });
      expect(api.GroundInspectionAssignment.safeParse(row).success).toBe(true);
      const withoutNotesFlag: Record<string, unknown> = { ...row };
      delete withoutNotesFlag.notesWithheld;
      expect(api.GroundInspectionAssignment.safeParse(withoutNotesFlag).success).toBe(false);
      const photoWithoutFlag: Record<string, unknown> = { ...sitePhoto };
      delete photoWithoutFlag.captionWithheld;
      expect(api.GroundInspectionAssignment.safeParse({ ...row, photos: [photoWithoutFlag] }).success).toBe(false);
    });

    // Story 6.27b code review round 2 (X2) — a WITHHELD caption is SAID in the photo's alt (⛔ silently the generic alt).
    it('a WITHHELD caption is said in the photo\'s alt; a normal caption unchanged', async () => {
      vi.mocked(api.listGroundInspection).mockResolvedValue({
        assignments: [
          makeAssignment({
            photos: [
              { ...sitePhoto, captionWithheld: 'own_visit' },
              { ...sitePhoto, photoId: 'p-plain', caption: 'The front door', captionWithheld: null },
            ],
          }),
        ],
      });
      renderWithClient(<GroundInspectionPage pariwarId={PARIWAR} />);
      await loadScope();
      await screen.findByText('inspector-1');
      const alts = screen.getAllByRole('img').map((img) => img.getAttribute('alt') ?? '');
      expect(alts.some((alt) => alt.includes('Not shown while a ground visit on this claim is assigned to you.'))).toBe(true);
      expect(alts).toContain('The front door');
    });

    it('Complete stays DISABLED without a photo of the ORIGINAL (a site photo is ⛔ enough), and says so', async () => {
      vi.mocked(api.listGroundInspection).mockResolvedValue({ assignments: [makeAssignment({ photos: [sitePhoto] })] });
      vi.mocked(api.getGroundInspectionCertificate).mockResolvedValue(CERT);
      renderWithClient(<GroundInspectionPage pariwarId={PARIWAR} />);
      await loadScope();
      await screen.findByText('inspector-1');
      await openAndFill({ verdict: 'It matches', date: '2026-06-01' });
      expect(screen.getByRole('button', { name: 'Complete inspection' })).toBeDisabled();
      expect(screen.getByText(/Upload at least one photo of the original death certificate/)).toBeInTheDocument();
    });

    it('GI12 — a CERTIFICATE CHECK asks for the date PRINTED on the original and ⛔ no time; the body carries ⛔ no time', async () => {
      vi.mocked(api.listGroundInspection).mockResolvedValue({
        assignments: [makeAssignment({ inspectionStage: 'certificate_check', photos: [originalPhoto] })],
      });
      vi.mocked(api.getGroundInspectionCertificate).mockResolvedValue(CERT);
      vi.mocked(api.completeGroundInspection).mockResolvedValue({ groundInspectionId: 'gi', status: 'completed', discrepancy: null });
      renderWithClient(<GroundInspectionPage pariwarId={PARIWAR} />);
      await loadScope();
      await screen.findByText('inspector-1');
      expect(screen.getByLabelText(/Date of death printed on the original/)).toBeInTheDocument();
      expect(screen.queryByLabelText(/Time of death/)).toBeNull();
      const user = await openAndFill({ verdict: 'It does not match', date: '2026-04-30' });
      await user.click(screen.getByRole('button', { name: 'Complete inspection' }));
      await waitFor(() => expect(api.completeGroundInspection).toHaveBeenCalled());
      expect(vi.mocked(api.completeGroundInspection).mock.calls[0]![3]).toEqual({
        originalCertificateVerdict: 'does_not_match',
        comparedCertificateToken: 'tok-current',
        deathDate: '2026-04-30',
      });
    });

    it('a 409 `certificate_changed` is said in the page\'s own words (open the new one and compare again); the stale token is ⛔ never resubmittable (review 2026-10-07)', async () => {
      vi.mocked(api.listGroundInspection).mockResolvedValue({ assignments: [makeAssignment({ photos: [originalPhoto] })] });
      vi.mocked(api.getGroundInspectionCertificate).mockResolvedValue(CERT);
      vi.mocked(api.completeGroundInspection).mockRejectedValue(new api.ApiError(409, 'ground_inspection.certificate_changed', 'server words'));
      renderWithClient(<GroundInspectionPage pariwarId={PARIWAR} />);
      await loadScope();
      await screen.findByText('inspector-1');
      const user = await openAndFill({ verdict: 'It matches', date: '2026-06-01' });
      await user.click(screen.getByRole('button', { name: 'Complete inspection' }));
      expect(await screen.findByText(/replaced the certificate since you opened it/)).toBeInTheDocument();
      // The stale token is cleared — Complete is disabled again until "Compare" is re-run.
      expect(screen.getByRole('button', { name: 'Complete inspection' })).toBeDisabled();
      expect(screen.getByText(/Open the uploaded certificate before you record/)).toBeInTheDocument();
      // Adversarial review 2026-10-07: the verdict/date judged against the OLD certificate must ⛔ also clear —
      // never resubmittable unchanged against the new one once "Compare" is re-run.
      expect(screen.getByLabelText('It matches')).not.toBeChecked();
      expect(screen.getByLabelText(/Date of death/)).toHaveValue('');
    });

    it('adversarial review 2026-10-07: a 409 `no_current_certificate` ALSO resets the stale token + verdict/date (the second of the two reset-triggering codes)', async () => {
      vi.mocked(api.listGroundInspection).mockResolvedValue({ assignments: [makeAssignment({ photos: [originalPhoto] })] });
      vi.mocked(api.getGroundInspectionCertificate).mockResolvedValue(CERT);
      vi.mocked(api.completeGroundInspection).mockRejectedValue(new api.ApiError(409, 'ground_inspection.no_current_certificate', 'server words'));
      renderWithClient(<GroundInspectionPage pariwarId={PARIWAR} />);
      await loadScope();
      await screen.findByText('inspector-1');
      const user = await openAndFill({ verdict: 'It does not match', date: '2026-06-01' });
      await user.click(screen.getByRole('button', { name: 'Complete inspection' }));
      expect(await screen.findByText(/no uploaded death certificate to compare/)).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Complete inspection' })).toBeDisabled();
      expect(screen.getByLabelText('It does not match')).not.toBeChecked();
      expect(screen.getByLabelText(/Date of death/)).toHaveValue('');
    });

    it('⭐ second code review 2026-10-07 — a second "Compare" that returns a DIFFERENT certificate clears the verdict / date / time recorded against the old one', async () => {
      const NEW = { ...CERT, certificateToken: 'tok-new', signedUrl: 'https://x/certificate-new' };
      vi.mocked(api.listGroundInspection).mockResolvedValue({
        assignments: [makeAssignment({ photos: [originalPhoto, { ...originalPhoto, photoId: 'p-orig-2', certificateToken: 'tok-new' }] })],
      });
      // The third read is DEFERRED so its pending render (⛔ data) really commits before it lands with the SAME token.
      let landThird: (v: typeof NEW) => void = () => undefined;
      vi.mocked(api.getGroundInspectionCertificate)
        .mockResolvedValueOnce(CERT)
        .mockResolvedValueOnce(NEW)
        .mockImplementationOnce(() => new Promise((resolve) => (landThird = resolve)));
      renderWithClient(<GroundInspectionPage pariwarId={PARIWAR} />);
      await loadScope();
      await screen.findByText('inspector-1');
      const user = await openAndFill({ verdict: 'It matches', date: '2026-06-01', time: '14:30' });
      // Re-opened (an expired link) — the family has replaced the certificate in between.
      await user.click(screen.getByRole('button', { name: 'Compare with the certificate we hold' }));
      await waitFor(() => expect(screen.getByRole('link', { name: 'Open the uploaded certificate' })).toHaveAttribute('href', NEW.signedUrl));
      expect(screen.getByLabelText('It matches')).not.toBeChecked();
      expect(screen.getByLabelText(/Date of death/)).toHaveValue('');
      expect(screen.getByLabelText(/Time of death/)).toHaveValue('');
      expect(screen.getByRole('button', { name: 'Complete inspection' })).toBeDisabled();
      // The SAME certificate again ⇒ what was re-recorded stays. ⚠ Wait for the third read to LAND (the Compare button
      // returns from its pending label) — asserting on the call alone would run before the reset logic could act.
      await user.click(screen.getByLabelText('It does not match'));
      await user.click(screen.getByRole('button', { name: 'Compare with the certificate we hold' }));
      await waitFor(() => expect(api.getGroundInspectionCertificate).toHaveBeenCalledTimes(3));
      await waitFor(() => expect(screen.queryByRole('link', { name: 'Open the uploaded certificate' })).toBeNull());
      landThird({ ...NEW });
      await screen.findByRole('link', { name: 'Open the uploaded certificate' });
      expect(screen.getByLabelText('It does not match')).toBeChecked();
    });

    it('⭐ `-286` H1 — a photo of an EARLIER certificate\'s original does ⛔ not count: Complete stays disabled, and the page says why', async () => {
      vi.mocked(api.listGroundInspection).mockResolvedValue({
        assignments: [makeAssignment({ photos: [{ ...originalPhoto, certificateToken: 'tok-earlier' }] })],
      });
      vi.mocked(api.getGroundInspectionCertificate).mockResolvedValue(CERT);
      renderWithClient(<GroundInspectionPage pariwarId={PARIWAR} />);
      await loadScope();
      await screen.findByText('inspector-1');
      await openAndFill({ verdict: 'It matches', date: '2026-06-01' });
      expect(screen.getByRole('button', { name: 'Complete inspection' })).toBeDisabled();
      expect(screen.getByText(/No photo of the original was taken against the certificate you compared/)).toBeInTheDocument();
    });

    it('the photo upload sends the chosen KIND; a certificate check defaults to the original — whose photo needs "Compare" first and carries its token (`-287` J1)', async () => {
      vi.mocked(api.listGroundInspection).mockResolvedValue({ assignments: [makeAssignment({ inspectionStage: 'certificate_check' })] });
      vi.mocked(api.uploadGroundInspectionPhoto).mockResolvedValue({ photoId: 'p' });
      vi.mocked(api.getGroundInspectionCertificate).mockResolvedValue(CERT);
      const user = userEvent.setup();
      renderWithClient(<GroundInspectionPage pariwarId={PARIWAR} />);
      await loadScope();
      await screen.findByText('inspector-1');
      expect(screen.getByLabelText('What the photo shows')).toHaveValue('original_certificate');
      await user.upload(screen.getByLabelText('Upload photo'), new File([new Uint8Array([1])], 'o.jpg', { type: 'image/jpeg' }));
      // ⛔ No Compare yet ⇒ the original's photo can ⛔ not be recorded against anything.
      expect(screen.getByRole('button', { name: 'Upload photo' })).toBeDisabled();
      expect(screen.getByText(/a photo of the original is recorded against the certificate you compared/)).toBeInTheDocument();
      await user.click(screen.getByRole('button', { name: 'Compare with the certificate we hold' }));
      await screen.findByRole('link', { name: 'Open the uploaded certificate' });
      await user.click(screen.getByRole('button', { name: 'Upload photo' }));
      await waitFor(() => expect(api.uploadGroundInspectionPhoto).toHaveBeenCalled());
      expect(vi.mocked(api.uploadGroundInspectionPhoto).mock.calls[0]![5]).toBe('original_certificate');
      expect(vi.mocked(api.uploadGroundInspectionPhoto).mock.calls[0]![6]).toBe('tok-current');
    });

    it.each([
      [400, 'ground_inspection.file_refused', 'This file was refused by the safety scan. Get a fresh copy and try again.'],
      [503, 'upload.scanner_unavailable', 'The file could not be stored just now. Nothing was added. Try again in a few minutes.'],
    ])('⭐ Story 7.23 — the safety scan (%i): this page prints the server’s sentence, and the picked photo stays', async (status, code, words) => {
      vi.mocked(api.listGroundInspection).mockResolvedValue({ assignments: [makeAssignment()] });
      vi.mocked(api.uploadGroundInspectionPhoto).mockRejectedValue(new api.ApiError(status, code, words));
      const user = userEvent.setup();
      renderWithClient(<GroundInspectionPage pariwarId={PARIWAR} />);
      await loadScope();
      await screen.findByText('inspector-1');
      const input = screen.getByLabelText('Upload photo') as HTMLInputElement;
      await user.upload(input, new File([new Uint8Array([1])], 's.jpg', { type: 'image/jpeg' }));
      await user.click(screen.getByRole('button', { name: 'Upload photo' }));
      expect(await screen.findByText(words)).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Upload photo' })).toBeEnabled();
      expect(input.files).toHaveLength(1);
    });

    it('`-287` J1 — a SITE photo needs ⛔ no Compare and carries ⛔ no token', async () => {
      vi.mocked(api.listGroundInspection).mockResolvedValue({ assignments: [makeAssignment()] });
      vi.mocked(api.uploadGroundInspectionPhoto).mockResolvedValue({ photoId: 'p' });
      const user = userEvent.setup();
      renderWithClient(<GroundInspectionPage pariwarId={PARIWAR} />);
      await loadScope();
      await screen.findByText('inspector-1');
      expect(screen.getByLabelText('What the photo shows')).toHaveValue('site');
      await user.upload(screen.getByLabelText('Upload photo'), new File([new Uint8Array([1])], 's.jpg', { type: 'image/jpeg' }));
      await user.click(screen.getByRole('button', { name: 'Upload photo' }));
      await waitFor(() => expect(api.uploadGroundInspectionPhoto).toHaveBeenCalled());
      expect(vi.mocked(api.uploadGroundInspectionPhoto).mock.calls[0]![6]).toBeUndefined();
    });

    it('`-287` J1 — an original\'s photo refused 409 `certificate_changed` clears the stale Compare (re-compare, re-photograph)', async () => {
      vi.mocked(api.listGroundInspection).mockResolvedValue({ assignments: [makeAssignment({ inspectionStage: 'certificate_check' })] });
      vi.mocked(api.getGroundInspectionCertificate).mockResolvedValue(CERT);
      vi.mocked(api.uploadGroundInspectionPhoto).mockRejectedValue(new api.ApiError(409, 'ground_inspection.certificate_changed', 'server words'));
      const user = userEvent.setup();
      renderWithClient(<GroundInspectionPage pariwarId={PARIWAR} />);
      await loadScope();
      await screen.findByText('inspector-1');
      await user.click(screen.getByRole('button', { name: 'Compare with the certificate we hold' }));
      await screen.findByRole('link', { name: 'Open the uploaded certificate' });
      await user.upload(screen.getByLabelText('Upload photo'), new File([new Uint8Array([1])], 'o.jpg', { type: 'image/jpeg' }));
      await user.click(screen.getByRole('button', { name: 'Upload photo' }));
      // The UPLOAD's own words: the photo was ⛔ not recorded and must be re-taken.
      expect(await screen.findByText(/so this photo was not recorded\. Compare again, then photograph the original/)).toBeInTheDocument();
      expect(screen.queryByRole('link', { name: 'Open the uploaded certificate' })).toBeNull();
      expect(screen.getByRole('button', { name: 'Upload photo' })).toBeDisabled();
      // ⭐ Narrow review 2026-10-07 — after the re-Compare the OLD image is ⛔ still selected: Upload stays disabled until a
      // NEW photo is chosen (else one click would stamp the old certificate's original with the new certificate).
      await user.click(screen.getByRole('button', { name: 'Compare with the certificate we hold' }));
      await screen.findByRole('link', { name: 'Open the uploaded certificate' });
      expect(screen.getByRole('button', { name: 'Upload photo' })).toBeDisabled();
      expect(api.uploadGroundInspectionPhoto).toHaveBeenCalledTimes(1);
      await user.upload(screen.getByLabelText('Upload photo'), new File([new Uint8Array([2])], 'new.jpg', { type: 'image/jpeg' }));
      expect(screen.getByRole('button', { name: 'Upload photo' })).toBeEnabled();
    });

    it('GI4 — the refusal offers "the family did not produce the original certificate" under evidence_unavailable', async () => {
      vi.mocked(api.listGroundInspection).mockResolvedValue({ assignments: [makeAssignment()] });
      const user = userEvent.setup();
      renderWithClient(<GroundInspectionPage pariwarId={PARIWAR} />);
      await loadScope();
      await screen.findByText('inspector-1');
      await user.selectOptions(screen.getByLabelText('Disposition'), 'evidence_unavailable');
      expect(within(screen.getByLabelText('Reason')).getByRole('option', { name: 'The family did not produce the original certificate' })).toHaveValue(
        'original_certificate_not_produced',
      );
    });

    it('a COMPLETED assignment shows the inspector\'s record: the verdict (a mismatch plainly), the family\'s date, the time "not known"', async () => {
      vi.mocked(api.listGroundInspection).mockResolvedValue({
        assignments: [
          makeAssignment({
            status: 'completed',
            photos: [originalPhoto, sitePhoto],
            originalCertificateVerdict: 'does_not_match',
            comparedCertificateToken: 'tok',
            deathDateSource: 'family_statement',
            deathDate: '2026-06-01',
            deathTime: null,
          }),
        ],
      });
      renderWithClient(<GroundInspectionPage pariwarId={PARIWAR} />);
      await loadScope();
      expect(await screen.findByText('Does NOT match the copy')).toBeInTheDocument();
      expect(screen.getByText('2026-06-01')).toBeInTheDocument();
      expect(screen.getByText('Not known')).toBeInTheDocument();
      expect(screen.getByText('Original certificate photos')).toBeInTheDocument();
      expect(screen.getByText('Site photos')).toBeInTheDocument();
    });
  });
  // ⭐ Story 6.27e — Trustee-ratified `2026-11-27-521` C, built as author-commit `2026-11-29-530` VB4 / VB5 / VB6 (A).
  describe('Story 6.27e — the ratified warning, the note on the card, the scheduler\'s briefing update', () => {
    // The words RATIFIED AS PUT — asserted as the literal (#71(d)), with the straight apostrophe (U+0027) checked by code.
    const WARNING = "The person you are sending has not seen the neighbours' answers. Do not repeat them here.";
    const OWN_VISIT = 'Not shown while a ground visit on this claim is assigned to you.';

    it('M10 guard — the asserted warning carries U+0027, ⛔ U+2019', () => {
      expect(WARNING.charCodeAt(WARNING.indexOf('neighbours') + 'neighbours'.length)).toBe(39);
    });

    it('AC5 (a) — the schedule box shows the ratified warning ALWAYS, OUTSIDE its label (the name unchanged), tied by aria-describedby (M10 / M20 / M38)', async () => {
      vi.mocked(api.listGroundInspection).mockResolvedValue({ assignments: [] });
      renderWithClient(<GroundInspectionPage pariwarId={PARIWAR} />);
      await loadScope();
      const box = await screen.findByRole('textbox', { name: 'Notes (encrypted)' });
      expect(box).toHaveAccessibleName('Notes (encrypted)');
      expect(box).toHaveAccessibleDescription(WARNING);
      const warning = screen.getByText(WARNING);
      expect(warning.closest('label')).toBeNull();
      expect(warning).not.toHaveAttribute('role');
      expect(warning).not.toHaveAttribute('aria-live');
    });

    it('AC6 — the card shows the visit note in its three states: the text; the shared withheld words; ⛔ line with ⛔ note (M19)', async () => {
      vi.mocked(api.listGroundInspection).mockResolvedValue({
        assignments: [
          makeAssignment({ groundInspectionId: 'gi-readable', notes: 'Ask the neighbour on the left first.' }),
          makeAssignment({ groundInspectionId: 'gi-withheld', notesWithheld: 'own_visit' }),
          makeAssignment({ groundInspectionId: 'gi-none' }),
        ],
      });
      renderWithClient(<GroundInspectionPage pariwarId={PARIWAR} />);
      await loadScope();
      const cards = await screen.findAllByRole('listitem');
      const [readable, withheld, none] = cards.filter((c) => within(c).queryByText(/^Status/) !== null);
      expect(within(readable!).getByTestId('gi-card-notes')).toHaveTextContent('Notes: Ask the neighbour on the left first.');
      expect(within(readable!).queryByTestId('gi-card-notes-withheld')).not.toBeInTheDocument();
      expect(within(withheld!).getByTestId('gi-card-notes-withheld')).toHaveTextContent(OWN_VISIT);
      expect(within(withheld!).getByTestId('gi-card-notes')).toHaveTextContent(`Notes: ${OWN_VISIT}`);
      expect(within(none!).queryByTestId('gi-card-notes')).not.toBeInTheDocument();
    });

    it('AC11 — the update box shows ONLY when `briefingEditable`, pre-filled, with the warning tied to it; Save sends the text and re-reads (M30 / M38)', async () => {
      vi.mocked(api.listGroundInspection).mockResolvedValue({
        assignments: [
          makeAssignment({ groundInspectionId: 'gi-mine', notes: 'Old brief.', briefingEditable: true }),
          makeAssignment({ groundInspectionId: 'gi-theirs', notes: 'Not mine.', briefingEditable: false }),
        ],
      });
      vi.mocked(api.updateGroundInspectionBriefing).mockResolvedValue({ groundInspectionId: 'gi-mine', status: 'scheduled' });
      const user = userEvent.setup();
      renderWithClient(<GroundInspectionPage pariwarId={PARIWAR} />);
      await loadScope();
      const boxes = await screen.findAllByTestId('gi-briefing-update');
      expect(boxes).toHaveLength(1);
      const input = within(boxes[0]!).getByRole('textbox', { name: 'Update briefing' });
      expect(input).toHaveValue('Old brief.');
      expect(input).toHaveAccessibleDescription(WARNING);
      expect(within(boxes[0]!).getByText(WARNING).closest('label')).toBeNull();
      await user.clear(input);
      await user.type(input, 'New brief.');
      const reads = vi.mocked(api.listGroundInspection).mock.calls.length;
      await user.click(within(boxes[0]!).getByRole('button', { name: 'Save briefing' }));
      await waitFor(() => expect(api.updateGroundInspectionBriefing).toHaveBeenCalledWith(PARIWAR, CLAIM, 'gi-mine', { notes: 'New brief.' }));
      expect(await screen.findByText('Briefing updated.')).toBeInTheDocument();
      await waitFor(() => expect(vi.mocked(api.listGroundInspection).mock.calls.length).toBeGreaterThan(reads));
    });

    // ⭐ Code review (2026-11-29) R3 — the box keeps line breaks (the API accepts them; a single-line input stripped them).
    it('review R3 — a multiline briefing is edited and saved with its line breaks', async () => {
      vi.mocked(api.listGroundInspection).mockResolvedValue({
        assignments: [makeAssignment({ notes: 'First line\nSecond line', briefingEditable: true })],
      });
      vi.mocked(api.updateGroundInspectionBriefing).mockResolvedValue({ groundInspectionId: 'gi-1', status: 'scheduled' });
      const user = userEvent.setup();
      renderWithClient(<GroundInspectionPage pariwarId={PARIWAR} />);
      await loadScope();
      const box = await screen.findByRole('textbox', { name: 'Update briefing' });
      expect(box).toHaveValue('First line\nSecond line');
      await user.type(box, '!');
      await user.click(screen.getByRole('button', { name: 'Save briefing' }));
      await waitFor(() =>
        expect(api.updateGroundInspectionBriefing).toHaveBeenCalledWith(PARIWAR, CLAIM, expect.any(String), { notes: 'First line\nSecond line!' }),
      );
    });

    // ⭐ Code review (2026-11-29) R2 — a re-read that brings a CHANGED briefing (another tab's save) replaces an untouched
    // draft; under an edited draft it replaces ⛔ either silently — the box says so and offers the current text.
    describe('review R2 — the draft follows a changed server briefing', () => {
      afterEach(() => focusManager.setFocused(undefined));
      const refetch = () =>
        act(() => {
          focusManager.setFocused(false);
          focusManager.setFocused(true);
        });
      const twoReads = () =>
        vi.mocked(api.listGroundInspection)
          .mockResolvedValueOnce({ assignments: [makeAssignment({ notes: 'Old briefing.', briefingEditable: true })] })
          .mockResolvedValue({ assignments: [makeAssignment({ notes: 'Updated in another tab.', briefingEditable: true })] });

      it('an UNTOUCHED draft takes the new text; Save then sends it (⛔ the obsolete one)', async () => {
        twoReads();
        vi.mocked(api.updateGroundInspectionBriefing).mockResolvedValue({ groundInspectionId: 'gi-1', status: 'scheduled' });
        const user = userEvent.setup();
        renderWithClient(<GroundInspectionPage pariwarId={PARIWAR} />);
        await loadScope();
        const box = await screen.findByRole('textbox', { name: 'Update briefing' });
        expect(box).toHaveValue('Old briefing.');
        await refetch();
        await waitFor(() => expect(screen.getByTestId('gi-card-notes')).toHaveTextContent('Updated in another tab.'));
        expect(screen.getByRole('textbox', { name: 'Update briefing' })).toHaveValue('Updated in another tab.');
        expect(screen.queryByTestId('gi-briefing-changed')).not.toBeInTheDocument();
        await user.click(screen.getByRole('button', { name: 'Save briefing' }));
        await waitFor(() =>
          expect(api.updateGroundInspectionBriefing).toHaveBeenCalledWith(PARIWAR, CLAIM, expect.any(String), { notes: 'Updated in another tab.' }),
        );
      });

      it('an EDITED draft is kept, the box says the briefing changed, and "Use the current briefing" takes the new text', async () => {
        twoReads();
        const user = userEvent.setup();
        renderWithClient(<GroundInspectionPage pariwarId={PARIWAR} />);
        await loadScope();
        const box = await screen.findByRole('textbox', { name: 'Update briefing' });
        await user.clear(box);
        await user.type(box, 'My draft.');
        await refetch();
        await waitFor(() => expect(screen.getByTestId('gi-card-notes')).toHaveTextContent('Updated in another tab.'));
        expect(screen.getByRole('textbox', { name: 'Update briefing' })).toHaveValue('My draft.');
        // ⭐ Round 2 (R10, family 13 (d)) — the notice is a `status` region that stays MOUNTED (empty until it applies), so a
        // screen-reader user hears its text arrive; the button lives beside it.
        const notice = screen.getByTestId('gi-briefing-notice');
        expect(notice).toHaveAttribute('role', 'status');
        expect(notice).toHaveTextContent(
          'This briefing was changed since you started editing. The current briefing is shown above. Saving will replace it with your text.',
        );
        await user.click(screen.getByRole('button', { name: 'Use the current briefing' }));
        expect(screen.getByRole('textbox', { name: 'Update briefing' })).toHaveValue('Updated in another tab.');
        expect(screen.queryByTestId('gi-briefing-changed')).not.toBeInTheDocument();
        expect(screen.getByTestId('gi-briefing-notice')).toBeEmptyDOMElement();
      });

      // ⭐ Round 2 (R10) — "Use the current briefing" is disabled while a save is pending: were the save to fail, the draft it
      // replaced would be lost.
      it('"Use the current briefing" is disabled while a save is pending', async () => {
        twoReads();
        vi.mocked(api.updateGroundInspectionBriefing).mockReturnValue(new Promise(() => undefined));
        const user = userEvent.setup();
        renderWithClient(<GroundInspectionPage pariwarId={PARIWAR} />);
        await loadScope();
        const box = await screen.findByRole('textbox', { name: 'Update briefing' });
        await user.clear(box);
        await user.type(box, 'My draft.');
        await refetch();
        const useCurrent = await screen.findByRole('button', { name: 'Use the current briefing' });
        expect(useCurrent).toBeEnabled();
        await user.click(screen.getByRole('button', { name: 'Save briefing' }));
        await waitFor(() => expect(screen.getByRole('button', { name: 'Use the current briefing' })).toBeDisabled());
      });

      // ⭐ Round 2 (R10) — a draft edited BACK to the server's text is in step again: the flag is cleared, so the notice
      // does not return on the next keystroke.
      it('a draft edited back to the current briefing clears the notice for good; a further keystroke does not bring it back', async () => {
        twoReads();
        const user = userEvent.setup();
        renderWithClient(<GroundInspectionPage pariwarId={PARIWAR} />);
        await loadScope();
        const box = await screen.findByRole('textbox', { name: 'Update briefing' });
        await user.clear(box);
        await user.type(box, 'My draft.');
        await refetch();
        await waitFor(() => expect(screen.getByTestId('gi-briefing-changed')).toBeInTheDocument());
        await user.clear(screen.getByRole('textbox', { name: 'Update briefing' }));
        await user.type(screen.getByRole('textbox', { name: 'Update briefing' }), 'Updated in another tab.');
        expect(screen.queryByTestId('gi-briefing-changed')).not.toBeInTheDocument();
        await user.type(screen.getByRole('textbox', { name: 'Update briefing' }), '!');
        expect(screen.getByRole('textbox', { name: 'Update briefing' })).toHaveValue('Updated in another tab.!');
        expect(screen.queryByTestId('gi-briefing-changed')).not.toBeInTheDocument();
      });
    });

    // ⭐ Round 2 (R10) — while the save is pending the box is read-only: text typed after the click is ⛔ in the saved note,
    // and the re-read of the scheduler's OWN save would otherwise raise "changed since you started editing".
    it('review round 2 R10 — the box is read-only while the save is pending, and editable again once it ends', async () => {
      vi.mocked(api.listGroundInspection).mockResolvedValue({ assignments: [makeAssignment({ notes: 'Old brief.', briefingEditable: true })] });
      let finish: (v: { groundInspectionId: string; status: 'scheduled' }) => void = () => undefined;
      vi.mocked(api.updateGroundInspectionBriefing).mockReturnValue(
        new Promise((resolve) => {
          finish = resolve;
        }),
      );
      const user = userEvent.setup();
      renderWithClient(<GroundInspectionPage pariwarId={PARIWAR} />);
      await loadScope();
      const box = await screen.findByRole('textbox', { name: 'Update briefing' });
      expect(box).not.toHaveAttribute('readonly');
      await user.type(box, '!');
      await user.click(screen.getByRole('button', { name: 'Save briefing' }));
      await waitFor(() => expect(screen.getByRole('textbox', { name: 'Update briefing' })).toHaveAttribute('readonly'));
      expect(screen.getByRole('textbox', { name: 'Update briefing' })).toHaveAttribute('aria-busy', 'true');
      await user.type(screen.getByRole('textbox', { name: 'Update briefing' }), 'more');
      expect(screen.getByRole('textbox', { name: 'Update briefing' })).toHaveValue('Old brief.!');
      await act(async () => {
        finish({ groundInspectionId: 'gi-1', status: 'scheduled' });
      });
      await waitFor(() => expect(screen.getByRole('textbox', { name: 'Update briefing' })).not.toHaveAttribute('readonly'));
      expect(screen.getByRole('textbox', { name: 'Update briefing' })).toHaveAttribute('aria-busy', 'false');
      expect(screen.getByTestId('gi-briefing-notice')).toBeEmptyDOMElement();
    });

    // ⭐ Round 2 (R10) — the save settles BEFORE its re-read arrives (the page does not hold the mutation until then). The box
    // is editable in that gap; what comes back is the text THIS box sent, so no notice is raised for a change nobody else made,
    // and what the scheduler typed in the gap stays.
    it('review round 2 R10 — the re-read of the scheduler\'s OWN save raises no notice, even after they typed in the gap before it arrived', async () => {
      let release: () => void = () => undefined;
      vi.mocked(api.listGroundInspection)
        .mockResolvedValueOnce({ assignments: [makeAssignment({ notes: 'Old brief.', briefingEditable: true })] })
        .mockImplementationOnce(
          () =>
            new Promise((resolve) => {
              release = () => resolve({ assignments: [makeAssignment({ notes: 'Old brief.!', briefingEditable: true })] });
            }),
        )
        .mockResolvedValue({ assignments: [makeAssignment({ notes: 'Old brief.!', briefingEditable: true })] });
      vi.mocked(api.updateGroundInspectionBriefing).mockResolvedValue({ groundInspectionId: 'gi-1', status: 'scheduled' });
      const user = userEvent.setup();
      renderWithClient(<GroundInspectionPage pariwarId={PARIWAR} />);
      await loadScope();
      const box = await screen.findByRole('textbox', { name: 'Update briefing' });
      await user.type(box, '!');
      await user.click(screen.getByRole('button', { name: 'Save briefing' }));
      await waitFor(() => expect(api.updateGroundInspectionBriefing).toHaveBeenCalledWith(PARIWAR, CLAIM, expect.any(String), { notes: 'Old brief.!' }));
      // The save has settled; its re-read is on the way (held). The box is editable again — type into the gap.
      await waitFor(() => expect(screen.getByRole('textbox', { name: 'Update briefing' })).not.toHaveAttribute('readonly'));
      await user.type(screen.getByRole('textbox', { name: 'Update briefing' }), '?');
      await act(async () => {
        release();
      });
      await waitFor(() => expect(screen.getByTestId('gi-card-notes')).toHaveTextContent('Old brief.!'));
      expect(screen.getByRole('textbox', { name: 'Update briefing' })).toHaveValue('Old brief.!?');
      expect(screen.queryByTestId('gi-briefing-changed')).not.toBeInTheDocument();
      expect(screen.getByTestId('gi-briefing-notice')).toBeEmptyDOMElement();
    });

    // ⭐ Round 2 (R8) — the update box keeps the scheduler's line breaks (R3), so the card shows them too.
    it('review round 2 R8 — the card keeps the line breaks of the visit note', async () => {
      vi.mocked(api.listGroundInspection).mockResolvedValue({ assignments: [makeAssignment({ notes: 'First line\nSecond line' })] });
      renderWithClient(<GroundInspectionPage pariwarId={PARIWAR} />);
      await loadScope();
      const notes = await screen.findByTestId('gi-card-notes');
      expect(notes).toHaveClass('whitespace-pre-line');
      expect(notes.textContent).toContain('First line\nSecond line');
    });

    it.each([
      [409, 'ground_inspection.briefing_not_editable','Someone has written over the briefing on this visit, so it can no longer be updated here.'],
      [403, 'ground_inspection.briefing_not_scheduler', 'Only the person who scheduled this visit can update its briefing.'],
      [409, 'ground_inspection.not_active', 'This visit is no longer scheduled, so its briefing cannot be updated.'],
      [409, 'ground_inspection.not_allowed', 'This claim is no longer open for ground-inspection changes, so the briefing cannot be updated.'],
    ])('AC11 — a %i `%s` is said in words (⛔ the code), and the words stay when the re-read hides the box (M37)', async (status, code, words) => {
      vi.mocked(api.listGroundInspection)
        .mockResolvedValueOnce({ assignments: [makeAssignment({ notes: 'Brief.', briefingEditable: true })] })
        .mockResolvedValue({ assignments: [makeAssignment({ notes: null, notesWithheld: null, briefingEditable: false })] });
      vi.mocked(api.updateGroundInspectionBriefing).mockRejectedValue(new api.ApiError(status, code, 'server words'));
      const user = userEvent.setup();
      renderWithClient(<GroundInspectionPage pariwarId={PARIWAR} />);
      await loadScope();
      await user.click(await screen.findByRole('button', { name: 'Save briefing' }));
      expect(await screen.findByRole('alert')).toHaveTextContent(words);
      await waitFor(() => expect(screen.queryByTestId('gi-briefing-update')).not.toBeInTheDocument());
      expect(screen.getByRole('alert')).toHaveTextContent(words);
      expect(screen.queryByText(code)).not.toBeInTheDocument();
    });
  });
});

// Story 6.22 (AC13) — the fraud register's remaining admin surfaces, with the ROUTER STUBBED (code review 2026-11-02, RC8):
//
//   · the District Admin's WORK-LIST view and route — the list, its plain "Closed" label, the Open link's target, the empty /
//     forbidden / error branches, the 401 redirect to sign-in (with the `next` the sign-in now FOLLOWS — RC10);
//     the viewer's OWN flag shown with "another District Admin must record the finding" (R2-6); the empty line a `status` (R2-10);
//   · the nav entry — shown inside a Pariwar, ⛔ at the top level (the server's key check is the boundary, like its siblings);
//   · `newUuid` — a v4 UUID built from `getRandomValues` when `crypto.randomUUID` is missing (RC6).
//
// `fraud-investigation.test.tsx` holds the console panel, the helpline section and the label; the work-list's district SCOPE
// (a row in another district absent) is proven over HTTP — `apps/api/tests/integration/claims/fraud-investigation-routes.spec.ts`.
// (An earlier header here said the view could not be rendered because it "needs the router for `useNavigate`"; nine sibling tests
// stub the router exactly as below.)

import { QueryClientProvider } from '@tanstack/react-query';
import { act, render, renderHook, screen, waitFor, fireEvent } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ApiError } from '../src/api/client.js';
import { renderWithClient } from './_helpers.js';

const navigate = vi.fn();
let params: Record<string, string> = {};
vi.mock('@tanstack/react-router', () => ({
  Link: (p: { children: ReactNode; to: string; 'data-testid'?: string }) => (
    <a href={p.to} data-testid={p['data-testid']}>
      {p.children}
    </a>
  ),
  Outlet: () => null,
  useNavigate: () => navigate,
  useParams: () => params,
  useRouter: () => ({ invalidate: vi.fn() }),
}));

const getSession = vi.fn();
const getOpenFraudInvestigations = vi.fn();
const getFraudInvestigation = vi.fn();
const postFraudFlagClose = vi.fn();
const postDeathCertificateReview = vi.fn();
vi.mock('../src/api/client.js', async (importOriginal) => {
  const actual = await importOriginal<Record<string, unknown>>();
  return {
    ...actual,
    getSession: () => getSession(),
    getOpenFraudInvestigations: (...a: unknown[]) => getOpenFraudInvestigations(...a),
    getFraudInvestigation: (...a: unknown[]) => getFraudInvestigation(...a),
    postFraudFlagClose: (...a: unknown[]) => postFraudFlagClose(...a),
    postDeathCertificateReview: (...a: unknown[]) => postDeathCertificateReview(...a),
  };
});

const { FraudInvestigationsRoute, FraudInvestigationsView } = await import('../src/routes/FraudInvestigationsRoute.js');
const { RootLayout } = await import('../src/routes/RootLayout.js');
const { fraudInvestigationEn: t, verifierConsoleEn } = await import('../src/modules/claim-verification/i18n-en.js');
const { fraudInvestigationsPath } = await import('../src/routes/login-next.js');
const { newUuid } = await import('../src/api/new-uuid.js');
const { fraudInvestigationKey, memberFraudClaimsKey, isNotAnAuditedOnDemandRead, openFraudInvestigationsKey, createQueryClient, usePostDeathCertificateReview } =
  await import('../src/api/hooks.js');

const PARIWAR = '44444444-4444-4444-8444-444444444444';
const A = '11111111-1111-4111-8111-111111111111';
const B = '22222222-2222-4222-8222-222222222222';
const FILED = '2026-09-01T05:30:00.000Z';
const FLAGGED = '2026-10-01T05:30:00.000Z';

beforeEach(() => {
  navigate.mockReset();
  getSession.mockReset();
  getOpenFraudInvestigations.mockReset();
  getFraudInvestigation.mockReset();
  postFraudFlagClose.mockReset();
  postDeathCertificateReview.mockReset();
  params = { pariwarId: PARIWAR };
});

describe('the work-list view', () => {
  const items = [
    { claim_case_id: A, claim_state: 'verifier_review', claim_filed_at: FILED, flagged_at: FLAGGED, reopened_at: null, is_flagger: false, can_open_console: true },
    { claim_case_id: B, claim_state: 'closed', claim_filed_at: FILED, flagged_at: FLAGGED, reopened_at: null, is_flagger: false, can_open_console: true },
  ];

  it('⭐ lists each flagged claim — its state, both dates — and a `closed` one plainly "Closed" (⛔ the trigger-blind "another claim … goes ahead")', async () => {
    getOpenFraudInvestigations.mockResolvedValue({ items, can_open_by_id: true });
    renderWithClient(<FraudInvestigationsView pariwarId={PARIWAR} />);
    const rowA = await screen.findByTestId(`fraud-investigations-item-${A}`);
    expect(rowA).toHaveTextContent(verifierConsoleEn.nomineeDeclaration.refusals.claimStateLabels['verifier_review']!);
    expect(rowA).toHaveTextContent(t.workList.flaggedOn);
    expect(rowA).toHaveTextContent(t.workList.filedOn);
    const rowB = screen.getByTestId(`fraud-investigations-item-${B}`);
    expect(rowB.querySelector('p.font-medium')!.textContent).toBe(t.result.closedPlain);
    expect(rowB.textContent).not.toContain('goes ahead');
    expect(getOpenFraudInvestigations).toHaveBeenCalledWith(PARIWAR);
  });

  it('⭐ each row\'s Open button has its own accessible name and takes the admin to THAT claim\'s verifier console', async () => {
    getOpenFraudInvestigations.mockResolvedValue({ items, can_open_by_id: true });
    renderWithClient(<FraudInvestigationsView pariwarId={PARIWAR} />);
    const openA = await screen.findByTestId(`fraud-investigations-open-${A}`);
    const openB = screen.getByTestId(`fraud-investigations-open-${B}`);
    expect(openA.getAttribute('aria-label')).not.toBe(openB.getAttribute('aria-label'));
    expect(openA.getAttribute('aria-label')).toContain(t.workList.open);
    fireEvent.click(openB);
    expect(navigate).toHaveBeenCalledWith({ to: '/p/$pariwarId/claims/$claimCaseId/verify', params: { pariwarId: PARIWAR, claimCaseId: B } });
  });

  it('an empty list says so; a 403 says only a District Admin can see it; any other failure is the generic line', async () => {
    getOpenFraudInvestigations.mockResolvedValueOnce({ items: [], can_open_by_id: true });
    const first = renderWithClient(<FraudInvestigationsView pariwarId={PARIWAR} />);
    expect(await screen.findByTestId('fraud-investigations-empty')).toHaveTextContent(t.workList.empty);
    expect(screen.getByRole('status')).toHaveTextContent(t.workList.empty); // R2-10 — announced, ⛔ a bare line
    first.unmount();

    getOpenFraudInvestigations.mockRejectedValueOnce(new ApiError(403, 'auth.forbidden', 'x'));
    const second = renderWithClient(<FraudInvestigationsView pariwarId={PARIWAR} />);
    expect(await screen.findByTestId('fraud-investigations-forbidden')).toHaveTextContent(t.workList.forbidden);
    expect(screen.getByRole('alert')).toHaveTextContent(t.workList.forbidden); // R2-11
    expect(screen.queryByTestId('fraud-investigations-list')).toBeNull();
    second.unmount();

    getOpenFraudInvestigations.mockRejectedValueOnce(new ApiError(500, 'http.internal', 'x'));
    renderWithClient(<FraudInvestigationsView pariwarId={PARIWAR} />);
    expect(await screen.findByTestId('fraud-investigations-error')).toHaveTextContent(t.workList.loadError);
    expect(screen.getByRole('alert')).toHaveTextContent(t.workList.loadError); // R2-11
  });

  it('⭐ a claim the VIEWER flagged is SHOWN with "another District Admin must record the finding" — ⛔ hidden; ⛔ that line on anyone else\'s (R2-6)', async () => {
    getOpenFraudInvestigations.mockResolvedValue({ items: [{ ...items[0]!, is_flagger: true }, items[1]!], can_open_by_id: true });
    renderWithClient(<FraudInvestigationsView pariwarId={PARIWAR} />);
    const mine = await screen.findByTestId(`fraud-investigations-item-${A}`);
    expect(screen.getByTestId(`fraud-investigations-you-flagged-${A}`)).toHaveTextContent(t.youFlagged);
    expect(mine).toHaveTextContent(t.youFlagged);
    expect(screen.getByTestId(`fraud-investigations-open-${A}`)).toBeInTheDocument(); // still listed, still openable
    const theirs = screen.getByTestId(`fraud-investigations-item-${B}`);
    expect(screen.queryByTestId(`fraud-investigations-you-flagged-${B}`)).toBeNull();
    expect(theirs.textContent).not.toContain(t.youFlagged);
  });

  it('⭐ Story 6.22f — a row the viewer cannot open in the console (a Pariwar Admin) carries the investigation IN the row, ⛔ a link that would be refused; a re-opened row says when', async () => {
    getOpenFraudInvestigations.mockResolvedValue({ items: [{ ...items[0]!, can_open_console: false, reopened_at: '2026-11-05T05:30:00.000Z' }, items[1]!], can_open_by_id: true });
    renderWithClient(<FraudInvestigationsView pariwarId={PARIWAR} />);
    const row = await screen.findByTestId(`fraud-investigations-item-${A}`);
    expect(row).toHaveTextContent(t.workList.reopenedOn);
    expect(screen.queryByTestId(`fraud-investigations-open-${A}`)).toBeNull();
    expect(row.querySelector('[data-testid="fraud-investigation-disclosure"]')).not.toBeNull();
    // The CONTROL — a row the viewer CAN open: the link, ⛔ the panel, ⛔ "opened again".
    const other = screen.getByTestId(`fraud-investigations-item-${B}`);
    expect(screen.getByTestId(`fraud-investigations-open-${B}`)).toBeInTheDocument();
    expect(other.querySelector('[data-testid="fraud-investigation-disclosure"]')).toBeNull();
    expect(other).not.toHaveTextContent(t.workList.reopenedOn);
  });

  it('⭐ Story 6.22f (H6) — a claim that LEFT the list is opened by the id the helpline passes on (pasted with spaces, any case); ⛔ a non-id; ⛔ to someone the list refuses', async () => {
    getOpenFraudInvestigations.mockResolvedValueOnce({ items: [], can_open_by_id: true });
    const first = renderWithClient(<FraudInvestigationsView pariwarId={PARIWAR} />);
    await screen.findByTestId('fraud-investigations-empty');
    const input = screen.getByLabelText(t.workList.byId.label);
    fireEvent.change(input, { target: { value: 'claim 12' } });
    fireEvent.click(screen.getByTestId('fraud-investigations-by-id-submit'));
    expect(screen.getByRole('alert')).toHaveTextContent(t.workList.byId.invalid);
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(navigate).not.toHaveBeenCalled();
    fireEvent.change(input, { target: { value: `  ${B.toUpperCase()} ` } });
    fireEvent.click(screen.getByTestId('fraud-investigations-by-id-submit'));
    expect(navigate).toHaveBeenCalledWith({ to: '/p/$pariwarId/claims/$claimCaseId/verify', params: { pariwarId: PARIWAR, claimCaseId: B } });
    expect(screen.queryByRole('alert')).toBeNull();
    first.unmount();

    getOpenFraudInvestigations.mockRejectedValueOnce(new ApiError(403, 'auth.forbidden', 'x'));
    const second = renderWithClient(<FraudInvestigationsView pariwarId={PARIWAR} />);
    await screen.findByTestId('fraud-investigations-forbidden');
    expect(screen.queryByTestId('fraud-investigations-by-id')).toBeNull();
    second.unmount();

    // A Pariwar Admin: the list loads, but the console would refuse them (found in the browser pass).
    getOpenFraudInvestigations.mockResolvedValueOnce({ items: [], can_open_by_id: false });
    renderWithClient(<FraudInvestigationsView pariwarId={PARIWAR} />);
    await screen.findByTestId('fraud-investigations-empty');
    expect(screen.queryByTestId('fraud-investigations-by-id')).toBeNull();
  });

  it('⭐ a 401 sends the admin to sign-in, asking to come BACK to this list (the `next` the sign-in now follows)', async () => {
    getOpenFraudInvestigations.mockRejectedValue(new ApiError(401, 'auth.unauthorized', 'x'));
    renderWithClient(<FraudInvestigationsView pariwarId={PARIWAR} />);
    await waitFor(() => expect(navigate).toHaveBeenCalledWith({ to: '/login', search: { next: fraudInvestigationsPath(PARIWAR) } }));
    expect(fraudInvestigationsPath(PARIWAR.toUpperCase())).toBe(`/p/${PARIWAR}/fraud-investigations`);
  });
});

describe('a close made in a row (Story 6.22f — the Pariwar Admin; the row leaves the list once the flag is closed)', () => {
  const row = { claim_case_id: A, claim_state: 'verifier_review', claim_filed_at: FILED, flagged_at: FLAGGED, reopened_at: null, is_flagger: false, can_open_console: false };
  const view = (steps: ('flagged' | 'death_confirmed')[]) => ({
    claim_case_id: A,
    claim_state: 'verifier_review',
    steps: steps.map((step) => ({ step, actor_display: 'Ravi', acted_at: FLAGGED, alive_confirmation: null, note: { state: 'withheld' } })),
    viewer: { can_record_finding: false, is_flagger: false, can_close_flag: steps.length === 1, close_blocked: null, is_reopener: false, can_reopen: false, reopen_blocked: null, can_release_hold: false },
    refile_hold: null,
  });
  const closedResult = { claim_case_id: A, step_id: B, step: 'death_confirmed', claim_state: 'verifier_review', replayed: false };

  async function closeInTheRow(): Promise<void> {
    getOpenFraudInvestigations.mockResolvedValueOnce({ items: [row], can_open_by_id: false }).mockResolvedValue({ items: [], can_open_by_id: false });
    getFraudInvestigation.mockResolvedValueOnce(view(['flagged'])).mockResolvedValue(view(['flagged', 'death_confirmed']));
    renderWithClient(<FraudInvestigationsView pariwarId={PARIWAR} />);
    fireEvent.click(await screen.findByTestId('fraud-investigation-disclosure'));
    fireEvent.change(await screen.findByTestId('fraud-flag-close-note'), { target: { value: 'I went to the house.' } });
    fireEvent.click(screen.getByTestId('fraud-flag-close-submit'));
  }

  it('⭐ the row goes; the list says it was done and takes the focus', async () => {
    postFraudFlagClose.mockResolvedValueOnce(closedResult);
    await closeInTheRow();
    await screen.findByTestId('fraud-investigations-empty');
    const done = screen.getByTestId('fraud-investigations-done');
    expect(done).toHaveTextContent(t.close.done);
    expect(done).toHaveFocus();
  });

  it('⭐ a lost response: the row STAYS with its check, which says what happened; then the row goes', async () => {
    postFraudFlagClose.mockRejectedValueOnce(new TypeError('Failed to fetch')).mockResolvedValueOnce({ ...closedResult, replayed: true });
    await closeInTheRow();
    const check = await screen.findByTestId('fraud-flag-close-check-button');
    await waitFor(() => expect(getOpenFraudInvestigations).toHaveBeenCalledTimes(2));
    expect(screen.getByTestId(`fraud-investigations-item-${A}`)).toBeInTheDocument();
    fireEvent.click(check);
    await waitFor(() => expect(screen.getByTestId('fraud-investigations-done')).toHaveTextContent(t.stepReplayed));
    await waitFor(() => expect(screen.queryByTestId(`fraud-investigations-item-${A}`)).toBeNull());
  });

  it('⭐ a held row keeps its PLACE: after a lost response it does ⛔ jump below the rows that are left', async () => {
    const after = { ...row, claim_case_id: B, can_open_console: true };
    getOpenFraudInvestigations.mockResolvedValueOnce({ items: [row, after], can_open_by_id: false }).mockResolvedValue({ items: [after], can_open_by_id: false });
    getFraudInvestigation.mockResolvedValueOnce(view(['flagged'])).mockResolvedValue(view(['flagged', 'death_confirmed']));
    postFraudFlagClose.mockRejectedValueOnce(new TypeError('Failed to fetch'));
    renderWithClient(<FraudInvestigationsView pariwarId={PARIWAR} />);
    fireEvent.click(await screen.findByTestId('fraud-investigation-disclosure'));
    fireEvent.change(await screen.findByTestId('fraud-flag-close-note'), { target: { value: 'I went to the house.' } });
    fireEvent.click(screen.getByTestId('fraud-flag-close-submit'));
    await screen.findByTestId('fraud-flag-close-check-button');
    await waitFor(() => expect(getOpenFraudInvestigations).toHaveBeenCalledTimes(2));
    await screen.findByTestId('fraud-investigation-step-death_confirmed');
    const order = [...screen.getByTestId('fraud-investigations-list').querySelectorAll(':scope > li')].map((li) => li.getAttribute('data-testid'));
    expect(order).toEqual([`fraud-investigations-item-${A}`, `fraud-investigations-item-${B}`]);
  });

  it('⭐ a close REFUSED in words keeps its row, its words and its note after the refresh drops the claim from the list; hiding the panel lets it go (CR2-P3)', async () => {
    const after = { ...row, claim_case_id: B, can_open_console: true };
    // Someone else settled it (or a second District Admin arrived): the server no longer lists A.
    getOpenFraudInvestigations.mockResolvedValueOnce({ items: [row], can_open_by_id: false }).mockResolvedValue({ items: [after], can_open_by_id: false });
    getFraudInvestigation.mockResolvedValue(view(['flagged']));
    postFraudFlagClose.mockRejectedValueOnce(new ApiError(409, 'fraud_investigation.district_admin_available', 'x'));
    renderWithClient(<FraudInvestigationsView pariwarId={PARIWAR} />);
    fireEvent.click(await screen.findByTestId('fraud-investigation-disclosure'));
    fireEvent.change(await screen.findByTestId('fraud-flag-close-note'), { target: { value: 'I went to the house.' } });
    fireEvent.click(screen.getByTestId('fraud-flag-close-submit'));
    // The refreshed list is ON SCREEN (its new row is) …
    await screen.findByTestId(`fraud-investigations-item-${B}`);
    // … and A is still there, saying why.
    expect(screen.getByTestId(`fraud-investigations-item-${A}`)).toBeInTheDocument();
    expect(screen.getByTestId('fraud-flag-close-refused')).toHaveTextContent(t.close.refusal['fraud_investigation.district_admin_available']!);
    expect(screen.getByTestId('fraud-flag-close-note')).toHaveValue('I went to the house.');
    expect(screen.queryByTestId('fraud-investigations-done')).toBeNull();
    fireEvent.click(screen.getByTestId('fraud-investigation-disclosure'));
    await waitFor(() => expect(screen.queryByTestId(`fraud-investigations-item-${A}`)).toBeNull());
    // The button that held the focus went with the row: the focus is on the page's heading, ⛔ nowhere (CR3-P7).
    expect(screen.getByRole('heading', { level: 1 })).toHaveFocus();
  });

  it('the CONTROL — hiding the panel of a row that is STILL listed keeps the focus on its button', async () => {
    getOpenFraudInvestigations.mockResolvedValue({ items: [row], can_open_by_id: false });
    getFraudInvestigation.mockResolvedValue(view(['flagged']));
    renderWithClient(<FraudInvestigationsView pariwarId={PARIWAR} />);
    const disclosure = await screen.findByTestId('fraud-investigation-disclosure');
    disclosure.focus();
    fireEvent.click(disclosure);
    await screen.findByTestId('fraud-flag-close-note');
    fireEvent.click(disclosure);
    await waitFor(() => expect(screen.queryByTestId('fraud-flag-close-note')).toBeNull());
    expect(disclosure).toHaveFocus();
  });

  it('⭐ a SUCCESSFUL background refresh that drops a row keeps it while its panel is open with a half-typed note (CR2-P3)', async () => {
    const after = { ...row, claim_case_id: B, can_open_console: true };
    getOpenFraudInvestigations.mockResolvedValueOnce({ items: [row], can_open_by_id: false }).mockResolvedValue({ items: [after], can_open_by_id: false });
    getFraudInvestigation.mockResolvedValue(view(['flagged']));
    const client = createQueryClient();
    render(
      <QueryClientProvider client={client}>
        <FraudInvestigationsView pariwarId={PARIWAR} />
      </QueryClientProvider>,
    );
    fireEvent.click(await screen.findByTestId('fraud-investigation-disclosure'));
    fireEvent.change(await screen.findByTestId('fraud-flag-close-note'), { target: { value: 'half typed' } });
    await act(async () => {
      await client.invalidateQueries({ queryKey: openFraudInvestigationsKey(PARIWAR) });
    });
    // The refreshed list is ON SCREEN (its new row is) — and the row being worked in is still there, as typed.
    await screen.findByTestId(`fraud-investigations-item-${B}`);
    expect(screen.getByTestId('fraud-flag-close-note')).toHaveValue('half typed');
  });

  it('the CONTROL — a row whose panel is CLOSED goes with the refresh that drops it', async () => {
    getOpenFraudInvestigations.mockResolvedValueOnce({ items: [row], can_open_by_id: false }).mockResolvedValue({ items: [], can_open_by_id: false });
    const client = createQueryClient();
    render(
      <QueryClientProvider client={client}>
        <FraudInvestigationsView pariwarId={PARIWAR} />
      </QueryClientProvider>,
    );
    await screen.findByTestId(`fraud-investigations-item-${A}`);
    await act(async () => {
      await client.invalidateQueries({ queryKey: openFraudInvestigationsKey(PARIWAR) });
    });
    await waitFor(() => expect(screen.queryByTestId(`fraud-investigations-item-${A}`)).toBeNull());
  });

  it('each row\'s disclosure has its OWN accessible name (CR2-P13)', async () => {
    const other = { ...row, claim_case_id: B, claim_filed_at: '2026-09-03T05:30:00.000Z' };
    getOpenFraudInvestigations.mockResolvedValue({ items: [row, other], can_open_by_id: false });
    renderWithClient(<FraudInvestigationsView pariwarId={PARIWAR} />);
    const buttons = await screen.findAllByTestId('fraud-investigation-disclosure');
    const names = buttons.map((b) => b.getAttribute('aria-label'));
    expect(new Set(names).size).toBe(2);
    for (const b of buttons) expect(b.getAttribute('aria-label')!.startsWith(b.textContent!)).toBe(true); // the label is IN the name
  });

  it('⭐ a failed background refresh keeps the rows and what is typed in one, with the load error above them', async () => {
    getOpenFraudInvestigations.mockResolvedValueOnce({ items: [row], can_open_by_id: false }).mockRejectedValue(new ApiError(500, 'http.internal', 'x'));
    getFraudInvestigation.mockResolvedValue(view(['flagged']));
    const client = createQueryClient();
    render(
      <QueryClientProvider client={client}>
        <FraudInvestigationsView pariwarId={PARIWAR} />
      </QueryClientProvider>,
    );
    fireEvent.click(await screen.findByTestId('fraud-investigation-disclosure'));
    fireEvent.change(await screen.findByTestId('fraud-flag-close-note'), { target: { value: 'half typed' } });
    await client.invalidateQueries({ queryKey: openFraudInvestigationsKey(PARIWAR) });
    expect(await screen.findByTestId('fraud-investigations-refresh-error')).toHaveTextContent(t.workList.loadError);
    expect(screen.getByTestId('fraud-flag-close-note')).toHaveValue('half typed');
    expect(screen.queryByTestId('fraud-investigations-error')).toBeNull();
  });
});

describe('the deaths you confirmed (Story 6.22f — a Pariwar Admin looks back)', () => {
  const mine = { claim_case_id: A, claim_state: 'closed', claim_filed_at: FILED, flagged_at: FLAGGED, confirmed_at: FLAGGED };

  it('⭐ listed under their own heading with the investigation in the row, even when ⛔ claim is waiting', async () => {
    getOpenFraudInvestigations.mockResolvedValue({ items: [], can_open_by_id: false, confirmed_by_you: [mine] });
    renderWithClient(<FraudInvestigationsView pariwarId={PARIWAR} />);
    const row = await screen.findByTestId(`fraud-investigations-confirmed-${A}`);
    expect(screen.getByRole('heading', { name: t.workList.confirmed.heading })).toBeInTheDocument();
    expect(row).toHaveTextContent(t.workList.confirmed.on);
    expect(row.querySelector('[data-testid="fraud-investigation-disclosure"]')).not.toBeNull();
    expect(screen.getByTestId('fraud-investigations-empty')).toBeInTheDocument();
  });

  it('⭐ a confirmation that no longer stands says what happened since; a list that was cut says so (`6.22f-CR2-W1`)', async () => {
    const reopened = { ...mine, claim_case_id: A, since: 'reopened', reopened_at: '2026-10-06T05:30:00.000Z' };
    const found = { ...mine, claim_case_id: B, since: 'found', reopened_at: null };
    getOpenFraudInvestigations.mockResolvedValue({ items: [], can_open_by_id: false, confirmed_by_you: [reopened, found], confirmed_by_you_has_more: true });
    renderWithClient(<FraudInvestigationsView pariwarId={PARIWAR} />);
    expect(await screen.findByTestId(`fraud-investigations-confirmed-${A}`)).toHaveTextContent('opened again on 6 Oct 2026');
    expect(screen.getByTestId(`fraud-investigations-confirmed-${A}`)).not.toHaveTextContent('a finding was recorded later');
    expect(screen.getByTestId(`fraud-investigations-confirmed-${B}`)).toHaveTextContent('a finding was recorded later');
    expect(screen.getByTestId(`fraud-investigations-confirmed-${B}`)).not.toHaveTextContent('opened again on');
    expect(screen.getByTestId('fraud-investigations-confirmed-more').textContent).toBe('Showing your newest 2.');
  });

  it('the CONTROL — a confirmation that stands, in a list that is whole: ⛔ either line', async () => {
    getOpenFraudInvestigations.mockResolvedValue({ items: [], can_open_by_id: false, confirmed_by_you: [{ ...mine, since: null, reopened_at: null }], confirmed_by_you_has_more: false });
    renderWithClient(<FraudInvestigationsView pariwarId={PARIWAR} />);
    const row = await screen.findByTestId(`fraud-investigations-confirmed-${A}`);
    expect(row).not.toHaveTextContent('opened again on');
    expect(row).not.toHaveTextContent('a finding was recorded later');
    expect(screen.queryByTestId('fraud-investigations-confirmed-more')).toBeNull();
  });

  it('⛔ section when there is none', async () => {
    getOpenFraudInvestigations.mockResolvedValue({ items: [], can_open_by_id: false, confirmed_by_you: [] });
    renderWithClient(<FraudInvestigationsView pariwarId={PARIWAR} />);
    await screen.findByTestId('fraud-investigations-empty');
    expect(screen.queryByTestId('fraud-investigations-confirmed')).toBeNull();
  });
});

describe('a refresh the server refuses (CR2-P12)', () => {
  it('⭐ a 403 after an earlier answer: the open-by-id box goes with the rows — ⛔ beside "only a District Admin or a Pariwar Admin"', async () => {
    getOpenFraudInvestigations.mockResolvedValueOnce({ items: [], can_open_by_id: true }).mockRejectedValue(new ApiError(403, 'auth.forbidden', 'x'));
    const client = createQueryClient();
    render(
      <QueryClientProvider client={client}>
        <FraudInvestigationsView pariwarId={PARIWAR} />
      </QueryClientProvider>,
    );
    await screen.findByTestId('fraud-investigations-by-id-input');
    await act(async () => {
      await client.invalidateQueries({ queryKey: openFraudInvestigationsKey(PARIWAR) });
    });
    expect(await screen.findByTestId('fraud-investigations-forbidden')).toHaveTextContent(t.workList.forbidden);
    expect(screen.queryByTestId('fraud-investigations-by-id-input')).toBeNull();
  });
});

describe('accepting the certificate (CR2-P5)', () => {
  it('⭐ refreshes the investigation read of THAT claim — an open panel\'s "the death certificate must be accepted first" is the server\'s word', async () => {
    const client = createQueryClient();
    const invalidate = vi.spyOn(client, 'invalidateQueries');
    postDeathCertificateReview.mockResolvedValueOnce({});
    const { result } = renderHook(() => usePostDeathCertificateReview(PARIWAR, A), {
      wrapper: ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>,
    });
    await act(async () => {
      await result.current.mutateAsync({} as never);
    });
    expect(invalidate).toHaveBeenCalledWith({ queryKey: fraudInvestigationKey(PARIWAR, A) });
    expect(invalidate).not.toHaveBeenCalledWith({ queryKey: fraudInvestigationKey(PARIWAR, B) });
  });

  it('… and so does a review that someone else\'s review beat (a stale code): the certificate\'s standing changed all the same (CR3-P8)', async () => {
    const client = createQueryClient();
    const invalidate = vi.spyOn(client, 'invalidateQueries');
    postDeathCertificateReview.mockRejectedValue(new ApiError(409, 'death_certificate_review.stale_certificate', 'x'));
    const { result } = renderHook(() => usePostDeathCertificateReview(PARIWAR, A), {
      wrapper: ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>,
    });
    await act(async () => {
      await result.current.mutateAsync({} as never).catch(() => undefined);
    });
    expect(invalidate).toHaveBeenCalledWith({ queryKey: fraudInvestigationKey(PARIWAR, A) });
    // The CONTROL — any other failure changes nothing the panel shows.
    invalidate.mockClear();
    postDeathCertificateReview.mockRejectedValue(new ApiError(500, 'http.internal', 'x'));
    await act(async () => {
      await result.current.mutateAsync({} as never).catch(() => undefined);
    });
    expect(invalidate).not.toHaveBeenCalledWith({ queryKey: fraudInvestigationKey(PARIWAR, A) });
  });
});

describe('the work-list route', () => {
  it('a signed-out visitor is redirected to sign-in with `next`; ⛔ the list is read', async () => {
    getSession.mockRejectedValue(new ApiError(401, 'auth.unauthorized', 'x'));
    renderWithClient(<FraudInvestigationsRoute />);
    await waitFor(() => expect(navigate).toHaveBeenCalledWith({ to: '/login', search: { next: fraudInvestigationsPath(PARIWAR) } }));
    expect(getOpenFraudInvestigations).not.toHaveBeenCalled();
  });

  it('a signed-in admin sees the list', async () => {
    getSession.mockResolvedValue({ userId: A, nationalGrants: [] });
    getOpenFraudInvestigations.mockResolvedValue({ items: [], can_open_by_id: true });
    renderWithClient(<FraudInvestigationsRoute />);
    expect(await screen.findByTestId('fraud-investigations-empty')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: t.workList.heading })).toBeInTheDocument();
  });
});

describe('the nav entry', () => {
  beforeEach(() => getSession.mockResolvedValue({ userId: A, nationalGrants: [] }));

  it('⭐ inside a Pariwar the "Flagged claims" link goes to the work-list; at the top level it is ⛔ shown (the siblings\' posture — the server key is the boundary)', async () => {
    params = { pariwarId: PARIWAR };
    const inside = renderWithClient(<RootLayout />);
    const link = await screen.findByTestId('nav-fraud-investigations');
    expect(link).toHaveAttribute('href', '/p/$pariwarId/fraud-investigations');
    expect(link).toHaveTextContent(t.workList.nav);
    inside.unmount();

    params = {};
    // The POSITIVE CONTROL: a top-level link that DOES render for this grant proves the layout has loaded before we assert an absence.
    getSession.mockResolvedValue({ userId: A, nationalGrants: ['claim.review_escalated_closure'] });
    renderWithClient(<RootLayout />);
    expect(await screen.findByTestId('nav-escalations-top')).toBeInTheDocument();
    expect(screen.queryByTestId('nav-fraud-investigations')).toBeNull();
  });
});

describe('the audited on-demand reads are registered (RC3)', () => {
  // `invalidateQueries({ predicate: isNotAnAuditedOnDemandRead })` is how a BROAD invalidation skips a read that decrypts / is audited.
  const asQuery = (queryKey: readonly unknown[]) => ({ queryKey }) as unknown as Parameters<typeof isNotAnAuditedOnDemandRead>[0];

  it('⭐ the fraud console read and the helpline\'s per-member list are SKIPPED by a broad invalidation; the work-list (no decrypt) is not', () => {
    expect(isNotAnAuditedOnDemandRead(asQuery(fraudInvestigationKey('p', 'c')))).toBe(false);
    expect(isNotAnAuditedOnDemandRead(asQuery(memberFraudClaimsKey('p', 'm')))).toBe(false);
    expect(isNotAnAuditedOnDemandRead(asQuery(openFraudInvestigationsKey('p')))).toBe(true); // the CONTROL: an ordinary key is invalidated
  });
});

describe('newUuid (RC6)', () => {
  afterEach(() => vi.unstubAllGlobals());
  const V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

  it('uses `crypto.randomUUID` when it exists — and nothing else (the stub\'s answer is returned, `getRandomValues` is not touched)', () => {
    const fixed = '12345678-1234-4234-8234-123456789abc';
    const getRandomValues = vi.fn();
    vi.stubGlobal('crypto', { randomUUID: () => fixed, getRandomValues });
    expect(newUuid()).toBe(fixed);
    expect(getRandomValues).not.toHaveBeenCalled();
  });

  it('is well-formed and different every time in the real environment', () => {
    expect(newUuid()).toMatch(V4);
    expect(newUuid()).not.toBe(newUuid());
  });

  it('⭐ falls back to a v4 UUID built from `getRandomValues` when `randomUUID` is missing (plain http)', () => {
    const real = globalThis.crypto;
    const getRandomValues = vi.fn(real.getRandomValues.bind(real));
    vi.stubGlobal('crypto', { getRandomValues });
    const ids = Array.from({ length: 50 }, () => newUuid());
    expect(getRandomValues).toHaveBeenCalledTimes(50); // ⛔ the `Math.random` path, which also yields a well-formed v4
    for (const id of ids) expect(id).toMatch(V4);
    expect(new Set(ids).size).toBe(50);
  });

  it('and still yields a well-formed v4 with no `crypto` at all', () => {
    vi.stubGlobal('crypto', undefined);
    expect(newUuid()).toMatch(V4);
  });
});

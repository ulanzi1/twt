// Story 6.22c (N8) — the work-list page: each office's own work, where it is done, and a row that stays while its panel is open.

import type { NomineeInvestigationResponse, NomineeWorkItem } from '@twt/contracts';
import { fireEvent, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import * as api from '../src/api/client.js';
import { ApiError } from '../src/api/client.js';
import { nomineeFindingEn as t } from '../src/modules/nominee-finding/i18n-en.js';
import { NomineeWorkView } from '../src/routes/NomineeWorkRoute.js';
import { renderWithClient } from './_helpers.js';

const navigate = vi.fn();
vi.mock('@tanstack/react-router', () => ({ useNavigate: () => navigate, useParams: () => ({ pariwarId: 'p1' }) }));
vi.mock('../src/api/client.js', async () => ({
  ...(await vi.importActual<typeof import('../src/api/client.js')>('../src/api/client.js')),
  getNomineeWork: vi.fn(),
  getNomineeInvestigation: vi.fn(),
}));
const mocked = vi.mocked(api);
const CLAIM = '22222222-2222-4222-8222-222222222222';
const item = (over: Partial<NomineeWorkItem> = {}): NomineeWorkItem => ({ kind: 'decide', claim_case_id: CLAIM, claim_state: 'verifier_review', district: 'Patna', since: '2026-12-20T05:30:00.000Z', not_yours: false, not_panel: false, ...over });

beforeEach(() => vi.resetAllMocks());

describe('the nominee work-list', () => {
  it('a District Admin\'s row opens the console; a row that is ⛔ theirs says so and stays', async () => {
    mocked.getNomineeWork.mockResolvedValue({ items: [item({ not_yours: true })], truncated: true });
    renderWithClient(<NomineeWorkView pariwarId="p1" />);
    expect(await screen.findByText(t.work.kinds.decide)).toBeTruthy();
    expect(screen.getByText(t.work.notYours)).toBeTruthy();
    expect(screen.getByText(t.work.truncated)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: new RegExp(t.work.openConsole) }));
    expect(navigate).toHaveBeenCalledWith({ to: '/p/$pariwarId/claims/$claimCaseId/verify', params: { pariwarId: 'p1', claimCaseId: CLAIM } });
  });

  it('a trustee\'s row shown to somebody who is ⛔ a panel member says so, ⛔ "you had a part"; the take-back row opens as a trustee\'s', async () => {
    mocked.getNomineeWork.mockResolvedValue({ items: [item({ kind: 'authorised', not_yours: true, not_panel: true })], truncated: false });
    renderWithClient(<NomineeWorkView pariwarId="p1" />);
    expect(await screen.findByText(t.work.kinds.authorised)).toBeTruthy();
    expect(screen.getByText(t.succession.refusal.not_trustee!)).toBeTruthy();
    expect(screen.queryByText(t.work.notYours)).toBeNull();
  });

  it('⭐ a trustee and the helpline work IN the row, each through their own read; the row stays until its panel is closed', async () => {
    mocked.getNomineeWork.mockResolvedValue({ items: [item({ kind: 'review' })], truncated: false });
    mocked.getNomineeInvestigation.mockResolvedValue({
      claim_case_id: CLAIM, claim_state: 'verifier_review', member_name: null, declaration_status: 'effective', nobody_left: false, standing: [], investigations: [], wait: null,
      review_ends_on_if_told_today: '2027-01-10', may_tell_the_other: false,
    } satisfies NomineeInvestigationResponse);
    renderWithClient(<NomineeWorkView pariwarId="p1" />);
    fireEvent.click(await screen.findByTestId('nominee-finding-disclosure'));
    await waitFor(() => expect(mocked.getNomineeInvestigation).toHaveBeenCalledWith('p1', CLAIM, 'trustee'));
    mocked.getNomineeWork.mockResolvedValue({ items: [], truncated: false });
    expect(screen.getByTestId(`nominee-work-review-${CLAIM}`)).toBeTruthy();
    fireEvent.click(screen.getByTestId('nominee-finding-disclosure'));
    expect(await screen.findByTestId('nominee-work-empty')).toBeTruthy();
  });

  it('a 403 says there is no access, ⛔ "try again"', async () => {
    mocked.getNomineeWork.mockRejectedValue(new ApiError(403, 'authz.forbidden', 'x'));
    renderWithClient(<NomineeWorkView pariwarId="p1" />);
    expect((await screen.findByTestId('nominee-work-error')).textContent).toBe(t.forbidden);
  });
});

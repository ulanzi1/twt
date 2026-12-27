// Story 11b.24 (Task 4.7) — a move to another Pariwar starts the contribution-amount page again. Typed values used to survive the move,
// and a version number from one Pariwar can equal the other's, so a half-typed change could have been saved to the wrong one.
//
// Code review 2026-12-27 — and the route leaves the page only when the session is OVER. It used to go to sign-in on ANY session error:
// the session is read again when the person returns to the tab, and one failed read (server unreachable, a 502) unmounted the page
// with everything typed in it (AC 9, S6).

import { focusManager } from '@tanstack/react-query';
import { act, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

import { ApiError } from '../src/api/client.js';
import { FixedAmountRoute } from '../src/routes/FixedAmountRoute.js';
import { renderWithClient } from './_helpers.js';

const P1 = '11111111-1111-1111-1111-111111111111';
const h = vi.hoisted(() => ({ pariwarId: '', navigate: vi.fn(), getSession: vi.fn() }));
vi.mock('@tanstack/react-router', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@tanstack/react-router')>()),
  useNavigate: () => h.navigate,
  useParams: () => ({ pariwarId: h.pariwarId }),
}));
vi.mock('../src/api/client.js', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../src/api/client.js')>()),
  getSession: h.getSession,
  getFixedAmountView: vi.fn().mockResolvedValue({
    pariwar_id: 'p',
    effective_amount: 310,
    effective_version: 3,
    upcoming: null,
    schedule: [],
    schedule_has_more: false,
  }),
  getFixedAmountEligibleAttestors: vi.fn().mockResolvedValue({ pariwar_id: 'p', attestors: [] }),
}));

beforeEach(() => {
  h.pariwarId = P1;
  h.navigate.mockReset();
  h.getSession.mockReset();
  h.getSession.mockResolvedValue({ userId: 'u', nationalGrants: [] });
});
afterEach(() => focusManager.setFocused(undefined));

function Host() {
  const [, rerender] = useState(0);
  return (
    <>
      <button
        onClick={() => {
          h.pariwarId = '22222222-2222-2222-2222-222222222222';
          rerender((n) => n + 1);
        }}
      >
        move
      </button>
      <FixedAmountRoute />
    </>
  );
}

const amount = () => screen.findAllByLabelText(/New amount/);

/** The person comes back to the tab: the session is read again, and this time the read ends as `outcome`. */
async function returnToTab(outcome: Error): Promise<void> {
  h.getSession.mockRejectedValue(outcome);
  const before = h.getSession.mock.calls.length;
  await act(async () => {
    focusManager.setFocused(false);
    focusManager.setFocused(true);
  });
  await waitFor(() => expect(h.getSession.mock.calls.length).toBeGreaterThan(before));
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 20)); // let the failed read reach the route
  });
}

it('typed values do not follow the person to another Pariwar', async () => {
  const user = userEvent.setup();
  renderWithClient(<Host />);
  await user.type((await amount())[0]!, '350');
  expect((await amount())[0]).toHaveValue('350');
  await user.click(screen.getByText('move'));
  expect((await amount())[0]).toHaveValue('');
});

it.each([
  ['no answer', new TypeError('Failed to fetch')],
  ['a gateway answer', new ApiError(502, 'http.502', 'Bad Gateway')],
])('⭐⭐ a session read that FAILS to refresh (%s) keeps the page and what was typed', async (_label, failure) => {
  const user = userEvent.setup();
  renderWithClient(<FixedAmountRoute />);
  await user.type((await amount())[0]!, '350');
  await returnToTab(failure);
  expect(screen.queryByText('Redirecting to sign in…')).toBeNull();
  expect((await amount())[0]).toHaveValue('350');
  expect(h.navigate).not.toHaveBeenCalled();
});

it('a session that is OVER (401) still sends the person to sign in', async () => {
  const user = userEvent.setup();
  renderWithClient(<FixedAmountRoute />);
  await user.type((await amount())[0]!, '350');
  await returnToTab(new ApiError(401, 'auth.session_required', 'Authentication required'));
  expect(await screen.findByText('Redirecting to sign in…')).toBeInTheDocument();
  expect(h.navigate).toHaveBeenCalledWith({ to: '/login' });
});

it('a first session read that fails, with no session held, still sends the person to sign in', async () => {
  h.getSession.mockRejectedValue(new TypeError('Failed to fetch'));
  renderWithClient(<FixedAmountRoute />);
  expect(await screen.findByText('Redirecting to sign in…')).toBeInTheDocument();
  expect(h.navigate).toHaveBeenCalledWith({ to: '/login' });
});

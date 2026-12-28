// Story 11b.18, code review 2026-12-28 — the drive-target route (the shape of `nominee-bank-masking-route.test.tsx`).
//
//   · It leaves the page only when the session is OVER. A 503 on a background re-read of a session that is still held used to unmount
//     the page: the chosen switches, the reason, the retry's key and the message about the save were lost (AC 11).
//   · A move to another Pariwar starts a NEW page (`key`).

import { focusManager } from '@tanstack/react-query';
import { act, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

import type { DriveTargetVisibilityResponse } from '@twt/contracts';
import { ApiError } from '../src/api/client.js';
import { DriveTargetRoute } from '../src/routes/DriveTargetRoute.js';
import { renderWithClient } from './_helpers.js';

const A = '11111111-1111-1111-1111-111111111111';
const B = '22222222-2222-2222-2222-222222222222';
const h = vi.hoisted(() => ({
  pariwarId: '',
  navigate: vi.fn(),
  getSession: vi.fn(),
  getDriveTargetVisibility: vi.fn(),
  setDriveTargetVisibility: vi.fn(),
}));
vi.mock('@tanstack/react-router', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@tanstack/react-router')>()),
  useNavigate: () => h.navigate,
  useParams: () => ({ pariwarId: h.pariwarId }),
}));
vi.mock('../src/api/client.js', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../src/api/client.js')>()),
  getSession: h.getSession,
  getDriveTargetVisibility: h.getDriveTargetVisibility,
  setDriveTargetVisibility: h.setDriveTargetVisibility,
}));

const row = (rationale: string, revealToMembers = false): DriveTargetVisibilityResponse => ({
  visibility: { revealToMembers, revealToPublic: false },
  configured: true,
  changedByDisplay: 'Kalpana Bharti',
  rationale,
  updatedAt: '2026-12-28T00:00:00.000Z',
});

beforeEach(() => {
  h.pariwarId = A;
  for (const mock of [h.navigate, h.getSession, h.getDriveTargetVisibility, h.setDriveTargetVisibility]) mock.mockReset();
  h.getSession.mockResolvedValue({ userId: 'u', nationalGrants: [] });
  h.getDriveTargetVisibility.mockImplementation((pariwarId: string) => Promise.resolve(row(pariwarId === A ? 'of A' : 'of B')));
});
afterEach(() => focusManager.setFocused(undefined));

const byId = (id: string) => screen.getByTestId(`drive-target-reveal-${id}`);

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

it.each([
  ['no answer', new TypeError('Failed to fetch')],
  ['a 503', new ApiError(503, 'http.503', 'Service Unavailable')],
])('⭐⭐ a session read that FAILS to refresh (%s) keeps the choices, the reason, the message and the key', async (_label, failure) => {
  const user = userEvent.setup();
  h.setDriveTargetVisibility.mockRejectedValue(new TypeError('Failed to fetch'));
  renderWithClient(<DriveTargetRoute />);
  await user.click(await screen.findByTestId('drive-target-reveal-members'));
  await user.type(byId('rationale'), 'Members may see it.');
  await user.click(byId('submit'));
  const message = (await screen.findByTestId('drive-target-reveal-error')).textContent;

  await returnToTab(failure);
  expect(screen.queryByText('Redirecting to sign in…')).toBeNull();
  expect(h.navigate).not.toHaveBeenCalled();
  expect((byId('members') as HTMLInputElement).checked).toBe(true);
  expect(byId('rationale')).toHaveValue('Members may see it.');
  expect(byId('error').textContent).toBe(message);

  await user.click(byId('submit'));
  await waitFor(() => expect(h.setDriveTargetVisibility).toHaveBeenCalledTimes(2));
  const [first, second] = h.setDriveTargetVisibility.mock.calls;
  expect(second![2]).toBe(first![2]);
});

it('a session that is OVER (401) still sends the person to sign in', async () => {
  renderWithClient(<DriveTargetRoute />);
  await screen.findByTestId('drive-target-reveal-rationale');
  await returnToTab(new ApiError(401, 'auth.session_required', 'Authentication required'));
  expect(await screen.findByText('Redirecting to sign in…')).toBeInTheDocument();
  expect(h.navigate).toHaveBeenCalledWith({ to: '/login' });
});

it('a first session read that fails, with no session held, still sends the person to sign in', async () => {
  h.getSession.mockRejectedValue(new TypeError('Failed to fetch'));
  renderWithClient(<DriveTargetRoute />);
  expect(await screen.findByText('Redirecting to sign in…')).toBeInTheDocument();
  expect(h.navigate).toHaveBeenCalledWith({ to: '/login' });
});

it('⭐ a save still in flight for the Pariwar left behind is not written into the next Pariwar`s view', async () => {
  const user = userEvent.setup();
  let answerA: (value: DriveTargetVisibilityResponse) => void = () => undefined;
  h.setDriveTargetVisibility.mockReturnValue(
    new Promise<DriveTargetVisibilityResponse>((resolve) => {
      answerA = resolve;
    }),
  );
  function Host() {
    const [, rerender] = useState(0);
    return (
      <>
        <button
          onClick={() => {
            h.pariwarId = B;
            rerender((n) => n + 1);
          }}
        >
          move
        </button>
        <DriveTargetRoute />
      </>
    );
  }
  renderWithClient(<Host />);
  await user.type(await screen.findByTestId('drive-target-reveal-rationale'), 'for Pariwar A');
  await user.click(byId('submit'));
  await waitFor(() => expect(h.setDriveTargetVisibility).toHaveBeenCalledTimes(1));

  const pageOfA = screen.getByTestId('drive-target-page-status');
  await user.click(screen.getByText('move'));
  await waitFor(() => expect(byId('rationale-shown').textContent).toBe('of B'));
  expect(pageOfA.isConnected).toBe(false); // the `key`: ⛔ not the same page with other data
  expect(byId('rationale')).toHaveValue(''); // a new page: nothing typed for A is carried over
  await act(async () => {
    answerA(row('for Pariwar A', true));
    await new Promise((resolve) => setTimeout(resolve, 20));
  });
  expect(byId('rationale-shown').textContent).toBe('of B');
  expect(screen.queryByTestId('drive-target-reveal-saved')).toBeNull();
});

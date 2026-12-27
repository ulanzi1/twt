// Story 11b.24, code review 2026-12-27 — the masking route.
//
//   · It leaves the page only when the session is OVER. A failed re-read of a session that is still held (the server unreachable when
//     the person returns to the tab) used to unmount the page, with the typed reason and the message about the save (AC 9, S6).
//   · A move to another Pariwar starts a NEW page (`key`). The page used to be kept, and a save still in flight for the Pariwar left
//     behind then wrote its answer into the next Pariwar's view.

import { focusManager } from '@tanstack/react-query';
import { act, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

import type { NomineeBankMaskingScheduleResponse } from '@twt/contracts';
import { ApiError } from '../src/api/client.js';
import { NomineeBankMaskingRoute } from '../src/routes/NomineeBankMaskingRoute.js';
import { renderWithClient } from './_helpers.js';

const A = '11111111-1111-1111-1111-111111111111';
const B = '22222222-2222-2222-2222-222222222222';
const h = vi.hoisted(() => ({
  pariwarId: '',
  navigate: vi.fn(),
  getSession: vi.fn(),
  getNomineeBankMaskingSchedule: vi.fn(),
  setNomineeBankMaskingSchedule: vi.fn(),
}));
vi.mock('@tanstack/react-router', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@tanstack/react-router')>()),
  useNavigate: () => h.navigate,
  useParams: () => ({ pariwarId: h.pariwarId }),
}));
vi.mock('../src/api/client.js', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../src/api/client.js')>()),
  getSession: h.getSession,
  getNomineeBankMaskingSchedule: h.getNomineeBankMaskingSchedule,
  setNomineeBankMaskingSchedule: h.setNomineeBankMaskingSchedule,
}));

const row = (over: Partial<NomineeBankMaskingScheduleResponse>): NomineeBankMaskingScheduleResponse => ({
  setting: { mode: 'after_days', maskAfterDays: 30 },
  configured: true,
  effectiveFrom: '2026-12-01T00:00:00.000Z',
  changedByDisplay: 'Kalpana Bharti',
  rationale: 'Board resolution',
  version: 3,
  ...over,
});

beforeEach(() => {
  h.pariwarId = A;
  h.navigate.mockReset();
  h.getSession.mockReset();
  h.getSession.mockResolvedValue({ userId: 'u', nationalGrants: [] });
  h.getNomineeBankMaskingSchedule.mockReset();
  h.getNomineeBankMaskingSchedule.mockResolvedValue(row({}));
  h.setNomineeBankMaskingSchedule.mockReset();
});
afterEach(() => focusManager.setFocused(undefined));

const byId = (id: string) => screen.getByTestId(`nominee-bank-masking-${id}`);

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
  ['a gateway answer', new ApiError(502, 'http.502', 'Bad Gateway')],
])('⭐⭐ a session read that FAILS to refresh (%s) keeps the page and what was typed', async (_label, failure) => {
  const user = userEvent.setup();
  renderWithClient(<NomineeBankMaskingRoute />);
  await user.type(await screen.findByTestId('nominee-bank-masking-rationale'), 'Board resolution of 27 December');
  await returnToTab(failure);
  expect(screen.queryByText('Redirecting to sign in…')).toBeNull();
  expect(byId('rationale')).toHaveValue('Board resolution of 27 December');
  expect(h.navigate).not.toHaveBeenCalled();
});

it('a session that is OVER (401) still sends the person to sign in', async () => {
  renderWithClient(<NomineeBankMaskingRoute />);
  await screen.findByTestId('nominee-bank-masking-rationale');
  await returnToTab(new ApiError(401, 'auth.session_required', 'Authentication required'));
  expect(await screen.findByText('Redirecting to sign in…')).toBeInTheDocument();
  expect(h.navigate).toHaveBeenCalledWith({ to: '/login' });
});

it('a first session read that fails, with no session held, still sends the person to sign in', async () => {
  h.getSession.mockRejectedValue(new TypeError('Failed to fetch'));
  renderWithClient(<NomineeBankMaskingRoute />);
  expect(await screen.findByText('Redirecting to sign in…')).toBeInTheDocument();
  expect(h.navigate).toHaveBeenCalledWith({ to: '/login' });
});

it('⭐⭐ a save still in flight for the Pariwar left behind is not written into the next Pariwar`s view', async () => {
  const user = userEvent.setup();
  // Pariwar B answers its first load and then never again: a wrong write into its cache could not be repaired by a reload.
  let loadsOfB = 0;
  h.getNomineeBankMaskingSchedule.mockImplementation((pariwarId: string) => {
    if (pariwarId === A) return Promise.resolve(row({ version: 3 }));
    loadsOfB += 1;
    return loadsOfB === 1 ? Promise.resolve(row({ setting: { mode: 'permanent' }, version: 7 })) : new Promise(() => {});
  });
  let answerA: (value: NomineeBankMaskingScheduleResponse) => void = () => undefined;
  h.setNomineeBankMaskingSchedule.mockReturnValue(
    new Promise<NomineeBankMaskingScheduleResponse>((resolve) => {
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
        <NomineeBankMaskingRoute />
      </>
    );
  }
  renderWithClient(<Host />);
  await user.type(await screen.findByTestId('nominee-bank-masking-rationale'), 'for Pariwar A');
  await user.click(byId('submit'));
  await waitFor(() => expect(h.setNomineeBankMaskingSchedule).toHaveBeenCalledTimes(1));
  expect(h.setNomineeBankMaskingSchedule.mock.calls[0]![0]).toBe(A);

  await user.click(screen.getByText('move'));
  await waitFor(() => expect(byId('version').textContent).toBe('7'));
  expect(byId('rationale')).toHaveValue(''); // a new page: nothing typed for A is carried over

  // A's save now answers, as version 4 of A's setting.
  await act(async () => {
    answerA(row({ setting: { mode: 'after_days', maskAfterDays: 5 }, version: 4 }));
    await new Promise((resolve) => setTimeout(resolve, 20));
  });
  expect(byId('version').textContent).toBe('7'); // ⛔ not 4: that is Pariwar A's
  expect(byId('setting').textContent).toMatch(/at all times/i);
});

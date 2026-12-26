// Story 11b.24 (Task 4.7) — a move to another Pariwar starts the contribution-amount page again. Typed values used to survive the move,
// and a version number from one Pariwar can equal the other's, so a half-typed change could have been saved to the wrong one.

import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { expect, it, vi } from 'vitest';

import { FixedAmountRoute } from '../src/routes/FixedAmountRoute.js';
import { renderWithClient } from './_helpers.js';

const route = vi.hoisted(() => ({ pariwarId: '11111111-1111-1111-1111-111111111111' }));
vi.mock('@tanstack/react-router', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@tanstack/react-router')>()),
  useNavigate: () => vi.fn(),
  useParams: () => ({ pariwarId: route.pariwarId }),
}));
vi.mock('../src/api/client.js', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../src/api/client.js')>()),
  getSession: vi.fn().mockResolvedValue({ userId: 'u', nationalGrants: [] }),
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

function Host() {
  const [, rerender] = useState(0);
  return (
    <>
      <button
        onClick={() => {
          route.pariwarId = '22222222-2222-2222-2222-222222222222';
          rerender((n) => n + 1);
        }}
      >
        move
      </button>
      <FixedAmountRoute />
    </>
  );
}

it('typed values do not follow the person to another Pariwar', async () => {
  const user = userEvent.setup();
  renderWithClient(<Host />);
  const amount = () => screen.findAllByLabelText(/New amount/);
  await user.type((await amount())[0]!, '350');
  expect((await amount())[0]).toHaveValue('350');
  await user.click(screen.getByText('move'));
  expect((await amount())[0]).toHaveValue('');
});

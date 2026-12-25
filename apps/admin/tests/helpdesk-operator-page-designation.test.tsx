// Story 3.20 (`-633` Q3 B; DL10) — the helpdesk operator console's member lookup reuses the search results list and is ⛔ one of the
// screens that shows a designation (the helpdesk shows it on the ticket detail only). The member search page is one: its leg is the control.

import type { MemberSearchResultItem } from '@twt/contracts';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { HelpdeskOperatorPage } from '../src/modules/helpdesk/HelpdeskOperatorPage.js';
import { MemberSearchPage } from '../src/modules/member-status/MemberSearchPage.js';
import { renderWithClient } from './_helpers.js';

const MEMBER: MemberSearchResultItem = {
  memberId: '11111111-1111-1111-1111-111111111111',
  state: 'active',
  name: 'Asha Devi',
  maskedMobile: '+91·····4210',
  aadhaarMasked: 'XXXX1234',
  verificationStrength: 'aadhaar_kyc',
  designation: 'सहायक अध्यापक',
  nomineeSummary: [],
  contributionSection: { status: 'producer_unavailable', producer: 'story-10-24' },
  claimSection: { status: 'producer_unavailable', producer: 'epic-6' },
};

vi.mock('../src/api/client.js', async () => {
  const actual = await vi.importActual<typeof import('../src/api/client.js')>('../src/api/client.js');
  return {
    ...actual,
    searchMembers: vi.fn(async () => ({ results: [MEMBER] })),
    getHelpdeskCategories: vi.fn(async () => ({ categories: [] })),
  };
});

describe('<HelpdeskOperatorPage> — the member lookup', () => {
  it('lists the member found and shows ⛔ designation', async () => {
    const user = userEvent.setup();
    renderWithClient(<HelpdeskOperatorPage pariwarId="99999999-9999-9999-9999-999999999999" />);
    await user.selectOptions(screen.getByLabelText('Search by'), 'pariwar');
    await user.click(screen.getByTestId('member-search-submit'));
    expect(await screen.findByTestId(`member-row-${MEMBER.memberId}`)).toHaveTextContent('Asha Devi');
    expect(screen.queryByText(/सहायक अध्यापक/)).not.toBeInTheDocument();
  });
});

describe('<MemberSearchPage> — the search results (`-633` Q3 B)', () => {
  it('shows the designation beside the member found', async () => {
    const user = userEvent.setup();
    renderWithClient(<MemberSearchPage pariwarId="99999999-9999-9999-9999-999999999999" />);
    await user.selectOptions(screen.getByLabelText('Search by'), 'pariwar');
    await user.click(screen.getByTestId('member-search-submit'));
    expect(await screen.findByTestId(`member-row-designation-${MEMBER.memberId}`)).toHaveTextContent('सहायक अध्यापक');
  });
});

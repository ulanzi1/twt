// Story 6.39c (AC5; S13) — the appeals PAGE hands the server's `trustee_decides` to the stage controls: an appeal only a trustee decides shows the sentence, ⛔ the controls.

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const getAppealCase = vi.fn();
vi.mock('../src/api/client.js', async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  getAppealCase: (p: string, c: string) => getAppealCase(p, c),
}));

const { AppealPage } = await import('../src/modules/claim-appeal/AppealPage.js');
const { appealEn: t } = await import('../src/modules/claim-appeal/i18n-en.js');

const CLAIM = '11111111-1111-4111-8111-111111111111';
const caseOf = (trusteeDecides: boolean) => ({
  claim_case_id: CLAIM,
  claim_state: 'appeal_stage_1',
  trustee_decides: trusteeDecides,
  journey: { current_stage: '1', status: 'open', initiated_on_behalf: false },
  session: null,
  tally: null,
  sla: null,
  suspicion_appeal_limit: null,
});

beforeEach(() => {
  cleanup();
  getAppealCase.mockReset();
});

async function load(trusteeDecides: boolean): Promise<void> {
  getAppealCase.mockResolvedValue(caseOf(trusteeDecides));
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <AppealPage pariwarId="44444444-4444-4444-8444-444444444444" />
    </QueryClientProvider>,
  );
  fireEvent.change(screen.getByTestId('claim-input'), { target: { value: CLAIM } });
  fireEvent.submit(screen.getByTestId('claim-input').closest('form')!);
}

describe('<AppealPage> — an appeal about a lapse (AC5)', () => {
  it('a trustee’s appeal says who decides, in words; an ordinary one does not', async () => {
    await load(true);
    expect((await screen.findByTestId('stage1-trustee-decides')).textContent).toBe(t.stage1.trusteeDecides);
    cleanup();
    await load(false);
    // Wait for the loaded case itself: before it renders, ⛔ anything is shown either way.
    expect(await screen.findByTestId('stage1-form')).toBeInTheDocument();
    expect(screen.queryByTestId('stage1-trustee-decides')).toBeNull();
  });
});

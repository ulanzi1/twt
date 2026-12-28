// Story 7.14 (AC6, AC7; DL7, DL8) — what the trustee is told before rejecting anyone, and the way to the Bank statements page.

import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('@tanstack/react-router', () => ({
  useParams: () => ({ pariwarId: 'p' }),
  Link: (p: { children: ReactNode; to: string; 'data-testid'?: string }) => <a href={p.to} data-testid={p['data-testid']}>{p.children}</a>,
}));
const state = vi.hoisted(() => ({ detail: {} as Record<string, unknown>, rows: [] as Record<string, unknown>[], reject: vi.fn() }));
vi.mock('../src/api/hooks.js', () => {
  const idle = { mutate: vi.fn(), reset: vi.fn() };
  return {
    useSession: () => ({ isLoading: false, isError: false, data: {} }),
    useReconciliationQueue: () => ({ isLoading: false, isError: false, data: { rows: state.rows, truncated: false } }),
    useReconciliationCase: () => ({ isLoading: false, isError: false, data: state.detail }),
    useReconciliationActions: () => ({ confirm: idle, reject: { mutate: state.reject }, recover: idle, reverse: idle }),
    useRequestStepUp: () => idle,
    useVerifyStepUp: () => idle,
    useSahyogTotals: () => ({ isLoading: true }),
  };
});
vi.mock('../src/modules/sahyog-totals/SahyogTotalsStrip.js', () => ({ SahyogTotalsStrip: () => null }));

import { ReconciliationReviewRoute } from '../src/routes/ReconciliationReviewRoute.js';

const KEY = 'mismatch:pool:member';
const SBI = { bank_name: 'State Bank of India', branch: 'Gaya' };
const PNB = { bank_name: 'Punjab National Bank', branch: null };
function mount(over: Record<string, unknown> = {}, row: Record<string, unknown> = {}) {
  state.rows = [{ case_key: KEY, case_type: 'mismatch', deadline_at: null, ...row }];
  state.detail = {
    case_key: KEY, case_type: 'mismatch', status: 'open', member_id: 'member', member: null, attestation: null, deadline_at: null, bank_entries: [], screenshot_url: null, confirmed_event_id: null,
    unchecked_statements: { set_aside: 0, empty: 0, awaiting_transcription: 0, not_yet_read: 0 }, family_banks: [SBI], banks_read_since_close: null, ...over,
  };
  render(<ReconciliationReviewRoute />);
  fireEvent.click(screen.getByTestId(`recon-queue-row-${KEY}`));
}
afterEach(cleanup);

describe('the statement warnings', () => {
  const END = "This member's payment may have been in it.";
  it.each([
    ['set_aside', `A bank statement for this drive could not be read and was set aside. ${END}`],
    ['empty', `A bank statement for this drive was opened, but no payments could be read from it. ${END}`],
    ['awaiting_transcription', `A bank statement for this drive is still waiting for staff to read it. ${END}`],
    ['not_yet_read', `A bank statement for this drive has not been read yet. ${END}`],
  ])('%s — its own sentence, above the actions, read out with the button, whichever action is chosen', (key, words) => {
    mount({ unchecked_statements: { set_aside: 0, empty: 0, awaiting_transcription: 0, not_yet_read: 0, [key]: 2 } });
    const warning = screen.getByTestId('recon-statement-warning');
    expect(warning.textContent).toBe(words);
    expect(warning.compareDocumentPosition(screen.getByTestId('recon-actions')) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    for (const action of ['confirm', 'reject', 'recover', 'reverse']) {
      fireEvent.click(screen.getByTestId(`recon-outcome-${action}`));
      expect(screen.getByTestId('recon-statement-warning')).toBeTruthy();
      expect(document.getElementById(screen.getByTestId('recon-submit').getAttribute('aria-describedby')!)).toBe(warning);
    }
  });

  it('blocks nothing: a rejection is still sent', () => {
    mount({ unchecked_statements: { set_aside: 1, empty: 0, awaiting_transcription: 0, not_yet_read: 0 } });
    fireEvent.click(screen.getByTestId('recon-outcome-reject'));
    fireEvent.change(screen.getByTestId('recon-reason-select'), { target: { value: 'no_statement_entry' } });
    fireEvent.change(screen.getByTestId('recon-rationale'), { target: { value: 'checked' } });
    fireEvent.click(screen.getByTestId('recon-submit'));
    expect(state.reject).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['nothing to warn about', {}],
    ['a decided case', { status: 'rejected', unchecked_statements: { set_aside: 1, empty: 1, awaiting_transcription: 1, not_yet_read: 1 }, banks_read_since_close: [] }],
    ['a pool-level case', { member_id: null, unchecked_statements: { set_aside: 1, empty: 1, awaiting_transcription: 1, not_yet_read: 1 }, banks_read_since_close: [] }],
    ['an answer from before 7.14', { unchecked_statements: undefined, family_banks: undefined, banks_read_since_close: undefined }],
  ])('says nothing on %s', (_name, over) => {
    mount(over);
    expect(screen.queryByTestId('recon-statement-facts')).toBeNull();
    expect(screen.getByTestId('recon-submit').getAttribute('aria-describedby')).toBeNull();
  });
});

describe('the banks line (DL8), once the drive has closed', () => {
  it.each([
    ['two banks, one read', [SBI, PNB], ['pnb'], 'The family has 2 bank accounts: State Bank of India (Gaya); Punjab National Bank. Statements read since the drive closed: Punjab National Bank.'],
    ['one account, none read', [SBI], [], 'The family has 1 bank account: State Bank of India (Gaya). No statement has been read since the drive closed.'],
    ['two accounts at ONE bank', [SBI, { ...SBI, branch: 'Patna' }], ['sbi'], 'The family has 2 bank accounts: State Bank of India (Gaya); State Bank of India (Patna). Statements read since the drive closed: State Bank of India. Two of the accounts are at the same bank, so this screen cannot tell which one was read.'],
    ['no account on record', [], [], 'No bank account is recorded for the family. No statement has been read since the drive closed.'],
  ])('%s', (_name, family_banks, banks_read_since_close, words) => {
    mount({ family_banks, banks_read_since_close });
    expect(screen.getByTestId('recon-family-banks').textContent).toBe(words);
  });
});

describe('the list (AC6)', () => {
  it('a takeover row says a statement cannot be read, and links to the Bank statements page; a member’s row has no link', () => {
    mount({}, { case_type: 'takeover', missing_statement: 'failed' });
    expect(screen.getByTestId(`recon-queue-row-${KEY}`).textContent).toContain('A statement cannot be read');
    expect(screen.getByTestId(`recon-open-statements-${KEY}`).getAttribute('href')).toBe('/p/$pariwarId/bank-statements');
    cleanup();
    mount();
    expect(screen.queryByTestId(`recon-open-statements-${KEY}`)).toBeNull();
  });
});

describe('Story 7.17 (AC8) — a statement read from a list that staff added', () => {
  const read = { bank_code: 'Axis Bank', covers_from: '2026-12-10', covers_to: '2026-12-15', starts_late: true };
  it('its bank, its days, and what it does not show; it is no warning, and blocks nothing', () => {
    mount({ hand_read_statements: [read, { ...read, bank_code: null, covers_from: '2026-12-01', starts_late: false }] });
    expect(screen.getAllByTestId('recon-hand-read').map((p) => p.textContent)).toEqual([
      'A statement from Axis Bank was read from a list that staff added. It covers 10 Dec 2026 to 15 Dec 2026. It does not show payments made before 10 Dec 2026.',
      'A statement was read from a list that staff added. It covers 1 Dec 2026 to 15 Dec 2026.',
    ]);
    expect(screen.queryByTestId('recon-statement-warning')).toBeNull();
    expect(screen.getByTestId('recon-submit').getAttribute('aria-describedby')).toBeNull();
  });
  it('two statements of one bank over the same days are two lines, not one key', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    mount({ hand_read_statements: [read, read] });
    expect(screen.getAllByTestId('recon-hand-read')).toHaveLength(2);
    expect(error.mock.calls.flat().join(' ')).not.toMatch(/same key/i);
    error.mockRestore();
  });
  it.each([['decided', { status: 'rejected' }], ['pool-level', { member_id: null }]])('⛔ on a %s case', (_name, over) => {
    mount({ hand_read_statements: [read], ...over });
    expect(screen.queryByTestId('recon-hand-read')).toBeNull();
  });
  it.each([['by_hand', 'A statement waits for staff'], ['stops_early', 'The statement stops before the last day to pay']])('%s in words on the list, and the way to the Bank statements page', (missing_statement, words) => {
    mount({}, { case_type: 'takeover', missing_statement });
    expect(screen.getByTestId(`recon-queue-row-${KEY}`).textContent).toContain(words);
    cleanup();
    mount({}, { case_type: 'manual_transcription' });
    expect(screen.getByTestId(`recon-open-statements-${KEY}`).getAttribute('href')).toBe('/p/$pariwarId/bank-statements');
  });
});

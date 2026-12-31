// Story 7.14 (AC6, AC7; DL7, DL8) — what the trustee is told before rejecting anyone, and the way to the Bank statements page.

import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('@tanstack/react-router', () => ({
  useParams: () => ({ pariwarId: 'p' }),
  Link: (p: { children: ReactNode; to: string; 'data-testid'?: string }) => <a href={p.to} data-testid={p['data-testid']}>{p.children}</a>,
}));
const state = vi.hoisted(() => ({ detail: {} as Record<string, unknown>, rows: [] as Record<string, unknown>[], reject: vi.fn(), reverse: vi.fn() }));
vi.mock('../src/api/hooks.js', () => {
  const idle = { mutate: vi.fn(), reset: vi.fn() };
  return {
    useSession: () => ({ isLoading: false, isError: false, data: {} }),
    useReconciliationQueue: () => ({ isLoading: false, isError: false, data: { rows: state.rows, truncated: false } }),
    useReconciliationCase: () => ({ isLoading: false, isError: false, data: state.detail }),
    useReconciliationActions: () => ({ confirm: idle, reject: { mutate: state.reject }, recover: idle, reverse: { mutate: state.reverse } }),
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
const ACCOUNT = { account_rank: 1, label: 'State Bank of India', state: 'covered', stops: null, gap: null, ask: null };
function mount(over: Record<string, unknown> = {}, row: Record<string, unknown> = {}) {
  state.rows = [{ case_key: KEY, case_type: 'mismatch', deadline_at: null, ...row }];
  state.detail = {
    case_key: KEY, case_type: 'mismatch', status: 'open', member_id: 'member', member: null, attestation: null, deadline_at: null, bank_entries: [], screenshot_url: null, confirmed_event_id: null,
    unchecked_statements: { set_aside: 0, empty: 0, awaiting_transcription: 0, not_yet_read: 0 }, family_banks: [SBI], statements_checked: null, ...over,
  };
  const view = render(<ReconciliationReviewRoute />);
  fireEvent.click(screen.getByTestId(`recon-queue-row-${KEY}`));
  return { again: (next: Record<string, unknown>) => ((state.detail = { ...state.detail, ...next }), view.rerender(<ReconciliationReviewRoute />)) };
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
    ['a decided case', { status: 'rejected', unchecked_statements: { set_aside: 1, empty: 1, awaiting_transcription: 1, not_yet_read: 1 }, statements_checked: false, statement_accounts: [ACCOUNT] }],
    ['a pool-level case', { member_id: null, unchecked_statements: { set_aside: 1, empty: 1, awaiting_transcription: 1, not_yet_read: 1 }, statements_checked: false, statement_accounts: [ACCOUNT] }],
    ['an answer from before 7.14', { unchecked_statements: undefined, family_banks: undefined, statements_checked: undefined }],
  ])('says nothing on %s', (_name, over) => {
    mount(over);
    expect(screen.queryByTestId('recon-statement-facts')).toBeNull();
    expect(screen.getByTestId('recon-submit').getAttribute('aria-describedby')).toBeNull();
  });
});

describe('the family’s accounts, once the drive has closed (Story 7.14 DL8; Story 7.18 AC6, W10)', () => {
  it.each([
    ['two banks', [SBI, PNB], 'The family has 2 bank accounts: State Bank of India (Gaya); Punjab National Bank.'],
    ['one account', [SBI], 'The family has 1 bank account: State Bank of India (Gaya).'],
    ['no account on record', [], 'No bank account is recorded for the family.'],
  ])('%s', (_name, family_banks, words) => {
    mount({ family_banks, statements_checked: false });
    expect(screen.getByTestId('recon-family-banks').textContent).toBe(words);
  });

  const second = { ...ACCOUNT, account_rank: 2, label: 'State Bank of India, account 30918273645502', state: 'stops_early', stops: { on: '2026-12-10', last_day: '2026-12-15' }, ask: { from: '2026-11-24', prints_no_days: true } };
  const lines = () => screen.queryAllByTestId(/^recon-account-/).map((p) => p.textContent);
  it.each([['a mismatch', {}], ['⭐ a case raised by a screenshot (F15)', { case_type: 'self_verify' }]])('%s: what the statements show of each account; it is no warning and blocks nothing', (_name, over) => {
    mount({ family_banks: [SBI, SBI], statements_checked: false, statement_accounts: [ACCOUNT, second], ...over });
    // ⛔ Whom to phone is the Bank statements page's, not the trustee's.
    expect(lines()).toEqual(['State Bank of India: every day of the drive is covered.', 'State Bank of India, account 30918273645502: its statement stops on 10 Dec 2026, before the last day to pay (15 Dec 2026).']);
    expect(screen.queryByTestId('recon-statement-warning')).toBeNull();
    expect(screen.getByTestId('recon-submit').getAttribute('aria-describedby')).toBeNull();
  });
  it('⛔ nothing while the drive is open, nor on a decided case', () => {
    mount({ statement_accounts: [ACCOUNT] });
    expect(lines()).toEqual([]);
    cleanup();
    mount({ statements_checked: true, status: 'rejected', statement_accounts: [ACCOUNT] });
    expect(lines()).toEqual([]);
  });
  it.each([['days_missing', 'Some days are in no statement'], ['same_payments', 'Both accounts show the same payments']])('W9, W12 — %s on the list', (missing_statement, words) => {
    mount({}, { case_type: 'takeover', missing_statement });
    expect(screen.getByTestId(`recon-queue-row-${KEY}`).textContent).toContain(words);
  });
  it('W7 — a statement read from a list, by the account’s label', () => {
    mount({ hand_read_statements: [{ bank_code: 'Axis Bank', account_label: 'Axis Bank, account 30918273645501', covers_from: '2026-12-01', covers_to: '2026-12-15', starts_late: false }] });
    expect(screen.getByTestId('recon-hand-read').textContent).toBe('A statement from Axis Bank, account 30918273645501 was read from a list that staff added. It covers 1 Dec 2026 to 15 Dec 2026.');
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
  const read = { bank_code: 'Axis Bank', account_label: null, covers_from: '2026-12-10', covers_to: '2026-12-15', starts_late: true };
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

describe('Story 7.16 (AC5, AC9) — a payment confirmed on a statement that was withdrawn', () => {
  const lost = { status: 'confirmed', mismatch_reason: 'statement_withdrawn', confirmed_event_id: 'c1', statements_checked: null };
  const FIRST = 'This payment was confirmed on a bank statement that has been withdrawn, and no other statement of this drive shows it.';
  it.each([
    ['the drive is open', null, 'The drive is still open. Unless you know that the payment went to another family, wait for the statement from after the close.'],
    ['closed, its statement not read yet', false, 'This drive still needs a statement from after the close, or has one that has not been read yet. Wait for it: the payment may be in it.'],
    ['closed, its statement read', true, 'The statements from after the close have been read, and the payment is not in them.'],
  ])('%s: why it is here and whether to wait, in words, above the actions and heard with the button', (_name, statements_checked, words) => {
    mount({ ...lost, statements_checked }, { mismatch_reason: 'statement_withdrawn' });
    expect(screen.getByTestId(`recon-queue-row-${KEY}`).textContent).toContain('Confirmed on a withdrawn statement');
    const said = screen.getByTestId('recon-lost-statement');
    expect([...said.querySelectorAll('p')].map((p) => p.textContent)).toEqual([FIRST, words]);
    expect(said.compareDocumentPosition(screen.getByTestId('recon-actions')) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(screen.getByTestId('recon-submit').getAttribute('aria-describedby')).toBe(said.id);
  });

  const CUT = 'This payment was confirmed on a bank statement that has been withdrawn.';
  const UNSEARCHED = 'The system cannot search other statements for this payment, because its bank line had no usable number. It may be there. After Reverse, look for it in the list of deposits.';
  it.each([
    ['the drive is open', null, [CUT, 'The drive is still open. Unless you know that the payment went to another family, wait for the statement from after the close.', UNSEARCHED]],
    ['closed, its statement not read yet', false, [CUT, 'This drive still needs a statement from after the close, or has one that has not been read yet. Wait for it: the payment may be in it.', UNSEARCHED]],
    ['closed, its statement read', true, [CUT, UNSEARCHED]],
  ])('a bank line with no usable number, %s: ⛔ no words that it is not in a statement', (_name, statements_checked, said) => {
    mount({ ...lost, statements_checked, payment_unsearchable: true });
    expect([...screen.getByTestId('recon-lost-statement').querySelectorAll('p')].map((p) => p.textContent)).toEqual(said);
  });

  it('offers Reverse alone, chosen; it names the confirmation', () => {
    mount(lost);
    expect(screen.getAllByRole('tab').map((b) => [b.textContent, b.getAttribute('aria-selected')])).toEqual([['Reverse', 'true']]);
    fireEvent.change(screen.getByTestId('recon-reason-select'), { target: { value: 'confirmed_in_error' } });
    fireEvent.change(screen.getByTestId('recon-rationale'), { target: { value: 'another family’s statement' } });
    fireEvent.click(screen.getByTestId('recon-submit'));
    expect(state.reverse).toHaveBeenCalledWith({ caseKey: KEY, body: expect.objectContaining({ reversed_confirmed_event_id: 'c1' }) }, expect.anything());
  });

  it('⭐ once reversed, the SAME case offers every action at once, and keeps nothing that was typed', () => {
    const { again } = mount(lost);
    fireEvent.change(screen.getByTestId('recon-rationale'), { target: { value: 'another family’s statement' } });
    again({ status: 'open', mismatch_reason: null, confirmed_event_id: null });
    expect(screen.getAllByRole('tab').map((b) => [b.textContent, b.getAttribute('aria-selected')])).toEqual([['Confirm', 'true'], ['Reject', 'false'], ['Facilitate recovery', 'false'], ['Reverse', 'false']]);
    expect((screen.getByTestId('recon-rationale') as HTMLTextAreaElement).value).toBe('');
    expect(screen.queryByTestId('recon-lost-statement')).toBeNull();
  });

  it('it has the warnings, the banks line and the list lines that an open case has', () => {
    mount({ ...lost, statements_checked: true, unchecked_statements: { set_aside: 1, empty: 0, awaiting_transcription: 0, not_yet_read: 0 }, hand_read_statements: [{ bank_code: 'sbi', account_label: null, covers_from: '2026-12-01', covers_to: '2026-12-15', starts_late: false }] });
    for (const id of ['recon-statement-warning', 'recon-family-banks', 'recon-hand-read']) expect(screen.getByTestId(id)).toBeTruthy();
    expect(screen.getByTestId('recon-submit').getAttribute('aria-describedby')).toBe('recon-lost-statement recon-statement-warning');
  });

  it('an ordinary confirmed payment is not one of these: every action, no words', () => {
    mount({ ...lost, mismatch_reason: null, statements_checked: false });
    expect(screen.getAllByRole('tab')).toHaveLength(4);
    for (const id of ['recon-lost-statement', 'recon-statement-facts']) expect(screen.queryByTestId(id)).toBeNull();
  });

  it('W11 — every open member’s case of the drive says what was withdrawn, when and why: a fact, not a warning; ⛔ a decided or a pool-level one', () => {
    const withdrawn_statements = [{ at: '2026-12-22T20:00:00.000Z', reason_code: 'other_drive' }, { at: '2026-12-24T06:00:00.000Z', reason_code: 'list_line_wrong' }];
    mount({ withdrawn_statements });
    expect(screen.getAllByTestId('recon-withdrawn-statement').map((p) => p.textContent)).toEqual([
      'A bank statement was withdrawn from this drive on 23 Dec 2026: It belongs to another drive.',
      'A bank statement was withdrawn from this drive on 24 Dec 2026: Its list has a wrong line.',
    ]);
    expect(screen.getByTestId('recon-submit').getAttribute('aria-describedby')).toBeNull();
    for (const over of [{ status: 'rejected' }, { member_id: null }]) {
      cleanup();
      mount({ withdrawn_statements, ...over });
      expect(screen.queryByTestId('recon-withdrawn-statement')).toBeNull();
    }
  });
});

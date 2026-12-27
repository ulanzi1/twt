// Story 7.14 (AC1, AC2, AC4) — the Bank statements page. The network is the only thing faked (`api/client.js`, function by function).

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import type { StatementDrive, StatementDrivesResponse } from '@twt/contracts';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const navigate = vi.fn();
vi.mock('@tanstack/react-router', () => ({
  Link: (p: { children: ReactNode; to: string }) => <a href={p.to}>{p.children}</a>,
  useNavigate: () => navigate,
  useParams: () => ({ pariwarId: PARIWAR }),
}));
const api = { getStatementDrives: vi.fn(), addStatement: vi.fn(), setStatementAside: vi.fn(), requestStepUp: vi.fn(), verifyStepUp: vi.fn() };
vi.mock('../src/api/client.js', async (importOriginal) => {
  const actual = await importOriginal<Record<string, unknown>>();
  return {
    ...actual,
    getSession: async () => ({ userId: 'u', nationalGrants: [] }),
    ...Object.fromEntries(['getStatementDrives', 'addStatement', 'setStatementAside', 'requestStepUp', 'verifyStepUp'].map((k) => [k, (...a: unknown[]) => (api as Record<string, (...x: unknown[]) => unknown>)[k]!(...a)])),
  };
});

import { ApiError } from '../src/api/client.js';
import { BankStatementsRoute } from '../src/routes/BankStatementsRoute.js';

const PARIWAR = '11111111-1111-4111-8111-111111111111';
const POOL = '22222222-2222-4222-8222-222222222222';
const CLAIM = '33333333-3333-4333-8333-333333333333';
const BAD = '44444444-4444-4444-8444-444444444444';

const statement = (over: Partial<StatementDrive['statements'][number]> = {}): StatementDrive['statements'][number] => ({
  statement_event_id: BAD, uploaded_at: '2026-12-20T06:00:00.000Z', uploaded_by: 'family', bank_code: 'sbi', rows_read: 4, status: 'failed',
  failures: { first_at: '2026-12-21T06:00:00.000Z', last_at: '2026-12-22T06:00:00.000Z' }, set_aside: null, hand_reading: null, from_list: null, closed_by_staff: null, ...over,
});
const drive = (over: Partial<StatementDrive> = {}): StatementDrive => ({
  pool_id: POOL, claim_case_id: CLAIM, pool_canonical_identifier: 'P-2026-12-001', deceased_name: 'Shanti Devi', state: 'closed', closed_at: '2026-12-15T06:00:00.000Z',
  family_banks: [{ bank_name: 'State Bank of India', branch: 'Gaya' }, { bank_name: 'Uttar Bihar Gramin Bank', branch: null }],
  banks: ['State Bank of India', 'Uttar Bihar Gramin Bank'], missing_statement: 'failed', statements: [statement()], ...over,
});
const answer = (over: Partial<StatementDrivesResponse> = {}): StatementDrivesResponse => ({ drives: [drive()], truncated: false, can_upload: true, can_set_aside: true, can_add_list: true, can_check: true, ...over });
const csv = (name = 'statement.csv') => new File(['x'], name, { type: 'text/csv' });
const stepUp = () => new ApiError(403, 'auth.step_up_required', 'x');

function mount() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <BankStatementsRoute />
    </QueryClientProvider>,
  );
}
const notice = () => screen.findByTestId('bank-statements-notice');
async function toConfirm(file = csv()) {
  fireEvent.click(await screen.findByTestId('add-statement-open'));
  fireEvent.change(screen.getByTestId('add-statement-bank'), { target: { value: 'Uttar Bihar Gramin Bank' } });
  fireEvent.change(screen.getByTestId('add-statement-file'), { target: { files: [file] } });
  fireEvent.click(screen.getByTestId('add-statement-next'));
}
async function toSetAside(reason = 'file_unreadable') {
  fireEvent.click(await screen.findByTestId('set-aside-open'));
  fireEvent.click(screen.getByTestId(`set-aside-reason-${reason}`));
  fireEvent.click(screen.getByTestId('set-aside-submit'));
}
const GONE = 'The list changed while this form was open, so it was closed. Nothing was sent.';
/** A background reload, waited for until the new list has been rendered. */
async function reload() {
  const before = api.getStatementDrives.mock.calls.length;
  fireEvent(window, new Event('visibilitychange'));
  await waitFor(() => expect(api.getStatementDrives.mock.calls.length).toBeGreaterThan(before));
  await act(() => new Promise((resolve) => setTimeout(resolve, 20)));
}
async function passStepUp() {
  const panel = await screen.findByTestId('bank-statements-step-up');
  fireEvent.click(within(panel).getAllByRole('button')[0]!);
  fireEvent.change(await screen.findByTestId('bank-statements-step-up-code'), { target: { value: '123456' } });
  fireEvent.click(screen.getByTestId('bank-statements-step-up-verify'));
}

beforeEach(() => {
  for (const f of Object.values(api)) f.mockReset();
  navigate.mockReset();
  api.getStatementDrives.mockResolvedValue(answer());
  api.requestStepUp.mockResolvedValue({});
  api.verifyStepUp.mockResolvedValue({});
});
afterEach(cleanup);

describe('the list (AC1)', () => {
  it('a statement of a claim that holds no account is not shown as of a bank called "unknown"', async () => {
    api.getStatementDrives.mockResolvedValue(answer({ drives: [drive({ statements: [statement({ bank_code: 'unknown' })] })] }));
    mount();
    expect(await screen.findByText(/Bank not entered/)).toBeTruthy();
    expect(screen.queryByText(/unknown/)).toBeNull();
  });

  it('names the drive, its banks, what is missing, and what became of each statement — in words', async () => {
    api.getStatementDrives.mockResolvedValue(
      answer({
        truncated: true,
        drives: [
          drive({
            statements: [
              statement(),
              statement({ statement_event_id: '5', status: 'waiting', failures: { first_at: '2026-12-21T06:00:00.000Z', last_at: '2026-12-21T06:00:00.000Z' } }),
              statement({ statement_event_id: '6', status: 'set_aside', failures: null, uploaded_by: 'staff', set_aside: { reason_code: 'stored_file_missing', at: '2026-12-23T06:00:00.000Z', by: null } }),
              statement({ statement_event_id: '7', status: 'read', failures: null }),
            ],
          }),
        ],
      }),
    );
    mount();
    const row = await screen.findByTestId(`drive-row-${POOL}`);
    expect(within(row).getByRole('heading', { name: 'Shanti Devi · P-2026-12-001' })).toBeTruthy();
    expect(row.textContent).toContain('State Bank of India (Gaya)');
    expect(screen.getByTestId('drive-missing').textContent).toBe('A statement cannot be read. Someone must decide about it.');
    expect(screen.getByTestId(`statement-${BAD}`).textContent).toContain('It could not be read on 21 Dec 2026, and again on 22 Dec 2026.');
    expect(screen.getByTestId('statement-5').textContent).toContain('It could not be read on 21 Dec 2026. It will be tried again.');
    expect(screen.getByTestId('statement-6').textContent).toMatch(/added .* by staff — Set aside.*The stored file is missing\. Set aside on .* by a member of staff\./);
    expect(screen.getByTestId('statement-7').textContent).toContain('4 payments and other lines');
    expect(screen.getByTestId('bank-statements-truncated')).toBeTruthy();
    expect(screen.getAllByTestId('set-aside-open')).toHaveLength(1); // only the FAILED one
  });

  it.each([
    [true, false],
    [false, true],
  ])('each button shows only to those who may use it (add %s, set aside %s)', async (can_upload, can_set_aside) => {
    api.getStatementDrives.mockResolvedValue(answer({ can_upload, can_set_aside }));
    mount();
    await screen.findByTestId(`drive-row-${POOL}`);
    expect(screen.queryByTestId('add-statement-open') !== null).toBe(can_upload);
    expect(screen.queryByTestId('set-aside-open') !== null).toBe(can_set_aside);
  });

  it('no drive, no name, no access, and an outage each have their own words', async () => {
    api.getStatementDrives.mockResolvedValue(answer({ drives: [drive({ deceased_name: null, state: 'live', closed_at: null, missing_statement: null, statements: [], family_banks: [] })] }));
    mount();
    expect((await screen.findByTestId(`drive-row-${POOL}`)).textContent).toMatch(/Name unavailable · P-2026-12-001Open.*No bank account is recorded.*No statement has been added yet/);
    cleanup();
    api.getStatementDrives.mockResolvedValue(answer({ drives: [] }));
    mount();
    expect(await screen.findByTestId('bank-statements-empty')).toBeTruthy();
    cleanup();
    api.getStatementDrives.mockRejectedValue(new ApiError(403, 'authz.denied', 'x'));
    mount();
    expect(await screen.findByTestId('bank-statements-forbidden')).toBeTruthy();
    cleanup();
    api.getStatementDrives.mockRejectedValue(new Error('down'));
    mount();
    expect(await screen.findByTestId('bank-statements-error')).toBeTruthy();
  });
});

describe('adding a statement (AC2)', () => {
  it('asks for the bank and the file before anything is sent; which files are taken is the server’s to say', async () => {
    mount();
    fireEvent.click(await screen.findByTestId('add-statement-open'));
    expect((screen.getByTestId('add-statement-bank') as HTMLSelectElement).value).toBe(''); // none preselected
    fireEvent.click(screen.getByTestId('add-statement-next'));
    expect(screen.getByTestId('add-statement-prompt').textContent).toBe('Choose the bank.');
    expect([...(screen.getByTestId('add-statement-bank') as HTMLSelectElement).options].map((o) => o.text)).toEqual(['Choose a bank…', 'State Bank of India', 'Uttar Bihar Gramin Bank']);
    fireEvent.change(screen.getByTestId('add-statement-bank'), { target: { value: 'State Bank of India' } });
    fireEvent.click(screen.getByTestId('add-statement-next'));
    expect(screen.getByTestId('add-statement-prompt').textContent).toBe('Choose the file.');
    expect(screen.queryByTestId('add-statement-confirm')).toBeNull();
    fireEvent.change(screen.getByTestId('add-statement-file'), { target: { files: [new File(['x'], 'statement', { type: '' })] } });
    fireEvent.click(screen.getByTestId('add-statement-next'));
    expect(screen.getByTestId('add-statement-confirm')).toBeTruthy();
    expect(api.addStatement).not.toHaveBeenCalled();
  });

  it('the confirm step names the person, the drive and the bank; the file then goes to THAT drive’s claim, and the list reloads', async () => {
    api.addStatement.mockResolvedValue({ outcome: 'parsed', summary: { rows_parsed: 7, rows_rejected: 2 } });
    mount();
    const file = csv('STATEMENT.CSV');
    await toConfirm(file);
    const words = screen.getByTestId('add-statement-confirm');
    expect(words.textContent).toMatch(/^Add this file to Shanti Devi’s drive \(P-2026-12-001\), as a statement from Uttar Bihar Gramin Bank\?/);
    expect(document.activeElement).toBe(words);
    expect(api.addStatement).not.toHaveBeenCalled();
    fireEvent.click(screen.getByTestId('add-statement-submit'));
    expect((await notice()).textContent).toBe('Added. 7 lines were read and 2 were skipped. It will be checked shortly.');
    expect(api.addStatement).toHaveBeenCalledWith(PARIWAR, CLAIM, 'Uttar Bihar Gramin Bank', file);
    await waitFor(() => expect(api.getStatementDrives).toHaveBeenCalledTimes(2));
    expect(document.activeElement).toBe(await notice());
  });

  it.each([
    [['State Bank of India'], 'State Bank of India', /as a statement from State Bank of India\?/],
    [[], null, /^Add this file to Shanti Devi’s drive \(P-2026-12-001\)\? A file/],
  ])('Story 7.19 (AC7) — with one bank or none the bank is not asked; the one in the confirmed sentence is sent, so that the server can refuse it: %j', async (banks, sent, words) => {
    api.getStatementDrives.mockResolvedValue(answer({ drives: [drive({ banks })] }));
    api.addStatement.mockResolvedValue({ outcome: 'parsed', summary: { rows_parsed: 1, rows_rejected: 0 } });
    mount();
    fireEvent.click(await screen.findByTestId('add-statement-open'));
    expect(screen.queryByTestId('add-statement-bank')).toBeNull();
    expect(document.activeElement).toBe(screen.getByTestId('add-statement-file'));
    const file = csv();
    fireEvent.change(screen.getByTestId('add-statement-file'), { target: { files: [file] } });
    fireEvent.click(screen.getByTestId('add-statement-next'));
    expect(screen.getByTestId('add-statement-confirm').textContent).toMatch(words);
    fireEvent.click(screen.getByTestId('add-statement-submit'));
    await notice();
    expect(api.addStatement).toHaveBeenCalledWith(PARIWAR, CLAIM, sent, file);
  });

  it('an old statement shows its bank by name, a new one by the name it has', async () => {
    api.getStatementDrives.mockResolvedValue(
      answer({ drives: [drive({ statements: [statement(), statement({ statement_event_id: '8', bank_code: 'Uttar Bihar Gramin Bank' })] })] }),
    );
    mount();
    expect((await screen.findByTestId(`statement-${BAD}`)).textContent).toContain('State Bank of India · added');
    expect(screen.getByTestId('statement-8').textContent).toContain('Uttar Bihar Gramin Bank · added');
  });

  it('a file that did not prove its reading: says so, and that it waits to be read by hand', async () => {
    api.addStatement.mockResolvedValue({ outcome: 'fallback', fallback: { reason: 'parse_failed', slaHours: 48 } });
    mount();
    await toConfirm();
    fireEvent.click(screen.getByTestId('add-statement-submit'));
    const line = await notice();
    expect([line.getAttribute('role'), line.textContent]).toEqual(['alert', 'The file was added, but the system could not be sure that it read it correctly. It now waits to be read by hand.']);
  });

  it('⭐ a step-up holds the upload and re-sends the SAME file after the code', async () => {
    api.addStatement.mockRejectedValueOnce(stepUp()).mockResolvedValue({ outcome: 'parsed', summary: { rows_parsed: 1, rows_rejected: 0 } });
    mount();
    const file = csv();
    await toConfirm(file);
    fireEvent.click(screen.getByTestId('add-statement-submit'));
    await passStepUp();
    await notice();
    expect(api.requestStepUp).toHaveBeenCalledWith('claim_file');
    expect(api.addStatement.mock.calls).toEqual([[PARIWAR, CLAIM, 'Uttar Bihar Gramin Bank', file], [PARIWAR, CLAIM, 'Uttar Bihar Gramin Bank', file]]);
    expect(api.addStatement.mock.calls[1]![3]).toBe(file);
  });

  it.each([
    [new ApiError(404, 'reconciliation.no_live_pool', 'x'), /has been verified meanwhile/],
    [new ApiError(413, 'reconciliation.too_large', 'x'), /too large/],
    [new ApiError(413, 'http.413', 'x'), /too large/],
    [new ApiError(400, 'reconciliation.file_quarantined', 'x'), /safety scan/],
    [new ApiError(400, 'reconciliation.empty', 'x'), /is empty/],
    [new ApiError(503, 'reconciliation.storage_unavailable', 'x'), /Nothing was added/],
    [new ApiError(503, 'reconciliation.append_contention', 'x'), /busy just now/],
    [new ApiError(422, 'reconciliation.not_a_statement_file', 'x'), /photo, a scanned page.*Nothing was added.*Excel, CSV, text or PDF/],
    [new ApiError(422, 'reconciliation.file_locked', 'x'), /locked with a password.*Never ask the family for the password/],
    [new ApiError(400, 'reconciliation.bank_required', 'x'), /Choose which one/],
    [new ApiError(400, 'reconciliation.bank_not_on_claim', 'x'), /changed meanwhile/],
    [new ApiError(403, 'authz.denied', 'x'), /do not have permission/],
    [new TypeError('Failed to fetch'), /may have been added/],
    [new ApiError(502, 'http.502', 'x'), /may have been added/],
  ])('%s has its own words, and the list reloads', async (err, words) => {
    api.addStatement.mockRejectedValue(err);
    mount();
    await toConfirm();
    fireEvent.click(screen.getByTestId('add-statement-submit'));
    const line = await notice();
    expect(line.textContent).toMatch(words);
    expect(line.textContent).not.toMatch(/reconciliation\.|http\./);
    await waitFor(() => expect(api.getStatementDrives).toHaveBeenCalledTimes(2));
  });
});

describe('setting one aside (AC4)', () => {
  it('needs a reason, says what it means, and holds for a step-up of its own', async () => {
    api.setStatementAside.mockRejectedValueOnce(stepUp()).mockResolvedValue({});
    mount();
    fireEvent.click(await screen.findByTestId('set-aside-open'));
    expect(screen.getByTestId('set-aside-consequence').textContent).toMatch(/cannot be undone.*must still add a good one/);
    fireEvent.click(screen.getByTestId('set-aside-submit'));
    expect(screen.getByText('Choose a reason.')).toBeTruthy();
    expect(api.setStatementAside).not.toHaveBeenCalled();
    fireEvent.click(screen.getByTestId('set-aside-reason-file_unreadable'));
    fireEvent.click(screen.getByTestId('set-aside-submit'));
    await passStepUp();
    expect((await notice()).textContent).toBe('The statement has been set aside.');
    expect(api.requestStepUp).toHaveBeenCalledWith('statement_set_aside');
    expect(api.setStatementAside.mock.calls).toEqual([[PARIWAR, BAD, 'file_unreadable'], [PARIWAR, BAD, 'file_unreadable']]);
  });

  it('a lost answer, then "already set aside": reloads, and is not an error', async () => {
    api.setStatementAside.mockRejectedValueOnce(new TypeError('Failed to fetch')).mockRejectedValue(new ApiError(409, 'reconciliation.statement_already_set_aside', 'x'));
    mount();
    await toSetAside();
    expect((await notice()).textContent).toMatch(/may have been set aside/);
    await toSetAside();
    await waitFor(async () => expect((await notice()).getAttribute('role')).toBe('status'));
    expect((await notice()).textContent).toBe('The statement has been set aside.');
    await waitFor(() => expect(api.getStatementDrives).toHaveBeenCalledTimes(3));
  });

  it.each([
    ['not_failed', /has not failed on two different days/],
    ['already_read', /has been read meanwhile/],
    ['rows_saved', /already saved/],
    ['drive_settled', /verified meanwhile/],
    ['not_found', /could not be found/],
    ['busy', /busy just now\. Nothing was changed/],
  ])('the refusal %s has its own words', async (reason, words) => {
    api.setStatementAside.mockRejectedValue(new ApiError(reason === 'not_found' ? 404 : 409, `reconciliation.statement_${reason}`, 'RAW'));
    mount();
    await toSetAside();
    const line = await notice();
    expect(line.getAttribute('role')).toBe('alert');
    expect(line.textContent).toMatch(words);
    expect(line.textContent).not.toMatch(/RAW|may have|reconciliation/);
  });

  it('while a write is held, no other form opens and a reload does not take the form away', async () => {
    api.setStatementAside.mockRejectedValue(stepUp());
    mount();
    await toSetAside();
    await screen.findByTestId('bank-statements-step-up');
    expect((screen.getByTestId('add-statement-open') as HTMLButtonElement).disabled).toBe(true);
    api.getStatementDrives.mockResolvedValue(answer({ drives: [] }));
    await reload();
    expect(screen.getByTestId('set-aside-form')).toBeTruthy(); // the reload has landed; the held form is still there
    // Letting go of the write lets the new list in: its row is gone, so the form closes and SAYS so.
    fireEvent.click(screen.getByTestId('bank-statements-step-up-cancel'));
    expect((await notice()).textContent).toBe(GONE);
    expect(screen.queryByTestId('set-aside-form')).toBeNull();
  });

  it('a permission taken away while a write is held does not close the form and claim nothing was sent', async () => {
    api.setStatementAside.mockRejectedValue(stepUp());
    mount();
    await toSetAside();
    await screen.findByTestId('bank-statements-step-up');
    api.getStatementDrives.mockResolvedValue(answer({ can_set_aside: false }));
    await reload();
    expect(screen.getByTestId('set-aside-form')).toBeTruthy();
    expect(screen.queryByTestId('bank-statements-notice')).toBeNull();
  });

  it.each([
    ['the drive is verified (it leaves the list)', 'add-statement-open', [] as StatementDrive[]],
    ['the file is no longer failed', 'set-aside-open', [drive({ statements: [statement({ status: 'read', failures: null })] })]],
  ])('an idle form whose row is taken away by a reload closes and says so: %s', async (_name, opener, drives) => {
    mount();
    fireEvent.click(await screen.findByTestId(opener));
    api.getStatementDrives.mockResolvedValue(answer({ drives }));
    await reload();
    expect((await notice()).textContent).toBe(GONE);
    expect(document.activeElement).toBe(screen.getByTestId('bank-statements-notice'));
    expect(api.addStatement).not.toHaveBeenCalled();
    expect(api.setStatementAside).not.toHaveBeenCalled();
  });
});

// Story 7.17 (AC1 to AC5, AC9) — the page of one statement that the system could not read, and what the Bank statements list says about it. The network is the
// only thing faked (`api/client.js`, function by function).

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import type { DriveStatement, HandReading, OpenStatementResponse, SendStatementListRequest, StatementDrive, StatementDrivesResponse, TranscriptionResponse } from '@twt/contracts';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const { navigate, NAMES, api, PARIWAR, ID } = vi.hoisted(() => {
  const names = ['getStatementDrives', 'openStatement', 'sendStatementList', 'getStatementList', 'acceptStatementList', 'sendBackStatementList', 'closeStatementRequest', 'requestStepUp', 'verifyStepUp'] as const;
  return {
    navigate: vi.fn(), NAMES: names, api: Object.fromEntries(names.map((n) => [n, vi.fn()])) as Record<(typeof names)[number], ReturnType<typeof vi.fn>>,
    PARIWAR: '11111111-1111-4111-8111-111111111111', ID: '44444444-4444-4444-8444-444444444444',
  };
});
const OTHER = '55555555-5555-4555-8555-555555555555';
const VERSION = '66666666-6666-4666-8666-666666666666';
vi.mock('@tanstack/react-router', () => ({
  Link: (p: { children: ReactNode; to: string; params: Record<string, string> }) => (
    <a href={Object.entries(p.params).reduce((to, [k, v]) => to.replace(`$${k}`, v), p.to)} data-testid={(p as Record<string, unknown>)['data-testid'] as string}>
      {p.children}
    </a>
  ),
  useNavigate: () => navigate,
  useParams: () => ({ pariwarId: PARIWAR, statementEventId: ID }),
}));
vi.mock('../src/api/client.js', async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  getSession: async () => ({ userId: 'u', nationalGrants: [] }),
  ...Object.fromEntries(NAMES.map((n) => [n, (...a: unknown[]) => (api[n] as (...x: unknown[]) => unknown)(...a)])),
}));

import { ApiError } from '../src/api/client.js';
import { BankStatementsRoute } from '../src/routes/BankStatementsRoute.js';
import { StatementFileRoute } from '../src/routes/StatementFileRoute.js';

const hand = (over: Partial<HandReading> = {}): HandReading => ({
  state: 'to_add', days: { from: '2026-12-01', to: '2026-12-15' }, due_at: '2026-12-22T06:00:00.000Z', answered: false, sent: null, send_back_reason: null, ...over,
});
const sent = (over: Partial<NonNullable<HandReading['sent']>> = {}) => ({ at: '2026-12-21T06:00:00.000Z', by: 'Asha', line_count: 2, waits_for: 'numbers' as const, ...over });
const statement = (over: Partial<DriveStatement> = {}): DriveStatement => ({
  statement_event_id: ID, uploaded_at: '2026-12-20T06:00:00.000Z', uploaded_by: 'family', bank_code: 'Axis Bank', account_label: null, covers: null, rows_read: 0, status: 'needs_transcription', failures: null, set_aside: null,
  hand_reading: hand(), from_list: null, closed_by_staff: null, withdrawn: null, ...over,
});
const answer = (over: Partial<StatementDrivesResponse> = {}, statements: DriveStatement[] = [statement()], drive: Partial<StatementDrive> = {}): StatementDrivesResponse => ({
  drives: [{
    pool_id: '22222222-2222-4222-8222-222222222222', claim_case_id: '33333333-3333-4333-8333-333333333333', pool_canonical_identifier: 'P-2026-12-001', deceased_name: 'Shanti Devi', state: 'closed',
    closed_at: '2026-12-15T06:00:00.000Z', family_banks: [], banks: [], accounts: [], both_accounts_needed: false, missing_statement: 'by_hand', statements, ...drive,
  }],
  truncated: false, can_upload: true, can_set_aside: true, can_add_list: true, can_check: true, can_withdraw: true, ...over,
});
const opened = (over: Partial<OpenStatementResponse> = {}): OpenStatementResponse => ({
  url: 'https://files.example/x', file_name: 'statement-P-2026-12-001.pdf', expires_at: new Date(Date.now() + 300_000).toISOString(), days: { from: '2026-12-01', to: '2026-12-15' }, locked: false, password: null, password_unavailable: false, ...over,
});
const LINES = [{ date: '2026-12-02', amount_paise: 50_000, payment_number: '512345678901' }, { date: '2026-12-03', amount_paise: 50_000, payment_number: null }];
const list = (over: Partial<TranscriptionResponse> = {}): TranscriptionResponse => ({
  transcription_id: VERSION, state: 'submitted', waits_for: 'numbers', sent_at: '2026-12-21T06:00:00.000Z', sent_by: 'Asha', covers: { from: '2026-12-01', to: '2026-12-15' }, covers_entered: false,
  days: { from: '2026-12-01', to: '2026-12-15' }, may_check: true, count: 'not_needed',
  lines: [{ ...LINES[0]!, doubts: [], matches_a_member: true, amount_differs: false }, { ...LINES[1]!, doubts: ['number_missing'], matches_a_member: false, amount_differs: false }],
  left_out_near: [], send_back_reason: null, ...over,
});
const OTHER_SIDE = 'Many payment numbers may stand on the wrong payment. Check in the bank’s file whether the text of a payment stands above its line or below it.';
const refusal = (code: string, status = 409) => new ApiError(status, code, 'RAW MESSAGE');
const stepUp = () => refusal('auth.step_up_required', 403);

let client: QueryClient;
function mount(page: ReactNode = <StatementFileRoute />, kept?: QueryClient) {
  client = kept ?? new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  return render(<QueryClientProvider client={client}>{page}</QueryClientProvider>);
}
const click = (id: string) => fireEvent.click(screen.getByTestId(id));
const type = (id: string, value: string) => fireEvent.change(screen.getByTestId(id), { target: { value } });
const text = (id: string) => screen.getByTestId(id).textContent;
const TWO = `02/12/2026,500,512345678901\n03/12/2026,500,`;
async function sendList(content = TWO) {
  await screen.findByTestId('hand-list');
  type('hand-list-text', content);
  click('hand-list-submit');
}
async function passStepUp() {
  const panel = await screen.findByTestId('bank-statements-step-up');
  fireEvent.click(within(panel).getAllByRole('button')[0]!);
  fireEvent.change(await screen.findByTestId('bank-statements-step-up-code'), { target: { value: '123456' } });
  click('bank-statements-step-up-verify');
}

beforeEach(() => {
  for (const f of Object.values(api)) f.mockReset();
  api.getStatementDrives.mockResolvedValue(answer());
  api.getStatementList.mockResolvedValue(list());
  api.requestStepUp.mockResolvedValue({});
  api.verifyStepUp.mockResolvedValue({});
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe('the Bank statements list (AC1, AC9)', () => {
  it('says where a waiting file stands, links to its page, and shows a finished and a closed one in words', async () => {
    api.getStatementDrives.mockResolvedValue(
      answer({}, [
        statement(),
        statement({ statement_event_id: '7', hand_reading: hand({ state: 'to_check', sent: sent({ line_count: null, waits_for: 'not_proved' }) }) }),
        statement({ statement_event_id: '8', hand_reading: hand({ state: 'sent_back', sent: sent(), send_back_reason: 'days_wrong', answered: true, due_at: null }) }),
        statement({ statement_event_id: '9', status: 'read', rows_read: 214, hand_reading: null, from_list: { from: '2026-12-01', to: '2026-12-15' } }),
        statement({ statement_event_id: '10', status: 'closed_by_staff', hand_reading: null, closed_by_staff: { reason_code: 'not_a_statement', at: '2026-12-23T06:00:00.000Z', by: null } }),
      ]),
    );
    mount(<BankStatementsRoute />);
    await screen.findByTestId(`statement-${ID}`);
    expect(text('drive-missing')).toBe('A statement added after the drive closed waits for staff.');
    expect(text(`statement-${ID}`)).toMatch(/Waiting for staff.*It needs a list of its deposits\. The family was told that it would be read by 22 Dec 2026/);
    expect(text('statement-7')).toMatch(/A list waits for a second person\. Asha sent a list on 21 Dec 2026.*The balances in this file do not prove it/);
    expect(text('statement-7')).not.toMatch(/deposits on/); // ⛔ the count that the second person makes first
    expect(text('statement-8')).toMatch(/sent back.*Why: The days are wrong\. Asha sent a list with 2 deposits.*nothing is due any more/);
    expect(text('statement-9')).toContain('214 deposits, read from a list that staff added. It covers 1 Dec 2026 to 15 Dec 2026.');
    expect(text('statement-10')).toMatch(/Closed without a list.*It is not a bank statement\. Closed on 23 Dec 2026.* by a member of staff\./);
    expect(screen.getAllByTestId('statement-file-link').map((a) => a.getAttribute('href'))).toEqual([ID, '7', '8'].map((id) => `/p/${PARIWAR}/bank-statements/${id}`));
  });

  it('one deposit is one; a file that staff added has no date that "the family was told"', async () => {
    api.getStatementDrives.mockResolvedValue(answer({}, [
      statement({ uploaded_by: 'staff' }),
      statement({ statement_event_id: OTHER, status: 'read', rows_read: 1, hand_reading: null, from_list: { from: '2026-12-01', to: '2026-12-15' } }),
      statement({ statement_event_id: '9', hand_reading: hand({ state: 'to_check', sent: sent({ line_count: 1 }) }) }),
    ]));
    mount(<BankStatementsRoute />);
    await screen.findByTestId(`statement-${ID}`);
    expect(screen.getByTestId(`statement-${ID}`).textContent).toContain('It is due to be read by');
    expect(screen.getByTestId(`statement-${ID}`).textContent).not.toContain('The family was told');
    expect(screen.getByTestId(`statement-${OTHER}`).textContent).toContain('1 deposit, read from a list');
    expect(screen.getByTestId('statement-9').textContent).toContain('sent a list with 1 deposit on');
  });

  it('-694 — a late statement holding none of the drive’s days has its own sentence', async () => {
    api.getStatementDrives.mockResolvedValue(answer({}, undefined, { missing_statement: 'wrong_days' }));
    mount(<BankStatementsRoute />);
    await screen.findByTestId(`statement-${ID}`);
    expect(text('drive-missing')).toBe('The statement added after the drive closed does not cover any day of this drive. A correct one is needed.');
  });

  it('⛔ no link for someone who may do neither; `stops_early` in words', async () => {
    api.getStatementDrives.mockResolvedValue(answer({ can_add_list: false, can_check: false }, undefined, { missing_statement: 'stops_early' }));
    mount(<BankStatementsRoute />);
    await screen.findByTestId(`statement-${ID}`);
    expect(screen.queryByTestId('statement-file-link')).toBeNull();
    expect(text('drive-missing')).toBe('The statement added after the drive closed stops before the last day to pay. A later one is needed.');
  });
});

describe('who sees what', () => {
  it.each([
    [true, false, 'to_add', ['hand-file', 'hand-list']],
    [false, true, 'to_add', ['hand-file', 'close-request-open']],
    [true, true, 'to_check', ['hand-file', 'hand-check']],
    [true, true, 'sent_back', ['hand-file', 'hand-check', 'hand-list', 'close-request-open']],
  ] as const)('adds %s, checks %s, %s', async (can_add_list, can_check, state, parts) => {
    api.getStatementDrives.mockResolvedValue(answer({ can_add_list, can_check }, [statement({ hand_reading: hand({ state, sent: state === 'to_add' ? null : sent(), send_back_reason: state === 'sent_back' ? 'line_wrong' : null }) })]));
    mount();
    await screen.findByTestId('hand-file');
    if (state !== 'to_add') await screen.findByTestId('hand-check');
    expect(['hand-file', 'hand-check', 'hand-list', 'close-request-open'].filter((id) => screen.queryByTestId(id) !== null)).toEqual(parts);
    expect(text('statement-file-easier')).toContain('Excel or CSV file from the bank');
  });

  it('a file that does not wait any more, or is not on the list: said so, with nothing to press', async () => {
    api.getStatementDrives.mockResolvedValue(answer({}, [statement({ status: 'read', hand_reading: null })]));
    mount();
    expect((await screen.findByTestId('statement-file-not-waiting')).textContent).toBe('This statement does not wait for staff any more.');
    expect(screen.queryByTestId('hand-file')).toBeNull();
    cleanup();
    api.getStatementDrives.mockResolvedValue(answer({}, []));
    mount();
    expect(await screen.findByTestId('statement-file-gone')).toBeTruthy();
  });
});

describe('the bank’s file (AC2)', () => {
  it('⭐ opened only by a press, after a step-up; a download under its own name; the care words stand there from the start', async () => {
    api.openStatement.mockRejectedValueOnce(stepUp()).mockResolvedValueOnce(opened());
    mount();
    await screen.findByTestId('hand-file');
    expect(text('hand-file-care')).toBe('Work on this file only on this office computer. Do not send it, or upload it to any website or online AI. Delete the file and your list when this statement is done.');
    expect(api.openStatement).not.toHaveBeenCalled();
    click('hand-file-open');
    await passStepUp();
    const link = await screen.findByTestId('hand-file-download');
    expect([link.getAttribute('href'), link.getAttribute('download'), document.activeElement]).toEqual(['https://files.example/x', 'statement-P-2026-12-001.pdf', link]);
    expect(api.requestStepUp).toHaveBeenCalledWith('statement_file_open');
    expect(screen.queryByTestId('hand-file-password')).toBeNull();
    fireEvent(window, new Event('visibilitychange')); // coming back to the page opens nothing again
    await act(() => new Promise((resolve) => setTimeout(resolve, 20)));
    expect(api.openStatement).toHaveBeenCalledTimes(2);
  });

  it('⭐ the password: shown on request, copied, in no cache, and gone with the page', async () => {
    const writeText = vi.fn().mockResolvedValueOnce(undefined).mockRejectedValueOnce(new Error('no'));
    vi.stubGlobal('navigator', Object.assign(Object.create(navigator) as object, { clipboard: { writeText } }));
    api.openStatement.mockResolvedValue(opened({ locked: true, password: 'RAME 1987' }));
    const { unmount } = mount();
    await screen.findByTestId('hand-file');
    click('hand-file-open');
    await screen.findByTestId('hand-file-show');
    expect(document.body.textContent).not.toContain('RAME 1987');
    click('hand-file-copy');
    expect(await screen.findByText('Copied.')).toBeTruthy();
    expect(writeText).toHaveBeenCalledWith('RAME 1987');
    click('hand-file-copy');
    expect(await screen.findByText(/could not be copied/)).toBeTruthy();
    click('hand-file-show');
    expect(text('hand-file-password')).toBe('RAME 1987');
    click('hand-file-show');
    expect(screen.queryByTestId('hand-file-password')).toBeNull();
    const cached = JSON.stringify([client.getMutationCache().getAll().map((m) => m.state), client.getQueryCache().getAll().map((q) => q.state)]);
    expect(cached).not.toContain('RAME 1987');
    const kept = client;
    unmount();
    mount(<StatementFileRoute />, kept);
    await screen.findByTestId('hand-file');
    expect(screen.queryByTestId('hand-file-opened')).toBeNull();
    expect(JSON.stringify(kept.getMutationCache().getAll().map((m) => m.state))).not.toContain('RAME 1987');
    vi.unstubAllGlobals();
  });

  it('a browser with no clipboard says that it could not be copied', async () => {
    vi.stubGlobal('navigator', Object.assign(Object.create(navigator) as object, { clipboard: undefined }));
    api.openStatement.mockResolvedValue(opened({ locked: true, password: 'X 1' }));
    mount();
    await screen.findByTestId('hand-file');
    click('hand-file-open');
    await screen.findByTestId('hand-file-copy');
    click('hand-file-copy');
    expect(await screen.findByText(/could not be copied/)).toBeTruthy();
    vi.unstubAllGlobals();
  });

  it('a lock that no kept password opens: ⛔ never ask the family; the link ends, and the password with it; a refusal in words', async () => {
    api.openStatement.mockResolvedValueOnce(opened({ locked: true }));
    mount();
    await screen.findByTestId('hand-file');
    click('hand-file-open');
    expect((await screen.findByTestId('hand-file-no-password')).textContent).toBe(
      'This file is locked and we have no password that opens it. Never ask the family for it. Ask for a file without a password, or for Excel or CSV.',
    );
    api.openStatement.mockResolvedValueOnce(opened({ locked: true, password: null, password_unavailable: true }));
    click('hand-file-open');
    await waitFor(() => expect(text('hand-file-no-password')).toBe('We could not get the password just now. Try again in a minute.'));
    await waitFor(() => expect(screen.getByTestId<HTMLButtonElement>('hand-file-open').matches(':disabled')).toBe(false));
    // This PC's clock is an hour fast: the server's end is already "past" here. The link stands for its own five minutes all the same.
    api.openStatement.mockResolvedValueOnce(opened({ locked: true, password: 'X 1', expires_at: new Date(Date.now() - 3_600_000).toISOString() }));
    vi.useFakeTimers({ shouldAdvanceTime: true });
    click('hand-file-open');
    await screen.findByTestId('hand-file-show');
    await act(() => vi.advanceTimersByTimeAsync(299_000));
    expect(screen.getByTestId('hand-file-opened')).toBeTruthy();
    await act(() => vi.advanceTimersByTimeAsync(2_000));
    expect(screen.getByTestId('hand-file-ended').textContent).toBe('This link has ended. Open the file again.');
    expect(screen.queryByTestId('hand-file-opened')).toBeNull();
    expect(document.activeElement).toBe(screen.getByTestId('hand-file-ended'));
    vi.useRealTimers();
    api.openStatement.mockRejectedValueOnce(refusal('reconciliation.list_file_unavailable', 503));
    click('hand-file-open');
    expect((await screen.findByTestId('hand-file-refused')).textContent).toBe('This file could not be opened just now, or is no longer stored. Try again in a minute.');
  });
});

describe('adding a list (AC3, AC4)', () => {
  const body = (call = 0) => (api.sendStatementList.mock.calls[call] as [string, string, SendStatementListRequest])[2];

  it('⭐ three columns and nothing else go out; lines outside the days are left out and counted; then what it came to', async () => {
    api.sendStatementList.mockResolvedValue({ outcome: 'accepted', transcription_id: VERSION, line_count: 2 });
    mount();
    await sendList(`date,amount,payment_number\n30/11/2026,9,1\n02/12/2026,"1,500.50",'0000512345678901\n03/12/2026,500,`);
    expect(text('hand-list-outside')).toBe('1 line outside 1 Dec 2026 to 15 Dec 2026 was left out.');
    expect(text('hand-list-preview')).toBe('2 deposits, ₹2,000.50 in all, from 2 Dec 2026 to 3 Dec 2026.');
    await waitFor(() => expect(api.sendStatementList).toHaveBeenCalled());
    expect(body()).toEqual({
      transcription_id: expect.stringMatching(/^[0-9a-f-]{36}$/), covers: null, no_deposits: false, second_person: false,
      lines: [{ date: '2026-12-02', amount_paise: 150_050, payment_number: '512345678901' }, { date: '2026-12-03', amount_paise: 50_000, payment_number: null }],
    });
  });

  it('⭐ the outcome stays on the page when the reload takes the form away', async () => {
    api.sendStatementList.mockImplementation(async () => {
      api.getStatementDrives.mockResolvedValue(answer({}, [statement({ status: 'waiting', hand_reading: null })]));
      return { outcome: 'accepted', transcription_id: VERSION, line_count: 2 };
    });
    mount();
    await sendList();
    const notice = await screen.findByTestId('statement-file-notice');
    expect(notice.textContent).toBe('The list agrees with the bank’s file. Its 2 deposits will be matched shortly.');
    await screen.findByTestId('statement-file-not-waiting');
    expect(screen.getByTestId('statement-file-notice')).toBe(notice);
    expect(document.activeElement).toBe(notice);
  });

  it('bad lines are named by their row, and nothing is sent', async () => {
    mount();
    await sendList(`02/12/2026,500,4.12E+11\n31/02/2026,500,\n03/12/2026,x,`);
    expect(text('hand-list-problem-lines')).toBe('Row 1: Excel has changed this number. Format the column as text.Row 2: this is not a date. Use day/month/year.Row 3: this is not an amount above zero.');
    expect(screen.getByTestId<HTMLButtonElement>('hand-list-submit').disabled).toBe(true);
    expect(api.sendStatementList).not.toHaveBeenCalled();
  });

  it('a CSV file is read here; an Excel file is asked for as CSV', async () => {
    mount();
    await screen.findByTestId('hand-list');
    const choose = (bytes: BlobPart, name: string) => fireEvent.change(screen.getByTestId('hand-list-file'), { target: { files: [new File([bytes], name)] } });
    choose(new Uint8Array([0x50, 0x4b, 3, 4]), 'l.xlsx');
    expect(await screen.findByText('This is an Excel file. Save it as CSV, and choose that one.')).toBeTruthy();
    choose(new Uint8Array([1, 0, 2, 0]), 'l.csv');
    expect(await screen.findByText('This file could not be opened. Choose a CSV or text file.')).toBeTruthy();
    choose(TWO, 'l.csv');
    await waitFor(() => expect(text('hand-list-preview')).toContain('2 deposits'));
    const wide = new Uint8Array(Buffer.concat([Buffer.from([0xff, 0xfe]), Buffer.from(`${TWO}\n04/12/2026,1,`.replaceAll(',', '\t'), 'utf16le')])); // Excel’s “Unicode text”
    choose(wide, 'l.txt');
    await waitFor(() => expect(text('hand-list-preview')).toContain('3 deposits'));
  });

  it('no deposit in the days: only when the person says so', async () => {
    api.sendStatementList.mockResolvedValue({ outcome: 'accepted', transcription_id: VERSION, line_count: 0 });
    mount();
    await screen.findByTestId('hand-list');
    expect(screen.getByTestId<HTMLButtonElement>('hand-list-submit').disabled).toBe(true);
    click('hand-list-none');
    click('hand-list-submit');
    await waitFor(() => expect(body()).toMatchObject({ lines: [], no_deposits: true }));
    expect((await screen.findByTestId('statement-file-notice')).textContent).toContain('no deposit in these days');
  });

  it('⭐ it does not agree: both sides by row and day, no way round; an edit takes the answer away', async () => {
    api.sendStatementList.mockResolvedValue({ outcome: 'disagrees', missing: [{ date: '2026-12-04', amount_paise: 50_100 }], added: [1] });
    mount();
    await sendList(`date,amount,payment_number\n${TWO}`);
    expect((await screen.findByTestId('hand-list-answer')).textContent).toContain('Nothing was saved. Correct the list and check it again.');
    expect([text('list-missing'), text('list-added')]).toEqual(['4 Dec 2026, ₹501.00', 'Row 3: 3 Dec 2026, ₹500.00']); // the row of THEIR file, headings counted
    expect(screen.queryByTestId('hand-list-second-person')).toBeNull();
    type('hand-list-text', TWO);
    expect(screen.queryByTestId('hand-list-answer')).toBeNull();
  });

  it('⭐ a doubt: by row, or only near a day, ⛔ never that a member entered a number; then on to a second person', async () => {
    api.sendStatementList
      .mockResolvedValueOnce({ outcome: 'doubts', doubts: [{ code: 'number_not_beside', line: 0, date: '2026-12-02' }, { code: 'number_left_out', line: null, date: '2026-12-02' }] })
      .mockResolvedValueOnce({ outcome: 'waiting', transcription_id: VERSION, line_count: 2, waits_for: 'numbers' });
    mount();
    await sendList();
    expect((await screen.findByTestId('list-doubts')).textContent).toBe(
      'Row 1: this payment number is not printed at a deposit of this date and amount.A payment number may be missing or on the wrong line near 2 Dec 2026.',
    );
    expect(text('hand-list-answer')).not.toMatch(/member/i);
    click('hand-list-second-person');
    expect((await screen.findByTestId('statement-file-notice')).textContent).toBe('The list is saved. A second person must accept it. The system is not sure about a payment number.');
    expect([body(0).second_person, body(1).second_person]).toEqual([false, true]);
    expect(body(1).transcription_id).not.toBe(body(0).transcription_id); // other content
  });

  const NOT_FINISHED =
    'The system could not finish checking this list. Nothing was saved, and it does not mean that the list is wrong. Check it again in a few minutes. If this happens again, send it to a second person.';
  const free = () => waitFor(() => expect(screen.getByTestId<HTMLButtonElement>('hand-list-submit').matches(':disabled')).toBe(false));

  it('⭐ 7.27 — the check did not finish: said so; for the second person the PAGE asks for the days, with no request; the button stays, and one request takes both', async () => {
    api.sendStatementList.mockResolvedValueOnce({ outcome: 'not_finished' }).mockResolvedValueOnce({ outcome: 'waiting', transcription_id: VERSION, line_count: 2, waits_for: 'not_finished' });
    mount();
    await sendList();
    expect((await screen.findByTestId('hand-list-answer')).textContent).toBe(`${NOT_FINISHED}Send it to a second person`);
    expect(document.activeElement!.textContent).toBe(NOT_FINISHED);
    expect(screen.queryByTestId('hand-list-from')).toBeNull();
    await free(); // "Check the list" is there again
    click('hand-list-second-person');
    expect(text('hand-list-prompt')).toBe('The system cannot tell which days this file covers. Enter the first and last day that it prints.');
    expect(document.activeElement).toBe(screen.getByTestId('hand-list-prompt'));
    click('hand-list-second-person');
    expect(text('hand-list-prompt')).toBe('Enter both days, the first one first.');
    type('hand-list-from', '2026-12-01');
    expect(screen.queryByTestId('hand-list-prompt')).toBeNull(); // what was asked is being done
    click('hand-list-second-person'); // the last day is still missing
    expect(text('hand-list-prompt')).toBe('Enter both days, the first one first.');
    type('hand-list-to', '2026-12-15');
    expect(text('hand-list-answer')).toContain(NOT_FINISHED);
    expect(api.sendStatementList).toHaveBeenCalledTimes(1);
    click('hand-list-second-person');
    expect((await screen.findByTestId('statement-file-notice')).textContent).toBe(
      'The list is saved. A second person must accept it. The system could not finish checking this list, so a person must compare it with the bank’s file.',
    );
    expect(api.sendStatementList).toHaveBeenCalledTimes(2);
    expect(body(1)).toMatchObject({ covers: { from: '2026-12-01', to: '2026-12-15' }, second_person: true });
  });

  it('⭐ 7.27 — a second-person send that fails keeps the answer and its button: one more press sends it, with no new check first', async () => {
    api.sendStatementList
      .mockResolvedValueOnce({ outcome: 'not_finished' })
      .mockRejectedValueOnce(refusal('reconciliation.list_reader_busy', 503))
      .mockResolvedValueOnce({ outcome: 'waiting', transcription_id: VERSION, line_count: 2, waits_for: 'not_finished' });
    mount();
    await sendList();
    await screen.findByTestId('hand-list-second-person');
    await free();
    click('hand-list-enters-days');
    type('hand-list-from', '2026-12-01');
    type('hand-list-to', '2026-12-15');
    click('hand-list-second-person');
    await screen.findByTestId('statement-file-notice');
    await free();
    expect(text('hand-list-answer')).toContain(NOT_FINISHED);
    click('hand-list-second-person');
    await waitFor(() => expect(screen.queryByTestId('hand-list-answer')).toBeNull()); // saved: the answer goes
    expect(api.sendStatementList).toHaveBeenCalledTimes(3);
    expect(body(2)).toEqual(body(1));
  });

  it('7.27 — "Check the list" again sends the same list under the same id; another list takes the answer and its button away', async () => {
    api.sendStatementList.mockResolvedValue({ outcome: 'not_finished' });
    mount();
    await sendList();
    await screen.findByTestId('hand-list-answer');
    await free();
    click('hand-list-enters-days');
    expect(screen.getByTestId('hand-list-second-person')).toBeTruthy(); // the days are not the list
    click('hand-list-submit'); // with the days still empty nothing goes out, and nothing goes away
    expect([text('hand-list-prompt'), screen.queryByTestId('hand-list-second-person') === null]).toEqual(['Enter both days, the first one first.', false]);
    click('hand-list-enters-days');
    click('hand-list-submit');
    await waitFor(() => expect(api.sendStatementList).toHaveBeenCalledTimes(2));
    expect(body(1)).toEqual(body(0));
    await screen.findByTestId('hand-list-second-person');
    await free();
    type('hand-list-text', `${TWO}\n03/12/2026,500,`);
    expect([screen.queryByTestId('hand-list-answer'), screen.queryByTestId('hand-list-second-person')]).toEqual([null, null]);
  });

  it('⛔ 7.27 — after every other answer a change of the days takes it away, as before; and a doubt needs no days', async () => {
    api.sendStatementList.mockResolvedValue({ outcome: 'doubts', doubts: [{ code: 'number_twice', line: 0, date: '2026-12-02' }] });
    mount();
    await sendList();
    await screen.findByTestId('hand-list-second-person');
    await free();
    click('hand-list-enters-days');
    expect(screen.queryByTestId('hand-list-answer')).toBeNull();
    click('hand-list-enters-days');
    click('hand-list-submit');
    await screen.findByTestId('hand-list-second-person');
    click('hand-list-second-person');
    await waitFor(() => expect(api.sendStatementList).toHaveBeenCalledTimes(3));
    expect(body(2)).toMatchObject({ covers: null, second_person: true });
  });

  it('⭐ the numbers may stand on the wrong payments (7.28): said first, without a row, however many other findings there are', async () => {
    const twice = Array.from({ length: 205 }, () => ({ code: 'number_twice' as const, line: 0, date: '2026-12-02' }));
    api.sendStatementList
      .mockResolvedValueOnce({ outcome: 'doubts', doubts: [...twice.slice(0, 2), { code: 'number_left_out', line: null, date: '2026-12-02' }, { code: 'number_other_side', line: null, date: '2026-12-02' }] })
      .mockResolvedValueOnce({ outcome: 'doubts', doubts: [...twice, { code: 'number_other_side', line: null, date: '2026-12-02' }] });
    mount();
    await sendList();
    const items = (): string[] => within(screen.getByTestId('list-doubts')).getAllByRole('listitem').map((li) => li.textContent!);
    await screen.findByTestId('list-doubts');
    expect(items()).toEqual([
      OTHER_SIDE, 'Row 1: this payment number is on more than one line.', 'Row 1: this payment number is on more than one line.', 'A payment number may be missing or on the wrong line near 2 Dec 2026.',
    ]);
    await sendList(`${TWO}\n`);
    await waitFor(() => expect(items()).toHaveLength(201));
    expect(items()[0]).toBe(OTHER_SIDE);
    expect(screen.getByTestId('hand-list-second-person')).toBeTruthy();
  });

  it('W14 (Story 7.18) — a file that PRINTS its days: ⛔ not "the last line is dated"', async () => {
    api.sendStatementList.mockResolvedValue({ outcome: 'stops_early', last_line: '2026-12-13', last_day: '2026-12-15', printed: true });
    mount();
    await sendList();
    expect((await screen.findByTestId('hand-list-answer')).textContent).toBe(
      'This file covers the days to 13 Dec 2026, before the last day to pay (15 Dec 2026). If the statement prints a later last day, enter it. If not, send the list again.',
    );
  });

  it('⭐ -694 — asked about a file that stops before the last day: the same list sent again says "as it is"; a changed one does not', async () => {
    api.sendStatementList.mockResolvedValue({ outcome: 'stops_early', last_line: '2026-12-13', last_day: '2026-12-15', printed: false });
    mount();
    await sendList();
    expect((await screen.findByTestId('hand-list-answer')).textContent).toBe(
      'The last line of this file is dated 13 Dec 2026, before the last day to pay (15 Dec 2026). If the statement prints a later last day, enter it. If not, send the list again.',
    );
    click('hand-list-submit');
    await waitFor(() => expect(api.sendStatementList).toHaveBeenCalledTimes(2));
    expect([body(0).confirmed_stops_early, body(1).confirmed_stops_early]).toEqual([undefined, true]);
    await waitFor(() => expect(screen.getByTestId<HTMLButtonElement>('hand-list-submit').matches(':disabled')).toBe(false));
    type('hand-list-text', `${TWO}\n03/12/2026,500,`);
    click('hand-list-submit');
    await waitFor(() => expect(api.sendStatementList).toHaveBeenCalledTimes(3));
    expect(body(2).confirmed_stops_early).toBeUndefined();
  });

  it('⭐ a refusal stays on the page when the reload takes the form away', async () => {
    api.sendStatementList.mockImplementation(async () => {
      api.getStatementDrives.mockResolvedValue(answer({}, [statement({ hand_reading: hand({ state: 'to_check', sent: sent({ by: 'Other' }) }) })]));
      throw refusal('reconciliation.list_another_waits');
    });
    mount();
    await sendList();
    await screen.findByTestId('hand-check');
    expect(screen.queryByTestId('hand-list')).toBeNull();
    expect(text('statement-file-notice')).toMatch(/[a-z] [a-z]/);
    expect(document.activeElement).toBe(screen.getByTestId('statement-file-notice'));
  });

  it('⭐ how many lines have a payment number is said, so a column that was not found shows', async () => {
    mount();
    await screen.findByTestId('hand-list');
    type('hand-list-text', TWO);
    expect(text('hand-list-numbers')).toBe('1 of them has a payment number.');
    type('hand-list-text', '02/12/2026,500,\n03/12/2026,500,'); // a program that left every third value empty
    expect(text('hand-list-numbers')).toBe('0 of them have a payment number.');
  });

  it('what each new row problem says', async () => {
    mount();
    await screen.findByTestId('hand-list');
    for (const [content, said] of [
      ['02/12/2026,1,500', 'Row 1: the third value is not a payment number. An amount that has commas must be in quotation marks.'],
      ['02/12/2026,500,"open', 'Row 1: a quotation mark is not closed on this line.'],
      ['02/12/2026\t500\t\t512345678901', 'Row 1: there are more than three values. A line is date, amount, payment number. An amount that has commas must be in quotation marks.'],
      ['Date,Amount,UTR\n02/12/2026,500,512345678901', 'Row 1: the headings must be date, amount, payment_number, in that order. Or leave the heading row out.'],
    ] as const) {
      type('hand-list-text', content);
      expect(text('hand-list-problem-lines')).toBe(said);
    }
  });

  it('⛔ "no deposit" is said of one content: new text or a refused file takes the tick, and the list, away', async () => {
    mount();
    await screen.findByTestId('hand-list');
    click('hand-list-none');
    type('hand-list-text', '02/11/2026,500,'); // another month: every line is left out
    expect(screen.getByTestId<HTMLInputElement>('hand-list-none').checked).toBe(false);
    click('hand-list-submit'); // nothing to send, and not said to have none
    expect(screen.getByTestId('hand-list-prompt')).toBeTruthy();
    type('hand-list-text', TWO);
    fireEvent.change(screen.getByTestId('hand-list-file'), { target: { files: [new File([new Uint8Array([0x50, 0x4b, 3, 4])], 'l.xlsx')] } });
    await screen.findByText('This is an Excel file. Save it as CSV, and choose that one.');
    expect(screen.getByTestId<HTMLTextAreaElement>('hand-list-text').value).toBe('');
    expect(api.sendStatementList).not.toHaveBeenCalled();
  });

  it('a list too long for one send says so; the same prompt asked twice is focused twice', async () => {
    mount();
    await screen.findByTestId('hand-list');
    type('hand-list-text', Array.from({ length: 5_001 }, () => '02/12/2026,1,').join('\n'));
    expect(screen.getByText('A list can hold 5,000 deposits. This one has 5001. Ask the family for an Excel or CSV file from the bank.')).toBeTruthy();
    type('hand-list-text', TWO);
    click('hand-list-enters-days');
    click('hand-list-submit');
    const prompt = screen.getByTestId('hand-list-prompt');
    prompt.blur();
    click('hand-list-submit');
    expect(document.activeElement).toBe(screen.getByTestId('hand-list-prompt'));
  }, 30_000);

  it('the days are asked for when the file proves none, and the list stays as it was', async () => {
    api.sendStatementList.mockRejectedValueOnce(refusal('reconciliation.list_days_required', 422)).mockResolvedValueOnce({ outcome: 'waiting', transcription_id: VERSION, line_count: 2, waits_for: 'not_proved' });
    mount();
    await sendList();
    expect((await screen.findByTestId('hand-list-prompt')).textContent).toBe('The system cannot tell which days this file covers. Enter the first and last day that it prints.');
    expect(screen.getByTestId<HTMLTextAreaElement>('hand-list-text').value).toBe(TWO);
    click('hand-list-submit');
    expect(text('hand-list-prompt')).toBe('Enter both days, the first one first.');
    type('hand-list-from', '2026-11-15');
    type('hand-list-to', '2026-12-15');
    click('hand-list-submit');
    await waitFor(() => expect(body(1)).toMatchObject({ covers: { from: '2026-11-15', to: '2026-12-15' } }));
  });

  it('⭐ a lost answer: the same list goes out under the SAME id; a step-up sends the same one too', async () => {
    api.sendStatementList.mockRejectedValueOnce(stepUp()).mockRejectedValueOnce(new TypeError('network')).mockResolvedValueOnce({ outcome: 'accepted', transcription_id: VERSION, line_count: 2 });
    mount();
    await sendList();
    await passStepUp();
    expect(api.requestStepUp).toHaveBeenCalledWith('statement_hand_reading');
    await waitFor(() => expect(text('statement-file-notice')).toContain('the same list is not saved twice'));
    await waitFor(() => expect(screen.getByTestId<HTMLButtonElement>('hand-list-submit').matches(':disabled')).toBe(false));
    click('hand-list-submit');
    await screen.findByTestId('statement-file-notice');
    expect(new Set([0, 1, 2].map((i) => body(i).transcription_id)).size).toBe(1);
  });

  it('⛔ no raw code and no server text on the screen, whatever is refused', async () => {
    mount();
    await screen.findByTestId('hand-list');
    type('hand-list-text', TWO);
    for (const code of ['list_file_not_waiting', 'list_another_waits', 'list_reader_busy', 'list_check_unavailable', 'list_number_unusable', 'list_id_used', 'statement_busy']) {
      api.sendStatementList.mockRejectedValueOnce(refusal(`reconciliation.${code}`));
      click('hand-list-submit');
      await waitFor(() => expect(screen.getByTestId('statement-file-notice').textContent).toMatch(/[a-z] [a-z]/));
      expect([code, /RAW|list_|reconciliation\./.test(document.body.textContent!)]).toEqual([code, false]);
      await waitFor(() => expect(screen.getByTestId<HTMLButtonElement>('hand-list-submit').matches(':disabled')).toBe(false));
    }
  });
});

describe('the second person (AC5)', () => {
  const toCheck = (over: Partial<TranscriptionResponse> = {}) => {
    api.getStatementDrives.mockResolvedValue(answer({}, [statement({ hand_reading: hand({ state: 'to_check', sent: sent() }) })]));
    api.getStatementList.mockResolvedValue(list(over));
    mount();
    return screen.findByTestId('hand-check');
  };

  it('⭐ what is in doubt stands first, the rest is folded away; what members entered is said', async () => {
    await toCheck({ left_out_near: ['2026-12-03'] });
    expect(text('check-near')).toBe('A payment number may be missing or on the wrong line near: 3 Dec 2026.');
    expect(within(screen.getByTestId('check-marked')).getAllByRole('row')).toHaveLength(2);
    expect(text('check-marked')).toContain('the bank’s file prints a payment number for this deposit, and the list has none.');
    expect(screen.queryByTestId('check-lines')).toBeNull();
    click('check-all');
    expect(text('check-lines')).toContain('A member entered this number.');
  });

  it('⭐ the numbers may stand on the wrong payments (7.28): the sentence first, the whole list open, and no button that does nothing', async () => {
    await toCheck({ numbers_other_side: true, lines: LINES.map((l) => ({ ...l, doubts: [], matches_a_member: false, amount_differs: false })) });
    expect(text('check-other-side')).toBe(OTHER_SIDE);
    expect(within(screen.getByTestId('check-lines')).getAllByRole('row')).toHaveLength(3);
    expect(text('check-lines')).not.toContain('Many payment numbers'); // ⛔ never beside a line
    expect([screen.queryByTestId('check-all'), screen.queryByTestId('check-marked')]).toEqual([null, null]);
    expect(screen.getByTestId('check-accept')).toBeTruthy();
  });

  it('with other doubts too (7.28): the sentence, the days, the marked lines, then the whole list', async () => {
    await toCheck({ numbers_other_side: true, left_out_near: ['2026-12-03'] });
    const order = ['check-other-side', 'check-near', 'check-marked', 'check-lines'].map((id) => screen.getByTestId(id));
    for (const [i, el] of order.slice(1).entries()) expect(order[i]!.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(screen.queryByTestId('check-all')).toBeNull();
  });

  it('no such doubt (7.28): the list folded and the button there; ⛔ whoever may not check never reads the sentence', async () => {
    await toCheck({ numbers_other_side: false });
    expect(screen.queryByTestId('check-other-side')).toBeNull();
    expect(screen.queryByTestId('check-lines')).toBeNull();
    click('check-all');
    expect(screen.getByTestId('check-lines')).toBeTruthy();
    cleanup();
    await toCheck({ may_check: false, lines: LINES, left_out_near: undefined, numbers_other_side: undefined });
    expect(screen.queryByTestId('check-other-side')).toBeNull();
  });

  it('an amount that is not the drive’s is marked as well', async () => {
    await toCheck({ lines: [{ ...LINES[0]!, amount_paise: 1, doubts: [], matches_a_member: true, amount_differs: true }], waits_for: 'days', covers_entered: true });
    expect(text('check-marked')).toContain('The amount is not this drive’s amount.');
    expect(text('check-covers')).toBe('It says that the statement covers 1 Dec 2026 to 15 Dec 2026. Staff entered these days. Check them in the bank’s file.');
  });

  it('⛔ whoever sent a list sees its lines, no note about members, and nothing to press', async () => {
    await toCheck({ may_check: false, lines: LINES, left_out_near: undefined });
    expect(text('check-not-you')).toContain('A different person must check this list');
    expect(within(screen.getByTestId('check-lines')).getAllByRole('row')).toHaveLength(3);
    expect(text('hand-check')).not.toMatch(/member entered/);
    expect(screen.queryByTestId('check-accept')).toBeNull();
    expect(screen.queryByTestId('check-send-back-open')).toBeNull();
  });

  it('⭐ a file that proves nothing: the count first; wrong, it says only that; right, every line and "Accept"', async () => {
    await toCheck({ waits_for: 'not_proved', covers_entered: true, count: 'needed', lines: null });
    expect(text('hand-check')).toContain('How many deposits does the bank’s file show from 1 Dec 2026 to 15 Dec 2026? Count money paid in, not withdrawals.');
    expect(screen.queryByTestId('check-accept')).toBeNull();
    type('check-count', 'two');
    click('check-count-show');
    expect(text('check-count-prompt')).toBe('Enter a whole number.');
    api.getStatementList.mockResolvedValue(list({ waits_for: 'not_proved', count: 'differs', lines: null }));
    type('check-count', '3');
    click('check-count-show');
    await waitFor(() => expect(text('check-count-prompt')).toBe('Your count is not the number of deposits in the list. Count again, or send the list back.'));
    api.getStatementList.mockResolvedValue(list({ waits_for: 'not_proved', count: 'agrees' }));
    type('check-count', '2');
    click('check-count-show');
    await screen.findByTestId('check-lines');
    expect(document.activeElement).toBe(screen.getByTestId('check-compare'));
    expect(api.getStatementList.mock.calls.map((c) => c[2] as number | null)).toEqual([null, 3, 2]);
    api.acceptStatementList.mockRejectedValueOnce(stepUp()).mockResolvedValueOnce({});
    click('check-accept');
    await passStepUp();
    expect((await screen.findByTestId('statement-file-notice')).textContent).toBe('The list was accepted. Its deposits will be matched shortly.');
    expect(api.acceptStatementList.mock.calls[1]).toEqual([PARIWAR, ID, VERSION, { deposits_counted: 2 }]);
    expect(api.requestStepUp).toHaveBeenCalledWith('statement_hand_check');
  });

  it('⭐ 7.27 — a check that did not finish: the reason, the count first, then the whole list open with "compare every line"', async () => {
    api.getStatementDrives.mockResolvedValue(answer({}, [statement({ hand_reading: hand({ state: 'to_check', sent: sent({ line_count: null, waits_for: 'not_finished' }) }) })]));
    api.getStatementList.mockResolvedValue(list({ waits_for: 'not_finished', covers_entered: true, count: 'needed', lines: null }));
    mount();
    await screen.findByTestId('hand-check');
    expect(document.body.textContent).toContain('The system could not finish checking this list, so a person must compare it with the bank’s file.');
    expect([screen.queryByTestId('check-accept'), screen.queryByTestId('check-lines')]).toEqual([null, null]);
    api.getStatementList.mockResolvedValue(list({ waits_for: 'not_finished', covers_entered: true, count: 'agrees', lines: LINES.map((l) => ({ ...l, doubts: [], matches_a_member: false, amount_differs: false })) }));
    type('check-count', '2');
    click('check-count-show');
    expect(within(await screen.findByTestId('check-lines')).getAllByRole('row')).toHaveLength(3);
    expect(text('check-compare')).toBe('Compare every line with the bank’s file.');
    expect(document.activeElement).toBe(screen.getByTestId('check-compare'));
    expect(screen.queryByTestId('check-all')).toBeNull();
  });

  it('sent back with a fixed reason; a lost answer that WAS written is shown as done', async () => {
    await toCheck();
    click('check-send-back-open');
    expect(document.activeElement).toBe(screen.getByTestId('send-back-line_missing'));
    click('check-send-back');
    expect(screen.getByText('Choose what is wrong.')).toBeTruthy();
    click('send-back-line_not_in_file');
    api.sendBackStatementList.mockRejectedValueOnce(refusal('reconciliation.list_already_sent_back'));
    click('check-send-back');
    expect((await screen.findByTestId('statement-file-notice')).textContent).toBe('The list was sent back.');
    expect(api.sendBackStatementList).toHaveBeenCalledWith(PARIWAR, ID, VERSION, 'line_not_in_file');
    api.acceptStatementList.mockRejectedValueOnce(refusal('reconciliation.list_is_sender'));
    await waitFor(() => expect(screen.getByTestId<HTMLButtonElement>('check-accept').matches(':disabled')).toBe(false));
    click('check-accept');
    await waitFor(() => expect(text('statement-file-notice')).toBe('You sent a list for this file, so a different person must check it.'));
  });

  it('⭐ a list that says the file has no deposit says so to the second person', async () => {
    await toCheck({ waits_for: 'days', covers_entered: true, lines: [] });
    expect(text('check-no-deposits')).toBe('The sender says the bank’s file shows no deposit in these days.');
    expect(screen.queryByTestId('check-all')).toBeNull();
  });

  it('⛔ a count of nothing: no "compare every line", and the focus goes to what the sender said', async () => {
    await toCheck({ waits_for: 'not_proved', covers_entered: true, count: 'needed', lines: null });
    api.getStatementList.mockResolvedValue(list({ waits_for: 'not_proved', count: 'agrees', lines: [] }));
    type('check-count', '0');
    click('check-count-show');
    await screen.findByTestId('check-no-deposits');
    expect(screen.queryByTestId('check-compare')).toBeNull();
    expect(document.activeElement).toBe(screen.getByTestId('check-no-deposits'));
  });

  it('a count that could not be asked keeps the box and the way back; the same number is asked again, and a new wrong one is told again', async () => {
    await toCheck({ waits_for: 'not_proved', covers_entered: true, count: 'needed', lines: null });
    api.getStatementList.mockRejectedValueOnce(refusal('reconciliation.list_reader_busy', 503));
    type('check-count', '2');
    click('check-count-show');
    expect((await screen.findByTestId('check-error')).textContent).toBe('The list could not be loaded.');
    expect(screen.getByTestId<HTMLInputElement>('check-count').value).toBe('2');
    expect(screen.getByTestId('check-send-back-open')).toBeTruthy();
    api.getStatementList.mockResolvedValue(list({ waits_for: 'not_proved', count: 'differs', lines: null }));
    click('check-count-show');
    await screen.findByTestId('check-count-prompt');
    expect(screen.queryByTestId('check-error')).toBeNull();
    type('check-count', '4'); // what was said was of the old number
    expect(screen.queryByTestId('check-count-prompt')).toBeNull();
    click('check-count-show');
    await screen.findByTestId('check-count-prompt');
  });

  it('⛔ a count that could not be asked says nothing about the number; each press is read out again', async () => {
    await toCheck({ waits_for: 'not_proved', covers_entered: true, count: 'needed', lines: null });
    api.getStatementList.mockResolvedValue(list({ waits_for: 'not_proved', count: 'differs', lines: null }));
    type('check-count', '4');
    click('check-count-show');
    const first = await screen.findByTestId('check-count-prompt');
    click('check-count-show');
    expect(screen.getByTestId('check-count-prompt')).not.toBe(first); // the same words, drawn anew
    api.getStatementList.mockRejectedValue(refusal('reconciliation.list_reader_busy', 503));
    type('check-count', '2');
    click('check-count-show');
    await screen.findByTestId('check-error');
    expect(screen.queryByTestId('check-count-prompt')).toBeNull();
    click('check-send-back-open');
    click('check-send-back');
    const asked = screen.getByTestId('send-back-prompt');
    click('check-send-back');
    expect(screen.getByTestId('send-back-prompt')).not.toBe(asked);
  });

  it('⛔ a list that no longer waits is taken off the page, though the page still holds what it had', async () => {
    await toCheck();
    // The SAME request asked again (the window is focused again): its last answer is still in the cache beside the refusal.
    api.getStatementList.mockRejectedValue(refusal('reconciliation.list_file_not_waiting'));
    await act(() => client.refetchQueries());
    await screen.findByTestId('check-error');
    expect(screen.queryByTestId('hand-check')).toBeNull();
  });

  it('⛔ the sender is not told what "the sender says"', async () => {
    await toCheck({ may_check: false, lines: [], left_out_near: undefined });
    expect(screen.queryByTestId('check-no-deposits')).toBeNull();
  });

  it('closing "Send it back" gives the focus back; "already accepted" is shown as done', async () => {
    await toCheck();
    click('check-send-back-open');
    fireEvent.click(within(screen.getByTestId('hand-check')).getByText('Close'));
    expect(document.activeElement).toBe(screen.getByTestId('check-send-back-open'));
    api.acceptStatementList.mockRejectedValueOnce(refusal('reconciliation.list_already_accepted'));
    click('check-accept');
    expect((await screen.findByTestId('statement-file-notice')).textContent).toBe('The list was accepted. Its deposits will be matched shortly.');
  });

  it('`always`: every check passed, and it says so', async () => {
    await toCheck({ waits_for: 'always', lines: [{ ...LINES[0]!, doubts: [], matches_a_member: false, amount_differs: false }] });
    expect(text('hand-check')).toContain('The system checked every line against the bank’s file and found no problem.');
    expect(screen.queryByTestId('check-marked')).toBeNull();
  });
});

describe('closing without a list (AC9)', () => {
  it('⭐ the reason, what it means for whoever decides a payment, and the other statement when it was read there', async () => {
    api.getStatementDrives.mockResolvedValue(
      answer({}, [statement(), statement({ statement_event_id: OTHER, status: 'read', rows_read: 4, hand_reading: null, bank_code: 'HDFC Bank' }), statement({ statement_event_id: '9', status: 'read', rows_read: 0, hand_reading: null })]),
    );
    mount();
    await screen.findByTestId('close-request-open');
    click('close-request-open');
    expect(document.activeElement).toBe(screen.getByTestId('close-request-read_in_another_statement'));
    click('close-request-submit');
    expect(screen.getByText('Choose a reason.')).toBeTruthy();
    click('close-request-cannot_be_read');
    expect(text('close-request-consequence')).toBe('This cannot be undone. Whoever decides about a member’s payment will still be warned about this file.');
    click('close-request-read_in_another_statement');
    expect(text('close-request-consequence')).toBe('This cannot be undone. Whoever decides about a member’s payment will not be warned about this file any more.');
    click('close-request-submit');
    expect(screen.getByText('Choose which statement it was.')).toBeTruthy();
    expect(within(screen.getByTestId('close-request-other')).getAllByRole('option')).toHaveLength(2); // ⛔ itself, ⛔ one without deposits
    type('close-request-other', OTHER);
    api.closeStatementRequest.mockRejectedValueOnce(stepUp()).mockResolvedValueOnce({});
    click('close-request-submit');
    await passStepUp();
    expect((await screen.findByTestId('statement-file-notice')).textContent).toBe('It was closed without a list.');
    expect(api.closeStatementRequest).toHaveBeenLastCalledWith(PARIWAR, ID, { reason_code: 'read_in_another_statement', read_statement_event_id: OTHER });
    expect(api.requestStepUp).toHaveBeenCalledWith('statement_request_close');
  });

  it('"already closed" is shown as done', async () => {
    mount();
    await screen.findByTestId('close-request-open');
    click('close-request-open');
    click('close-request-not_a_statement');
    api.closeStatementRequest.mockRejectedValueOnce(refusal('reconciliation.list_already_closed'));
    click('close-request-submit');
    expect((await screen.findByTestId('statement-file-notice')).textContent).toBe('It was closed without a list.');
  });

  it('nothing else was read: that reason cannot be used; closing the form gives the focus back', async () => {
    mount();
    await screen.findByTestId('close-request-open');
    click('close-request-open');
    click('close-request-read_in_another_statement');
    expect(screen.getByText('No other statement of this drive has been read.')).toBeTruthy();
    expect(screen.getByTestId<HTMLButtonElement>('close-request-submit').disabled).toBe(true);
    fireEvent.click(within(screen.getByTestId('close-request')).getByText('Close'));
    expect(document.activeElement).toBe(screen.getByTestId('close-request-open'));
  });
});

it('while one part is busy the others are locked, and a reload does not take the part away', async () => {
  let finish: (v: unknown) => void = () => undefined;
  api.sendStatementList.mockReturnValue(new Promise((resolve) => (finish = resolve)));
  mount();
  await sendList();
  await waitFor(() => expect(screen.getByTestId<HTMLButtonElement>('hand-file-open').disabled).toBe(true));
  expect(screen.getByTestId<HTMLButtonElement>('close-request-open').disabled).toBe(true);
  api.getStatementDrives.mockResolvedValue(answer({}, []));
  await act(() => client.invalidateQueries({ queryKey: ['statement-drives', PARIWAR] }));
  expect(screen.getByTestId('hand-list')).toBeTruthy();
  finish({ outcome: 'accepted', transcription_id: VERSION, line_count: 2 });
  expect((await screen.findByTestId('statement-file-notice')).textContent).toContain('agrees with the bank’s file');
  await screen.findByTestId('statement-file-not-waiting');
});

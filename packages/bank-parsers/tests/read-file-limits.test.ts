// A limit reached while a LOCKED file was being opened, or after — Story 7.19 (AC8, DL4: nothing is stored until the file opens; code review of
// 2026-12-27). The thread is replaced: which of the two it was is what `readStatementFile` must keep apart.
import { afterEach, describe, expect, it, vi } from 'vitest';

import { StatementReaderBusyError, checkListAgainstFile, readStatementFile, statementPasswordFor } from '../src/index.js';
import { OPEN_FILE_LIMITS, openFile, type OpenedFile } from '../src/open-file.js';
import { CSV_HEADINGS, csvFile, csvRows, excelRows, lockExcel, pdf, workbook } from './support/files.js';

vi.mock('../src/open-file.js', async (load) => ({ ...(await load<typeof import('../src/open-file.js')>()), openFile: vi.fn() }));
const thread = vi.mocked(openFile);
afterEach(() => void thread.mockReset());

const context = { bankName: 'Example Bank', addedOn: '2026-12-31', window: {} };
const book = workbook({ S: [CSV_HEADINGS, ...excelRows()] });
const locked = lockExcel(book, 'x');
const read = (bytes: Uint8Array, answers: readonly OpenedFile[], passwords: readonly string[] = ['wrong', 'right']) => {
  for (const answer of answers) thread.mockResolvedValueOnce(answer);
  return readStatementFile({ bytes, context, passwords: async () => passwords });
};

describe('a limit, and a locked file', () => {
  it('⛔ stopped before a password opened it: not a file for a person, and no password is called wrong', async () => {
    expect(await read(locked, [{ outcome: 'locked' }, { outcome: 'limits' }])).toEqual({ outcome: 'not_opened' });
  });

  it('⛔ Story 7.17: a list is not judged, and no password is said to be missing, when the file was not opened in time', async () => {
    for (const answer of [{ outcome: 'locked' }, { outcome: 'limits' }] as const) thread.mockResolvedValueOnce(answer);
    await expect(checkListAgainstFile({ bytes: locked, context, passwords: async () => ['right'], lines: [], entered: [] })).rejects.toBeInstanceOf(StatementReaderBusyError);
    for (const answer of [{ outcome: 'locked' }, { outcome: 'limits' }] as const) thread.mockResolvedValueOnce(answer);
    await expect(statementPasswordFor(locked, async () => ['right'])).rejects.toBeInstanceOf(StatementReaderBusyError);
  });

  it('stopped after one did: a file for a person, with the password that fits', async () => {
    expect(await read(locked, [{ outcome: 'locked' }, { outcome: 'limits', opened: { passwordIndex: 1 } }])).toEqual({ outcome: 'not_proved', reason: 'limits', password: 'right' });
  });

  it('stopped before the thread could even say that it is locked: its bytes say so', async () => {
    const lockedPdf = pdf([[{ x: 1, y: 1, text: 'a' }]], { lock: { user: 'x', owner: 'y' } });
    for (const bytes of [locked, lockedPdf]) expect(await read(bytes, [{ outcome: 'limits' }])).toEqual({ outcome: 'not_opened' });
    for (const bytes of [book, pdf([[{ x: 1, y: 1, text: 'a' }]])]) {
      expect(await read(bytes, [{ outcome: 'limits' }])).toEqual({ outcome: 'not_proved', reason: 'limits', password: null });
    }
  });

  it('⛔ a fault of ours on a file is the file’s answer, not an error: thrown, it would be tried for ever', async () => {
    const hostile = { get date(): string { throw new TypeError('the cell said 500.00'); } };
    expect(await read(csvFile([]), [{ outcome: 'opened', tables: [{ name: ',', rows: [CSV_HEADINGS, [hostile, 'x', '', '', '1.00', '1.00']] }] }])).toEqual({
      outcome: 'not_proved', reason: 'limits', password: null, fault: 'TypeError', // its class, ⛔ its words
    });
  });

  it('our own work on what came back ends in time too', async () => {
    const rows = Array.from({ length: 60_000 }, (_, i) => ['01/12/2026', `UPI/CR/${512_345_600_000 + i}/RAM`, '', '', '1.00', `${i + 1}.00`]);
    let now = Date.now();
    const clock = vi.spyOn(Date, 'now').mockImplementation(() => (now += 100)); // a tenth of a second at every look
    try {
      expect(await read(csvFile([]), [{ outcome: 'opened', tables: [{ name: ',', rows: [CSV_HEADINGS, ...rows] }] }])).toEqual({ outcome: 'not_proved', reason: 'limits', password: null });
    } finally {
      clock.mockRestore();
    }
  });

  it('⭐ Story 7.27: our own work has its whole time, however long the opening took', async () => {
    let late = 0;
    const real = Date.now.bind(Date);
    const clock = vi.spyOn(Date, 'now').mockImplementation(() => real() + late);
    try {
      thread.mockImplementationOnce(async () => {
        late += OPEN_FILE_LIMITS.totalMs + 1; // it ended at its last moment
        return { outcome: 'opened', tables: [{ name: ',', rows: [CSV_HEADINGS, ...csvRows()] }] };
      });
      expect(await read(csvFile([]), [])).toMatchObject({ outcome: 'read' });
    } finally {
      clock.mockRestore();
    }
  });
});

describe('⭐ Story 7.27: the check of a list says when only the TIME ran out, and never else', () => {
  const check = (bytes: Uint8Array, answer: OpenedFile) => {
    thread.mockResolvedValueOnce(answer);
    return checkListAgainstFile({ bytes, context, lines: [], entered: [] });
  };
  const rows = [CSV_HEADINGS, ...Array.from({ length: 60_000 }, (_, i) => ['01/12/2026', `UPI/CR/${512_345_600_000 + i}/RAM`, '', '', '1.00', `${i + 1}.00`])];
  const limits = { outcome: 'not_proved', reason: 'limits', password: null };

  it('the thread’s time, and our own', async () => {
    expect(await check(book, { outcome: 'limits', outOfTime: true })).toEqual({ ...limits, outOfTime: true });
    let now = Date.now();
    const clock = vi.spyOn(Date, 'now').mockImplementation(() => (now += 100));
    try {
      expect(await check(csvFile([]), { outcome: 'opened', tables: [{ name: ',', rows }] })).toEqual({ ...limits, outOfTime: true });
    } finally {
      clock.mockRestore();
    }
  });

  it('⛔ not a file that is damaged or too large, and not a fault of ours: neither ever finishes', async () => {
    const got = await check(book, { outcome: 'limits', opened: { passwordIndex: null } });
    expect(got).toEqual(limits);
    expect(got).not.toHaveProperty('outOfTime');
    const hostile = { get date(): string { throw new TypeError('the cell said 500.00'); } };
    const fault = await check(csvFile([]), { outcome: 'opened', tables: [{ name: ',', rows: [CSV_HEADINGS, [hostile, 'x', '', '', '1.00', '1.00']] }] });
    expect(fault).toEqual({ ...limits, fault: 'TypeError' });
    expect(fault).not.toHaveProperty('outOfTime');
  });

  it('⛔ the reading of a family’s file does not say it: its answers stay as they were', async () => {
    const got = await read(book, [{ outcome: 'limits', outOfTime: true }]);
    expect(got).toEqual({ outcome: 'not_proved', reason: 'limits', password: null });
    expect(got).not.toHaveProperty('outOfTime');
  });
});

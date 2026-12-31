// The limited thread — Story 7.19 (AC10; F13, F18). What a hostile file may cost: ten seconds, 256 MB, and nothing of the server.
import { execFileSync } from 'node:child_process';
import { Worker } from 'node:worker_threads';
import { constants, deflateSync } from 'node:zlib';

import { describe, expect, it } from 'vitest';

import { OPEN_FILE_LIMITS, StatementReaderBusyError, openFile } from '../src/open-file.js';
import { csvFile, csvRows, pdf, workbook } from './support/files.js';

const text = { kind: 'text', text: 'a,b\n1,2', passwords: [] } as const;
const code = (js: string): URL => new URL(`data:text/javascript,${encodeURIComponent(js)}`);
const wait = 'await new Promise((r) => setTimeout(r, 300));';
const answer = "import { parentPort } from 'node:worker_threads';";

describe('the limited thread', () => {
  it('a thread that never ends is ended', async () => {
    const from = Date.now();
    expect(await openFile(text, { file: code('while (true) {}'), timeMs: 400 })).toEqual({ outcome: 'limits', outOfTime: true });
    expect(Date.now() - from).toBeLessThan(5_000);
  });

  it('a crash, and an end without an answer', async () => {
    expect(await openFile(text, { file: code("throw new Error('the cell said 500.00')") })).toEqual({ outcome: 'limits' });
    expect(await openFile(text, { file: code('process.exit(0)') })).toEqual({ outcome: 'limits' });
  });

  it('an end after the lock was open says so, and by which password; an end before it does not', async () => {
    const open = `${answer} parentPort.postMessage({ open: { passwordIndex: 1 } });`;
    const opened = { outcome: 'limits', opened: { passwordIndex: 1 } };
    expect(await openFile(text, { file: code(`${open} while (true) {}`), timeMs: OPEN_FILE_LIMITS.timeMs })).toEqual({ ...opened, outOfTime: true }); // the full time: a thread may start slowly on a full machine
    expect(await openFile(text, { file: code(`${open} throw new Error('x')`) })).toEqual(opened);
    expect(await openFile(text, { file: code(`${open} parentPort.postMessage({ outcome: 'limits' });`) })).toEqual(opened);
    expect(await openFile(text, { file: code(`${answer} while (true) {}`), timeMs: 400 })).toEqual({ outcome: 'limits', outOfTime: true });
  }, 30_000);

  it('⭐ a crash right after the lock was open, on a busy server: the crash does not overtake what the thread said before it', async () => {
    const file = code(`${answer} parentPort.postMessage({ open: { passwordIndex: 1 } }); throw new Error('x')`);
    const seen = new Set<string>();
    for (let i = 0; i < 150; i += 1) {
      let done = false;
      const got = openFile(text, { file }).finally(() => (done = true));
      while (!done) {
        const until = performance.now() + (i % 30) / 4; // the server's own work, a little longer each time
        while (performance.now() < until);
        await new Promise((r) => setImmediate(r));
      }
      seen.add(JSON.stringify(await got));
    }
    expect([...seen]).toEqual([JSON.stringify({ outcome: 'limits', opened: { passwordIndex: 1 } })]);
  }, 90_000); // 150 threads one after another: 22 to 26 s with two busy loops on each core

  it('⛔ on a Node that cannot tell a thread’s memory: an error, no reading, and the server lives on', async () => {
    const proto = Worker.prototype as { getHeapStatistics?: unknown };
    const own = proto.getHeapStatistics;
    delete proto.getHeapStatistics;
    try {
      await expect(openFile(text)).rejects.toThrow('22.16');
      await new Promise((r) => setTimeout(r, 120)); // the time of two checks
    } finally {
      proto.getHeapStatistics = own;
    }
    expect(await openFile(text)).toMatchObject({ outcome: 'opened' });
  });

  it('a small PDF that unpacks to 600 MB is stopped on its byte arrays, which V8 does not count', async () => {
    const megabyte = deflateSync(Buffer.alloc(1024 * 1024, ' '), { finishFlush: constants.Z_FULL_FLUSH });
    const bomb = Buffer.concat([megabyte, ...Array.from({ length: 599 }, () => megabyte.subarray(2))]);
    const file = pdf([[]], { content: bomb });
    expect(file.byteLength).toBeLessThan(1024 * 1024);
    let most = 0;
    const base = process.memoryUsage().rss;
    const watch = setInterval(() => (most = Math.max(most, process.memoryUsage().rss - base)), 20);
    expect(await openFile({ kind: 'pdf', bytes: file, passwords: [] })).toMatchObject({ outcome: 'limits' });
    clearInterval(watch);
    expect(most).toBeLessThan(560 * 1024 * 1024);
  });

  it('a ZIP that says it holds too much is not opened', async () => {
    const book = Buffer.from(workbook({ S: [['a']] }));
    const at = book.indexOf('PK\x01\x02', 0, 'latin1');
    book.writeUInt32LE(200 * 1024 * 1024, at + 24);
    expect(await openFile({ kind: 'excel', bytes: book, passwords: [] })).toEqual({ outcome: 'limits' });
  });

  it('a ZIP that lists more entries than the cap is not opened', async () => {
    const record = Buffer.alloc(46);
    record.write('PK\x01\x02', 'latin1');
    const book = Buffer.from(workbook({ S: [['a']] }));
    const listed = (more: number): Buffer => Buffer.concat([book, ...Array.from({ length: more }, () => record)]);
    expect(await openFile({ kind: 'excel', bytes: listed(OPEN_FILE_LIMITS.zipEntries), passwords: [] })).toEqual({ outcome: 'limits' });
  });

  it('more words than a file may hold, and more letters', async () => {
    const page = Array.from({ length: 490 }, (_, i) => ({ x: 10, y: 10 + i, text: 'a b c d e f g h i j' }));
    const pages = Math.ceil(OPEN_FILE_LIMITS.words / (page.length * 10)) + 1; // each page under its own cap
    expect(await openFile({ kind: 'pdf', bytes: pdf(Array.from({ length: pages }, () => page)), passwords: [] })).toEqual({ outcome: 'limits', opened: { passwordIndex: null } });
    const cell = 'b'.repeat(OPEN_FILE_LIMITS.cellChars);
    const many = `a,${cell}\n`.repeat(Math.ceil(OPEN_FILE_LIMITS.chars / cell.length) + 1);
    expect(await openFile({ kind: 'text', text: many, passwords: [] })).toEqual({ outcome: 'limits' });
  }, 30_000); // a PDF of 200,000 words is made and read: seconds, and several times that on a busy machine

  it('more rows than the cap, a cell longer than the cap, more pages than the cap', async () => {
    expect(await openFile({ kind: 'text', text: 'a,b\n'.repeat(OPEN_FILE_LIMITS.rows + 2), passwords: [] })).toEqual({ outcome: 'limits' });
    expect(await openFile({ kind: 'text', text: `a,${'b'.repeat(OPEN_FILE_LIMITS.cellChars + 1)}`, passwords: [] })).toEqual({ outcome: 'limits' });
    expect(await openFile({ kind: 'pdf', bytes: pdf(Array.from({ length: OPEN_FILE_LIMITS.pages + 1 }, () => [])), passwords: [] })).toEqual({ outcome: 'limits', opened: { passwordIndex: null } });
    const crowded = pdf([Array.from({ length: 501 }, (_, i) => ({ x: 10, y: 10 + i, text: 'a b c d e f g h i j' }))]);
    expect(await openFile({ kind: 'pdf', bytes: crowded, passwords: [] })).toEqual({ outcome: 'limits', opened: { passwordIndex: null } });
    const rows = 90_000; // under the cap of rows, over the cap of cells
    expect(await openFile({ kind: 'text', text: `${','.repeat(Math.ceil(OPEN_FILE_LIMITS.cells / rows))}\n`.repeat(rows), passwords: [] })).toEqual({ outcome: 'limits' });
  });

  it('a broken file is an answer, not an error with the file’s words in it', async () => {
    expect(await openFile({ kind: 'pdf', bytes: Buffer.from('%PDF-1.4 and nothing else'), passwords: [] })).toEqual({ outcome: 'limits' });
    expect(await openFile({ kind: 'excel', bytes: Buffer.from('PK\x03\x04 xl/workbook', 'latin1'), passwords: [] })).toEqual({ outcome: 'limits', opened: { passwordIndex: null } });
  });

  it('two at once; the third waits for its turn', async () => {
    const from = Date.now();
    const file = code(`${answer}${wait} parentPort.postMessage({ outcome: 'opened', tables: [] });`);
    const ends = await Promise.all([1, 2, 3].map(async () => (await openFile(text, { file }), Date.now() - from)));
    expect(ends[2]! - Math.max(ends[0]!, ends[1]!)).toBeGreaterThan(200);
  });

  it('no turn in time: an error that says nothing about the file, and the turns are not lost', async () => {
    const file = code(`${answer}${wait}${wait} parentPort.postMessage({ outcome: 'opened', tables: [] });`);
    const busy = [openFile(text, { file }), openFile(text, { file })];
    await expect(openFile(text, { deadline: Date.now() + OPEN_FILE_LIMITS.timeMs + 50 })).rejects.toBeInstanceOf(StatementReaderBusyError);
    await Promise.all(busy);
    expect(await Promise.all([openFile(text), openFile(text), openFile(text)])).toHaveLength(3);
  });

  it('the thread sees none of the server’s settings, and the caller keeps its bytes', async () => {
    process.env.MADE_UP_SECRET = 'x';
    const seen = await openFile(text, { file: code(`${answer} parentPort.postMessage(Object.keys(process.env));`) });
    delete process.env.MADE_UP_SECRET;
    expect(seen).toEqual([]);
    const bytes = workbook({ S: [['a']] });
    await openFile({ kind: 'excel', bytes, passwords: [] });
    expect(bytes.byteLength).toBeGreaterThan(0);
  });

  it('starts under tsx, which is how the apps run', () => {
    const script = "import('./src/open-file.ts').then(async (m) => console.log((await m.openFile({ kind: 'text', text: 'a,b', passwords: [] })).outcome))";
    const cwd = new URL('..', import.meta.url).pathname;
    expect(execFileSync(process.execPath, ['--import', 'tsx', '-e', script], { cwd, encoding: 'utf8' }).trim()).toBe('opened');
  });

  it('starts from a file of this package under vitest', async () => {
    expect(await openFile({ kind: 'text', text: new TextDecoder().decode(csvFile(csvRows())), passwords: [] })).toMatchObject({ outcome: 'opened', tables: [{ name: ',' }] });
  });
});

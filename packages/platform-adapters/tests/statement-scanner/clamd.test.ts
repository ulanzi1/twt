// Story 7.23 (AC1, AC6, AC9) — what the api makes of each thing ClamAV can say, and of each way it can fail to say it. A small stand-in server speaks the
// protocol here; the REAL scanner is asked by scripts/image-check (CI, `image (api)`).

import { randomBytes } from 'node:crypto';
import { createServer, type AddressInfo, type Server, type Socket } from 'node:net';

import { afterEach, describe, expect, it, vi } from 'vitest';

import { createClamdScanner, type ClamdScannerOptions } from '../../src/statement-scanner/clamd.js';

type Act = (socket: Socket) => void;
const say = (text: string): Act => (socket) => socket.end(`${text}\0`);
const close: Act = (socket) => socket.end();
const nothing: Act = () => undefined;

interface Script {
  readonly ping?: Act;
  readonly version?: Act;
  /** When the whole file has arrived. */
  readonly file?: Act;
  /** As soon as the file begins to arrive. */
  readonly fileBegins?: Act;
}

let server: Server | undefined;
const open = new Set<Socket>();
afterEach(async () => {
  for (const socket of open) socket.destroy();
  await new Promise<void>((done) => (server === undefined ? done() : server.close(() => done())));
  server = undefined;
});

/** The stand-in: `asked` has each command in order, `files` each file as it arrived, put together from its pieces. */
async function standIn(script: Script): Promise<{ port: number; asked: string[]; files: Buffer[] }> {
  const asked: string[] = [];
  const files: Buffer[] = [];
  server = createServer((socket) => {
    open.add(socket);
    socket.on('close', () => open.delete(socket));
    socket.on('error', () => undefined);
    let heard = Buffer.alloc(0);
    let command: string | null = null;
    const pieces: Buffer[] = [];
    socket.on('data', (data: Buffer) => {
      heard = Buffer.concat([heard, data]);
      if (command === null) {
        const end = heard.indexOf(0);
        if (end === -1) return;
        command = heard.subarray(0, end).toString();
        heard = heard.subarray(end + 1);
        asked.push(command);
        if (command === 'zPING') return (script.ping ?? say('PONG'))(socket);
        if (command === 'zVERSION') return (script.version ?? say(version(new Date())))(socket);
        if (script.fileBegins) return script.fileBegins(socket);
      }
      while (command === 'zINSTREAM' && heard.length >= 4) {
        const length = heard.readUInt32BE(0);
        if (length === 0) {
          files.push(Buffer.concat(pieces));
          return (script.file ?? say('stream: OK'))(socket);
        }
        if (heard.length < 4 + length) return;
        pieces.push(heard.subarray(4, 4 + length));
        heard = heard.subarray(4 + length);
      }
    });
  });
  await new Promise<void>((done) => server!.listen(0, '127.0.0.1', done));
  return { port: (server.address() as AddressInfo).port, asked, files };
}

const two = (n: number): string => String(n).padStart(2, '0');
function version(made: Date): string {
  const [day, month] = [['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][made.getUTCDay()]!, made.toLocaleString('en-US', { month: 'short', timeZone: 'UTC' })];
  return `ClamAV 1.5.5/28210/${day} ${month} ${String(made.getUTCDate()).padStart(2, ' ')} ${two(made.getUTCHours())}:${two(made.getUTCMinutes())}:${two(made.getUTCSeconds())} ${String(made.getUTCFullYear())}`;
}

const FILE = new Uint8Array([1, 2, 3]);
const scannerAt = (port: number, opts: Partial<ClamdScannerOptions> = {}) => createClamdScanner({ host: '127.0.0.1', port, report: () => undefined, ...opts });

describe('what the scanner says of a file (AC1)', () => {
  it.each([
    ['stream: OK', { outcome: 'clean' }],
    ['stream: Eicar-Test-Signature FOUND', { outcome: 'refused', reason: 'harmful', signature: 'Eicar-Test-Signature' }],
    ['stream: A.Name.Nobody.Knows FOUND', { outcome: 'refused', reason: 'harmful', signature: 'A.Name.Nobody.Knows' }],
    ['stream: Heuristics.OLE2.ContainsMacros.VBA FOUND', { outcome: 'refused', reason: 'macros', signature: 'Heuristics.OLE2.ContainsMacros.VBA' }],
    ['stream: Heuristics.Limits.Exceeded.MaxScanTime FOUND', { outcome: 'refused', reason: 'not_checkable', signature: 'Heuristics.Limits.Exceeded.MaxScanTime' }],
    ['stream: Heuristics.Limits.Exceeded.MaxFileSize FOUND', { outcome: 'refused', reason: 'not_checkable', signature: 'Heuristics.Limits.Exceeded.MaxFileSize' }],
  ])('%s', async (answer, verdict) => {
    const { port } = await standIn({ file: say(answer) });
    expect(await scannerAt(port).scan(FILE)).toEqual(verdict);
  });

  it.each(['INSTREAM size limit exceeded. ERROR', "Can't allocate memory ERROR", 'OK', 'stream: ok', 'stream: OK?', 'stream: OK FOUND it', 'PONG', 'something new'])(
    '⛔ never clean: "%s" ⇒ unfinished, and the answer is kept for the log',
    async (answer) => {
      const { port } = await standIn({ file: say(answer) });
      expect(await scannerAt(port).scan(FILE)).toEqual({ outcome: 'unfinished', detail: answer });
    },
  );

  it('⛔ never clean: an empty answer', async () => {
    const { port } = await standIn({ file: say('') });
    expect(await scannerAt(port).scan(FILE)).toEqual({ outcome: 'unfinished', detail: 'an empty answer' });
  });

  it('an answer in two pieces is one answer', async () => {
    const inTwo: Act = (socket) => {
      socket.write('stream: Eicar-Te');
      setTimeout(() => socket.end('st-Signature FOUND\0'), 30);
    };
    const { port } = await standIn({ file: inTwo });
    expect(await scannerAt(port).scan(FILE)).toMatchObject({ outcome: 'refused', signature: 'Eicar-Test-Signature' });
  });

  it('⛔ an "OK" that was cut off before its end is not one', async () => {
    const { port } = await standIn({ file: (socket) => socket.end('stream: OK') });
    expect(await scannerAt(port).scan(FILE)).toMatchObject({ outcome: 'unfinished' });
  });

  it('what goes to the log is short and printable', async () => {
    const { port } = await standIn({ file: say(`stream: \n\u0007${'x'.repeat(500)} FOUND`) });
    const verdict = await scannerAt(port).scan(FILE);
    expect(verdict.outcome === 'refused' && verdict.signature).toMatch(/^\?\?x{198}$/);
  });
});

describe('the file arrives as it is', () => {
  it('10 MiB, byte for byte', async () => {
    const { port, files } = await standIn({});
    const bytes = new Uint8Array(randomBytes(10 * 1024 * 1024));
    expect(await scannerAt(port).scan(bytes)).toEqual({ outcome: 'clean' });
    expect(files).toHaveLength(1);
    expect(files[0]!.equals(Buffer.from(bytes))).toBe(true);
  });

  it('a view into a larger memory sends its own bytes only', async () => {
    const { port, files } = await standIn({});
    await scannerAt(port).scan(new Uint8Array([9, 9, 1, 2, 3, 9]).subarray(2, 5));
    expect([...files[0]!]).toEqual([1, 2, 3]);
  });
});

describe('down, or not finished (AC6)', () => {
  it('THROWS when nobody listens', async () => {
    const { port } = await standIn({});
    await new Promise<void>((done) => server!.close(() => done()));
    server = undefined;
    await expect(scannerAt(port).scan(FILE)).rejects.toThrow(/ECONNREFUSED/);
  });

  it('THROWS when there is no PONG in time, and no file is sent', async () => {
    const { port, asked } = await standIn({ ping: nothing });
    await expect(scannerAt(port, { pingTimeoutMs: 60 }).scan(FILE)).rejects.toThrow('no answer within 60 ms');
    expect(asked).toEqual(['zPING']);
  });

  it.each([
    ['another answer', say('HELLO')],
    ['a closed connection', close],
  ])('THROWS for %s to PING', async (_what, ping) => {
    const { port, asked } = await standIn({ ping });
    await expect(scannerAt(port).scan(FILE)).rejects.toThrow();
    expect(asked).toEqual(['zPING']);
  });

  it.each([
    ['a closed connection', close],
    ['no answer in time', nothing],
  ])('RETURNS unfinished for %s after the PONG, and asks once', async (_what, file) => {
    const { port, asked } = await standIn({ file });
    expect(await scannerAt(port, { scanTimeoutMs: 80 }).scan(FILE)).toMatchObject({ outcome: 'unfinished' });
    expect(asked.filter((command) => command === 'zINSTREAM')).toHaveLength(1);
  });

  it('RETURNS unfinished when the server answers and closes while we still write, and nothing goes unhandled', async () => {
    const unhandled = vi.fn();
    process.on('uncaughtException', unhandled);
    process.on('unhandledRejection', unhandled);
    try {
      const early: Act = (socket) => {
        socket.write('INSTREAM size limit exceeded. ERROR\0');
        setTimeout(() => socket.destroy(), 20);
      };
      const { port } = await standIn({ fileBegins: early });
      const verdict = await scannerAt(port).scan(new Uint8Array(10 * 1024 * 1024));
      expect(verdict).toEqual({ outcome: 'unfinished', detail: 'INSTREAM size limit exceeded. ERROR' });
      await new Promise((done) => setTimeout(done, 60));
      expect(unhandled).not.toHaveBeenCalled();
    } finally {
      process.off('uncaughtException', unhandled);
      process.off('unhandledRejection', unhandled);
    }
  });

  it('a name that does not exist is the scanner being down', async () => {
    await expect(createClamdScanner({ host: 'no-such-host.invalid', port: 3310, report: () => undefined, pingTimeoutMs: 1_500 }).scan(FILE)).rejects.toThrow();
  });
});

describe('the age of its signatures (AC9)', () => {
  const DAY = 24 * 60 * 60 * 1000;
  const NOW = Date.UTC(2027, 0, 10, 12);

  async function reportedFor(script: Script, opts: Partial<ClamdScannerOptions> = {}): Promise<string[]> {
    const reported: string[] = [];
    const { port, asked } = await standIn(script);
    expect(await scannerAt(port, { now: () => NOW, report: (line) => reported.push(line), ...opts }).scan(FILE)).toEqual({ outcome: 'clean' });
    await vi.waitFor(() => expect(asked).toContain('zVERSION'));
    await new Promise((done) => setTimeout(done, 50));
    return reported;
  }

  it('fresh: no line', async () => {
    expect(await reportedFor({ version: say(version(new Date(NOW - 7 * DAY + 1000))) })).toEqual([]);
  });
  it('the day written with one digit is read', async () => {
    expect(await reportedFor({ version: say('ClamAV 1.5.5/28210/Sat Jan  9 06:26:32 2027') })).toEqual([]);
  });
  it('older than 7 days: one line, and the file passed all the same', async () => {
    const lines = await reportedFor({ version: say('ClamAV 1.5.5/28210/Sun Dec 13 06:26:32 2026') });
    expect(lines).toHaveLength(1);
    expect(lines[0]).toContain('28 days old');
  });
  it.each(['ClamAV 1.5.5', 'ClamAV 1.5.5/28210/yesterday', 'ClamAV 1.5.5/28210/Sun Foo 13 06:26:32 2026', ''])('a date it cannot read ("%s"): one line', async (answer) => {
    const lines = await reportedFor({ version: say(answer) });
    expect(lines).toHaveLength(1);
    expect(lines[0]).toContain('cannot be read');
  });
  it('no answer: one line, and nothing goes unhandled', async () => {
    expect((await reportedFor({ version: close }))[0]).toContain('did not say how old');
  });

  it('asked at most every 6 hours, and the scan does not wait for it', async () => {
    let now = NOW;
    const { port, asked } = await standIn({ version: nothing });
    const scanner = scannerAt(port, { now: () => now, pingTimeoutMs: 200 });
    const versions = () => asked.filter((command) => command === 'zVERSION').length;
    await scanner.scan(FILE);
    await scanner.scan(FILE);
    await vi.waitFor(() => expect(versions()).toBe(1));
    now += 6 * 60 * 60 * 1000 - 1;
    await scanner.scan(FILE);
    await new Promise((done) => setTimeout(done, 30));
    expect(versions()).toBe(1);
    now += 1;
    await scanner.scan(FILE);
    await vi.waitFor(() => expect(versions()).toBe(2));
  });
});

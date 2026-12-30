// Opening a file sent by a stranger, inside limits — Story 7.19 (AC10; DL7; F13, F18). Used by the API and by the matcher.
//
// The library runs in a thread of its own (`open-file.worker.mjs`), which this ends after 10 seconds or at 256 MB. A file that crashes it,
// hangs it or fills it is answered `limits`, and the server goes on. ⚠ Not a separate service: the thread shares the server's identity
// (ADR-0033; row 7-23 looks at it again).

import { Worker } from 'node:worker_threads';

import type { Cell } from './cells.js';
import type { PdfPage } from './pdf-rows.js';

export const OPEN_FILE_LIMITS = Object.freeze({
  /** One reading. */
  timeMs: 10_000,
  /** The wait for a free thread and the reading together. */
  totalMs: 30_000,
  memoryBytes: 256 * 1024 * 1024,
  /** Files in hand at once, in one process: being opened, or open and our own work on them not done ({@link inPlace}). */
  atOnce: 2,
  rows: 100_000,
  cellChars: 64 * 1024,
  zipEntries: 1_000,
  /** What a ZIP says it holds, unpacked. */
  zipBytes: 100 * 1024 * 1024,
  /** Cells, and letters in them, that one table may hand back; letters for a PDF too. */
  cells: 2_000_000,
  chars: 20_000_000,
  pages: 300,
  /** Words of a PDF: on one page (the fullest real one had 505), and in all. */
  pageWords: 5_000,
  words: 200_000,
  /**
   * Our own work on what came back, by the clock, from the moment the file is open. It runs on the SERVER's thread in short turns (`turns.ts`), so most
   * of it is waiting when the server is busy; a real statement takes a few hundredths of a second (Story 7.27, `2026-12-30-743`).
   */
  proofMs: 20_000,
});
/** How often the thread's memory is asked for. */
const MEMORY_CHECK_MS = 50;

export interface OpenedTable {
  /** The sheet's name, or the separator. */
  readonly name: string;
  readonly rows: readonly (readonly Cell[])[];
}

export type OpenedFile =
  | { readonly outcome: 'opened'; readonly tables: readonly OpenedTable[]; readonly passwordIndex?: number | null }
  | { readonly outcome: 'opened'; readonly pages: readonly PdfPage[]; readonly passwordIndex: number | null }
  /** Locked, and none of the passwords opens it. */
  | { readonly outcome: 'locked' }
  /** A locked file that holds something other than a workbook. */
  | { readonly outcome: 'not_excel' }
  /**
   * Too long, too large, too much inside, or the library could not open it. `opened`: only AFTER it was open, and by which password if it was locked.
   * `outOfTime`: the TIME ended it, and nothing else did: the same file may finish another time.
   */
  | { readonly outcome: 'limits'; readonly opened?: { readonly passwordIndex: number | null }; readonly outOfTime?: true };

export type OpenFileInput = { readonly passwords: readonly string[] } & (
  | { readonly kind: 'text'; readonly text: string }
  | { readonly kind: 'excel' | 'pdf'; readonly bytes: Uint8Array }
);

/** No thread came free in time. Nothing was read, so nothing may be concluded about the file. */
export class StatementReaderBusyError extends Error {
  public readonly code = 'STATEMENT_READER_BUSY' as const;
  constructor() {
    super('[bank-parsers] no thread came free to read the statement');
    this.name = 'StatementReaderBusyError';
  }
}

// ── At most two at once ───────────────────────────────────────────────────────

let running = 0;
const waiting: (() => void)[] = [];

async function takeTurn(untilMs: number): Promise<void> {
  if (running < OPEN_FILE_LIMITS.atOnce) {
    running += 1;
    return;
  }
  await new Promise<void>((resolve, reject) => {
    const start = (): void => {
      clearTimeout(timer);
      resolve(); // the turn is handed over: `running` stays as it is
    };
    const timer = setTimeout(() => {
      waiting.splice(waiting.indexOf(start), 1);
      reject(new StatementReaderBusyError());
    }, Math.max(0, untilMs - Date.now()));
    waiting.push(start);
  });
}

function endTurn(): void {
  const next = waiting.shift();
  if (next) next();
  else running -= 1;
}

// ── One reading ───────────────────────────────────────────────────────────────

/** What the thread says before its answer: the file is open. ⭐ Sent at once, so that it arrives even when the thread is ended later. */
interface OpenNotice {
  readonly open: { readonly passwordIndex: number | null };
}

/** Since Node 22.16 (`.nvmrc`, `engines`); `@types/node` may not know it. */
type WithHeapStatistics = Worker & { getHeapStatistics?(): Promise<{ used_heap_size: number; external_memory: number }> };

/**
 * Do this in one of the {@link OPEN_FILE_LIMITS.atOnce} places. ⭐ The caller keeps it until its work on the open file is done: four of the largest files
 * took about 700 MB when only the opening was counted (Story 7.27). ⛔ Never one inside another: they would wait for each other.
 */
export async function inPlace<T>(untilMs: number, work: () => Promise<T>): Promise<T> {
  await takeTurn(untilMs);
  try {
    return await work();
  } finally {
    endTurn();
  }
}

/** `hasPlace`: the caller is {@link inPlace} already. `file` and `timeMs` are for tests only: a thread that hangs, and less time to wait for it. */
export async function openFile(
  input: OpenFileInput,
  {
    deadline = Date.now() + OPEN_FILE_LIMITS.totalMs,
    hasPlace = false,
    file = new URL('./open-file.worker.mjs', import.meta.url),
    timeMs = OPEN_FILE_LIMITS.timeMs,
  }: { readonly deadline?: number; readonly hasPlace?: boolean; readonly file?: URL; readonly timeMs?: number } = {},
): Promise<OpenedFile> {
  const read = (): Promise<OpenedFile> => run(input, file, timeMs);
  return hasPlace ? read() : inPlace(deadline - timeMs, read); // a turn that leaves no time to read is no turn
}

async function run(input: OpenFileInput, file: URL, timeMs: number): Promise<OpenedFile> {
  const bytes = input.kind === 'text' ? null : Uint8Array.from(input.bytes); // its own memory, so that it can be handed over
  const worker = new Worker(file, {
    workerData: { kind: input.kind, bytes, text: input.kind === 'text' ? input.text : null, passwords: input.passwords, limits: OPEN_FILE_LIMITS },
    transferList: bytes ? [bytes.buffer] : [],
    env: {}, // ⛔ the server's settings and secrets
    execArgv: [], // plain JavaScript: no loader of `tsx` or vitest
    stdout: true, // ⛔ into our log: a library's warning may quote the file
    stderr: true,
    resourceLimits: { maxOldGenerationSizeMb: OPEN_FILE_LIMITS.memoryBytes / (1024 * 1024) },
  }) as WithHeapStatistics;
  if (typeof worker.getHeapStatistics !== 'function') {
    // ⛔ Without the watch below a small file can fill the server's memory; and calling what is not there, in a timer, would end the server.
    await worker.terminate();
    throw new Error('[bank-parsers] this Node cannot tell how much memory a thread uses: 22.16 or later is needed');
  }
  worker.stdout.resume();
  worker.stderr.resume();
  let timer: NodeJS.Timeout | undefined;
  let memory: NodeJS.Timeout | undefined;
  try {
    return await new Promise<OpenedFile>((resolve) => {
      let opened: OpenNotice['open'] | undefined;
      const stop = (why: { readonly outOfTime?: true } = {}): void => resolve({ outcome: 'limits', ...(opened ? { opened } : {}), ...why });
      worker.on('message', (message: OpenedFile | OpenNotice) => {
        if ('open' in message) opened = message.open;
        else if (message.outcome === 'limits') stop();
        else resolve(message);
      });
      // A crash, or V8's own memory limit. ⛔ Not the end yet: when the server is busy the error overtakes "it is open" (42 times in 300); `exit` always
      // follows, and what the thread had said comes before it.
      worker.once('error', () => undefined);
      worker.once('exit', () => stop()); // after a message this changes nothing. ⛔ Not `stop` itself: it would be given the exit code
      timer = setTimeout(() => stop({ outOfTime: true }), timeMs);
      // ⛔ `resourceLimits` alone: V8 does not count byte arrays, and a 598 KB PDF unpacked to 565 MB of them (F18).
      memory = setInterval(() => {
        worker.getHeapStatistics!().then(
          (heap) => {
            if (heap.used_heap_size + heap.external_memory > OPEN_FILE_LIMITS.memoryBytes) stop();
          },
          () => undefined, // it has ended
        );
      }, MEMORY_CHECK_MS);
    });
  } finally {
    clearTimeout(timer);
    clearInterval(memory);
    await worker.terminate();
  }
}

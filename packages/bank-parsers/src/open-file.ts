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
  /** Threads at once, in one process. */
  atOnce: 2,
  rows: 100_000,
  cellChars: 64 * 1024,
  zipEntries: 1_000,
  /** What a ZIP says it holds, unpacked. */
  zipBytes: 100 * 1024 * 1024,
  pages: 300,
  words: 500_000,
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
  /** Too long, too large, too much inside, or the library could not open it. */
  | { readonly outcome: 'limits' };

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

/** Node 22.16 has it; `@types/node` may not. */
type WithHeapStatistics = Worker & { getHeapStatistics(): Promise<{ used_heap_size: number; external_memory: number }> };

/** `file` and `timeMs` are for tests only: a thread that hangs, and less time to wait for it. */
export async function openFile(
  input: OpenFileInput,
  {
    deadline = Date.now() + OPEN_FILE_LIMITS.totalMs,
    file = new URL('./open-file.worker.mjs', import.meta.url),
    timeMs = OPEN_FILE_LIMITS.timeMs,
  }: { readonly deadline?: number; readonly file?: URL; readonly timeMs?: number } = {},
): Promise<OpenedFile> {
  await takeTurn(deadline - timeMs); // a turn that leaves no time to read is no turn
  try {
    return await run(input, file, timeMs);
  } finally {
    endTurn();
  }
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
  worker.stdout.resume();
  worker.stderr.resume();
  let timer: NodeJS.Timeout | undefined;
  let memory: NodeJS.Timeout | undefined;
  try {
    return await new Promise<OpenedFile>((resolve) => {
      const stop = (): void => resolve({ outcome: 'limits' });
      worker.once('message', resolve);
      worker.once('error', stop); // a crash, or V8's own memory limit
      worker.once('exit', stop); // after a message this changes nothing
      timer = setTimeout(stop, timeMs);
      // ⛔ `resourceLimits` alone: V8 does not count byte arrays, and a 598 KB PDF unpacked to 565 MB of them (F18).
      memory = setInterval(() => {
        worker.getHeapStatistics().then(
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

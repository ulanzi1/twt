// ClamAV's server, asked over the network — Story 7.23 (AC1, AC6, AC9; DL1, `2027-01-01-777`). No package: the protocol is a few bytes on Node's own `net`.
//
//   PING      → PONG                                  is it there? Asked before every file, so that one that hangs is found before a file is sent.
//   INSTREAM  → stream: OK | stream: <name> FOUND     pieces, each with its length before it (4 bytes, big-endian); a length of 0 ends the file.
//   VERSION   → ClamAV 1.5.5/28210/Sun Dec 13 06:26:32 2026     the last part is the day its signatures were made.
//
// A command begins with `z` and ends with a zero byte, and so does its answer. One connection for each, always destroyed at the end.
// ⛔ ONLY `stream: OK` is clean. `… ERROR`, an empty answer, a closed connection, no answer in time, a text we do not know: the file could not be checked.
// ⛔ The server has no password and takes an order to shut down: it must be reachable by the api alone (infra/dokploy/compose.yaml, the network `scanner`).
// Its own settings there decide what it refuses: by default it says OK to what it could not look into.

import { connect, type Socket } from 'node:net';

import type { FileRefusalReason, FileScanVerdict, FileScanner } from '@twt/contracts';

const PIECE_BYTES = 256 * 1024;
/** Its answers are one short line. More than this is ⛔ one of them. */
const MAX_ANSWER_BYTES = 4 * 1024;
const HOUR_MS = 60 * 60 * 1000;
/** How often its signatures' age is asked for at most, and the age that is an error (AC9). */
const SIGNATURES_ASKED_EVERY_MS = 6 * HOUR_MS;
const SIGNATURES_OLD_AFTER_MS = 7 * 24 * HOUR_MS;

export interface ClamdScannerOptions {
  readonly host: string;
  readonly port: number;
  /** Takes one line for the error log: the signatures are old, or their age cannot be read. */
  readonly report: (line: string) => void;
  /** Finding the name, connecting and the PONG, together. */
  readonly pingTimeoutMs?: number;
  /** One file, from connecting to the answer. ⚠ Longer than the server's own `MaxScanTime` (30 s), which then answers by itself. */
  readonly scanTimeoutMs?: number;
  readonly now?: () => number;
}

/** What goes into a log: printable, and short. */
const forLog = (text: string): string => text.replace(/[^\x20-\x7e]/g, '?').slice(0, 200);
const messageOf = (err: unknown): string => forLog(err instanceof Error ? err.message : String(err));

/** One question on a connection of its own. Resolves the answer without its closing zero byte; rejects when there is none in time. */
function ask(at: { readonly host: string; readonly port: number }, timeoutMs: number, send: (socket: Socket) => void): Promise<string> {
  return new Promise((resolve, reject) => {
    const socket = connect({ host: at.host, port: at.port });
    let heard = Buffer.alloc(0);
    let trouble: Error | null = null;
    const timer = setTimeout(() => end(() => reject(new Error(`no answer within ${String(timeoutMs)} ms`))), timeoutMs);
    let ended = false;
    const end = (settle: () => void): void => {
      if (ended) return;
      ended = true;
      clearTimeout(timer);
      socket.destroy();
      settle();
    };
    // ⭐ Stays on after the end, and decides nothing: the server may close while we still write, and that EPIPE must ⛔ hide an answer already on its way, nor
    // go unhandled. `close` always follows.
    socket.on('error', (err) => {
      trouble ??= err;
    });
    socket.on('close', () => end(() => reject(trouble ?? new Error('the connection was closed without an answer'))));
    socket.on('data', (piece: Buffer) => {
      heard = Buffer.concat([heard, piece]);
      const zero = heard.indexOf(0);
      if (zero !== -1) end(() => resolve(heard.subarray(0, zero).toString('utf8').trim()));
      else if (heard.byteLength > MAX_ANSWER_BYTES) end(() => reject(new Error('the answer is longer than any of its answers')));
    });
    socket.on('connect', () => send(socket));
  });
}

function sendFile(socket: Socket, bytes: Uint8Array): void {
  const file = Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength); // the same memory, ⛔ a copy
  const lengthOf = (n: number): Buffer => {
    const length = Buffer.alloc(4);
    length.writeUInt32BE(n);
    return length;
  };
  socket.write('zINSTREAM\0');
  for (let from = 0; from < file.byteLength; from += PIECE_BYTES) {
    const piece = file.subarray(from, from + PIECE_BYTES);
    socket.write(lengthOf(piece.byteLength));
    socket.write(piece);
  }
  socket.write(lengthOf(0));
}

function reasonOf(signature: string): FileRefusalReason {
  if (signature.startsWith('Heuristics.OLE2.ContainsMacros')) return 'macros';
  if (signature.startsWith('Heuristics.Limits.Exceeded')) return 'not_checkable';
  return 'harmful';
}

function verdictOf(answer: string): FileScanVerdict {
  if (answer === 'stream: OK') return { outcome: 'clean' };
  if (answer.endsWith(' FOUND')) {
    const signature = answer.slice(0, -' FOUND'.length).replace(/^stream: /, '');
    return { outcome: 'refused', reason: reasonOf(signature), signature: forLog(signature) };
  }
  return { outcome: 'unfinished', detail: answer === '' ? 'an empty answer' : forLog(answer) };
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** `ClamAV 1.5.5/28210/Sun Dec 13 06:26:32 2026` → the instant (the image's clock is UTC), or `null`. ⛔ `Date.parse`: what it makes of other texts is its own affair. */
function signaturesMadeAt(version: string): number | null {
  const date = /^ClamAV [^/]+\/\d+\/[A-Z][a-z]{2} ([A-Z][a-z]{2}) +(\d{1,2}) (\d{2}):(\d{2}):(\d{2}) (\d{4})$/.exec(version);
  if (date === null) return null;
  const month = MONTHS.indexOf(date[1]!);
  return month === -1 ? null : Date.UTC(Number(date[6]), month, Number(date[2]), Number(date[3]), Number(date[4]), Number(date[5]));
}

export function createClamdScanner(opts: ClamdScannerOptions): FileScanner {
  const now = opts.now ?? Date.now;
  const pingTimeoutMs = opts.pingTimeoutMs ?? 2_000;
  const scanTimeoutMs = opts.scanTimeoutMs ?? 35_000;
  let signaturesAskedAt = Number.NEGATIVE_INFINITY;

  /** ⛔ Awaited by nobody, and it never throws: uploads go on whatever it finds (AC9). */
  async function lookAtSignatures(): Promise<void> {
    if (now() - signaturesAskedAt < SIGNATURES_ASKED_EVERY_MS) return;
    signaturesAskedAt = now();
    try {
      const version = await ask(opts, pingTimeoutMs, (socket) => socket.write('zVERSION\0'));
      const madeAt = signaturesMadeAt(version);
      if (madeAt === null) opts.report(`[file-scanner] the age of the scanner's signatures cannot be read from its answer "${forLog(version)}"`);
      else if (now() - madeAt > SIGNATURES_OLD_AFTER_MS) {
        opts.report(`[file-scanner] the scanner's signatures are ${String(Math.floor((now() - madeAt) / (24 * HOUR_MS)))} days old: it does not know newer harm`);
      }
    } catch (err) {
      opts.report(`[file-scanner] the scanner did not say how old its signatures are: ${messageOf(err)}`);
    }
  }

  return {
    async scan(bytes): Promise<FileScanVerdict> {
      // ⭐ No PONG is the ONE outage: it throws. After a PONG nothing does.
      const pong = await ask(opts, pingTimeoutMs, (socket) => socket.write('zPING\0'));
      if (pong !== 'PONG') throw new Error(`asked for a PONG, the scanner said "${forLog(pong)}"`);
      let verdict: FileScanVerdict;
      try {
        verdict = verdictOf(await ask(opts, scanTimeoutMs, (socket) => sendFile(socket, bytes)));
      } catch (err) {
        verdict = { outcome: 'unfinished', detail: messageOf(err) };
      }
      void lookAtSignatures();
      return verdict;
    },
  };
}

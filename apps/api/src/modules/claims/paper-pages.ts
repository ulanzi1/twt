// A family's paper as pictures, and its darkened copy — Story 6.43 (Task 3.9; AC10; DL14; Trustee-ratified `2026-12-30-737` Q3).
//
//   · a photo — `sharp` paints the boxes and re-encodes; ⛔ metadata is written;
//   · a PDF   — `paper-pages.worker.mjs` draws every page and paints the boxes; the pages become a NEW PDF that holds only those pictures. So ⛔ text, layer,
//     attachment or metadata of the original is left under a box, or anywhere else.
// ⭐ The black pixels are in the picture BEFORE it is encoded. ⛔ A box laid over a file that keeps what is under it.
//
// The file comes from outside: the PDF library runs in a thread of its own, without the server's settings, ended on time or memory (7.19's pattern, `open-file.ts`).

import { Worker } from 'node:worker_threads';

import { APPEAL_PAPER_MAX_PAGES, type AppealPaperBox } from '@twt/contracts';
import type { schema } from '@twt/domain';
import sharp from 'sharp';

import { MEMORIAL_PHOTO_MAX_PIXELS } from '../../lib/photo-metadata.js';

type PaperType = schema.AppealPaperContentType;

const LIMITS = Object.freeze({
  pages: APPEAL_PAPER_MAX_PAGES,
  /** The longer side of a drawn page, in pixels: A4 at about 170 dots to the inch, where small print can still be read. */
  longSide: 2000,
  /** A tiny page is ⛔ blown up beyond this. */
  maxScale: 4,
  quality: 88,
});
const TIME_MS = 25_000;
const MEMORY_BYTES = 384 * 1024 * 1024;
const MEMORY_CHECK_MS = 50;
const AT_ONCE = 2;
/** What a screen needs of a photo. ⛔ The darkening: it works on the photo's own pixels. */
const PREVIEW_SIDE = 1600;

/** `not_drawable` — the server cannot draw this file (damaged, locked, too many pages); `no_such_page`; `busy` — ⛔ about the file: try again. */
export class PaperNotDrawnError extends Error {
  public readonly name = 'PaperNotDrawnError';
  public constructor(public readonly reason: 'not_drawable' | 'no_such_page' | 'busy') {
    super(`[paper-pages] ${reason}`);
  }
}

export interface DrawnPaperPage {
  readonly page: number;
  readonly pages: number;
  readonly jpeg: Uint8Array;
  readonly width: number;
  readonly height: number;
}

// ── A PDF, in its own thread ──────────────────────────────────────────────────────────────────────────────────────

interface DrawnPdfPage {
  readonly jpeg: Uint8Array;
  readonly width: number;
  readonly height: number;
  readonly pointsWide: number;
  readonly pointsHigh: number;
}
type WorkerAnswer = { readonly outcome: 'drawn'; readonly pageCount: number; readonly pages: readonly DrawnPdfPage[] } | { readonly outcome: 'too_many_pages' | 'no_such_page' | 'not_drawable' | 'busy' };
type WithHeapStatistics = Worker & { getHeapStatistics?(): Promise<{ used_heap_size: number; external_memory: number }> };

let running = 0;
/** Every drawing begun, ever: tells a drawing whether another came while it ran. */
let started = 0;

async function drawPdf(bytes: Uint8Array, only: number | null, boxes: readonly AppealPaperBox[], timeMs = TIME_MS): Promise<Extract<WorkerAnswer, { outcome: 'drawn' }>> {
  if (running >= AT_ONCE) throw new PaperNotDrawnError('busy');
  running += 1;
  const mine = (started += 1);
  const crowded = running > 1;
  let worker: WithHeapStatistics | undefined;
  let timer: NodeJS.Timeout | undefined;
  let memory: NodeJS.Timeout | undefined;
  try {
    const own = Uint8Array.from(bytes); // its own memory, handed over
    const thread = new Worker(new URL('./paper-pages.worker.mjs', import.meta.url), {
      workerData: { bytes: own, only, boxes, limits: LIMITS },
      transferList: [own.buffer],
      env: {}, // ⛔ the server's settings and secrets
      execArgv: [],
      stdout: true, // ⛔ into our log: a library's warning may quote the file
      stderr: true,
      resourceLimits: { maxOldGenerationSizeMb: MEMORY_BYTES / (1024 * 1024) },
    }) as WithHeapStatistics;
    worker = thread;
    thread.stdout.resume();
    thread.stderr.resume();
    const answer = await new Promise<WorkerAnswer>((resolve) => {
      // The FILE is too much for us: it will be again.
      const badFile = (): void => resolve({ outcome: 'not_drawable' });
      // OUR trouble, ⛔ the file's — out of time on a loaded server, a thread that died: "try again", ⛔ "this file cannot be shown".
      const ourTrouble = (): void => resolve({ outcome: 'busy' });
      thread.once('message', resolve);
      thread.once('error', (err: NodeJS.ErrnoException) => (err.code === 'ERR_WORKER_OUT_OF_MEMORY' ? badFile() : ourTrouble()));
      thread.once('exit', ourTrouble); // after a message this changes nothing
      // Out of time after sharing the server with another drawing AT ANY MOMENT is our load; ALONE throughout, the file is what is too heavy, and "try again"
      // would be said for ever.
      timer = setTimeout(() => (crowded || running > 1 || started > mine ? ourTrouble() : badFile()), timeMs);
      // `resourceLimits` does ⛔ count byte arrays (7.19's F18).
      memory = setInterval(() => {
        thread.getHeapStatistics?.().then(
          (heap) => {
            if (heap.used_heap_size + heap.external_memory > MEMORY_BYTES) badFile();
          },
          () => undefined, // it has ended
        );
      }, MEMORY_CHECK_MS);
    });
    if (answer.outcome === 'drawn') return answer;
    throw new PaperNotDrawnError(answer.outcome === 'too_many_pages' ? 'not_drawable' : answer.outcome);
  } catch (err) {
    if (err instanceof PaperNotDrawnError) throw err;
    throw new PaperNotDrawnError('busy'); // it could ⛔ be started
  } finally {
    clearTimeout(timer);
    clearInterval(memory);
    await worker?.terminate();
    running -= 1; // ⚠ whatever happened: a slot never leaks
  }
}

const num = (n: number): string => String(Math.round(n * 100) / 100);

/** A PDF that holds one picture per page and nothing else. Exported for its test. */
export function pdfOfPictures(pages: readonly DrawnPdfPage[]): Uint8Array {
  const parts: Buffer[] = [];
  const offsets: number[] = [];
  let length = 0;
  const push = (chunk: string | Uint8Array): void => {
    const b = typeof chunk === 'string' ? Buffer.from(chunk, 'latin1') : Buffer.from(chunk.buffer, chunk.byteOffset, chunk.byteLength);
    parts.push(b);
    length += b.length;
  };
  const object = (n: number, body: () => void): void => {
    offsets[n] = length;
    push(`${n} 0 obj\n`);
    body();
    push('\nendobj\n');
  };
  const stream = (dictionary: string, data: string | Uint8Array): void => {
    push(`<< ${dictionary} /Length ${data.length} >>\nstream\n`);
    push(data);
    push('\nendstream');
  };
  push('%PDF-1.4\n');
  object(1, () => push('<< /Type /Catalog /Pages 2 0 R >>'));
  object(2, () => push(`<< /Type /Pages /Count ${pages.length} /Kids [${pages.map((_, i) => `${3 + i * 3} 0 R`).join(' ')}] >>`));
  pages.forEach((p, i) => {
    const [page, content, image] = [3 + i * 3, 4 + i * 3, 5 + i * 3];
    const [wide, high] = [num(p.pointsWide), num(p.pointsHigh)];
    object(page, () => push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${wide} ${high}] /Contents ${content} 0 R /Resources << /XObject << /P ${image} 0 R >> >> >>`));
    object(content, () => stream('', `q ${wide} 0 0 ${high} 0 0 cm /P Do Q`));
    object(image, () => stream(`/Type /XObject /Subtype /Image /Width ${p.width} /Height ${p.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode`, p.jpeg));
  });
  const table = length;
  push(`xref\n0 ${offsets.length}\n0000000000 65535 f \n`);
  for (let n = 1; n < offsets.length; n += 1) push(`${String(offsets[n]).padStart(10, '0')} 00000 n \n`);
  push(`trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${table}\n%%EOF\n`);
  return new Uint8Array(Buffer.concat(parts, length));
}

// ── Both kinds ────────────────────────────────────────────────────────────────────────────────────────────────────

/** ⚠ `warning` for a DARKENING: a half-read photo decodes under `error` with its lower part grey, and the original is deleted after. */
const photo = (bytes: Uint8Array, failOn: 'error' | 'warning' = 'error') => sharp(bytes, { failOn, limitInputPixels: MEMORIAL_PHOTO_MAX_PIXELS }).timeout({ seconds: TIME_MS / 1000 });

/** `sharp` out of time is our load, ⛔ the file: "try again". */
const photoFailure = (err: unknown): PaperNotDrawnError => new PaperNotDrawnError(err instanceof Error && /timeout/i.test(err.message) ? 'busy' : 'not_drawable');

/** One page as a picture for the screen: what the boxes are drawn on. `timeMs` — for the test of a drawing that runs out of time. @throws PaperNotDrawnError */
export async function drawPaperPage(bytes: Uint8Array, contentType: PaperType, page: number, timeMs?: number): Promise<DrawnPaperPage> {
  if (contentType === 'application/pdf') {
    const { pages, pageCount } = await drawPdf(bytes, page, [], timeMs);
    const [drawn] = pages;
    return { page, pages: pageCount, jpeg: drawn!.jpeg, width: drawn!.width, height: drawn!.height };
  }
  if (page !== 1) throw new PaperNotDrawnError('no_such_page');
  try {
    const { data, info } = await photo(bytes)
      .resize({ width: PREVIEW_SIDE, height: PREVIEW_SIDE, fit: 'inside', withoutEnlargement: true })
      .flatten({ background: '#ffffff' })
      .jpeg({ quality: LIMITS.quality })
      .toBuffer({ resolveWithObject: true });
    return { page: 1, pages: 1, jpeg: new Uint8Array(data), width: info.width, height: info.height };
  } catch (err) {
    throw photoFailure(err);
  }
}

/** ⭐ The darkened copy: the same kind of file, with the boxes' pixels black for good. @throws PaperNotDrawnError */
export async function darkenPaper(bytes: Uint8Array, contentType: PaperType, boxes: readonly AppealPaperBox[]): Promise<Uint8Array> {
  if (contentType === 'application/pdf') {
    const { pages, pageCount } = await drawPdf(bytes, null, boxes);
    if (boxes.some((b) => b.page > pageCount)) throw new PaperNotDrawnError('no_such_page');
    return pdfOfPictures(pages);
  }
  if (boxes.some((b) => b.page !== 1)) throw new PaperNotDrawnError('no_such_page');
  try {
    const { width, height } = await photo(bytes).metadata();
    const painted = photo(bytes, 'warning').composite(
      boxes.map((b) => {
        const [left, top] = [Math.min(width - 1, Math.floor(b.x * width)), Math.min(height - 1, Math.floor(b.y * height))];
        const [right, bottom] = [Math.min(width, Math.max(left + 1, Math.ceil((b.x + b.w) * width))), Math.min(height, Math.max(top + 1, Math.ceil((b.y + b.h) * height)))];
        return { input: { create: { width: right - left, height: bottom - top, channels: 3 as const, background: '#000000' } }, left, top };
      }),
    );
    return new Uint8Array(await (contentType === 'image/png' ? painted.png() : painted.jpeg({ quality: 92 })).toBuffer());
  } catch (err) {
    throw photoFailure(err);
  }
}

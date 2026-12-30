// Draws the pages of ONE family's PDF, in a thread of its own — Story 6.43 (Task 3.9; AC10; DL14). Used by `paper-pages.ts`.
//
// ⛔ Plain JavaScript that imports only the libraries: a `.ts` worker starts neither under `tsx` nor under vitest (7.19's F21).
// Bytes in; JPEG pictures of pages out, the boxes ALREADY painted black on them. ⛔ Never an error's own text: a library may quote the file.
// ⚠ What the library cannot draw is ⛔ on the picture, and it says so only in a WARNING: a damaged scan comes back as a blank page, "drawn" (code review).
//   So a DARKENING — every page, after which the original is deleted — refuses on any complaint at all. A preview (one page) deletes nothing and stays lenient.

import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { parentPort, workerData } from 'node:worker_threads';

/** What `paper-pages.ts` passes: `{ bytes, only, boxes, limits }`. `only` — one page number, or null for all. */
const { bytes, only, boxes, limits } = workerData;
/** A darkening: every page. */
const strict = only === null;
let complaints = 0;

async function draw() {
  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
  const { createCanvas } = await import('@napi-rs/canvas');
  // ⛔ A complaint's words are ⛔ kept: they may quote the file. Counted only, in this thread's own console, after the libraries have loaded.
  // ⚠ DELIBERATE: the console is ⛔ written to here, it is SILENCED and counted — the library has no other way to say it could not draw something (Story 14.7a's
  //   ban is on logging). This thread's console only; its output is discarded by the host either way. Re-examine if pdfjs gains a warning hook.
  // eslint-disable-next-line no-console, no-restricted-globals
  if (strict) for (const level of ['log', 'info', 'warn', 'error']) console[level] = () => (complaints += 1);
  const library = dirname(createRequire(import.meta.url).resolve('pdfjs-dist/package.json'));
  const folder = (name) => `${join(library, name)}/`;
  const doc = await pdfjs.getDocument({
    data: new Uint8Array(bytes),
    verbosity: strict ? 1 : 0, // 1 — warnings
    stopAtErrors: strict,
    disableFontFace: true,
    useSystemFonts: false,
    useWorkerFetch: false,
    isEvalSupported: false,
    enableXfa: false,
    disableAutoFetch: true,
    disableStream: true,
    disableRange: true,
    // Letters and pictures a scan or an office program leaves to the reader's own files.
    standardFontDataUrl: folder('standard_fonts'),
    cMapUrl: folder('cmaps'),
    cMapPacked: true,
    wasmUrl: folder('wasm'),
    iccUrl: folder('iccs'),
  }).promise;
  if (doc.numPages > limits.pages) return { outcome: 'too_many_pages' };
  if (only !== null && only > doc.numPages) return { outcome: 'no_such_page' };
  const pages = [];
  for (let n = only ?? 1; n <= (only ?? doc.numPages); n += 1) {
    const page = await doc.getPage(n);
    const natural = page.getViewport({ scale: 1 });
    const scale = Math.min(limits.longSide / Math.max(natural.width, natural.height), limits.maxScale);
    const viewport = page.getViewport({ scale });
    const [width, height] = [Math.max(1, Math.round(viewport.width)), Math.max(1, Math.round(viewport.height))];
    const canvas = createCanvas(width, height);
    const context = canvas.getContext('2d');
    await page.render({ canvas, canvasContext: context, viewport }).promise;
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.globalAlpha = 1;
    context.globalCompositeOperation = 'source-over';
    context.fillStyle = '#000000';
    for (const b of boxes) {
      if (b.page !== n) continue;
      const [left, top] = [Math.floor(b.x * width), Math.floor(b.y * height)];
      context.fillRect(left, top, Math.ceil((b.x + b.w) * width) - left, Math.ceil((b.y + b.h) * height) - top);
    }
    pages.push({ jpeg: new Uint8Array(await canvas.encode('jpeg', limits.quality)), width, height, pointsWide: natural.width, pointsHigh: natural.height });
    page.cleanup();
  }
  if (complaints > 0) return { outcome: 'not_drawable' };
  return { outcome: 'drawn', pageCount: doc.numPages, pages };
}

try {
  parentPort.postMessage(await draw());
} catch {
  // Damaged, locked, or made to break the library: one answer, and ⛔ the library's words.
  parentPort.postMessage({ outcome: 'not_drawable' });
}

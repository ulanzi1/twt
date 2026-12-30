// Story 6.43 (Task 3.9; AC10) — a darkened paper: the pixels are BLACK, the rest is there, and nothing of the original is left in the file. ⛔ A database.

import sharp from 'sharp';
import { describe, expect, it } from 'vitest';

import { PaperNotDrawnError, darkenPaper, drawPaperPage, pdfOfPictures } from '../../src/modules/claims/paper-pages.js';

/** A two-page PDF whose digits are REAL text, with a title in its metadata. */
export function pdfWithText(pages: readonly string[]): Uint8Array {
  const objects = ['<< /Type /Catalog /Pages 2 0 R >>', `<< /Type /Pages /Count ${pages.length} /Kids [${pages.map((_, i) => `${4 + i * 2} 0 R`).join(' ')}] >>`, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>'];
  for (const text of pages) {
    const content = `BT /F1 24 Tf 40 120 Td (${text}) Tj ET`;
    objects.push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 400 200] /Contents ${objects.length + 2} 0 R /Resources << /Font << /F1 3 0 R >> >> >>`, `<< /Length ${content.length} >>\nstream\n${content}\nendstream`);
  }
  objects.push('<< /Title (ZZ-secret-title) >>');
  let out = '%PDF-1.4\n';
  const at = objects.map((o, i) => {
    const start = out.length;
    out += `${i + 1} 0 obj\n${o}\nendobj\n`;
    return start;
  });
  const table = out.length;
  out += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${at.map((a) => `${String(a).padStart(10, '0')} 00000 n \n`).join('')}trailer\n<< /Size ${objects.length + 1} /Root 1 0 R /Info ${objects.length} 0 R >>\nstartxref\n${table}\n%%EOF\n`;
  return new Uint8Array(Buffer.from(out, 'latin1'));
}

/** Brightest and darkest of a region (fractions), 0 to 255. */
async function region(picture: Uint8Array, x: number, y: number, w: number, h: number) {
  const { width, height } = await sharp(picture).metadata();
  const { channels } = await sharp(picture)
    .extract({ left: Math.round(x * width), top: Math.round(y * height), width: Math.round(w * width), height: Math.round(h * height) })
    .greyscale()
    .toColourspace('b-w')
    .toBuffer()
    .then((b) => sharp(b).stats());
  return { min: channels[0]!.min, max: channels[0]!.max };
}

const box = { page: 1, x: 0.1, y: 0.3, w: 0.35, h: 0.2 };

describe('Story 6.43 — a paper’s pages, and its darkened copy', { timeout: 30_000 }, () => {
  it.each(['image/jpeg', 'image/png'] as const)('%s: the box is black, the rest is as it was, the size is the same, ⛔ metadata', async (type) => {
    const base = sharp({ create: { width: 800, height: 600, channels: 3, background: '#ff8800' } }).withExif({ IFD0: { Copyright: 'ZZ-secret-exif' } });
    const original = new Uint8Array(await (type === 'image/png' ? base.png() : base.jpeg()).toBuffer());
    expect(Buffer.from(original).includes('ZZ-secret-exif')).toBe(true);
    const dark = await darkenPaper(original, type, [box, { page: 1, x: 0.95, y: 0.95, w: 0.05, h: 0.05 }]);
    const meta = await sharp(dark).metadata();
    expect([meta.format, meta.width, meta.height, meta.exif]).toEqual([type.slice(6), 800, 600, undefined]);
    expect(Buffer.from(dark).includes('ZZ-secret-exif')).toBe(false);
    expect((await region(dark, 0.11, 0.31, 0.33, 0.18)).max).toBeLessThan(6);
    expect((await region(dark, 0.96, 0.96, 0.03, 0.03)).max).toBeLessThan(6);
    expect((await region(dark, 0.6, 0.1, 0.3, 0.3)).min).toBeGreaterThan(130);
  });

  it('a see-through PNG: the box is black there too, ⛔ see-through', async () => {
    const clear = new Uint8Array(await sharp({ create: { width: 100, height: 100, channels: 4, background: { r: 1, g: 2, b: 3, alpha: 0 } } }).png().toBuffer());
    const raw = await sharp(await darkenPaper(clear, 'image/png', [box])).ensureAlpha().raw().toBuffer();
    expect([...raw.subarray((35 * 100 + 20) * 4, (35 * 100 + 20) * 4 + 4)]).toEqual([0, 0, 0, 255]);
  });

  it('⭐ a two-page PDF with real text: the digits are black on their page, the last four and the other page are still there, and ⛔ text or title is left in the file', async () => {
    const original = pdfWithText(['1234 5678 9012', 'SECOND PAGE']);
    const before = await drawPaperPage(original, 'application/pdf', 1);
    expect([before.page, before.pages, before.width, before.height]).toEqual([1, 2, 1600, 800]); // 400 x 200 points, at most 4 times
    // "1234 5678 9012" at 24 points starts at x = 40, y = 120 from the bottom: the first eight digits end near x = 160.
    const digits = { page: 1, x: 0.08, y: 0.25, w: 0.3, h: 0.2 };
    expect((await region(before.jpeg, 0.1, 0.28, 0.27, 0.12)).min).toBeLessThan(80); // ink there, on white
    expect((await region(before.jpeg, 0.1, 0.28, 0.27, 0.12)).max).toBeGreaterThan(200);
    const dark = await darkenPaper(original, 'application/pdf', [digits]);
    const [one, two] = [await drawPaperPage(dark, 'application/pdf', 1), await drawPaperPage(dark, 'application/pdf', 2)];
    expect((await region(one.jpeg, 0.09, 0.26, 0.28, 0.18)).max).toBeLessThan(12);
    const last4 = await region(one.jpeg, 0.42, 0.28, 0.15, 0.12);
    expect([last4.min < 80, last4.max > 200]).toEqual([true, true]);
    expect((await region(two.jpeg, 0.1, 0.28, 0.3, 0.12)).min).toBeLessThan(80);
    expect((await region(two.jpeg, 0.6, 0.6, 0.3, 0.3)).min).toBeGreaterThan(240);
    const file = Buffer.from(dark).toString('latin1');
    for (const gone of ['1234', '5678', 'SECOND', 'ZZ-secret-title', '/Font', '/Info', 'Tj']) expect(file.includes(gone), gone).toBe(false);
    expect(file.startsWith('%PDF-')).toBe(true);
    const { getDocument } = await import('pdfjs-dist/legacy/build/pdf.mjs');
    const doc = await getDocument({ data: Uint8Array.from(dark), verbosity: 0 }).promise;
    expect(doc.numPages).toBe(2);
    for (const n of [1, 2]) {
      const page = await doc.getPage(n);
      expect((await page.getTextContent()).items).toEqual([]);
      expect(page.view.slice(2)).toEqual([400, 200]);
    }
  });

  it('⛔ drawn: a damaged PDF, one of eleven pages, a page or a box that is not there, a broken photo — by name, ⛔ the library’s words', async () => {
    const reason = (p: Promise<unknown>) => p.then(() => 'drawn', (e: unknown) => (e instanceof PaperNotDrawnError ? e.reason : String(e)));
    const pdf = pdfWithText(['one']);
    expect(await reason(drawPaperPage(new TextEncoder().encode('%PDF-1.4 nothing else'), 'application/pdf', 1))).toBe('not_drawable');
    expect(await reason(darkenPaper(pdfWithText(Array.from({ length: 11 }, () => 'x')), 'application/pdf', [box]))).toBe('not_drawable');
    expect(await reason(drawPaperPage(pdf, 'application/pdf', 2))).toBe('no_such_page');
    expect(await reason(darkenPaper(pdf, 'application/pdf', [{ ...box, page: 2 }]))).toBe('no_such_page');
    const photo = new Uint8Array(await sharp({ create: { width: 10, height: 10, channels: 3, background: '#fff' } }).png().toBuffer());
    expect(await reason(drawPaperPage(photo, 'image/png', 2))).toBe('no_such_page');
    expect(await reason(darkenPaper(photo, 'image/png', [{ ...box, page: 2 }]))).toBe('no_such_page');
    expect(await reason(darkenPaper(photo.subarray(0, 40), 'image/png', [box]))).toBe('not_drawable');
  });

  it('at most two PDFs are drawn at once; the third is told to come again, and later it may', async () => {
    const pdf = pdfWithText(['one']);
    const three = await Promise.allSettled([1, 2, 3].map(() => drawPaperPage(pdf, 'application/pdf', 1)));
    expect(three.map((r) => r.status)).toEqual(['fulfilled', 'fulfilled', 'rejected']);
    expect((three[2] as PromiseRejectedResult).reason).toMatchObject({ reason: 'busy' });
    expect((await drawPaperPage(pdf, 'application/pdf', 1)).pages).toBe(1);
  });

  it('the PDF writer gives each page its own picture and size', () => {
    const p = { jpeg: new Uint8Array([1, 2]), width: 3, height: 4 };
    const file = Buffer.from(pdfOfPictures([{ ...p, pointsWide: 595.276, pointsHigh: 841.89 }, { ...p, pointsWide: 10, pointsHigh: 20 }])).toString('latin1');
    expect(file).toContain('/MediaBox [0 0 595.28 841.89]');
    expect(file).toContain('/MediaBox [0 0 10 20]');
    expect(file).toContain('/Count 2');
  });
});

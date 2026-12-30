// The ONE file of a family's paper, read and checked before anything is stored — Story 6.43 (Task 3.4; AC9; DL13). The app's upload and a paper taken in by staff are
// one path.
//
// ⛔ The type the phone states is ⛔ trusted (F10): a photo is what its bytes say, and its hidden data (where it was taken) is stripped; a PDF begins with `%PDF-`.
// ⛔ The file's own name is read, kept or logged: people put names in them.

import { APPEAL_PAPER_MAX_BYTES, APPEAL_PAPER_MIME_TYPES, APPEAL_PAPER_NOT_READABLE, APPEAL_PAPER_TOO_LARGE } from '@twt/contracts';
import type { schema } from '@twt/domain';
import type { FastifyRequest } from 'fastify';
import sharp from 'sharp';

import { PayloadTooLargeError, UnsupportedMediaTypeError } from '../../http-errors.js';
import { MEMORIAL_PHOTO_MAX_PIXELS, stripPhotoMetadata } from '../../lib/photo-metadata.js';

export interface ClaimPaperFile {
  readonly bytes: Uint8Array;
  readonly contentType: schema.AppealPaperContentType;
}

const PDF_START = Buffer.from('%PDF-', 'latin1');

/**
 * A phone writes which way up its photo stands in the hidden data, which is stripped: so the PIXELS are turned first, or the deciders see the paper on its side.
 * `null` — nothing to turn, or it could ⛔ be turned within the limit (the stripped file is then kept as it came).
 */
async function turnedUpright(original: Buffer, mime: 'image/jpeg' | 'image/png'): Promise<Uint8Array | null> {
  try {
    // `error`, ⛔ `sharp`'s default `warning`: a photo with a flaw in it is still better upright than on its side. ⚠ Turned, the flaw is baked in as a grey
    // patch (no viewer could read that part either), and the darkening can ⛔ see it any more.
    const image = () => sharp(original, { failOn: 'error', limitInputPixels: MEMORIAL_PHOTO_MAX_PIXELS });
    const { orientation } = await image().metadata();
    if (orientation === undefined || orientation <= 1) return null;
    for (const quality of [92, 80]) {
      const turned = await (mime === 'image/png' ? image().rotate().png() : image().rotate().jpeg({ quality })).toBuffer(); // ⛔ metadata is written
      if (turned.byteLength <= APPEAL_PAPER_MAX_BYTES) return new Uint8Array(turned);
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * @param refused — called with a short reason before each refusal, so every one leaves its audit line.
 * @throws UnsupportedMediaTypeError 415 `appeal.paper_not_readable` · PayloadTooLargeError 413 `appeal.paper_too_large`
 */
export async function readClaimPaperFile(request: FastifyRequest, refused: (reason: string) => void): Promise<ClaimPaperFile> {
  const notReadable = (reason: string) => {
    refused(reason);
    return new UnsupportedMediaTypeError('Not a photo or a PDF that can be opened', APPEAL_PAPER_NOT_READABLE, { allowed: APPEAL_PAPER_MIME_TYPES });
  };
  const tooLarge = () => {
    refused('too_large');
    return new PayloadTooLargeError('The file is too large', APPEAL_PAPER_TOO_LARGE, { maxBytes: APPEAL_PAPER_MAX_BYTES });
  };
  const data = await request.file();
  if (!data) throw notReadable('no_file');
  if (!APPEAL_PAPER_MIME_TYPES.includes(data.mimetype)) {
    data.file.resume(); // read to the end, or the request never does
    throw notReadable('unsupported_media_type');
  }
  let buffer: Buffer;
  try {
    buffer = await data.toBuffer();
  } catch (err) {
    const code = (err as { code?: string }).code;
    if (code === 'FST_REQ_FILE_TOO_LARGE' || code === 'FST_FILES_LIMIT') throw tooLarge();
    throw err;
  }
  if (data.file.truncated || buffer.byteLength > APPEAL_PAPER_MAX_BYTES) throw tooLarge();
  if (buffer.byteLength === 0) throw notReadable('empty');
  if (data.mimetype === 'application/pdf') {
    if (!buffer.subarray(0, PDF_START.length).equals(PDF_START)) throw notReadable('not_what_it_says');
    return { bytes: new Uint8Array(buffer), contentType: 'application/pdf' };
  }
  const photo = stripPhotoMetadata(new Uint8Array(buffer));
  // More pixels than we take is TOO LARGE, ⛔ a file we could not open: a phone's highest camera setting makes such a photo.
  if (!photo.ok) throw photo.problem === 'photo_too_large' ? tooLarge() : notReadable(photo.problem);
  if (photo.mime !== data.mimetype) throw notReadable('not_what_it_says');
  return { bytes: (await turnedUpright(buffer, photo.mime)) ?? photo.bytes, contentType: photo.mime };
}

// The ONE file of a family's paper, read and checked before anything is stored — Story 6.43 (Task 3.4; AC9; DL13). The app's upload and a paper taken in by staff are
// one path.
//
// ⛔ The type the phone states is ⛔ trusted (F10): a photo is what its bytes say, and its hidden data (where it was taken) is stripped; a PDF begins with `%PDF-`.
// ⛔ The file's own name is read, kept or logged: people put names in them.

import { APPEAL_PAPER_MAX_BYTES, APPEAL_PAPER_MIME_TYPES, APPEAL_PAPER_NOT_READABLE, APPEAL_PAPER_TOO_LARGE } from '@twt/contracts';
import type { schema } from '@twt/domain';
import type { FastifyRequest } from 'fastify';

import { PayloadTooLargeError, UnsupportedMediaTypeError } from '../../http-errors.js';
import { stripPhotoMetadata } from '../../lib/photo-metadata.js';

export interface ClaimPaperFile {
  readonly bytes: Uint8Array;
  readonly contentType: schema.AppealPaperContentType;
}

const PDF_START = Buffer.from('%PDF-', 'latin1');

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
  if (!photo.ok) throw notReadable(photo.problem);
  if (photo.mime !== data.mimetype) throw notReadable('not_what_it_says');
  return { bytes: photo.bytes, contentType: photo.mime };
}

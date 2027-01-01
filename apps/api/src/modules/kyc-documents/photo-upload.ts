// One identity photo in a multipart body → the bytes to store. Story 3.16 (DL6, F16; AC 5, AC 6 (a)), moved out of `handlers.ts` unchanged by Story 13.9a:
// the member's own upload and a field worker's upload into a draft take the same body, by the same rules, with the same codes and status.
//
// ⛔ A text field, a second file, another field name; ⛔ anything but a JPEG, decided by its magic bytes; metadata stripped; 10 MiB at most.
// ⛔ The server never reads text out of an image (I3).

import { IDENTITY_DOCUMENT_MAX_BYTES } from '@twt/contracts';
import type { FastifyRequest } from 'fastify';

import { BadRequestError, PayloadTooLargeError, UnsupportedMediaTypeError } from '../../http-errors.js';
import { stripPhotoMetadata } from '../../lib/photo-metadata.js';

/** The upload's ONE form field (AC 5 — the FormData's fields equal `['file']`). */
export const KYC_DOCUMENT_FILE_FIELD = 'file';

/** Per-request multipart limits: one file, ⛔ text fields; read 64 KiB past the cap so an over-cap file is SEEN as too large. */
const UPLOAD_LIMITS = { files: 1, fields: 0, parts: 1, fileSize: IDENTITY_DOCUMENT_MAX_BYTES + 64 * 1024 } as const;

export const PHOTO_UPLOAD_CODES = {
  unsupportedType: 'kyc_documents.unsupported_type',
  tooLarge: 'kyc_documents.too_large',
  empty: 'kyc_documents.empty',
  unreadable: 'kyc_documents.unreadable',
  fieldNotAllowed: 'kyc_documents.field_not_allowed',
  refused: 'kyc_documents.refused',
} as const;
const CODES = PHOTO_UPLOAD_CODES;

/** The safety scan refused the photo (Story 7.23): what the two callers answer. They scan, ⛔ this file: what they write in the audit line differs. */
export const photoRefused = (): BadRequestError => new BadRequestError('This photo cannot be accepted. Take it again', CODES.refused);

/** Read the ONE file part (`file`) — a text field, a second file or another field name is refused; the stream is drained. */
async function readUpload(request: FastifyRequest): Promise<{ bytes: Buffer; truncated: boolean }> {
  if (!request.isMultipart()) throw new BadRequestError('Expected a multipart/form-data body', CODES.fieldNotAllowed);
  let file: { bytes: Buffer; truncated: boolean } | null = null;
  let refused = false;
  try {
    for await (const part of request.parts({ limits: UPLOAD_LIMITS })) {
      if (part.type !== 'file' || part.fieldname !== KYC_DOCUMENT_FILE_FIELD || file !== null) {
        refused = true;
        if (part.type === 'file') part.file.resume();
        continue;
      }
      const bytes = await part.toBuffer();
      file = { bytes, truncated: part.file.truncated };
    }
  } catch (err) {
    const code = (err as { code?: string }).code;
    if (code === 'FST_REQ_FILE_TOO_LARGE') throw new PayloadTooLargeError('The photo is too large', CODES.tooLarge);
    if (code === 'FST_FILES_LIMIT' || code === 'FST_FIELDS_LIMIT' || code === 'FST_PARTS_LIMIT') {
      throw new BadRequestError('Send one photo only', CODES.fieldNotAllowed);
    }
    throw err;
  }
  if (refused) throw new BadRequestError('Send one photo only', CODES.fieldNotAllowed);
  if (file === null) throw new BadRequestError('No photo was sent', CODES.empty);
  return file;
}

/** The body — one JPEG, metadata stripped, within the cap (AC 6 (a)). Throws an `ApiError` for every body that is not that. */
export async function readIdentityPhoto(request: FastifyRequest): Promise<Uint8Array> {
  const file = await readUpload(request);
  if (file.truncated) throw new PayloadTooLargeError('The photo is too large', CODES.tooLarge);
  if (file.bytes.length === 0) throw new BadRequestError('No photo was sent', CODES.empty);
  // JPEG ONLY, by MAGIC BYTES (the camera's output) — decided before the strip, so a PNG is 415, ⛔ "unreadable".
  if (!(file.bytes[0] === 0xff && file.bytes[1] === 0xd8 && file.bytes[2] === 0xff)) {
    throw new UnsupportedMediaTypeError('Only a JPEG photo', CODES.unsupportedType);
  }
  const stripped = stripPhotoMetadata(new Uint8Array(file.bytes));
  if (!stripped.ok) {
    if (stripped.problem === 'photo_type') throw new UnsupportedMediaTypeError('Only a JPEG photo', CODES.unsupportedType);
    if (stripped.problem === 'photo_too_large') throw new PayloadTooLargeError('The photo is too large', CODES.tooLarge);
    throw new BadRequestError('The photo could not be read', CODES.unreadable);
  }
  if (stripped.mime !== 'image/jpeg') throw new UnsupportedMediaTypeError('Only a JPEG photo', CODES.unsupportedType);
  if (stripped.bytes.length > IDENTITY_DOCUMENT_MAX_BYTES) throw new PayloadTooLargeError('The photo is too large', CODES.tooLarge);
  return stripped.bytes;
}

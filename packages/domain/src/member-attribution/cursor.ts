// The people page's keyset cursor — Story 13.3b (Task 1.3; AC2; TR1).
//
// ⭐ The cursor carries the ATTRIBUTION ID ONLY: `{"a":"<uuid>"}`, base64url, ⛔ padding. A cursor is readable by whoever holds it, and
// one that carried `captured_at` would hand the worker the exact moment a person entered their code — a fact no ruling gives them
// (`-556` gives the code-entry DAY only as the start of a window the worker never sees). The page read resolves the anchor's position
// IN SQL, within the worker's own rows (`read.ts` — an explicit EXISTS first, so a foreign or unknown anchor is the same 400 as a
// malformed cursor).
//
// Decoded STRICTLY, in JS, before any SQL — the `decodeFieldWorkerCursor` steps (`field-worker/read.ts`): a length cap, the URL-safe
// alphabet and a canonical re-encode, fatal UTF-8 with the BOM kept in the text, a plain object with EXACTLY the key `a` whose text is
// the canonical `JSON.stringify`, `a` a lower-case UUID. A failed cast on the read transaction would abort it (25P02) — hence all of it.
// The error class is the field-worker list's (`FieldWorkerCursorInvalidError`) so the API answers the module's existing 400
// `field_worker.cursor_invalid`.

import { FieldWorkerCursorInvalidError } from '../field-worker/errors.js';
import type { MemberAttributionId } from '../ids/index.js';

/** The longest cursor `decodeAttributedCursor` accepts (a server-built one is 59 characters: `{"a":"<uuid>"}` is 44 bytes of JSON, 59 characters of base64url). */
export const ATTRIBUTED_CURSOR_MAX_LENGTH = 128;

const LOWER_UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const BASE64URL = /^[A-Za-z0-9_-]+$/;

/** The opaque cursor for a page's last line. */
export function encodeAttributedCursor(attributionId: MemberAttributionId): string {
  return Buffer.from(JSON.stringify({ a: attributionId }), 'utf8').toString('base64url');
}

/**
 * Decode a people-page cursor STRICTLY, before any SQL.
 *
 * @throws FieldWorkerCursorInvalidError
 */
export function decodeAttributedCursor(s: unknown): MemberAttributionId {
  const fail = (reason: string): never => {
    throw new FieldWorkerCursorInvalidError(reason);
  };
  if (typeof s !== 'string' || s.length < 1 || s.length > ATTRIBUTED_CURSOR_MAX_LENGTH) fail('length');
  const str = s as string;
  if (!BASE64URL.test(str) || str.length % 4 === 1) fail('alphabet');
  const bytes = Buffer.from(str, 'base64url');
  if (bytes.toString('base64url') !== str) fail('not canonical base64url');
  let text = '';
  try {
    text = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytes);
  } catch {
    fail('not utf-8');
  }
  let obj: unknown;
  try {
    obj = JSON.parse(text);
  } catch {
    fail('not json');
  }
  if (typeof obj !== 'object' || obj === null || Array.isArray(obj)) fail('not an object');
  const rec = obj as Record<string, unknown>;
  const keys = Object.keys(rec);
  if (keys.length !== 1 || keys[0] !== 'a') fail('keys');
  const a = rec['a'];
  if (typeof a !== 'string') fail('field types');
  if (text !== JSON.stringify({ a })) fail('not canonical json');
  if (!LOWER_UUID.test(a as string)) fail('attribution id');
  return a as MemberAttributionId;
}

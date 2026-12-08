// Story 13.3b (Task 1.3; AC2; TR1) — the people page's cursor, DB-free. It carries the attribution id ONLY (a `captured_at` in it would
// hand the worker the moment a person entered their code), and every malformed shape is refused BEFORE any SQL as the field-worker
// list's `FieldWorkerCursorInvalidError` (the API's existing 400 `field_worker.cursor_invalid`).

import { describe, expect, it } from 'vitest';

import { FieldWorkerCursorInvalidError } from '../../src/field-worker/errors.js';
import { memberAttributionId } from '../../src/ids/index.js';
import { ATTRIBUTED_CURSOR_MAX_LENGTH, decodeAttributedCursor, encodeAttributedCursor } from '../../src/member-attribution/index.js';
import { encodeFieldWorkerCursor } from '../../src/field-worker/read.js';
import { fieldWorkerId } from '../../src/ids/index.js';

const ID = memberAttributionId('6ba7b810-9dad-41d1-80b4-00c04fd430c8');
const b64 = (text: string): string => Buffer.from(text, 'utf8').toString('base64url');

describe('encode / decode', () => {
  it('round-trips; the cursor is base64url of exactly {"a":<id>} — no timestamp, no other key (TR1)', () => {
    const cursor = encodeAttributedCursor(ID);
    expect(cursor).toMatch(/^[A-Za-z0-9_-]+$/);
    expect(Buffer.from(cursor, 'base64url').toString('utf8')).toBe(`{"a":"${ID}"}`);
    expect(decodeAttributedCursor(cursor)).toBe(ID);
    expect(cursor.length).toBeLessThanOrEqual(ATTRIBUTED_CURSOR_MAX_LENGTH);
  });
});

describe('every malformed shape ⇒ FieldWorkerCursorInvalidError', () => {
  const valid = encodeAttributedCursor(ID);
  it.each<[string, unknown, string]>([
    ['not a string', 42, 'length'],
    ['empty', '', 'length'],
    ['too long', 'A'.repeat(ATTRIBUTED_CURSOR_MAX_LENGTH + 1), 'length'],
    ['standard base64 alphabet', `${valid}+/`, 'alphabet'],
    ['padding', `${valid}==`, 'alphabet'],
    ['not json', b64('not json'), 'not json'],
    ['an array', b64(JSON.stringify([ID])), 'not an object'],
    ['the worker list’s cursor (keys c, w)', encodeFieldWorkerCursor({ createdAtExact: '2026-11-04 10:15:30+00', fieldWorkerId: fieldWorkerId(ID) }), 'keys'],
    ['an extra key', b64(JSON.stringify({ a: ID, c: '2026-11-04 10:15:30+00' })), 'keys'],
    ['a non-string id', b64(JSON.stringify({ a: 7 })), 'field types'],
    ['whitespace in the json', b64(`{"a": "${ID}"}`), 'not canonical json'],
    ['an upper-case uuid', b64(JSON.stringify({ a: ID.toUpperCase() })), 'attribution id'],
    ['not a uuid', b64(JSON.stringify({ a: 'x' })), 'attribution id'],
    ['invalid utf-8', Buffer.from([0xff, 0xfe, 0xfd]).toString('base64url'), 'not utf-8'],
  ])('%s', (_name, input, reason) => {
    let thrown: unknown;
    try {
      decodeAttributedCursor(input);
    } catch (e) {
      thrown = e;
    }
    expect(thrown).toBeInstanceOf(FieldWorkerCursorInvalidError);
    expect((thrown as FieldWorkerCursorInvalidError).reason).toBe(reason);
  });
});

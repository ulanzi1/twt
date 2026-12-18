// AC6 — censoring (ADR-0050 contract 1.3; DL4 A). Every listed key, planted at every position, never reaches the
// written bytes; a non-listed key's sentinel DOES (positive control — footgun #73 (b)).
import { DrizzleQueryError } from 'drizzle-orm';
import pg from 'pg';
import { describe, expect, it } from 'vitest';

import {
  captureLogger,
  CENSOR_KEYS,
  CENSOR_STORED_FORM_STEMS,
  censorLogObject,
  isCensoredKey,
  REDACTED,
} from '../src/index.js';

class Holder {
  constructor(public readonly payload: Record<string, unknown>) {}
  get viaGetter(): string {
    return 'getter-value';
  }
}

/** A key → camelCase-ish spelling a call site would really use (the censor normalises, so any spelling works). */
const KEYS = [...CENSOR_KEYS];
const sentinelFor = (key: string, where: string): string => `SENTINEL-${where}-${key}`;

function realDrizzleError(sentinel: string): DrizzleQueryError {
  const pgError = new pg.DatabaseError(
    `duplicate key value violates unique constraint "x_uq" ${sentinel}-pgmsg`,
    100,
    'error',
  );
  Object.assign(pgError, {
    code: '23505',
    severity: 'ERROR',
    routine: '_bt_check_unique',
    constraint: 'member_auth_otps_mobile_uq',
    table: 'member_auth_otps',
    detail: `Key (mobile_blind_index)=(${sentinel}-detail) already exists.`,
    parameters: [`${sentinel}-parameters`],
  });
  return new DrizzleQueryError(
    `insert into "member_auth_otps" ("mobile_blind_index") values ($1) -- ${sentinel}-query`,
    [`${sentinel}-params`],
    pgError,
  );
}

describe('censor — every listed key at every position (AC6)', () => {
  it.each(KEYS)('%s', (key) => {
    const cap = captureLogger();
    const s = (where: string) => sentinelFor(key, where);

    cap.logger.info({ [key]: s('d1') }, 'depth 1');
    cap.logger.info({ a: { b: { c: { [key]: s('d4') } } } }, 'depth 4');
    cap.logger.info({ list: [{ ok: 1 }, { [key]: s('array') }] }, 'array element');
    cap.logger.info({ holder: new Holder({ [key]: s('instance') }) }, 'class instance');
    cap.logger.info({ instance: Object.assign(new Holder({}), { [key]: s('instance-own') }) }, 'own prop');
    cap.logger.child({ [key]: s('child') }).info('child binding');
    cap.logger.child({ component: 'x' }).child({ [key]: s('grandchild') }).info('child of child');
    // An Error's own `name` IS its type — so for the `name` key the planted cause is a plain object.
    const inner = key === 'name' ? { [key]: s('cause-obj') } : Object.assign(new Error('inner'), { [key]: s('cause-prop') });
    cap.logger.error({ err: new Error('outer', { cause: inner }) }, 'cause');
    cap.logger.error({ nested: { [key]: s('nested-obj'), deeper: new Error('x') } }, 'nested');
    // Stored forms too.
    cap.logger.info({ [`${key}Hash`]: s('hash'), [`${key}_ciphertext`]: s('ct'), [`${key}BlindIndex`]: s('bi') }, 'stored');

    const written = cap.text();
    expect(written).not.toContain(`SENTINEL-`);
    expect(written).toContain(REDACTED);
    expect(cap.lines()).toHaveLength(10);
  });

  it.each(CENSOR_STORED_FORM_STEMS)('stored-form-only stem %s: stored form censored, bare key kept', (stem) => {
    const cap = captureLogger();
    cap.logger.info({ [`${stem}Hash`]: 'SENTINEL-h', [`${stem}_ciphertext`]: 'SENTINEL-c', [stem]: 'BARE-KEPT' }, 'x');
    expect(cap.text()).not.toContain('SENTINEL-');
    expect(cap.text()).toContain('BARE-KEPT');
  });

  it('positive control: a NON-listed key at every position IS written', () => {
    const cap = captureLogger();
    cap.logger.info({ memberId: 'CTRL-d1', a: { b: { c: { claimId: 'CTRL-d4' } } } }, 'x');
    cap.logger.info({ list: [{ noteId: 'CTRL-array' }], holder: new Holder({ context: 'CTRL-instance' }) }, 'x');
    cap.logger.child({ pariwarId: 'CTRL-child' }).child({ component: 'CTRL-grandchild' }).info('x');
    const text = cap.text();
    for (const s of ['CTRL-d1', 'CTRL-d4', 'CTRL-array', 'CTRL-instance', 'CTRL-child', 'CTRL-grandchild']) {
      expect(text).toContain(s);
    }
  });

  it('matching is EXACT after normalising — ⛔ substring (`text` ≠ `context`, `note` ≠ `noteId`)', () => {
    expect(isCensoredKey('context')).toBe(false);
    expect(isCensoredKey('noteId')).toBe(false);
    expect(isCensoredKey('note')).toBe(false);
    expect(isCensoredKey('noteCiphertext')).toBe(true);
    expect(isCensoredKey('codeHash')).toBe(true);
    expect(isCensoredKey('code')).toBe(false);
    expect(isCensoredKey('mobile_blind_index')).toBe(true);
    expect(isCensoredKey('Mobile-Number')).toBe(true);
    expect(isCensoredKey('memberId')).toBe(false);
    expect(isCensoredKey('pariwarId')).toBe(false);
    expect(isCensoredKey('requestId')).toBe(false);
  });

  it("the caller's object is UNCHANGED after the call (copy-on-write)", () => {
    const cap = captureLogger();
    const input = { mobile: '9999999999', deep: { name: 'Asha', keep: 1 }, list: [{ email: 'a@b' }] };
    const snapshot = structuredClone(input);
    cap.logger.info(input, 'x');
    expect(input).toEqual(snapshot);
    // and the same reference comes back when nothing needs censoring
    const clean = { memberId: 'm', nested: { claimId: 'c' } };
    expect(censorLogObject(clean)).toBe(clean);
  });

  it('a cycle and an over-deep object are bounded', () => {
    const cap = captureLogger();
    const cyclic: Record<string, unknown> = { id: 1 };
    cyclic['self'] = cyclic;
    const deep = { l1: { l2: { l3: { l4: { l5: { l6: { l7: { mobile: 'SENTINEL-deep' } } } } } } } };
    cap.logger.info({ cyclic, deep }, 'x');
    expect(cap.text()).toContain('[Circular]');
    expect(cap.text()).toContain('[Truncated]');
    expect(cap.text()).not.toContain('SENTINEL-deep');
  });
});

describe('the err serializer (AC6 / D5)', () => {
  it('a REAL DrizzleQueryError: ⛔ message / query / params / detail / parameters; driver fields from its cause', () => {
    const cap = captureLogger();
    const err = realDrizzleError('SENTINEL-drz');
    cap.logger.error({ err }, 'insert failed');
    cap.logger.error({ error: err }, 'insert failed (error key)');
    cap.logger.error({ wrapped: new Error('wrapper', { cause: err }) }, 'wrapped');
    expect(cap.text()).not.toContain('SENTINEL-drz');
    const [line] = cap.lines();
    expect(line?.['err']).toEqual({
      type: 'DrizzleQueryError',
      code: '23505',
      constraint: 'member_auth_otps_mobile_uq',
      table: 'member_auth_otps',
      routine: '_bt_check_unique',
    });
  });

  it('a bare pg DatabaseError: driver fields only (SQLSTATE + severity)', () => {
    const cap = captureLogger();
    const err = realDrizzleError('SENTINEL-pg').cause as Error;
    cap.logger.error({ err }, 'x');
    expect(cap.text()).not.toContain('SENTINEL-pg');
    expect(cap.lines()[0]?.['err']).toMatchObject({ code: '23505', table: 'member_auth_otps' });
  });

  it('logger.error(err) AND logger.error({ err }) with no message write the TYPE, ⛔ err.message', () => {
    const cap = captureLogger();
    const err = realDrizzleError('SENTINEL-msg');
    cap.logger.error(err);
    cap.logger.error({ err });
    cap.logger.error({ error: err });
    expect(cap.text()).not.toContain('SENTINEL-msg');
    expect(cap.lines().map((l) => l.msg)).toEqual(['DrizzleQueryError', 'DrizzleQueryError', 'DrizzleQueryError']);
  });

  it('a non-driver TypeError keeps its message and stack; Node codes (EPIPE) are ⛔ driver errors', () => {
    const cap = captureLogger();
    cap.logger.error({ err: new TypeError('cannot read x of undefined') }, 'boom');
    const epipe = Object.assign(new Error('write EPIPE'), { code: 'EPIPE' });
    cap.logger.error({ err: epipe }, 'pipe');
    const [typeErr, pipe] = cap.lines();
    expect(typeErr?.['err']).toMatchObject({ type: 'TypeError', message: 'cannot read x of undefined' });
    expect((typeErr?.['err'] as { stack?: string }).stack).toContain('TypeError');
    expect(pipe?.['err']).toMatchObject({ type: 'Error', message: 'write EPIPE', code: 'EPIPE' });
  });

  it('a string under `error` passes unchanged; a plain object under `error` is censored', () => {
    const cap = captureLogger();
    cap.logger.error({ error: 'TypeError: boom', sqlstate: '23505' }, 'x');
    cap.logger.error({ error: { reason: 'r', mobile: 'SENTINEL-obj' } }, 'y');
    expect(cap.lines()[0]).toMatchObject({ error: 'TypeError: boom', sqlstate: '23505' });
    expect(cap.text()).not.toContain('SENTINEL-obj');
    expect(cap.text()).toContain('"reason":"r"');
  });

  it("a cause chain recurses through the same serializer (⛔ messageWithCauses joining)", () => {
    const cap = captureLogger();
    const err = new Error('outer', { cause: realDrizzleError('SENTINEL-chain') });
    cap.logger.error({ err }, 'x');
    expect(cap.text()).not.toContain('SENTINEL-chain');
    expect(cap.lines()[0]?.['err']).toMatchObject({
      type: 'Error',
      message: 'outer',
      cause: { type: 'DrizzleQueryError', code: '23505' },
    });
  });
});

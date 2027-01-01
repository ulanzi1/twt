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
  DRIZZLE_FAILED_QUERY_MARKER,
  isCensoredKey,
  MAX_NODES,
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
    // CR1-P7: the `Error` cause above is dropped by the serializer whatever the censor does — a PLAIN-object cause is the
    // leg that fails with the censor deleted.
    cap.logger.error({ err: new Error('outer-plain', { cause: { [key]: s('cause-plain') } }) }, 'plain cause');
    cap.logger.error({ nested: { [key]: s('nested-obj'), deeper: new Error('x') } }, 'nested');
    // Stored forms too.
    cap.logger.info({ [`${key}Hash`]: s('hash'), [`${key}_ciphertext`]: s('ct'), [`${key}BlindIndex`]: s('bi') }, 'stored');

    const written = cap.text();
    expect(written).not.toContain(`SENTINEL-`);
    expect(written).toContain(REDACTED);
    expect(cap.lines()).toHaveLength(11);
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

// ─── Review 14.7a CR1 ─────────────────────────────────────────────────────────────────────────────────────────

describe('req / res without a serializer (CR1-P1)', () => {
  class FakeRequest {
    readonly url = '/x';
  }

  it('a PLAIN object under req / res is censored; a class instance (a Fastify Request / Reply) is left to its serializer', () => {
    const cap = captureLogger();
    cap.logger.warn(
      {
        req: { method: 'GET', body: { mobile: 'SENTINEL-req' }, headers: { authorization: 'SENTINEL-auth' } },
        res: { statusCode: 200, body: { email: 'SENTINEL-res' } },
      },
      'plain',
    );
    cap.logger.info({ req: new FakeRequest() }, 'instance');
    expect(cap.text()).not.toContain('SENTINEL-');
    expect(cap.text()).toContain(REDACTED);
    const [plain, instance] = cap.lines();
    expect(plain?.['req']).toMatchObject({ method: 'GET' }); // control — a non-listed key under req IS written
    expect(instance?.['req']).toEqual({ url: '/x' }); // control — the class instance reached the serializer stage untouched
  });
});

describe('the logging path never throws or runs away (CR1-P2)', () => {
  it('a throwing own getter writes { censorFailed: true } and the line (⛔ the caller\'s catch block)', () => {
    const cap = captureLogger();
    const bad: Record<string, unknown> = { ok: 1 };
    Object.defineProperty(bad, 'boom', {
      enumerable: true,
      get() {
        throw new Error('getter boom');
      },
    });
    expect(() => cap.logger.error({ bad, mobile: 'SENTINEL-fail' }, 'after failure')).not.toThrow();
    const [line] = cap.lines();
    expect(line).toMatchObject({ msg: 'after failure', censorFailed: true });
    expect(cap.text()).not.toContain('SENTINEL-');
  });

  it('an error whose stack accessor throws writes { censorFailed: true } under err', () => {
    const cap = captureLogger();
    const err = new Error('broken stack');
    Object.defineProperty(err, 'stack', {
      get() {
        throw new Error('stack boom');
      },
    });
    expect(() => cap.logger.error({ err }, 'x')).not.toThrow();
    expect(cap.lines()[0]?.['err']).toEqual({ censorFailed: true });
  });

  it('a context reader that throws writes the line WITHOUT context', () => {
    const cap = captureLogger({
      context: () => {
        throw new Error('reader boom');
      },
    });
    expect(() => cap.logger.info('still written')).not.toThrow();
    expect(cap.lines()[0]).toMatchObject({ msg: 'still written' });
  });

  it('a shared-reference graph is walked within the node budget (⛔ once per path)', () => {
    let visits = 0;
    const leaf: Record<string, unknown> = {};
    Object.defineProperty(leaf, 'x', {
      enumerable: true,
      get() {
        visits++;
        return 1;
      },
    });
    let node: Record<string, unknown> = leaf;
    for (let level = 0; level < 3; level++) {
      const parent: Record<string, unknown> = {};
      for (let i = 0; i < 20; i++) parent[`k${i}`] = node; // 20 keys, ONE shared child → 20^3 paths to the leaf, ⛔ past MAX_DEPTH (6)
      node = parent;
    }
    const cap = captureLogger();
    cap.logger.info({ graph: node }, 'diamond');
    expect(visits).toBeGreaterThan(0); // control — the leaf IS reachable within the depth bound
    // The censor's walk (≤ MAX_NODES) plus pino's own JSON.stringify of the copy-on-write result (the unchanged, already-
    // visited subtrees) — ⛔ 20^3 = 8000 per level without the budget (160 000 leaf reads).
    expect(visits).toBeLessThanOrEqual(2 * MAX_NODES);
    expect(cap.text()).toContain('[Truncated]');
    expect(cap.lines()).toHaveLength(1);
  });
});

describe('setBindings is censored like child (CR1-P4)', () => {
  it('a Tier-1 key set after the fact never reaches a later line; a non-listed key does', () => {
    const cap = captureLogger();
    const child = cap.logger.child({ component: 'x' });
    child.setBindings({ mobile: 'SENTINEL-sb', claimId: 'KEPT-sb' });
    child.info('after setBindings');
    cap.logger.setBindings({ email: 'SENTINEL-root' });
    cap.logger.info('root after');
    expect(cap.text()).not.toContain('SENTINEL-');
    expect(cap.text()).toContain('KEPT-sb');
  });
});

describe('a reserved key is written once (CR1-P5)', () => {
  it('a caller key named like a line field is renamed data_<key>; the line keeps its own', () => {
    const cap = captureLogger({ service: 'api' });
    cap.logger.info({ severity: 'DEBUG', level: 'x', time: 5, service: 'razorpay', logClass: 'public' }, 'reserved');
    cap.logger.child({ service: 'bound' }).info('child');
    for (const raw of cap.raw()) {
      for (const k of ['level', 'severity', 'time', 'service', 'logClass']) {
        expect(raw.match(new RegExp(`"${k}"`, 'g'))).toHaveLength(1);
      }
    }
    const [first, second] = cap.lines();
    expect(first).toMatchObject({ severity: 'INFO', service: 'api', logClass: 'api', level: 30 });
    expect(first).toMatchObject({ data_severity: 'DEBUG', data_service: 'razorpay', data_logClass: 'public', data_level: 'x' });
    expect(second).toMatchObject({ service: 'api', data_service: 'bound' });
  });
});

describe("Drizzle's failed-query text is scrubbed wherever the logger writes free text (review 14.7a D1 — option A)", () => {
  it('PIN: a REAL DrizzleQueryError\'s message starts with the marker — a drizzle upgrade that changes it fails HERE', () => {
    const err = realDrizzleError('SENTINEL-pin');
    expect(err.message.startsWith(DRIZZLE_FAILED_QUERY_MARKER)).toBe(true);
    expect(err.message).toContain('SENTINEL-pin-params'); // the thing the scrub exists for is really in the message
    expect(String(err)).toContain(DRIZZLE_FAILED_QUERY_MARKER);
  });

  it('an alarm string built from String(err) / err.message, a reason field, an error-key string, a re-wrapped error: ⛔ the SQL and the params', () => {
    const cap = captureLogger();
    const drizzleErr = realDrizzleError('SENTINEL-free');
    cap.logger.warn(`[jobs] reconciliation: write failed for pool p-1 — ${String(drizzleErr)}`); // msg only
    cap.logger.warn({ component: 'jobs' }, `audit failed — ${drizzleErr.message}`); // (obj, msg)
    cap.logger.warn({ reason: String(drizzleErr), nested: { why: drizzleErr.message } }, 'fields');
    cap.logger.error({ error: String(drizzleErr) }, 'error-key string');
    cap.logger.error({ err: new Error(`wrapped: ${drizzleErr.message}`) }, 'rewrapped'); // a NON-driver error quoting it
    cap.logger.warn('format %s', String(drizzleErr)); // a format argument
    expect(cap.text()).not.toContain('SENTINEL-free');
    expect(cap.text()).not.toContain('insert into'); // the SQL text
    const lines = cap.lines();
    expect(lines).toHaveLength(6);
    expect(lines[0]?.msg).toContain(`${DRIZZLE_FAILED_QUERY_MARKER} ${REDACTED}`);
    expect(lines[0]?.msg).toContain('reconciliation: write failed for pool p-1'); // the part BEFORE the marker is kept
    expect(lines[2]).toMatchObject({ reason: expect.stringContaining(`${DRIZZLE_FAILED_QUERY_MARKER} ${REDACTED}`) });
    expect((lines[4]?.['err'] as { message: string }).message).toBe(`wrapped: ${DRIZZLE_FAILED_QUERY_MARKER} ${REDACTED}`);
  });

  it('CONTROL: free text without the marker is written unchanged (the scrub is not a blanket redaction)', () => {
    const cap = captureLogger();
    cap.logger.warn('failed to query the pool (statement timeout)');
    cap.logger.warn({ reason: 'Failed to query: nothing to do with drizzle' }, 'x'); // "Failed to query" ≠ the marker
    cap.logger.error({ err: new TypeError('cannot read x of undefined') }, 'boom');
    expect(cap.lines()[0]?.msg).toBe('failed to query the pool (statement timeout)');
    expect(cap.lines()[1]).toMatchObject({ reason: 'Failed to query: nothing to do with drizzle' });
    expect(cap.lines()[2]?.['err']).toMatchObject({ message: 'cannot read x of undefined' });
  });

  it('the caller\'s string / object is unchanged (copy-on-write)', () => {
    const cap = captureLogger();
    const input = { reason: `Failed query: select 1\nparams: SENTINEL-cow` };
    const snapshot = structuredClone(input);
    cap.logger.info(input, 'x');
    expect(input).toEqual(snapshot);
  });
});

// ─── Review 14.7a round 2 (the patches) ────────────────────────────────────────────────────────────────────

describe('format arguments are censored BEFORE pino formats them (CR2-P39)', () => {
  it('%s with an error, %s with a string, %j with an object, a merge object + format args: ⛔ the SQL, the params, the mobile', () => {
    const cap = captureLogger();
    const drizzleErr = realDrizzleError('SENTINEL-fmt');
    cap.logger.warn('job failed: %s', drizzleErr);
    cap.logger.warn('job failed: %s', String(drizzleErr));
    cap.logger.warn('payload %j', { mobile: 'SENTINEL-fmt-mobile', claimId: 'KEPT-fmt' });
    (cap.logger.warn as (...a: unknown[]) => void)({ component: 'x' }, 'merge %j and %s', { email: 'SENTINEL-fmt-email' }, drizzleErr.message);
    expect(cap.text()).not.toContain('SENTINEL-fmt');
    expect(cap.text()).not.toContain('insert into');
    const lines = cap.lines();
    expect(lines).toHaveLength(4);
    expect(String(lines[2]?.msg)).toContain('KEPT-fmt'); // control: a non-listed key in a %j argument IS written
    expect(String(lines[2]?.msg)).toContain(REDACTED);
  });

  it('CONTROL: an ordinary format string is written as before', () => {
    const cap = captureLogger();
    cap.logger.info('pool %s took %d ms', 'p-1', 42);
    expect(cap.lines()[0]?.msg).toBe('pool p-1 took 42 ms');
  });
});

describe('req / res that are NOT a class instance are censored (CR2-P40)', () => {
  it('an array and a string under req / res, ⛔ the mobile and the SQL', () => {
    const cap = captureLogger();
    cap.logger.warn({ req: [{ mobile: 'SENTINEL-arr' }, { claimId: 'KEPT-arr' }] }, 'array');
    cap.logger.warn({ res: 'Failed query: select 1\nparams: SENTINEL-str' }, 'string');
    expect(cap.text()).not.toContain('SENTINEL-');
    expect(cap.lines()[0]).toMatchObject({ req: [{ mobile: REDACTED }, { claimId: 'KEPT-arr' }] });
  });
});

describe('a non-string error message / stack is censored (CR2-P41)', () => {
  it('an object assigned as message, an array as stack', () => {
    const cap = captureLogger();
    const err = Object.assign(new Error('x'), { message: { a: 'Failed query: S', mobile: 'SENTINEL-msgobj', claimId: 'KEPT-msgobj' }, stack: ['Failed query: SENTINEL-stackarr'] });
    cap.logger.error({ err }, 'odd error');
    expect(cap.text()).not.toContain('SENTINEL-');
    expect((cap.lines()[0]?.['err'] as { message: { claimId: string } }).message.claimId).toBe('KEPT-msgobj');
  });
});

describe('the data_<key> rename never overwrites a caller key (CR2-P43)', () => {
  it('{ severity, data_severity } keeps BOTH values', () => {
    const cap = captureLogger();
    cap.logger.info({ severity: 'b', data_severity: 'a' }, 'collide');
    expect(cap.lines()[0]).toMatchObject({ severity: 'INFO', data_severity: 'a', data_data_severity: 'b' });
  });
});

describe('a log call never throws, even from the hook that precedes the censor (CR2-P44)', () => {
  it('a revoked Proxy as the first argument, and a getter that throws under err', () => {
    const cap = captureLogger();
    const { proxy, revoke } = Proxy.revocable({}, {});
    revoke();
    expect(() => (cap.logger.error as (...a: unknown[]) => void).call(cap.logger, proxy, 'x')).not.toThrow();
    const hostile = {
      get err(): never {
        throw new Error('getter boom');
      },
    };
    expect(() => cap.logger.error(hostile, 'y')).not.toThrow();
    expect(cap.lines()).toEqual([expect.objectContaining({ censorFailed: true }), expect.objectContaining({ censorFailed: true })]);
  });
});

describe('the secret that proves a request came through Cloudflare (Story 14.10, AC4.3)', () => {
  it.each(['x-twt-edge-auth', 'X-Twt-Edge-Auth', 'EDGE_AUTH_SECRET', 'edgeAuthSecret'])('⛔ %s is censored', (key) => {
    const cap = captureLogger();
    cap.logger.info({ headers: { [key]: 'SENTINEL-edge' } }, 'x');
    expect(cap.text()).not.toContain('SENTINEL-');
  });

  it.each(['edgeReason', 'edge', 'edgeAuth'])('control: %s is written (whole names are compared)', (key) => {
    const cap = captureLogger();
    cap.logger.info({ [key]: 'KEPT' }, 'x');
    expect(cap.text()).toContain('KEPT');
  });
});

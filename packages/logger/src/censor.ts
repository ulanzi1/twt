// The censor and the `err` serializer — ADR-0050 contract 1.3 (Story 14.7a, DL4 A).
//
// pino's ORDER (10.3.1 `lib/tools.js` `_asJson`): `formatters.log(obj)` runs FIRST, then `serializers[key]` per
// top-level key. So the censor (installed as `formatters.log`) sees the RAW Fastify `Request` / `Reply` and raw
// `Error`s: it must ⛔ mutate (a mutation would rewrite the live `request.body`), it LEAVES the keys a serializer
// owns (`req`, `res`, `err`, `error`) to that serializer, and it routes an error-like value found at any OTHER
// position to `serializeError`. Child BINDINGS bypass `formatters.log` — `create-logger.ts` wraps `child`.
//
// A censor reads KEYS. Free text (`msg`, an error's `message`) is never seen — so ⛔ message string is built from a
// member's input or a decrypted value (TR3), and a DRIVER error's `message` / `detail` / `query` / `params` are
// never written (D5: they carry ciphertext, blind indexes and bound parameters).

import { CENSOR_KEYS, CENSOR_STORED_FORM_STEMS, STORED_FORM_SUFFIXES } from './censor-keys.js';

export const REDACTED = '[REDACTED]';
export const MAX_DEPTH = 6;
const TRUNCATED = '[Truncated]';
const CIRCULAR = '[Circular]';

/**
 * One call's node budget (review 14.7a CR1-P2b). `seen` tracks ANCESTORS only (a shared reference is not a cycle), so a
 * shared-reference graph — a logged `socket` / `pool` / diamond — is otherwise walked once per path. Past the budget a
 * value is written as `[Truncated]`.
 */
export const MAX_NODES = 5000;
export interface Budget {
  left: number;
}

/** What a failed censor writes in place of the call object / bindings / error (fail CLOSED — CR1-P2a). */
const CENSOR_FAILED = { censorFailed: true } as const;

/**
 * Drizzle's failed-query message is `Failed query: <sql>\nparams: <bound values>` (`drizzle-orm/errors.js`): the SQL and
 * the parameters (ciphertext, blind indexes) are exactly what a log must never carry (D5). The `err` serializer never
 * writes a DRIVER error's message, but a `String(err)` / `err.message` BUILT INTO an alarm string, a `reason:` field or a
 * re-wrapped `new Error('x: ' + err.message)` is free text no key-name censor can see (review 14.7a D1 — option A).
 * A pin test builds a REAL `DrizzleQueryError` and asserts its message starts with this marker, so an upgrade that changes
 * the format fails a test instead of silently reopening the path.
 */
export const DRIZZLE_FAILED_QUERY_MARKER = 'Failed query:';

/** Cuts a string at {@link DRIZZLE_FAILED_QUERY_MARKER}: the marker stays, everything after it is `[REDACTED]`. */
export function scrubFreeText(text: string): string {
  const at = text.indexOf(DRIZZLE_FAILED_QUERY_MARKER);
  return at === -1 ? text : `${text.slice(0, at)}${DRIZZLE_FAILED_QUERY_MARKER} ${REDACTED}`;
}

/**
 * The fields a line carries itself (pino's `level` + `severity`, `time`, the bindings `service` + `logClass`). A caller or
 * context key of the same name would write a SECOND copy; under last-wins parsing it could hide an ERROR or reroute a
 * line to another class's bucket (CR1-P5). `formatters.log` renames such a key `data_<key>` — a caller key, a binding and a
 * context key alike (pino merges the mixin's result into the call object before `formatters.log` runs).
 */
export const RESERVED_LOG_KEYS: ReadonlySet<string> = new Set(['level', 'severity', 'time', 'service', 'logClass']);

/** Keys whose top-level value is left to the pino serializer of the same name. */
export const SERIALIZER_OWNED_KEYS: ReadonlySet<string> = new Set(['req', 'res', 'err', 'error']);

const BARE = new Set(CENSOR_KEYS);
const STORED = new Set<string>();
for (const stem of [...CENSOR_KEYS, ...CENSOR_STORED_FORM_STEMS]) {
  for (const suffix of STORED_FORM_SUFFIXES) STORED.add(stem + suffix);
}

export function normaliseKey(key: string): string {
  return key.toLowerCase().replace(/[_-]/g, '');
}

/** True when a log key must be censored (DL4 A's matching rule — exact, ⛔ substring). */
export function isCensoredKey(key: string): boolean {
  const k = normaliseKey(key);
  return BARE.has(k) || STORED.has(k);
}

export function isErrorLike(value: unknown): value is Error {
  if (value instanceof Error) return true;
  if (value === null || typeof value !== 'object') return false;
  const own = Object.prototype.hasOwnProperty;
  return own.call(value, 'message') && own.call(value, 'stack');
}

function isPlainObject(value: object): boolean {
  const proto = Object.getPrototypeOf(value) as unknown;
  return proto === Object.prototype || proto === null;
}

function passesAsIs(value: object): boolean {
  return (
    value instanceof Date ||
    Buffer.isBuffer(value) ||
    ArrayBuffer.isView(value) ||
    typeof (value as { toJSON?: unknown }).toJSON === 'function'
  );
}

/**
 * Censor ANY value. Copy-on-write: returns the SAME reference when nothing under it changed, a new object or
 * array otherwise — the caller's object is never mutated.
 */
export function censorValue(
  value: unknown,
  depth = 0,
  seen: WeakSet<object> = new WeakSet(),
  budget: Budget = { left: MAX_NODES },
): unknown {
  if (typeof value === 'string') return scrubFreeText(value);
  if (value === null || typeof value !== 'object') return value;
  if (isErrorLike(value)) return serializeError(value, depth, seen, budget);
  if (passesAsIs(value)) return value;
  if (depth >= MAX_DEPTH) return TRUNCATED;
  if (seen.has(value)) return CIRCULAR;
  if (--budget.left < 0) return TRUNCATED;
  seen.add(value);
  try {
    if (Array.isArray(value)) {
      let out: unknown[] | undefined;
      for (let i = 0; i < value.length; i++) {
        const before: unknown = value[i];
        const after = censorValue(before, depth + 1, seen, budget);
        if (after !== before) {
          out ??= value.slice();
          out[i] = after;
        }
      }
      return out ?? value;
    }
    // A class instance is logged as its OWN ENUMERABLE properties — what `JSON.stringify` writes anyway —
    // censored like a plain object (⛔ a blind spot for an instance holding a Tier-1 field).
    const plain = isPlainObject(value);
    let out: Record<string, unknown> | undefined = plain ? undefined : {};
    for (const key of Object.keys(value)) {
      const before = (value as Record<string, unknown>)[key];
      const after = isCensoredKey(key) ? REDACTED : censorValue(before, depth + 1, seen, budget);
      if (out !== undefined) {
        out[key] = after;
      } else if (after !== before) {
        out = { ...(value as Record<string, unknown>) };
        out[key] = after;
      }
    }
    return out ?? value;
  } finally {
    seen.delete(value);
  }
}

/**
 * A class INSTANCE (a Fastify `Request` / `Reply`): a non-null object that is neither a plain object nor an array. Only such a
 * value under `req` / `res` is left to a serializer — an array, a string or a plain object there has none (CR2-P40).
 */
function isClassInstance(value: unknown): boolean {
  return value !== null && typeof value === 'object' && !Array.isArray(value) && !isPlainObject(value);
}

/**
 * The `formatters.log` censor: the top-level object of one log call. Keys a serializer owns are left untouched
 * (the serializer runs next and needs the raw value — Fastify's `req` serializer reads `url` / `ip` through
 * prototype getters). ⚠ `req` / `res` are left ONLY when the value is a class instance: `createLogger` registers no
 * `req` / `res` serializer, so a plain object, an array or a string under them is censored like any other key
 * (CR1-P1, CR2-P40). A reserved key is renamed `data_<key>` (CR1-P5). Never throws: a failure writes `{ censorFailed: true }`
 * (CR1-P2a — a log call must never throw, and an uncensored fallback would leak).
 */
export function censorLogObject(obj: Record<string, unknown>): Record<string, unknown> {
  try {
    let out: Record<string, unknown> | undefined;
    const seen = new WeakSet<object>([obj]);
    const budget: Budget = { left: MAX_NODES };
    for (const key of Object.keys(obj)) {
      const before = obj[key];
      let after: unknown;
      if (isCensoredKey(key)) after = REDACTED;
      else if (key === 'req' || key === 'res' ? isClassInstance(before) : SERIALIZER_OWNED_KEYS.has(key)) after = before;
      else after = censorValue(before, 1, seen, budget);
      let target = key;
      if (RESERVED_LOG_KEYS.has(key)) {
        target = `data_${key}`;
        // A caller's own `data_<key>` is never overwritten (CR2-P43): prefix again until the name is free.
        while (Object.prototype.hasOwnProperty.call(obj, target)) target = `data_${target}`;
      }
      if (after !== before || target !== key) {
        out ??= { ...obj };
        if (target !== key) delete out[key];
        out[target] = after;
      }
    }
    return out ?? obj;
  } catch {
    return { ...CENSOR_FAILED };
  }
}

/** Child bindings (`logger.child({ … })`) — censored before pino pre-serialises them (G21). */
export function censorBindings(bindings: Record<string, unknown>): Record<string, unknown> {
  return censorLogObject(bindings);
}

// ─── The `err` serializer ──────────────────────────────────────────────────────────────────────────────────────

const SQLSTATE = /^[0-9A-Z]{5}$/;

/**
 * A pg driver error: a SQLSTATE-shaped `code` TOGETHER with `severity` or `routine` (⛔ `code` alone — Node's
 * `EPIPE` / `EPERM` are five characters too). Detected by SHAPE, ⛔ `instanceof` (packages load their own copies).
 */
export function isPgDriverError(err: object): boolean {
  const e = err as Record<string, unknown>;
  return (
    typeof e['code'] === 'string' &&
    SQLSTATE.test(e['code']) &&
    (typeof e['severity'] === 'string' || typeof e['routine'] === 'string')
  );
}

/**
 * drizzle-orm 0.45.2's `DrizzleQueryError` never sets `name` (`e.name === 'Error'`), carries own `query` +
 * `params`, embeds both in its `message`, and holds the pg error on `cause`.
 */
export function isDrizzleQueryError(err: object): boolean {
  const own = Object.prototype.hasOwnProperty;
  return (
    (err as { constructor?: { name?: unknown } }).constructor?.name === 'DrizzleQueryError' ||
    (own.call(err, 'query') && own.call(err, 'params'))
  );
}

/** The type name written for an error: the constructor's name unless it is the generic `Error` / `Object`. */
export function errorTypeName(err: object): string {
  const ctor = (err as { constructor?: { name?: unknown } }).constructor?.name;
  if (typeof ctor === 'string' && ctor !== '' && ctor !== 'Error' && ctor !== 'Object') return ctor;
  const name = (err as { name?: unknown }).name;
  return typeof name === 'string' && name !== '' ? name : 'Error';
}

const DRIVER_FIELDS = ['code', 'constraint', 'table', 'column', 'routine'] as const;

function driverFields(source: Record<string, unknown>, out: Record<string, unknown>): void {
  for (const field of DRIVER_FIELDS) {
    const v = source[field];
    if (typeof v === 'string' || typeof v === 'number') out[field] = v;
  }
}

/**
 * OWN code (⛔ pino-std-serializers' `messageWithCauses` / `stackWithCauses` — they JOIN a nested driver error's
 * message into the outer one). A driver error logs `{ type, code, constraint, table, column, routine }` — ⛔
 * `message`, `detail`, `query`, `params`, `where`, `stack`. Any other error logs `{ type, message, stack, code? }`
 * and its `cause` through this same function.
 */
export function serializeError(
  err: unknown,
  depth = 0,
  seen: WeakSet<object> = new WeakSet(),
  budget: Budget = { left: MAX_NODES },
): unknown {
  if (typeof err === 'string') return scrubFreeText(err); // a string under `error` (G15) is free text too
  if (err === null || typeof err !== 'object') return err;
  if (!isErrorLike(err)) return censorValue(err, depth, seen, budget);
  if (depth >= MAX_DEPTH) return TRUNCATED;
  if (seen.has(err)) return CIRCULAR;
  if (--budget.left < 0) return TRUNCATED;
  seen.add(err);
  try {
    const e = err as unknown as Record<string, unknown>;
    const type = errorTypeName(err);
    if (isDrizzleQueryError(err)) {
      const out: Record<string, unknown> = { type };
      const cause = e['cause'];
      if (cause !== null && typeof cause === 'object') driverFields(cause as Record<string, unknown>, out);
      return out;
    }
    if (isPgDriverError(err)) {
      const out: Record<string, unknown> = { type };
      driverFields(e, out);
      return out;
    }
    const message = e['message'];
    const stack = e['stack'];
    // A non-string `message` / `stack` (an object a caller assigned) is free text too: through the censor, ⛔ raw (CR2-P41).
    const out: Record<string, unknown> = {
      type,
      message: typeof message === 'string' ? scrubFreeText(message) : censorValue(message, depth + 1, seen, budget),
      stack: typeof stack === 'string' ? scrubFreeText(stack) : censorValue(stack, depth + 1, seen, budget),
    };
    const code = e['code'];
    if (typeof code === 'string' || typeof code === 'number') out['code'] = code;
    const cause = e['cause'];
    if (cause !== undefined) out['cause'] = serializeError(cause, depth + 1, seen, budget);
    return out;
  } finally {
    seen.delete(err);
  }
}

/** The serializer installed for `err` and `error`: a non-object passes unchanged (a string under `error`). */
export function errSerializer(value: unknown): unknown {
  try {
    return serializeError(value);
  } catch {
    return { ...CENSOR_FAILED }; // a throwing `message` / `stack` accessor must not throw out of a log call (CR1-P2a)
  }
}

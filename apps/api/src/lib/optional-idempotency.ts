// An OPTIONAL `Idempotency-Key` for an admin write — Story 11b.24 (AC 5, 6; decisions `2026-09-05-201` cl.2-3, `2026-12-26-668`).
//
// TWO SHAPES. ⛔ Other modules keep their own; do not move them here in passing.
//   · {@link withOptionalIdempotency} — the masking schedule and the two contribution-amount writes. The answer is recorded AFTER the
//     commit. Between the two a second run is possible, and the write's VERSION CHECK is what refuses it.
//   · {@link withIdempotencyInTx} — the drive-target reveal (Story 11b.18). It has no version check, by ruling (`2026-09-06-203` cl.5),
//     so a second run would replace a decision made in between. The answer is recorded INSIDE the write's transaction instead: see there.
//
// ⭐ THE CONTRACT OF `withOptionalIdempotency`: `run` HAS COMMITTED when it resolves, and has changed NOTHING when it throws. The
// result is recorded AFTER the commit, so a replay can never describe a write that did not land.
//   · `run` throws          ⇒ the key is freed; the same key may be tried again.
//   · only the record fails ⇒ the change IS saved. It is logged, the key is freed and the real answer is returned. A second press
//                             then runs again and is refused by the version check: nothing is saved twice. ⛔ So a write without a
//                             version check must not use this shape.
//   · no header             ⇒ `run`, exactly as before (`-201` cl.3, opt-in).
//
// ⚠ The caller checks the key BEFORE its `expectedVersion` (`-201` cl.2): a person's own retry carries the old version, and must get
// the first answer, ⛔ not "this has changed".
//
// ⚠ THE KEY IS NOT TIED TO THE BODY (`-201` cl.3 names route + scope + Pariwar only; the shared store's behaviour, recorded in
// `deferred-work.md`). The same key with a DIFFERENT body gets the first answer, and the second change is ⛔ not made. A caller must
// make a new key for a changed body; the admin pages do (`attemptKey`). `fixed-amount.spec.ts` and the masking `admin.spec.ts` pin it.
//
// ⚠ TWO WINDOWS (code review 2026-12-27; the `data-protection/handlers.ts` split). A claim holds for `CLAIM_TTL_SECONDS` while its
// request runs, so a key whose process died says "still being saved" for minutes, ⛔ not for a day. Once the answer is recorded it
// is replayed for `REPLAY_TTL_SECONDS`. A claim that is taken over after it expired runs again. When the first run did
// commit, the version check refuses the second: nothing is saved twice. (`withIdempotencyInTx` keeps the second run out by a lock.)
//
// ⚠ Claim BEFORE opening a scope transaction where the route opens its own: the store takes its own connection.

import { idempotency } from '@twt/domain';
import type { FastifyRequest } from 'fastify';

import { BadRequestError, ConflictError } from '../http-errors.js';
import { closeScopeTx } from '../modules/multi-tenant/scope-tx.js';
import type { ScopeTx } from '../types.js';
import { CommitOutcomeUnknownError } from './settled-commit.js';

/** How long a claim holds while its request runs. It must exceed the handler's runtime; a dead claim blocks only this long. */
const CLAIM_TTL_SECONDS = 300;
/** How long a recorded answer is replayed for the same key. An operator's or a proxy's retry lands well inside this. */
const REPLAY_TTL_SECONDS = 24 * 60 * 60;
const MAX_KEY_LENGTH = 255;

export interface OptionalIdempotencyOptions {
  /** Route + Pariwar, so two tenants (or two routes) can never meet on one client key. */
  readonly namespace: string;
  readonly invalidCode: string;
  readonly inProgressCode: string;
}

/** The usable key, or `null` when the header is absent. A header that is there but unusable is a 400, ⛔ never ignored: the caller
 *  believes the write is protected. */
function readKey(request: FastifyRequest, invalidCode: string): string | null {
  const header = request.headers['idempotency-key'];
  if (header === undefined) return null;
  // Node joins a repeated header into one string, "a, b", so the COMMA is how a repeated key is seen; an array is what the type
  // allows and Node does ⛔ not produce for this header.
  const key = (Array.isArray(header) ? header.join(',') : header).trim();
  if (key === '') {
    throw new BadRequestError('Idempotency-Key was sent but is empty — send a value, or omit the header', invalidCode);
  }
  if (key.includes(',')) {
    throw new BadRequestError('Idempotency-Key must be one value without a comma', invalidCode);
  }
  if (key.length > MAX_KEY_LENGTH) {
    throw new BadRequestError(`Idempotency-Key is too long — at most ${String(MAX_KEY_LENGTH)} characters`, invalidCode);
  }
  return key;
}

/**
 * Refuse an unusable `Idempotency-Key` (400) as the handler's FIRST step. For a route whose handler has refusals of its own before
 * it calls {@link withOptionalIdempotency}: a bad key must then be a 400 with no audit line, whatever the handler would have refused
 * (AC 6). ⚠ The route's hooks (session, scope, permission, step-up) and the body's validation still come before any handler.
 */
export function assertUsableIdempotencyKey(request: FastifyRequest, invalidCode: string): void {
  readKey(request, invalidCode);
}

const inProgress = (options: OptionalIdempotencyOptions): ConflictError =>
  new ConflictError('A change with this Idempotency-Key is still being saved — wait and try again', options.inProgressCode);

/** Claim `key`, or answer for the request that has it: its recorded result, or a 409 while it is still being saved. */
async function claimOrReplay<T extends object>(
  store: idempotency.KeyedStore,
  key: string,
  options: OptionalIdempotencyOptions,
): Promise<{ replay: T } | null> {
  if ((await store.claim(key, CLAIM_TTL_SECONDS)) !== 'already_claimed') return null;
  const stored = await store.getResult(key);
  if (stored !== null) return { replay: stored as T };
  throw inProgress(options);
}

const freeKey = (request: FastifyRequest, store: idempotency.KeyedStore, key: string): Promise<void> =>
  store.release(key).catch((err: unknown) => {
    request.log.error({ err }, 'optional-idempotency: the key could not be freed; it stays busy until it expires');
  });

/** ⚠ `T extends object`: the store reads a recorded `null` as "no answer yet", so a `run` that returned nothing could never be replayed. */
export async function withOptionalIdempotency<T extends object>(
  request: FastifyRequest,
  store: idempotency.KeyedStore,
  options: OptionalIdempotencyOptions,
  run: () => Promise<T>,
): Promise<T> {
  const clientKey = readKey(request, options.invalidCode);
  if (clientKey === null) return run();

  const key = `${options.namespace}:${clientKey}`;
  const earlier = await claimOrReplay<T>(store, key, options);
  if (earlier !== null) return earlier.replay;

  let result: T;
  try {
    result = await run();
  } catch (err) {
    await freeKey(request, store, key);
    throw err;
  }
  try {
    await store.recordResult(key, result, { extendTtlSeconds: REPLAY_TTL_SECONDS });
  } catch (err) {
    request.log.error({ err }, 'optional-idempotency: the change is saved, but its result could not be recorded');
    await freeKey(request, store, key);
  }
  return result;
}

/**
 * The same optional key for a write with NO version check: the change and its recorded answer commit TOGETHER, in `scopeTx`, so within
 * the replay window one key is one write (Story 11b.18, code review 2026-12-28).
 *
 * ⭐ `run` MUST call `record(answer)` on its way to the COMMIT, before it, and must commit `scopeTx` itself. With no header `record`
 * does nothing.
 *   · The key's row is locked in `scopeTx` before `run` starts. A retry that takes over an expired claim waits for that lock, then
 *     reads the first answer; it does ⛔ not run. If the first run was undone, the retry runs.
 *   · `run` throws ⇒ `scopeTx` is rolled back FIRST (the lock would keep `release` waiting for ever), then the key is freed.
 *   · `run` throws {@link CommitOutcomeUnknownError} ⇒ the key is ⛔ NOT freed: the change may stand. If it does, its answer is recorded
 *     with it and a retry reads it. If not, a retry runs once the claim has expired.
 */
export async function withIdempotencyInTx<T extends object>(
  request: FastifyRequest,
  store: idempotency.KeyedStore,
  options: OptionalIdempotencyOptions,
  scopeTx: ScopeTx,
  run: (record: (answer: T) => Promise<void>) => Promise<T>,
): Promise<T> {
  const clientKey = readKey(request, options.invalidCode);
  if (clientKey === null) return run(() => Promise.resolve());

  const key = `${options.namespace}:${clientKey}`;
  const earlier = await claimOrReplay<T>(store, key, options);
  if (earlier !== null) return earlier.replay;

  try {
    const held = await idempotency.holdClaimInTx(scopeTx.client, key);
    if (held.state === 'completed') return held.result as T; // the request whose claim had expired finished after all
    if (held.state === 'gone') throw inProgress(options); // somebody else took it over and freed it: this one may not run unkeyed
    return await run((answer) =>
      idempotency.recordResultInTx(scopeTx.client, key, answer, { extendTtlSeconds: REPLAY_TTL_SECONDS }),
    );
  } catch (err) {
    await closeScopeTx(scopeTx, false);
    if (!(err instanceof CommitOutcomeUnknownError)) await freeKey(request, store, key);
    throw err;
  }
}

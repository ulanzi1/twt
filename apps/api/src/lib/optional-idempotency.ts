// An OPTIONAL `Idempotency-Key` for an admin write — Story 11b.24 (AC 5, 6; decisions `2026-09-05-201` cl.2-3, `2026-12-26-668`).
//
// Used by the masking schedule and the two contribution-amount writes. ⛔ Other modules keep their own; do not move them here in
// passing.
//
// ⭐ THE CONTRACT: `run` HAS COMMITTED when it resolves, and has changed NOTHING when it throws. The result is recorded AFTER the
// commit, so a replay can never describe a write that did not land. (The drive-target helper records before its commit, so it can.)
//   · `run` throws          ⇒ the key is freed; the same key may be tried again.
//   · only the record fails ⇒ the change IS saved. It is logged, the key is freed and the real answer is returned. A second press
//                             then runs again and is refused by the version check: nothing is saved twice.
//   · no header             ⇒ `run`, exactly as before (`-201` cl.3, opt-in).
//
// ⚠ The caller checks the key BEFORE its `expectedVersion` (`-201` cl.2): a person's own retry carries the old version, and must get
// the first answer, ⛔ not "this has changed".
//
// ⚠ Claim BEFORE opening a scope transaction where the route opens its own: the store takes its own connection.

import type { idempotency } from '@twt/domain';
import type { FastifyRequest } from 'fastify';

import { BadRequestError, ConflictError } from '../http-errors.js';

/** An operator's or a proxy's retry lands well inside this; the drive-target window. */
const TTL_SECONDS = 24 * 60 * 60;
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

export async function withOptionalIdempotency<T>(
  request: FastifyRequest,
  store: idempotency.KeyedStore,
  options: OptionalIdempotencyOptions,
  run: () => Promise<T>,
): Promise<T> {
  const clientKey = readKey(request, options.invalidCode);
  if (clientKey === null) return run();

  const key = `${options.namespace}:${clientKey}`;
  if ((await store.claim(key, TTL_SECONDS)) === 'already_claimed') {
    const stored = await store.getResult(key);
    if (stored !== null) return stored as T;
    throw new ConflictError('A change with this Idempotency-Key is still being saved — wait and try again', options.inProgressCode);
  }

  const free = (): Promise<void> =>
    store.release(key).catch((err: unknown) => {
      request.log.error({ err }, 'optional-idempotency: the key could not be freed; it stays busy until it expires');
    });

  let result: T;
  try {
    result = await run();
  } catch (err) {
    await free();
    throw err;
  }
  try {
    await store.recordResult(key, result);
  } catch (err) {
    request.log.error({ err }, 'optional-idempotency: the change is saved, but its result could not be recorded');
    await free();
  }
  return result;
}

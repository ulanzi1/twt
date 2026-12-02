// Story 12.4 (code review 2026-12-02, P7 and its re-run P8; I8) — the home-sections read's ONE 500 is logged by error NAME and a shape-checked
// CODE, never the message.
//   · a pg-shaped failure (a `code`, a message that quotes a member, a Pariwar and a module id) → ONE `error` line carrying the name and the code
//     and ⛔ any id, and the route answers `MemberHomeSectionsInternalError` (500 `member_home.sections_internal`);
//   · a WRAPPED failure — drizzle's `DrizzleQueryError` carries the driver's error on `cause` and has NO `code`; its message embeds the query's
//     params (the member id). The standing readers run through `db.execute`, so a pool / RLS / connection failure there arrives this way: the
//     code is read from `cause`, the message never;
//   · only a SHORT alphanumeric / underscore string is a code — a hyphenated UUID, free text, an empty or over-long string, a number are not;
//   · a failure with no code (a plain Error, a thrown string, `null`, `undefined`) logs the name / type alone — ⛔ an invented code, ⛔ a
//     TypeError from the catch; a throwing getter or Proxy trap on the error still ends in the ONE 500;
//   · a failure AFTER the connection is checked out (a refused `SET LOCAL ROLE`, SQLSTATE 42501) is logged the same way and the client is released;
//   · a typed `ApiError` passes through untouched and logs nothing (it is already the answer).
// No database: `openScopeTx` checks a client out of `deps.pool`, which here throws or hands out a stub — the place the live spec's forced 500
// breaks it. The null guard in `errorCodeOf` is redundant with its try/catch BY DESIGN (either one yields "no code"); the `null` leg pins the
// outcome, not the guard.
import { describe, expect, it, vi } from 'vitest';
import type { FastifyReply, FastifyRequest } from 'fastify';

import type { AppDeps } from '../../src/context.js';
import { UnauthorizedError } from '../../src/http-errors.js';
import { MemberHomeSectionsInternalError, createMemberHomeHandlers } from '../../src/modules/member-home/handlers.js';

const MEMBER = '0f8fad5b-d9cb-469f-a165-70867728950e';
const PARIWAR = '3f0d5b2e-8c1a-4e6b-9a7d-2c4b6e8f1a30';
const MODULE = '7c9e6679-7425-40de-944b-e07fc1f90ae7';
const IDS = [MEMBER, MODULE, PARIWAR];

/** The shape of drizzle-orm 0.45's `DrizzleQueryError` (a stand-in: `drizzle-orm` is `@twt/domain`'s dependency, not this package's). */
class DrizzleQueryErrorLike extends Error {
  public readonly query: string;
  public readonly params: unknown[];
  public override readonly cause: unknown;
  public constructor(query: string, params: unknown[], cause: unknown) {
    super(`Failed query: ${query}\nparams: ${params.join(',')}`);
    this.query = query;
    this.params = params;
    this.cause = cause;
  }
}

function harness(connect: () => Promise<unknown>) {
  const deps = { pool: { connect } } as unknown as AppDeps;
  const error = vi.fn();
  const request = { requestContext: { actorId: MEMBER, pariwarId: PARIWAR }, log: { error } } as unknown as FastifyRequest;
  const header = vi.fn();
  const reply = { header } as unknown as FastifyReply;
  return { handlers: createMemberHomeHandlers(deps), request, reply, error, header };
}

/** Run the handler to its failure; return what was logged (the fields object, the message) and the whole serialized log. */
async function fail(connect: () => Promise<unknown>) {
  const h = harness(connect);
  await expect(h.handlers.homeSections(h.request, h.reply)).rejects.toBeInstanceOf(MemberHomeSectionsInternalError);
  expect(h.error).toHaveBeenCalledTimes(1);
  const [fields, message] = h.error.mock.calls[0] as [Record<string, unknown>, string];
  return { h, fields, message, everything: JSON.stringify(h.error.mock.calls) };
}

describe('GET /member/home-sections — the one 500 is logged by name and code (P7, P8, I8)', () => {
  it('a pg-shaped error: name + SQLSTATE code are logged; the message (which quotes all three ids) is not', async () => {
    const boom = Object.assign(new Error(`db down for member ${MEMBER} in pariwar ${PARIWAR} on module ${MODULE}`), { code: '53300' });
    const { h, fields, message, everything } = await fail(() => Promise.reject(boom));
    expect(fields).toEqual({ route: 'home-sections', error: 'Error', code: '53300' });
    expect(message).toBe('[member-home] unexpected error');
    for (const id of IDS) expect(everything).not.toContain(id);
    expect(h.header).toHaveBeenCalledWith('cache-control', 'private, no-store');
  });

  it('a WRAPPED error (drizzle puts the driver error on `cause`, no `code` of its own): the cause code is logged, the Drizzle message — which embeds the member id — is not', async () => {
    const driver = Object.assign(new Error(`too many clients for ${MEMBER}`), { code: '53300' });
    const wrapped = new DrizzleQueryErrorLike('select 1 from members where member_id = $1', [MEMBER], driver);
    expect((wrapped as { code?: unknown }).code).toBeUndefined();
    const { fields, everything } = await fail(() => Promise.reject(wrapped));
    expect(fields).toEqual({ route: 'home-sections', error: 'Error', code: '53300' });
    for (const id of IDS) expect(everything).not.toContain(id);
  });

  it('the error\'s own code wins over its cause\'s', async () => {
    const both = Object.assign(new Error('x'), { code: 'ECONNRESET', cause: { code: '53300' } });
    const { fields } = await fail(() => Promise.reject(both));
    expect(fields).toEqual({ route: 'home-sections', error: 'Error', code: 'ECONNRESET' });
  });

  it.each([
    ['a hyphenated UUID', MEMBER],
    ['free text', 'connection refused for member'],
    ['an empty string', ''],
    ['an over-long string', 'A'.repeat(33)],
    ['a number', 53300],
  ])('%s is NOT a code — it is dropped, on the error and on its cause alike', async (_label, code) => {
    const direct = await fail(() => Promise.reject(Object.assign(new Error('x'), { code })));
    expect(direct.fields).toEqual({ route: 'home-sections', error: 'Error' });
    const viaCause = await fail(() => Promise.reject(new DrizzleQueryErrorLike('q', [], { code })));
    expect(viaCause.fields).toEqual({ route: 'home-sections', error: 'Error' });
    expect(direct.everything + viaCause.everything).not.toContain(MEMBER);
  });

  it('no code to log: a plain Error, a thrown string, null and undefined log the name / type alone', async () => {
    expect((await fail(() => Promise.reject(new Error('plain')))).fields).toEqual({ route: 'home-sections', error: 'Error' });
    expect((await fail(() => Promise.reject('down'))).fields).toEqual({ route: 'home-sections', error: 'string' });
    expect((await fail(() => Promise.reject(null))).fields).toEqual({ route: 'home-sections', error: 'object' });
    expect((await fail(() => Promise.reject(undefined))).fields).toEqual({ route: 'home-sections', error: 'undefined' });
  });

  it('reading the code can itself throw (a throwing getter, a Proxy trap): still the ONE 500, logged without a code, nothing leaked', async () => {
    const getter = new Error('x');
    Object.defineProperty(getter, 'code', {
      get() {
        throw new Error(`getter blew up for ${MEMBER}`);
      },
    });
    const trap = new Proxy(new Error('y'), {
      has() {
        throw new Error(`trap blew up for ${MEMBER}`);
      },
    });
    for (const thrown of [getter, trap]) {
      const { fields, everything } = await fail(() => Promise.reject(thrown));
      expect(fields).toEqual({ route: 'home-sections', error: 'Error' });
      expect(everything).not.toContain(MEMBER);
    }
  });

  it('a failure AFTER the checkout (a refused SET LOCAL ROLE, 42501): code logged, no id, the client rolled back and released once', async () => {
    const query = vi.fn(async (sql: string) => {
      if (sql.startsWith('SET LOCAL ROLE')) throw Object.assign(new Error(`permission denied for member ${MEMBER}`), { code: '42501' });
      return { rows: [] };
    });
    const release = vi.fn();
    const { fields, everything } = await fail(() => Promise.resolve({ query, release }));
    expect(fields).toEqual({ route: 'home-sections', error: 'Error', code: '42501' });
    for (const id of IDS) expect(everything).not.toContain(id);
    expect(query.mock.calls.map((c) => c[0])).toEqual(['BEGIN', 'SET LOCAL ROLE twt_app', 'ROLLBACK']);
    expect(release).toHaveBeenCalledTimes(1);
  });

  it('a typed ApiError passes through untouched and nothing is logged', async () => {
    const typed = new UnauthorizedError('Authentication required', 'auth.session_required');
    const h = harness(() => Promise.reject(typed));
    await expect(h.handlers.homeSections(h.request, h.reply)).rejects.toBe(typed);
    expect(h.error).not.toHaveBeenCalled();
  });
});

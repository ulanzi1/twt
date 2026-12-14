// Story 14.5 (D2 = A, D3 = A; AC-3) — the two benefit_mechanism refusals are DESIGNED 422s, and the
// publish route refuses BEFORE it writes its audit line.
//
// (1) Status pins. An unregistered domain error surfaces as a 500 (the error-mapping file's own
//     Story 10.30 note) — so each error's status is asserted at the boundary, with the code, the
//     request id and the details (⛔ any payload text).
// (2) Publish ordering. The publish handler writes its `niyamavali.amended` audit line on the SERVICE
//     pool (its own connection — it commits even if the scope tx later rolls back), so a refusal
//     raised only inside `createClause` / `amendClause` would leave a committed 200 audit line behind.
//     The precondition must run BEFORE `audit.writeAuditEntry`. While migration 0238's CHECK stands no
//     stored draft can carry `reserve`, so this cannot be driven end-to-end; the ORDER is pinned on the
//     handler's source (comments stripped — a comment quoting either call must not satisfy the pin) and
//     the precondition's behaviour is proven live in the domain spec `benefit-mechanism-v1-only.spec.ts`.
//     CR1-P2 also executes the real route/precondition with substituted drafts in benefit-mechanism-publish.test.ts,
//     proving both 422 refusals leave the audit writer uncalled, with pool controls.

import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  BENEFIT_MECHANISM_IMMUTABLE_CODE,
  BENEFIT_MECHANISM_NOT_PERMITTED_CODE,
  BenefitMechanismImmutableError,
  BenefitMechanismNotPermittedError,
} from '@twt/domain';
import type { FastifyReply, FastifyRequest } from 'fastify';
import { describe, expect, it } from 'vitest';

import { errorMappingHandler } from '../../src/middleware/error-mapping/index.js';

function send(error: Error): { status: number; body: { error: Record<string, unknown> } } {
  let status = 0;
  let body: unknown;
  const reply = {
    status(code: number) {
      status = code;
      return this;
    },
    send(b: unknown) {
      body = b;
      return this;
    },
  } as unknown as FastifyReply;
  const request = { requestContext: { traceId: 'req-14-5' } } as unknown as FastifyRequest;
  errorMappingHandler(error as never, request, reply);
  return { status, body: body as { error: Record<string, unknown> } };
}

describe('benefit_mechanism refusals map to 422 (Story 14.5)', () => {
  it('BenefitMechanismNotPermittedError → 422 niyamavali.benefit_mechanism_not_permitted', () => {
    const { status, body } = send(new BenefitMechanismNotPermittedError('reserve', ['pool']));
    expect(status).toBe(422);
    expect(body.error).toMatchObject({
      code: BENEFIT_MECHANISM_NOT_PERMITTED_CODE,
      request_id: 'req-14-5',
      details: { benefit_mechanism: 'reserve', permitted: ['pool'] },
    });
    expect(BENEFIT_MECHANISM_NOT_PERMITTED_CODE).toBe('niyamavali.benefit_mechanism_not_permitted');
  });

  it('BenefitMechanismImmutableError → 422 niyamavali.benefit_mechanism_immutable', () => {
    const { status, body } = send(new BenefitMechanismImmutableError('niy.x.r1', 'pool', 'reserve'));
    expect(status).toBe(422);
    expect(body.error).toMatchObject({
      code: BENEFIT_MECHANISM_IMMUTABLE_CODE,
      request_id: 'req-14-5',
      details: { clause_id: 'niy.x.r1', benefit_mechanism: 'pool', requested_benefit_mechanism: 'reserve' },
    });
    expect(BENEFIT_MECHANISM_IMMUTABLE_CODE).toBe('niyamavali.benefit_mechanism_immutable');
  });
});

describe('the publish route refuses a mechanism BEFORE its audit write (Story 14.5 D2 (v))', () => {
  const here = dirname(fileURLToPath(import.meta.url));
  const source = readFileSync(resolve(here, '../../src/modules/rules/index.ts'), 'utf8');

  /** The publish handler's code, from its route path to the next route, with comments removed. */
  function publishHandlerCode(): string {
    const start = source.indexOf('`${base}/clauses/drafts/:draftId/publish`');
    expect(start, 'publish route path not found').toBeGreaterThan(-1);
    const next = source.indexOf('r.post(', start);
    const block = source.slice(start, next === -1 ? undefined : next);
    return block
      .split('\n')
      .map((line) => line.replace(/\/\/.*$/, ''))
      .join('\n');
  }

  it('assertDraftBenefitMechanismPublishable is CALLED before audit.writeAuditEntry, once', () => {
    const code = publishHandlerCode();
    const guard = code.indexOf('niyamavali.assertDraftBenefitMechanismPublishable(');
    const auditWrite = code.indexOf('audit.writeAuditEntry(');
    expect(guard, 'the precondition is not called in the publish handler').toBeGreaterThan(-1);
    expect(auditWrite, 'the audit write is not in the publish handler').toBeGreaterThan(-1);
    expect(guard).toBeLessThan(auditWrite);
    expect(code.split('niyamavali.assertDraftBenefitMechanismPublishable(').length - 1).toBe(1);
    // It is awaited (an un-awaited async guard would let the audit write run first).
    expect(code).toMatch(/await niyamavali\.assertDraftBenefitMechanismPublishable\(/);
  });
});

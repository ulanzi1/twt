// Story 14.5 CR1-P2 / AC-3: run the real publish route and mechanism precondition with a substituted
// loaded draft. Migration 0238 makes a stored reserve draft impossible; this unit seam proves the
// handler returns 422 without calling its separately committing audit writer. Auth/scope/tone gates
// are admitted here (their own suites cover them); persistence is stubbed. Each refusal has a pool control.
import { audit, niyamavali } from '@twt/domain';
import Fastify from 'fastify';
import { serializerCompiler, validatorCompiler } from 'fastify-type-provider-zod';
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { AppDeps } from '../../src/context.js';
import { errorMappingHandler } from '../../src/middleware/error-mapping/index.js';
import { registerRulesModule } from '../../src/modules/rules/index.js';

vi.mock('@twt/domain', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@twt/domain')>();
  return {
    ...actual,
    audit: { ...actual.audit, writeAuditEntry: vi.fn() },
    validityCache: { ...actual.validityCache, bumpCohortEpoch: vi.fn() },
    niyamavali: {
      ...actual.niyamavali,
      getDraftForUpdateOrThrow: vi.fn(),
      resolveByClauseId: vi.fn(),
      createClause: vi.fn(),
      amendClause: vi.fn(),
      markDraftPublished: vi.fn(),
    },
  };
});
vi.mock('../../src/modules/auth/shared/session-guard.js', () => ({ requireAdminSession: () => async () => {} }));
vi.mock('../../src/middleware/scope-resolution/index.js', () => ({ scopeResolutionHook: () => async () => {} }));
vi.mock('../../src/modules/rbac/index.js', () => ({ requirePermissionHook: () => async () => {} }));
vi.mock('../../src/modules/tone-review/index.js', () => ({ requireToneReviewSignoff: () => async () => {} }));

const PARIWAR = '11111111-1111-4111-8111-111111111111';
const DRAFT = '22222222-2222-4222-8222-222222222222';
const AUDIT = '33333333-3333-4333-8333-333333333333';
const AUTHOR = '44444444-4444-4444-8444-444444444444';
const REVIEWER = '55555555-5555-4555-8555-555555555555';
const prior = { payload: { rule_code: 'BM' }, benefitMechanism: 'pool' };
const app = Fastify();
afterAll(async () => { await app.close(); });

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(audit.writeAuditEntry).mockResolvedValue({ auditId: AUDIT } as never);
  vi.mocked(niyamavali.createClause).mockResolvedValue({ version: 1 } as never);
  vi.mocked(niyamavali.amendClause).mockResolvedValue({ version: { version: 2 } } as never);
  vi.mocked(niyamavali.resolveByClauseId).mockResolvedValue(prior as never);
});
afterEach(() => {
  // The app is shared, but every request loads a fresh draft into the route's per-request WeakMap.
  expect(niyamavali.getDraftForUpdateOrThrow).toHaveBeenCalledTimes(1);
});

// A pool head for the REAL assertDraftBenefitMechanismPublishable -> latestVersionRow read.
const db = { select: () => ({ from: () => ({ where: () => ({ orderBy: () => ({ limit: async () => [prior] }) }) }) }) };
app.setValidatorCompiler(validatorCompiler);
app.setSerializerCompiler(serializerCompiler);
app.setErrorHandler(errorMappingHandler);
app.decorateRequest('scopeTx');
app.decorateRequest('requestContext');
app.addHook('onRequest', async (request) => {
  request.scopeTx = { tx: db, pariwarId: PARIWAR } as never;
  request.requestContext = { actorId: AUTHOR, traceId: 'req-14-5-publish' } as never;
});
registerRulesModule(app, {
  config: { readRateMax: 100, searchRateMax: 100, writeRateMax: 100 },
  servicePool: {},
  niyamavaliAmendedHook: vi.fn(),
} as unknown as AppDeps);

async function publish(operation: 'create' | 'amend', mechanism: 'pool' | 'reserve') {
  vi.mocked(niyamavali.getDraftForUpdateOrThrow).mockResolvedValue({
    draftId: DRAFT, pariwarId: PARIWAR, clauseId: 'niy.bm.publish', operation,
    benefitMechanism: mechanism, payload: { rule_code: 'BM2' },
    effectiveDate: new Date('2026-07-01T00:00:00Z'), authoredByActor: AUTHOR,
    toneReviewedBy: REVIEWER, toneReviewedAt: new Date('2026-07-01T00:00:00Z'),
    affectedMemberScope: operation === 'amend' ? { kind: 'all_members' } : null,
  } as never);
  return app.inject({ method: 'POST', url: `/api/v1/p/${PARIWAR}/niyamavali/clauses/drafts/${DRAFT}/publish` });
}

describe.each(['create', 'amend'] as const)('publish %s — real handler and mechanism precondition', (operation) => {
  it('refuses reserve with 422 before any audit or version write', async () => {
    const response = await publish(operation, 'reserve');
    expect(response.statusCode).toBe(422);
    expect(response.json().error.code).toBe(operation === 'create'
      ? 'niyamavali.benefit_mechanism_not_permitted'
      : 'niyamavali.benefit_mechanism_immutable');
    expect(audit.writeAuditEntry).not.toHaveBeenCalled();
    expect(niyamavali.createClause).not.toHaveBeenCalled();
    expect(niyamavali.amendClause).not.toHaveBeenCalled();
    expect(niyamavali.markDraftPublished).not.toHaveBeenCalled();
  });

  it('publishes pool (control), calling the audit writer once and passing its id to the version writer', async () => {
    const response = await publish(operation, 'pool');
    expect(response.statusCode).toBe(200);
    expect(response.json()).toMatchObject({ auditId: AUDIT, version: operation === 'create' ? 1 : 2 });
    expect(audit.writeAuditEntry).toHaveBeenCalledTimes(1);
    const writer = operation === 'create' ? niyamavali.createClause : niyamavali.amendClause;
    expect(writer).toHaveBeenCalledWith(db, expect.objectContaining({ auditId: AUDIT, benefitMechanism: 'pool' }));
    expect(niyamavali.markDraftPublished).toHaveBeenCalledTimes(1);
  });
});

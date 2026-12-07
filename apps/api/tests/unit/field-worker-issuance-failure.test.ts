// Story 13.3a code review round 2 (AC7; Task 2.6; I8) — `completeFieldWorkerLogin` when the refresh-token insert FAILS after the principal's
// COMMIT: the sign-in answers the error (a 500 upstream), the principal STAYS (the next sign-in reuses it), and an emit
// `field_worker_login.failure` with `reason: 'session_issuance_error'` follows the already-written `session_started` line.
// Round one recorded this as "no seam exists short of mocking the repo module"; the seam is exactly that — the service imports the repo as
// a namespace, and the scope transaction and the compensating-audit wrapper are mocked at their module boundaries. DB-free.

import type { FastifyRequest } from 'fastify';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { AppDeps } from '../../src/context.js';

vi.mock('../../src/modules/auth/field-worker/field-worker-auth.repo.js', () => ({
  lockWorkerLogin: vi.fn(),
  readWorkerState: vi.fn(),
  findWorkerLogin: vi.fn(),
  insertWorkerPrincipal: vi.fn(),
  ensureWorkerSelfGrant: vi.fn(),
  insertWorkerRefreshToken: vi.fn(),
}));
vi.mock('../../src/modules/multi-tenant/scope-tx.js', () => ({
  openScopeTx: vi.fn(async () => ({ client: { tag: 'scopeClient' } })),
  closeScopeTx: vi.fn(async () => undefined),
}));
vi.mock('@twt/domain', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@twt/domain')>();
  return {
    ...actual,
    audit: {
      ...actual.audit,
      // The chained line is the wrapper's job (proved live by the sign-in spec); here it only has to run `mutate`, as the real one does.
      withCompensatingAudit: vi.fn(async (_pool: unknown, o: { mutate: () => Promise<void> }) => {
        await o.mutate();
      }),
    },
  };
});

import { audit } from '@twt/domain';

import * as repo from '../../src/modules/auth/field-worker/field-worker-auth.repo.js';
import { completeFieldWorkerLogin } from '../../src/modules/auth/field-worker/field-worker-auth.service.js';

const NOW = new Date('2026-12-07T10:00:00.000Z');
const FIELD_WORKER_ID = '6f9619ff-8b86-4011-b42d-00c04fc964ff';
const PARIWAR_ID = '3f2b8c1e-9a4d-4e6f-8b1a-0c9d7e5f4a3b';

const emit = vi.fn();
const sign = vi.fn(() => 'signed.access.token');
const deps = {
  pool: { tag: 'pool' },
  servicePool: { tag: 'servicePool' },
  config: { memberRefreshTtlMs: 90 * 24 * 60 * 60 * 1000, memberAccessTtlMs: 15 * 60 * 1000 },
  clock: () => NOW,
  auditSink: { emit },
} as unknown as AppDeps;
const request = {
  requestContext: { traceId: 'trace-1', actorId: null, pariwarId: null },
  server: { jwt: { sign } },
} as unknown as FastifyRequest;

const lock = vi.mocked(repo.lockWorkerLogin);
const readState = vi.mocked(repo.readWorkerState);
const findLink = vi.mocked(repo.findWorkerLogin);
const insertPrincipal = vi.mocked(repo.insertWorkerPrincipal);
const ensureGrant = vi.mocked(repo.ensureWorkerSelfGrant);
const insertRefresh = vi.mocked(repo.insertWorkerRefreshToken);
const compensating = vi.mocked(audit.withCompensatingAudit);

const registration = { fieldWorkerId: FIELD_WORKER_ID, pariwarId: PARIWAR_ID };
const failures = () => emit.mock.calls.map((c) => c[0] as { type: string; actorId: string | null; pariwarId: string | null; context?: Record<string, unknown>; resourceLocator?: string }).filter((e) => e.type === 'field_worker_login.failure');

beforeEach(() => {
  vi.clearAllMocks();
  lock.mockResolvedValue(undefined);
  readState.mockResolvedValue('active');
  findLink.mockResolvedValue(null);
  insertPrincipal.mockResolvedValue(undefined);
  ensureGrant.mockResolvedValue(undefined);
  insertRefresh.mockResolvedValue(undefined);
});

describe('completeFieldWorkerLogin — the refresh-token insert fails AFTER the principal committed (session_issuance_error)', () => {
  it('a FIRST sign-in: the error propagates, the principal was written, the chained line ran first, and the failure emit names the actor, the Pariwar and the worker', async () => {
    insertRefresh.mockRejectedValue(new Error('connection reset'));
    await expect(completeFieldWorkerLogin(deps, request, registration, { deviceId: 'phone-1', maskedMobile: '98XXXXXX10' })).rejects.toThrow('connection reset');

    // The principal and the grant were written inside the compensating wrapper BEFORE the issuance was attempted…
    expect(compensating).toHaveBeenCalledTimes(1);
    expect(insertPrincipal).toHaveBeenCalledTimes(1);
    expect(ensureGrant).toHaveBeenCalledTimes(1);
    expect(insertRefresh.mock.invocationCallOrder[0]!).toBeGreaterThan(ensureGrant.mock.invocationCallOrder[0]!);
    // …and the emit follows, with the minted user id as the actor (the same id the principal was written with).
    const userId = insertPrincipal.mock.calls[0]![1].userId;
    const [f, ...rest] = failures();
    expect(rest).toEqual([]);
    expect(f).toMatchObject({
      type: 'field_worker_login.failure',
      actorId: userId,
      pariwarId: PARIWAR_ID,
      context: { reason: 'session_issuance_error', masked_mobile: '98XXXXXX10' },
      resourceLocator: `field_worker:${FIELD_WORKER_ID}`,
    });
    expect(sign).not.toHaveBeenCalled(); // no access token was minted for a session that was never stored
  });

  it('a RETURNING worker: the existing principal is reused (no second principal), and the emit names the LINK’s user', async () => {
    findLink.mockResolvedValue({ userId: 'existing-user', pariwarId: PARIWAR_ID, userStatus: 'active' });
    insertRefresh.mockRejectedValue(new Error('deadlock detected'));
    await expect(completeFieldWorkerLogin(deps, request, registration, { deviceId: 'phone-2' })).rejects.toThrow('deadlock detected');
    expect(insertPrincipal).not.toHaveBeenCalled();
    const [f] = failures();
    expect(f).toMatchObject({ actorId: 'existing-user', context: { reason: 'session_issuance_error' } });
    // No `masked_mobile` key at all when the caller had none (never an `undefined`-valued key in the audit context).
    expect(f!.context).not.toHaveProperty('masked_mobile');
  });

  it('control: when the insert SUCCEEDS there is NO failure emit and a worker session is returned', async () => {
    const session = await completeFieldWorkerLogin(deps, request, registration, { deviceId: 'phone-3' });
    expect(session).toMatchObject({ sessionType: 'field_worker_session', fieldWorkerId: FIELD_WORKER_ID, pariwarId: PARIWAR_ID, deviceId: 'phone-3', accessToken: 'signed.access.token' });
    expect(failures()).toEqual([]);
  });

  it('a worker who is not active at the lock is refused BEFORE anything is written (the failure emit is only for issuance)', async () => {
    readState.mockResolvedValue('suspended');
    await expect(completeFieldWorkerLogin(deps, request, registration, { deviceId: 'phone-4' })).rejects.toMatchObject({ code: 'field_worker.not_active' });
    expect(compensating).not.toHaveBeenCalled();
    expect(insertPrincipal).not.toHaveBeenCalled();
    expect(insertRefresh).not.toHaveBeenCalled();
    expect(failures()).toEqual([]);
  });
});

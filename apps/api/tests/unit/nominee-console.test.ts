// nominee-console handler wiring — DB-free unit test (Story 9.1, Task 5).
//
// Proves the handler COMPOSITION without a live DB/KMS harness (the pool-contributors.test.ts mocked-
// `@twt/domain` precedent): the validated-nominee gate → poolOpenAt resolution → the PURE staff-takeover
// derivation (kept ACTUAL — the config threshold flows into it) → the response shape + every fail-soft
// degrade to `{ isNominee:false }`. The derivation's own boundary/determinism vectors live in the domain
// suite; this proves the handler passes the right inputs and maps the verdict correctly.

import type { FastifyReply, FastifyRequest } from 'fastify';
import { describe, expect, it, vi } from 'vitest';

import type { AppDeps } from '../../src/context.js';

const resolveActiveNomineePool = vi.fn();
const resolvePoolOpenAt = vi.fn();
const resolveLastEngagedAt = vi.fn();
const listFamilyBanks = vi.fn();
const listFamilyAccountNumbers = vi.fn();
const readFamilyDriveCoverage = vi.fn();

vi.mock('@twt/domain', async (importActual) => {
  const actual = await importActual<typeof import('@twt/domain')>();
  return {
    ...actual,
    // Keep computeStaffTakeover + DEFAULT_STAFF_TAKEOVER_THRESHOLD_DAYS ACTUAL (the pure derivation under
    // real test); mock only the DB-touching reads (incl. the Story 9.3 engagement read).
    nomineeConsole: {
      ...actual.nomineeConsole,
      resolveActiveNomineePool,
      resolvePoolOpenAt,
      resolveLastEngagedAt,
    },
    reconciliation: { ...actual.reconciliation, listFamilyBanks, listFamilyAccountNumbers, readFamilyDriveCoverage },
  };
});

const resolveCuratedPoolName = vi.fn();
vi.mock('../../src/modules/member-pool/pool-identity.js', () => ({ resolveCuratedPoolName }));

const decryptNomineeBankField = vi.fn();
vi.mock('../../src/modules/claims/nominee-bank-crypto.js', () => ({ decryptNomineeBankField }));

const openScopeTx = vi.fn();
const closeScopeTx = vi.fn();
vi.mock('../../src/modules/multi-tenant/scope-tx.js', () => ({ openScopeTx, closeScopeTx }));

const { createNomineeConsoleHandlers } = await import('../../src/modules/nominee-console/handlers.js');

const PARIWAR_ID = '11111111-1111-1111-1111-111111111111';
const MEMBER_ID = '22222222-2222-2222-2222-222222222222';
const POOL_ID = '44444444-4444-4444-4444-444444444444';

const NOW = new Date('2026-07-10T00:00:00.000Z');
const POOL_OPEN = new Date('2026-07-01T00:00:00.000Z'); // 9 days before NOW

/** A minimal PoolRow-shaped stub carrying only the fields the handler reads. */
function poolStub(overrides?: Record<string, unknown>) {
  return {
    poolId: POOL_ID,
    poolIndex: 5, // → letter code "F"
    poolCanonicalIdentifier: 'P-2026-07-001',
    ...overrides,
  };
}

function fakeDeps(thresholdDays: number): AppDeps {
  return {
    clock: () => NOW,
    config: { nomineeTakeoverThresholdDays: thresholdDays },
  } as unknown as AppDeps;
}

function fakeRequest(overrides?: { actorId?: string | null; pariwarId?: string | null; query?: Record<string, string> }): FastifyRequest {
  return {
    requestContext: {
      traceId: 'trace-1',
      actorId: overrides?.actorId === undefined ? MEMBER_ID : overrides.actorId,
      pariwarId: overrides?.pariwarId === undefined ? PARIWAR_ID : overrides.pariwarId,
    },
    query: overrides?.query ?? {},
    log: { warn: vi.fn(), error: vi.fn() },
  } as unknown as FastifyRequest;
}

const header = vi.fn();
const reply = { header } as unknown as FastifyReply;

function resetMocks() {
  vi.clearAllMocks();
  openScopeTx.mockResolvedValue({ tx: {}, client: {} });
  closeScopeTx.mockResolvedValue(undefined);
  resolveCuratedPoolName.mockResolvedValue(null);
  // Story 9.3: the engagement read defaults to null (never uploaded ⇒ the clock runs from poolOpenAt, the
  // pre-9.3 behaviour these vectors assert). A test that exercises a reset can override it.
  resolveLastEngagedAt.mockResolvedValue(null);
  listFamilyBanks.mockResolvedValue(new Map());
}

describe('nomineeConsole handler — the validated-nominee gate + takeover verdict', () => {
  it('returns { isNominee:false } (self-suppress) when there is no active nominee pool', async () => {
    resetMocks();
    resolveActiveNomineePool.mockResolvedValue(null);

    const h = createNomineeConsoleHandlers(fakeDeps(7));
    const res = await h.nomineeConsole(fakeRequest(), reply);
    expect(res).toEqual({ isNominee: false });
    // The gate short-circuited BEFORE resolving poolOpenAt.
    expect(resolvePoolOpenAt).not.toHaveBeenCalled();
  });

  it('returns the resolved console (takeover NOT eligible at 9 days, threshold 30)', async () => {
    resetMocks();
    resolveActiveNomineePool.mockResolvedValue({ pool: poolStub(), poolCount: 3, liveCount: 1 });
    resolvePoolOpenAt.mockResolvedValue(POOL_OPEN);

    const h = createNomineeConsoleHandlers(fakeDeps(30));
    const res = await h.nomineeConsole(fakeRequest({ query: { with: 'banks' } }), reply);
    expect(res).toMatchObject({
      isNominee: true,
      pool: { letterCode: 'F', name: null, canonicalIdentifier: 'P-2026-07-001' },
      takeover: { eligible: false, daysSinceEngagement: 9 },
      banks: [],
      poolOpenAtIso: '2026-07-01T00:00:00.000Z',
      lastUpdatedIso: '2026-07-10T00:00:00.000Z',
    });
  });

  it('flags takeover eligible at 9 days when the config threshold is 7 (config, not a literal)', async () => {
    resetMocks();
    resolveActiveNomineePool.mockResolvedValue({ pool: poolStub(), poolCount: 1, liveCount: 1 });
    resolvePoolOpenAt.mockResolvedValue(POOL_OPEN);

    const h = createNomineeConsoleHandlers(fakeDeps(7));
    const res = await h.nomineeConsole(fakeRequest(), reply);
    expect(res).toMatchObject({ isNominee: true, takeover: { eligible: true, daysSinceEngagement: 9 } });
  });

  it('Story 7.12 (review round 2) — a CLOSED drive never says staff are looking after it: nothing waits but the family’s statement', async () => {
    resetMocks();
    resolveActiveNomineePool.mockResolvedValue({ pool: poolStub({ currentState: 'closed' }), poolCount: 1, liveCount: 1 });
    resolvePoolOpenAt.mockResolvedValue(POOL_OPEN);

    const h = createNomineeConsoleHandlers(fakeDeps(7));
    const res = await h.nomineeConsole(fakeRequest(), reply);
    expect(res).toMatchObject({ isNominee: true, takeover: { eligible: false, daysSinceEngagement: 9 } });
  });

  it('passes the curated pool name through when the registry resolves one', async () => {
    resetMocks();
    resolveActiveNomineePool.mockResolvedValue({ pool: poolStub(), poolCount: 2, liveCount: 1 });
    resolvePoolOpenAt.mockResolvedValue(POOL_OPEN);
    resolveCuratedPoolName.mockResolvedValue('Yudhishthira');

    const h = createNomineeConsoleHandlers(fakeDeps(7));
    const res = await h.nomineeConsole(fakeRequest(), reply);
    expect(res).toMatchObject({ isNominee: true, pool: { name: 'Yudhishthira' } });
  });

  it('fail-soft to { isNominee:false } when a live pool has no pool-open event', async () => {
    resetMocks();
    resolveActiveNomineePool.mockResolvedValue({ pool: poolStub(), poolCount: 1, liveCount: 1 });
    resolvePoolOpenAt.mockResolvedValue(null);

    const h = createNomineeConsoleHandlers(fakeDeps(7));
    const res = await h.nomineeConsole(fakeRequest(), reply);
    expect(res).toEqual({ isNominee: false });
  });

  it('fail-soft to { isNominee:false } on any thrown error in the pipeline (never a 500)', async () => {
    resetMocks();
    resolveActiveNomineePool.mockRejectedValue(new Error('db exploded'));

    const h = createNomineeConsoleHandlers(fakeDeps(7));
    const res = await h.nomineeConsole(fakeRequest(), reply);
    expect(res).toEqual({ isNominee: false });
  });

  it('throws 401 (the only propagating error) when there is no member session', async () => {
    resetMocks();
    const h = createNomineeConsoleHandlers(fakeDeps(7));
    await expect(h.nomineeConsole(fakeRequest({ actorId: null }), reply)).rejects.toThrow();
    // The tx never opened — auth is resolved before the scope tx.
    expect(openScopeTx).not.toHaveBeenCalled();
  });

  it('fail-soft to { isNominee:false } (never a 500) when openScopeTx itself throws (Review fix)', async () => {
    resetMocks();
    openScopeTx.mockRejectedValue(new Error('pool exhausted'));

    const h = createNomineeConsoleHandlers(fakeDeps(7));
    const res = await h.nomineeConsole(fakeRequest(), reply);
    expect(res).toEqual({ isNominee: false });
    // scopeTx was never assigned — closeScopeTx must not be called on it.
    expect(closeScopeTx).not.toHaveBeenCalled();
  });

  it('logs a warning (does not silently drop) when a nominee has more than one live pool (Review fix)', async () => {
    resetMocks();
    resolveActiveNomineePool.mockResolvedValue({ pool: poolStub(), poolCount: 1, liveCount: 2 });
    resolvePoolOpenAt.mockResolvedValue(POOL_OPEN);

    const h = createNomineeConsoleHandlers(fakeDeps(7));
    const request = fakeRequest();
    const res = await h.nomineeConsole(request, reply);
    expect(res).toMatchObject({ isNominee: true });
    expect(request.log.warn).toHaveBeenCalledWith(
      expect.objectContaining({ liveCount: 2 }),
      expect.stringContaining('multiple active nominee pools'),
    );
  });
});

describe('Story 7.18 (AC8) — the family’s accounts, for an app that asks for them', () => {
  const CLAIM = '55555555-5555-5555-5555-555555555555';
  const accounts = [
    { accountRank: 1, bankName: 'Axis Bank', branch: 'Gaya', accountNumberCiphertext: 'enc-1' },
    { accountRank: 2, bankName: 'Axis Bank', branch: 'Patna', accountNumberCiphertext: 'enc-2' },
  ];
  const covered = (accountRank: number, over: object = {}) => ({ accountRank, state: 'covered', stopsOn: null, gap: null, askedFor: null, newestPrintsDays: true, ...over });
  const setUp = (state: 'live' | 'closed') => {
    resetMocks();
    resolveActiveNomineePool.mockResolvedValue({ pool: poolStub({ currentState: state, claimCaseId: CLAIM }), poolCount: 1, liveCount: 1 });
    resolvePoolOpenAt.mockResolvedValue(POOL_OPEN);
    listFamilyAccountNumbers.mockResolvedValue(new Map([[CLAIM, accounts]]));
    decryptNomineeBankField.mockImplementation(async (ciphertext: string) => `3091827364550${ciphertext.slice(-1)}`);
  };
  const ask = async (withWhat?: string) => {
    const request = fakeRequest(withWhat === undefined ? {} : { query: { with: withWhat } });
    const res = await createNomineeConsoleHandlers(fakeDeps(7)).nomineeConsole(request, reply);
    if (!res.isNominee) throw new Error('no console');
    return { res, request };
  };

  it('both by bank and WHOLE number, the family’s own claim only; asked for, why and from when; never cached on the way', async () => {
    setUp('closed');
    readFamilyDriveCoverage.mockResolvedValue({ askFrom: '2026-06-24', accounts: [covered(1), covered(2, { state: 'stops_early', askedFor: 'days', newestPrintsDays: false })] });
    const { res } = await ask('accounts');
    expect(res.driveClosed).toBe(true);
    expect(res.accounts).toEqual([
      { accountRank: 1, bankName: 'Axis Bank', accountNumber: '30918273645501', branch: null, ask: null },
      { accountRank: 2, bankName: 'Axis Bank', accountNumber: '30918273645502', branch: null, ask: { why: 'days', from: '2026-06-24', printsNoDays: true } },
    ]);
    expect(res).not.toHaveProperty('banks');
    expect(listFamilyAccountNumbers).toHaveBeenCalledWith(expect.anything(), { pariwarId: PARIWAR_ID, claimCaseIds: [CLAIM], only: 'own_claim' });
    expect(header).toHaveBeenCalledWith('cache-control', 'no-store');
  });

  it('⛔ an account that has no statement yet is not told that "the file you sent" prints no days', async () => {
    setUp('closed');
    readFamilyDriveCoverage.mockResolvedValue({ askFrom: '2026-06-24', accounts: [covered(1), covered(2, { askedFor: 'none', newestPrintsDays: false })] });
    expect((await ask('accounts')).res.accounts![1]!.ask).toEqual({ why: 'none', from: '2026-06-24', printsNoDays: false });
  });

  it('an open drive: both accounts, and nothing is asked, nor looked up', async () => {
    setUp('live');
    const { res } = await ask('accounts');
    expect(res).toMatchObject({ driveClosed: false, accounts: [{ ask: null }, { ask: null }] });
    expect(readFamilyDriveCoverage).not.toHaveBeenCalled();
  });

  it('⛔ an app that does not ask for them gets neither field, and no number is decrypted', async () => {
    for (const withWhat of [undefined, 'banks']) {
      setUp('closed');
      const { res } = await ask(withWhat);
      expect(res).not.toHaveProperty('accounts');
      expect(res).not.toHaveProperty('driveClosed');
      expect(decryptNomineeBankField).not.toHaveBeenCalled();
    }
  });

  it('a fault in what to ask hides the request and nothing else; ⛔ its text is not logged', async () => {
    setUp('closed');
    readFamilyDriveCoverage.mockRejectedValue(new Error('30918273645501'));
    const { res, request } = await ask('accounts');
    expect(res.accounts!.map((a) => [a.accountNumber, a.ask])).toEqual([['30918273645501', null], ['30918273645502', null]]);
    expect(JSON.stringify((request.log.error as ReturnType<typeof vi.fn>).mock.calls)).not.toContain('30918273645501');
  });
});

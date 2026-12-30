// Reconciliation matcher worker — orchestration unit tests (Story 9.4, Task 3/5/6; AC1/AC5/AC8).
//
// WHY mocks, not live-DB: this suite verifies the worker's CONTROL FLOW + emission POLICY + AR-45 failure
// isolation — the DB-backed match/emit/read semantics are the load-bearing live suite in
// packages/domain/tests/integration/reconciliation/matcher.spec.ts (the yellow→green flip, monotonic no-op,
// append-only rejection, wrong-pool→red). Here: the enqueue envelope/singletonKey, the live-alert recovery
// sweep, and the worker's re-parse→persist→match→emit pipeline with the pure matchPool intact.

import { randomUUID } from 'node:crypto';

import { beforeEach, describe, expect, it, vi } from 'vitest';

const { withPariwarScopeMock, getCycleAlertMock, listCyclePoolsMock, listPoolStatementUploadsMock, listAlertAttestationsMock, listExistingVerdictKeysMock, listConfirmedEntryIdsMock, resolveAlertLiveWindowMock, persistStatementEntriesMock, persistUnlessSetAsideMock, listEntriesForPoolsMock, claimMatcherVerdictMock, isAlertLiveMock, appendConfirmedMock, appendMismatchMock, listReadStatementEventIdsMock, listLiveConfirmedUtrsMock, appendStatementReadMock, appendStatementReadFailedMock, listSetAsideMock, listWithdrawnMock, listTranscribedMock, listSavedMock, createKeyedStoreMock, parseStatementMock, getBytesMock } =
  vi.hoisted(() => ({
    withPariwarScopeMock: vi.fn(),
    getCycleAlertMock: vi.fn(),
    listCyclePoolsMock: vi.fn(),
    listPoolStatementUploadsMock: vi.fn(),
    listAlertAttestationsMock: vi.fn(),
    listExistingVerdictKeysMock: vi.fn(),
    listConfirmedEntryIdsMock: vi.fn(),
    resolveAlertLiveWindowMock: vi.fn(),
    persistStatementEntriesMock: vi.fn(),
    persistUnlessSetAsideMock: vi.fn(),
    listEntriesForPoolsMock: vi.fn(),
    claimMatcherVerdictMock: vi.fn(),
    isAlertLiveMock: vi.fn(),
    appendConfirmedMock: vi.fn(),
    appendMismatchMock: vi.fn(),
    listReadStatementEventIdsMock: vi.fn(),
    listLiveConfirmedUtrsMock: vi.fn(),
    appendStatementReadMock: vi.fn(),
    appendStatementReadFailedMock: vi.fn(),
    listSetAsideMock: vi.fn(),
    listWithdrawnMock: vi.fn(),
    listTranscribedMock: vi.fn(),
    listSavedMock: vi.fn(),
    createKeyedStoreMock: vi.fn(),
    parseStatementMock: vi.fn(),
    getBytesMock: vi.fn(),
  }));

vi.mock('@twt/domain', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@twt/domain')>();
  return {
    ...actual,
    withPariwarScope: withPariwarScopeMock,
    alert: { ...actual.alert, isAlertLive: isAlertLiveMock },
    idempotency: { ...actual.idempotency, createKeyedStore: createKeyedStoreMock },
    reconciliation: {
      ...actual.reconciliation,
      // matchPool + verdictKey + mapParsedEntriesToRows stay REAL (pure) — only the DB fns are mocked.
      getCycleAlert: getCycleAlertMock,
      listCyclePools: listCyclePoolsMock,
      listPoolStatementUploads: listPoolStatementUploadsMock,
      listAlertAttestations: listAlertAttestationsMock,
      listExistingVerdictKeys: listExistingVerdictKeysMock,
      listConfirmedEntryIds: listConfirmedEntryIdsMock,
      resolveAlertLiveWindow: resolveAlertLiveWindowMock,
      persistStatementEntriesUnlessSetAside: persistUnlessSetAsideMock,
      listEntriesForPools: listEntriesForPoolsMock,
      claimMatcherVerdict: claimMatcherVerdictMock,
      appendConfirmedContribution: appendConfirmedMock,
      appendReconciliationMismatch: appendMismatchMock,
      listReadStatementEventIds: listReadStatementEventIdsMock,
      listLiveConfirmedUtrs: listLiveConfirmedUtrsMock,
      appendStatementRead: appendStatementReadMock,
      appendStatementReadFailed: appendStatementReadFailedMock,
      listSetAsideStatementEventIds: listSetAsideMock,
      listWithdrawnStatements: listWithdrawnMock,
      listTranscribedStatementEventIds: listTranscribedMock,
      listStatementsWithSavedRows: listSavedMock,
    },
  };
});

vi.mock('@twt/bank-parsers', () => ({
  READER_VERSION: 'table@2',
  // The mock answers a reading's rows; `outcome` is `read` unless a test says otherwise.
  readStatementFile: async (input: unknown) => ({ outcome: 'read', password: null, ...(await parseStatementMock(input)) }),
}));

import {
  DEFAULT_MATCHER_SWEEP_LIMIT,
  enqueueReconciliationMatch,
  registerReconciliationMatchWorkers,
  runReconciliationMatch,
  runReconciliationMatchSweep,
  type ReconciliationMatchDeps,
} from '../src/matcher/matcher-worker.js';
import { ResilientCall } from '../src/matcher/resilience.js';
import { ids, reconciliation } from '@twt/domain';
import { QUEUE_NAMES, type JobEnvelope } from '@twt/queue';

const POOL_ID = '00000000-0000-4000-8000-0000000000a1';
const ALERT_ID = '00000000-0000-4000-8000-0000000000e1';
const CYCLE_ID = '00000000-0000-4000-8000-0000000000c1';
const PARIWAR_ID = '11111111-1111-1111-1111-111111111111';

function envelope(cycleId = CYCLE_ID, pariwarId: string | null = PARIWAR_ID): JobEnvelope<{ cycleId: string }> {
  return { requestId: randomUUID(), pariwarId, actorId: null, traceId: 'trace-x', payload: { cycleId } };
}

function fakeStore(claim: 'acquired' | 'already_claimed' = 'acquired') {
  return {
    claim: vi.fn().mockResolvedValue(claim),
    recordResult: vi.fn().mockResolvedValue(undefined),
    release: vi.fn().mockResolvedValue(undefined),
    getResult: vi.fn().mockResolvedValue(null),
  };
}

function baseDeps(over: Partial<ReconciliationMatchDeps> = {}): ReconciliationMatchDeps {
  return {
    pool: {} as ReconciliationMatchDeps['pool'],
    bankStatementStorage: { getBytes: getBytesMock } as unknown as ReconciliationMatchDeps['bankStatementStorage'],
    encryption: {} as ReconciliationMatchDeps['encryption'],
    onAlarm: vi.fn(),
    ...over,
  };
}

beforeEach(() => {
  vi.clearAllMocks();
  // withPariwarScope just invokes the callback with a dummy db/client.
  withPariwarScopeMock.mockImplementation(
    async (_pool: unknown, _pariwarId: unknown, fn: (db: unknown, client: unknown) => unknown) => fn({}, {}),
  );
  createKeyedStoreMock.mockReturnValue(fakeStore('acquired'));
  getCycleAlertMock.mockResolvedValue({ alertId: ALERT_ID, currentState: 'live' });
  listCyclePoolsMock.mockResolvedValue([
    { poolId: POOL_ID, claimCaseId: randomUUID(), fixedAmount: 1000, poolCanonicalIdentifier: 'P-001', currentState: 'live' },
  ]);
  listPoolStatementUploadsMock.mockResolvedValue([]);
  listAlertAttestationsMock.mockResolvedValue([]);
  listExistingVerdictKeysMock.mockResolvedValue({ confirmed: new Set<string>(), mismatched: new Set<string>() });
  listConfirmedEntryIdsMock.mockResolvedValue(new Set<string>());
  resolveAlertLiveWindowMock.mockResolvedValue({});
  listEntriesForPoolsMock.mockResolvedValue([]);
  persistStatementEntriesMock.mockResolvedValue(0);
  // The lock and the set-aside check are the domain's (proved live there); here the save is the same mock as before.
  persistUnlessSetAsideMock.mockImplementation(async (_client: unknown, input: { rows: unknown[] }) => persistStatementEntriesMock({}, input.rows));
  claimMatcherVerdictMock.mockResolvedValue('write');
  isAlertLiveMock.mockResolvedValue(true);
  appendConfirmedMock.mockResolvedValue('confirmed-event-id');
  appendMismatchMock.mockResolvedValue('mismatch-event-id');
  listReadStatementEventIdsMock.mockResolvedValue(new Set<string>());
  listLiveConfirmedUtrsMock.mockResolvedValue(new Map<string, string>());
  appendStatementReadMock.mockResolvedValue(true);
  appendStatementReadFailedMock.mockResolvedValue(true);
  listSetAsideMock.mockResolvedValue(new Set<string>());
  listWithdrawnMock.mockResolvedValue(new Map<string, unknown>());
  listTranscribedMock.mockResolvedValue(new Set<string>());
  listSavedMock.mockResolvedValue(new Set<string>());
});

describe('enqueueReconciliationMatch', () => {
  it('builds the RECONCILIATION_MATCH envelope with singletonKey = cycle_id', async () => {
    const send = vi.fn().mockResolvedValue('job-id');
    await enqueueReconciliationMatch({ send }, { cycleId: CYCLE_ID, pariwarId: PARIWAR_ID, requestId: 'r', actorId: null, traceId: 't' });
    expect(send).toHaveBeenCalledWith(
      QUEUE_NAMES.RECONCILIATION_MATCH,
      expect.objectContaining({ pariwarId: PARIWAR_ID, payload: { cycleId: CYCLE_ID } }),
      { singletonKey: CYCLE_ID },
    );
  });
});

describe('runReconciliationMatch — control flow', () => {
  it('is a no-op when the cycle alert is neither live nor closed (AC1 cron scope; Story 7.12)', async () => {
    for (const currentState of ['draft', 'frozen', 'published', 'settled']) {
      getCycleAlertMock.mockResolvedValue({ alertId: ALERT_ID, currentState });
      const result = await runReconciliationMatch(baseDeps(), envelope());
      expect(result.ran).toBe(false);
    }
    getCycleAlertMock.mockResolvedValue(null);
    expect((await runReconciliationMatch(baseDeps(), envelope())).ran).toBe(false);
    expect(listCyclePoolsMock).not.toHaveBeenCalled();
    expect(appendConfirmedMock).not.toHaveBeenCalled();
  });

  it('throws on a missing pariwarId (a real defect — pg-boss retries/DLQs)', async () => {
    await expect(runReconciliationMatch(baseDeps(), envelope(CYCLE_ID, null))).rejects.toThrow(/missing pariwarId/);
  });

  it('re-parses + persists a parsed upload, then confirms a matching attestation (green)', async () => {
    listPoolStatementUploadsMock.mockResolvedValue([
      { statementEventId: randomUUID(), poolId: POOL_ID, claimCaseId: randomUUID(), bankCode: 'sbi', objectKey: 'k1', uploadedAt: new Date('2026-07-12T00:00:00Z'), parsed: true },
    ]);
    getBytesMock.mockResolvedValue(new Uint8Array([1, 2, 3]));
    parseStatementMock.mockReturnValue({ entries: [], rejected: [] });
    persistStatementEntriesMock.mockResolvedValue(1);
    listAlertAttestationsMock.mockResolvedValue([
      { attestationEventId: 'att-1', memberId: 'm1', poolId: POOL_ID, alertId: ALERT_ID, tr: 'tr1', utr: '100000000001' },
    ]);
    listEntriesForPoolsMock.mockResolvedValue([
      { entryId: 'e1', poolId: POOL_ID, transactionIdUtr: '100000000001', amount: 100_000, transactionDate: '2026-07-10', senderVpa: null, entryType: 'credit' },
    ]);

    const result = await runReconciliationMatch(baseDeps(), envelope());

    expect(getBytesMock).toHaveBeenCalledWith('k1');
    expect(parseStatementMock).toHaveBeenCalled();
    expect(persistStatementEntriesMock).toHaveBeenCalled();
    expect(appendConfirmedMock).toHaveBeenCalledTimes(1);
    expect(result).toMatchObject({ ran: true, confirmed: 1, mismatched: 0 });
  });

  it('emits a wrong-pool mismatch (red) but never a no_statement_entry (pending stays yellow)', async () => {
    listAlertAttestationsMock.mockResolvedValue([
      { attestationEventId: 'att-w', memberId: 'mw', poolId: POOL_ID, alertId: ALERT_ID, tr: 'trw', utr: '100000000002' },
      { attestationEventId: 'att-p', memberId: 'mp', poolId: POOL_ID, alertId: ALERT_ID, tr: 'trp', utr: '100000000009' }, // no entry → pending
    ]);
    listEntriesForPoolsMock.mockResolvedValue([
      // wrong pool: entry provenance pool differs from the attestation's assigned pool
      { entryId: 'ew', poolId: '00000000-0000-4000-8000-0000000000b2', transactionIdUtr: '100000000002', amount: 100_000, transactionDate: '2026-07-10', senderVpa: null, entryType: 'credit' },
    ]);

    const result = await runReconciliationMatch(baseDeps(), envelope());
    expect(result).toMatchObject({ confirmed: 0, mismatched: 1 });
    expect(appendMismatchMock).toHaveBeenCalledTimes(1);
    // The pending (no-entry) member produced no event at all.
    expect(appendConfirmedMock).not.toHaveBeenCalled();
  });

  it('Story 9.11 (AC1/AC7) — an OVER deposit is a red amount_mismatch, ZERO confirmations, carrying the amounts', async () => {
    listAlertAttestationsMock.mockResolvedValue([
      { attestationEventId: 'att-o', memberId: 'mo', poolId: POOL_ID, alertId: ALERT_ID, tr: 'tro', utr: '100000000003' },
    ]);
    listEntriesForPoolsMock.mockResolvedValue([
      // correct pool, but ₹1,100 (110,000 paise) against the ₹1,000 (100,000 paise) fixed amount ⇒ over.
      { entryId: 'eo', poolId: POOL_ID, transactionIdUtr: '100000000003', amount: 110_000, transactionDate: '2026-07-10', senderVpa: null, entryType: 'credit' },
    ]);

    const result = await runReconciliationMatch(baseDeps(), envelope());

    // Never green — the amount branch short-circuits before the confirmation append (the 9.5 invariant).
    expect(appendConfirmedMock).not.toHaveBeenCalled();
    expect(result).toMatchObject({ confirmed: 0, mismatched: 1 });
    expect(appendMismatchMock).toHaveBeenCalledTimes(1);
    // The committed mismatch payload carries the durable over/under fact (deposited > expected ⇒ over).
    const payload = appendMismatchMock.mock.calls[0]![1].payload;
    expect(payload).toMatchObject({
      reason: 'amount_mismatch',
      depositedAmountPaise: 110_000,
      expectedAmountPaise: 100_000,
    });
  });

  it('Story 9.11 (AC1) — a wrong-pool mismatch payload carries NEITHER amount (no comparison was made)', async () => {
    listAlertAttestationsMock.mockResolvedValue([
      { attestationEventId: 'att-w', memberId: 'mw', poolId: POOL_ID, alertId: ALERT_ID, tr: 'trw', utr: '100000000004' },
    ]);
    listEntriesForPoolsMock.mockResolvedValue([
      { entryId: 'ew', poolId: '00000000-0000-4000-8000-0000000000b2', transactionIdUtr: '100000000004', amount: 110_000, transactionDate: '2026-07-10', senderVpa: null, entryType: 'credit' },
    ]);

    await runReconciliationMatch(baseDeps(), envelope());
    const payload = appendMismatchMock.mock.calls[0]![1].payload;
    expect(payload.reason).toBe('wrong_pool');
    expect(payload.depositedAmountPaise).toBeUndefined();
    expect(payload.expectedAmountPaise).toBeUndefined();
  });

  it('AC5a — an already-confirmed member is a monotonic no-op (no re-emit)', async () => {
    listAlertAttestationsMock.mockResolvedValue([
      { attestationEventId: 'att-1', memberId: 'm1', poolId: POOL_ID, alertId: ALERT_ID, tr: 'tr1', utr: '100000000001' },
    ]);
    listEntriesForPoolsMock.mockResolvedValue([
      { entryId: 'e1', poolId: POOL_ID, transactionIdUtr: '100000000001', amount: 100_000, transactionDate: '2026-07-10', senderVpa: null, entryType: 'credit' },
    ]);
    listExistingVerdictKeysMock.mockResolvedValue({ confirmed: new Set([`${POOL_ID}:m1`]), mismatched: new Set<string>() });

    const result = await runReconciliationMatch(baseDeps(), envelope());
    expect(appendConfirmedMock).not.toHaveBeenCalled();
    expect(result.noop).toBeGreaterThanOrEqual(1);
  });

  it('AC8 — a storage outage on a blob defers it (no re-parse, no crash), never fails the run', async () => {
    listPoolStatementUploadsMock.mockResolvedValue([
      { statementEventId: randomUUID(), poolId: POOL_ID, claimCaseId: randomUUID(), bankCode: 'sbi', objectKey: 'k-down', uploadedAt: new Date('2026-07-12T00:00:00Z'), parsed: true },
    ]);
    // A ResilientCall wired to fail fast (1 attempt, no real backoff), driven by an always-throwing getBytes.
    getBytesMock.mockRejectedValue(new Error('gcs down'));
    const storageCall = new ResilientCall('bank-statement-storage', { attempts: 1, sleep: async () => undefined });
    const onAlarm = vi.fn();

    const result = await runReconciliationMatch(baseDeps({ storageCall, onAlarm }), envelope());

    expect(parseStatementMock).not.toHaveBeenCalled();
    expect(persistStatementEntriesMock).not.toHaveBeenCalled();
    expect(onAlarm).toHaveBeenCalledWith(expect.stringMatching(/blob fetch failed/));
    expect(result.ran).toBe(true); // the run completes (deferred to the next tick), never crashes.
  });

  it('D6 — enqueues the confirmed-notify seam best-effort; a failed enqueue never fails the confirm', async () => {
    listAlertAttestationsMock.mockResolvedValue([
      { attestationEventId: 'att-1', memberId: 'm1', poolId: POOL_ID, alertId: ALERT_ID, tr: 'tr1', utr: '100000000001' },
    ]);
    listEntriesForPoolsMock.mockResolvedValue([
      { entryId: 'e1', poolId: POOL_ID, transactionIdUtr: '100000000001', amount: 100_000, transactionDate: '2026-07-10', senderVpa: null, entryType: 'credit' },
    ]);
    const enqueueConfirmedNotify = vi.fn().mockRejectedValue(new Error('queue down'));
    const onAlarm = vi.fn();

    const result = await runReconciliationMatch(baseDeps({ enqueueConfirmedNotify, onAlarm }), envelope());

    expect(enqueueConfirmedNotify).toHaveBeenCalledWith(expect.objectContaining({ memberId: 'm1', amountPaise: 100_000 }));
    expect(result.confirmed).toBe(1); // the confirm still succeeded despite the enqueue failure.
    expect(onAlarm).toHaveBeenCalledWith(expect.stringMatching(/confirmed-notify enqueue failed/));
  });

  it('Story 9.7 — enqueues the MISMATCH-notify seam best-effort; a failed enqueue never fails the verdict', async () => {
    // A wrong-pool mismatch (the emittable red path), plus a rejecting mismatch-notify enqueue.
    listAlertAttestationsMock.mockResolvedValue([
      { attestationEventId: 'att-w', memberId: 'mw', poolId: POOL_ID, alertId: ALERT_ID, tr: 'trw', utr: '100000000002' },
    ]);
    listEntriesForPoolsMock.mockResolvedValue([
      { entryId: 'ew', poolId: '00000000-0000-4000-8000-0000000000b2', transactionIdUtr: '100000000002', amount: 100_000, transactionDate: '2026-07-10', senderVpa: null, entryType: 'credit' },
    ]);
    const enqueueMismatchNotify = vi.fn().mockRejectedValue(new Error('queue down'));
    const onAlarm = vi.fn();

    const result = await runReconciliationMatch(baseDeps({ enqueueMismatchNotify, onAlarm }), envelope());

    // The push fired post-commit with the machine reason-code — and the mismatch verdict still succeeded.
    expect(enqueueMismatchNotify).toHaveBeenCalledWith(
      expect.objectContaining({ memberId: 'mw', poolId: POOL_ID, reason: 'wrong_pool' }),
    );
    expect(result.mismatched).toBe(1);
    expect(onAlarm).toHaveBeenCalledWith(expect.stringMatching(/mismatch-notify enqueue failed/));
  });

  it('Story 9.7 — omitting enqueueMismatchNotify simply skips the push (tests/observers)', async () => {
    listAlertAttestationsMock.mockResolvedValue([
      { attestationEventId: 'att-w', memberId: 'mw', poolId: POOL_ID, alertId: ALERT_ID, tr: 'trw', utr: '100000000002' },
    ]);
    listEntriesForPoolsMock.mockResolvedValue([
      { entryId: 'ew', poolId: '00000000-0000-4000-8000-0000000000b2', transactionIdUtr: '100000000002', amount: 100_000, transactionDate: '2026-07-10', senderVpa: null, entryType: 'credit' },
    ]);
    const result = await runReconciliationMatch(baseDeps(), envelope());
    expect(result.mismatched).toBe(1); // no push wired ⇒ no throw, verdict still emitted.
  });

  it('Patch (code review) — an entry already bound to a PRIOR tick\'s confirmation never backs a second member', async () => {
    // A different member now attests the SAME utr as a prior tick's already-confirmed entry.
    listAlertAttestationsMock.mockResolvedValue([
      { attestationEventId: 'att-2', memberId: 'm2', poolId: POOL_ID, alertId: ALERT_ID, tr: 'tr2', utr: '100000000001' },
    ]);
    listEntriesForPoolsMock.mockResolvedValue([
      { entryId: 'e1', poolId: POOL_ID, transactionIdUtr: '100000000001', amount: 100_000, transactionDate: '2026-07-10', senderVpa: null, entryType: 'credit' },
    ]);
    listConfirmedEntryIdsMock.mockResolvedValue(new Set(['e1'])); // a prior tick already confirmed m1 against e1.

    const result = await runReconciliationMatch(baseDeps(), envelope());

    expect(appendConfirmedMock).not.toHaveBeenCalled();
    expect(appendMismatchMock).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ payload: expect.objectContaining({ memberId: 'm2', reason: 'entry_already_claimed' }) }),
    );
    expect(result).toMatchObject({ confirmed: 0, mismatched: 1 });
  });

  it('Patch (code review) — the AC2 timestamp window is wired from the alert\'s own live-window bounds', async () => {
    listAlertAttestationsMock.mockResolvedValue([
      { attestationEventId: 'att-1', memberId: 'm1', poolId: POOL_ID, alertId: ALERT_ID, tr: 'tr1', utr: '100000000001' },
    ]);
    // The entry's transaction_date is BEFORE the alert went live — outside the resolved window.
    listEntriesForPoolsMock.mockResolvedValue([
      { entryId: 'e1', poolId: POOL_ID, transactionIdUtr: '100000000001', amount: 100_000, transactionDate: '2026-06-01', senderVpa: null, entryType: 'credit' },
    ]);
    resolveAlertLiveWindowMock.mockResolvedValue({ startInclusive: '2026-07-01T00:00:00.000Z' });

    const result = await runReconciliationMatch(baseDeps(), envelope());

    expect(appendConfirmedMock).not.toHaveBeenCalled(); // out-of-window → no_statement_entry (pending, not emitted).
    expect(result).toMatchObject({ confirmed: 0, mismatched: 0 });
  });

  it('Patch (code review) — a claim() failure is isolated to that verdict, never crashes the whole run', async () => {
    listAlertAttestationsMock.mockResolvedValue([
      { attestationEventId: 'att-1', memberId: 'm1', poolId: POOL_ID, alertId: ALERT_ID, tr: 'tr1', utr: '100000000001' },
    ]);
    listEntriesForPoolsMock.mockResolvedValue([
      { entryId: 'e1', poolId: POOL_ID, transactionIdUtr: '100000000001', amount: 100_000, transactionDate: '2026-07-10', senderVpa: null, entryType: 'credit' },
    ]);
    createKeyedStoreMock.mockReturnValue({
      claim: vi.fn().mockRejectedValue(new Error('keyed-store DB blip')),
      recordResult: vi.fn().mockResolvedValue(undefined),
      release: vi.fn().mockResolvedValue(undefined),
      getResult: vi.fn().mockResolvedValue(null),
    });
    const onAlarm = vi.fn();

    const result = await runReconciliationMatch(baseDeps({ onAlarm }), envelope());

    expect(result).toMatchObject({ ran: true }); // never crashes the whole run.
    expect(appendConfirmedMock).not.toHaveBeenCalled();
    expect(onAlarm).toHaveBeenCalledWith(expect.stringMatching(/claim failed/));
  });
});

// ── Story 7.12 (AC4) — the checking period after the close ───────────────────────────────────────

describe('runReconciliationMatch — after the close (Story 7.12)', () => {
  const POOL_2 = '00000000-0000-4000-8000-0000000000b2';
  const STATEMENT = '00000000-0000-4000-8000-0000000000d1';
  const upload = (over: Record<string, unknown> = {}) => ({
    statementEventId: STATEMENT, poolId: POOL_ID, claimCaseId: randomUUID(), bankCode: 'sbi', objectKey: 'k1', uploadedAt: new Date('2026-07-12T00:00:00Z'), parsed: true, ...over,
  });
  const attestation = (memberId: string, utr: string, poolId = POOL_ID) => ({
    attestationEventId: `att-${memberId}`, memberId, poolId, alertId: ALERT_ID, tr: `tr-${memberId}`, utr,
  });
  const credit = (entryId: string, utr: string, over: Record<string, unknown> = {}) => ({
    entryId, poolId: POOL_ID, transactionIdUtr: utr, amount: 100_000, transactionDate: '2026-07-10', senderVpa: null, entryType: 'credit', ...over,
  });
  const PARSED_ROW = {
    entry_id: randomUUID(), bank_code: 'sbi', transaction_date: '2026-07-10', transaction_id_utr: '100000000001', sender_vpa: null, sender_name: null,
    amount: 100_000, description: '', entry_type: 'credit', running_balance: null, source_account: null, raw_row: [], parser_version: 'sbi@1',
  };

  beforeEach(() => {
    getCycleAlertMock.mockResolvedValue({ alertId: ALERT_ID, currentState: 'closed' });
    isAlertLiveMock.mockResolvedValue(false);
    listCyclePoolsMock.mockResolvedValue([
      { poolId: POOL_ID, claimCaseId: randomUUID(), fixedAmount: 1000, poolCanonicalIdentifier: 'P-001', currentState: 'closed' },
    ]);
    getBytesMock.mockResolvedValue(new Uint8Array([1]));
    parseStatementMock.mockReturnValue({ entries: [PARSED_ROW], rejected: [] });
  });

  it('a late statement still confirms, pushes "confirmed", and is marked as read — LAST', async () => {
    listPoolStatementUploadsMock.mockResolvedValue([upload()]);
    listAlertAttestationsMock.mockResolvedValue([attestation('m1', '100000000001')]);
    listEntriesForPoolsMock.mockResolvedValue([credit('e1', '100000000001')]);
    const enqueueConfirmedNotify = vi.fn().mockResolvedValue(undefined);
    const result = await runReconciliationMatch(baseDeps({ enqueueConfirmedNotify, now: () => new Date('2026-07-16T04:00:00Z') }), envelope());
    expect(result).toMatchObject({ ran: true, confirmed: 1, statementsRead: 1 });
    expect(enqueueConfirmedNotify).toHaveBeenCalledTimes(1);
    expect(appendStatementReadMock).toHaveBeenCalledTimes(1);
    expect(appendStatementReadMock).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ poolId: POOL_ID, payload: { poolId: POOL_ID, statementEventId: STATEMENT, readAt: '2026-07-16T04:00:00.000Z' } }),
    );
    expect(appendStatementReadMock.mock.invocationCallOrder[0]!).toBeGreaterThan(appendConfirmedMock.mock.invocationCallOrder[0]!);
  });

  it('DL9 — a mismatch is recorded without a push; the same mismatch on a live cycle does push', async () => {
    listAlertAttestationsMock.mockResolvedValue([attestation('mw', '100000000002')]);
    listEntriesForPoolsMock.mockResolvedValue([credit('ew', '100000000002', { poolId: POOL_2 })]);
    const enqueueMismatchNotify = vi.fn().mockResolvedValue(undefined);
    expect(await runReconciliationMatch(baseDeps({ enqueueMismatchNotify }), envelope())).toMatchObject({ mismatched: 1 });
    expect(enqueueMismatchNotify).not.toHaveBeenCalled();
    getCycleAlertMock.mockResolvedValue({ alertId: ALERT_ID, currentState: 'live' });
    isAlertLiveMock.mockResolvedValue(true);
    // The worker adds to the set it was given; the second run starts from a clean one.
    listExistingVerdictKeysMock.mockResolvedValue({ confirmed: new Set<string>(), mismatched: new Set<string>() });
    await runReconciliationMatch(baseDeps({ enqueueMismatchNotify }), envelope());
    expect(enqueueMismatchNotify).toHaveBeenCalledTimes(1);
  });

  it('a statement already read is not fetched again — but its saved rows are still matched', async () => {
    listPoolStatementUploadsMock.mockResolvedValue([upload()]);
    listReadStatementEventIdsMock.mockResolvedValue(new Set([STATEMENT]));
    listAlertAttestationsMock.mockResolvedValue([attestation('m1', '100000000001')]);
    listEntriesForPoolsMock.mockResolvedValue([credit('e1', '100000000001')]);
    const result = await runReconciliationMatch(baseDeps(), envelope());
    expect(getBytesMock).not.toHaveBeenCalled();
    expect(result).toMatchObject({ confirmed: 1, statementsRead: 0 });
    expect(appendStatementReadMock).not.toHaveBeenCalled();
  });

  it('DL12 — a pool already `settled` gets no new verdict, and its rows still make another pool’s payment wrong_pool', async () => {
    listCyclePoolsMock.mockResolvedValue([
      { poolId: POOL_ID, claimCaseId: randomUUID(), fixedAmount: 1000, poolCanonicalIdentifier: 'P-001', currentState: 'settled' },
      { poolId: POOL_2, claimCaseId: randomUUID(), fixedAmount: 1000, poolCanonicalIdentifier: 'P-002', currentState: 'closed' },
    ]);
    listAlertAttestationsMock.mockResolvedValue([attestation('done', '100000000001'), attestation('other', '100000000002', POOL_2)]);
    listEntriesForPoolsMock.mockResolvedValue([credit('e1', '100000000001'), credit('e2', '100000000002')]);
    await runReconciliationMatch(baseDeps(), envelope());
    expect(appendConfirmedMock).not.toHaveBeenCalled();
    expect(appendMismatchMock).toHaveBeenCalledTimes(1);
    expect(appendMismatchMock).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ payload: expect.objectContaining({ memberId: 'other', reason: 'wrong_pool' }) }),
    );
  });

  it('review round 2 — a member already confirmed takes no deposit again: a second member on that number is confirmed', async () => {
    // `held` was confirmed by a trustee on another line; the number they had typed is really `payer`'s.
    listAlertAttestationsMock.mockResolvedValue([
      { ...attestation('held', '100000000001'), attestationEventId: 'att-1' },
      { ...attestation('payer', '100000000001'), attestationEventId: 'att-2' },
    ]);
    listExistingVerdictKeysMock.mockResolvedValue({ confirmed: new Set([`${POOL_ID}:held`]), mismatched: new Set<string>() });
    listEntriesForPoolsMock.mockResolvedValue([credit('e1', '100000000001')]);
    expect(await runReconciliationMatch(baseDeps(), envelope())).toMatchObject({ confirmed: 1, mismatched: 0 });
    expect(appendConfirmedMock).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ payload: expect.objectContaining({ memberId: 'payer' }) }),
    );
  });

  it('review round 2 — the window is asked with the 15 days, so Day 15 bounds it before the close is recorded', async () => {
    await runReconciliationMatch(baseDeps(), envelope());
    expect(resolveAlertLiveWindowMock).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({ windowDays: 15 }));
  });

  it('DL11 — the live confirmed UTRs reach the matcher: a new entry id does not confirm a second member', async () => {
    listAlertAttestationsMock.mockResolvedValue([attestation('b', '100000000001')]);
    listEntriesForPoolsMock.mockResolvedValue([credit('e-new', '100000000001')]);
    listLiveConfirmedUtrsMock.mockResolvedValue(new Map([['100000000001', 'a']]));
    await runReconciliationMatch(baseDeps(), envelope());
    expect(appendConfirmedMock).not.toHaveBeenCalled();
    expect(appendMismatchMock.mock.calls[0]![1].payload).toMatchObject({ memberId: 'b', reason: 'entry_already_claimed' });
  });

  it('DL11 — and across the pools of ONE run', async () => {
    listCyclePoolsMock.mockResolvedValue([
      { poolId: POOL_ID, claimCaseId: randomUUID(), fixedAmount: 1000, poolCanonicalIdentifier: 'P-001', currentState: 'closed' },
      { poolId: POOL_2, claimCaseId: randomUUID(), fixedAmount: 1000, poolCanonicalIdentifier: 'P-002', currentState: 'closed' },
    ]);
    listAlertAttestationsMock.mockResolvedValue([attestation('a', '100000000001'), attestation('b', '100000000001', POOL_2)]);
    // Two rows, two ids, one UTR; `e1` is pool 1's, `e0` (sorts first) pool 2's.
    listEntriesForPoolsMock.mockResolvedValue([credit('e1', '100000000001'), credit('e0', '100000000001', { poolId: POOL_2 })]);
    await runReconciliationMatch(baseDeps(), envelope());
    // Story 7.14 (AC8) — each resolves to the row of their OWN pool, so only the UTR says it is one deposit: the first pool's member has it.
    // (Until 7.14 both resolved to the row that sorts first, whichever pool it was in.)
    expect(appendConfirmedMock.mock.calls.map((c) => c[1].payload.memberId)).toEqual(['a']);
    expect(appendMismatchMock.mock.calls.map((c) => [c[1].payload.memberId, c[1].payload.reason])).toEqual([['b', 'entry_already_claimed']]);
  });

  describe('code review round 1 — what changed since the run began is asked when the verdict is written', () => {
    const arrange = (kind: 'confirm' | 'mismatch') => {
      listPoolStatementUploadsMock.mockResolvedValue([upload()]);
      listAlertAttestationsMock.mockResolvedValue([attestation('m1', '100000000001')]);
      listEntriesForPoolsMock.mockResolvedValue([credit('e1', '100000000001', kind === 'confirm' ? {} : { amount: 1 })]);
    };

    it('P3 — the drive closed after the run began: the mismatch is recorded, its push is not queued', async () => {
      arrange('mismatch');
      getCycleAlertMock.mockResolvedValue({ alertId: ALERT_ID, currentState: 'live' }); // Phase 1's answer; `isAlertLive` says closed
      const enqueueMismatchNotify = vi.fn().mockResolvedValue(undefined);
      expect(await runReconciliationMatch(baseDeps({ enqueueMismatchNotify }), envelope())).toMatchObject({ mismatched: 1 });
      expect(enqueueMismatchNotify).not.toHaveBeenCalled();
    });

    for (const kind of ['confirm', 'mismatch'] as const) {
      for (const answer of ['pool_settled', 'already_confirmed'] as const) {
        it(`P4 — ${kind}, ${answer}: nothing is written or pushed, and the statement is finished with`, async () => {
          arrange(kind);
          claimMatcherVerdictMock.mockResolvedValue(answer);
          isAlertLiveMock.mockResolvedValue(true);
          const push = vi.fn().mockResolvedValue(undefined);
          const store = fakeStore();
          createKeyedStoreMock.mockReturnValue(store);
          const result = await runReconciliationMatch(baseDeps({ enqueueConfirmedNotify: push, enqueueMismatchNotify: push }), envelope());
          expect(result).toMatchObject({ confirmed: 0, mismatched: 0, noop: 1, statementsRead: 1 });
          expect(claimMatcherVerdictMock).toHaveBeenCalledWith(
            expect.anything(),
            expect.objectContaining({ pariwarId: PARIWAR_ID, alertId: ALERT_ID, poolId: POOL_ID, memberId: 'm1' }),
          );
          expect(appendConfirmedMock).not.toHaveBeenCalled();
          expect(appendMismatchMock).not.toHaveBeenCalled();
          expect(push).not.toHaveBeenCalled();
          expect(store.recordResult).toHaveBeenCalledWith(expect.any(String), { skipped: answer });
        });
      }
    }

    for (const kind of ['confirm', 'mismatch'] as const) {
      it(`Story 7.16 (AC7) — ${kind}, its line's statement withdrawn meanwhile: nothing written or pushed, the claim is FREED, the statement stays unread, and no alarm`, async () => {
        arrange(kind);
        claimMatcherVerdictMock.mockResolvedValue('statement_withdrawn');
        const push = vi.fn().mockResolvedValue(undefined);
        const onAlarm = vi.fn();
        const store = fakeStore();
        createKeyedStoreMock.mockReturnValue(store);
        const result = await runReconciliationMatch(baseDeps({ enqueueConfirmedNotify: push, enqueueMismatchNotify: push, onAlarm }), envelope());
        expect(result).toMatchObject({ confirmed: 0, mismatched: 0, noop: 1, statementsRead: 0 });
        expect(claimMatcherVerdictMock).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({ lineId: 'e1' }));
        for (const f of [appendConfirmedMock, appendMismatchMock, push, onAlarm, store.recordResult]) expect(f).not.toHaveBeenCalled();
        expect(store.release).toHaveBeenCalledTimes(1);
      });
    }

    it('Story 7.16 — a number whose confirmation is left to the next run confirms nobody else in this one, and nobody is told that it is taken', async () => {
      listCyclePoolsMock.mockResolvedValue([
        { poolId: POOL_ID, claimCaseId: randomUUID(), fixedAmount: 1000, poolCanonicalIdentifier: 'P-001', currentState: 'closed' },
        { poolId: POOL_2, claimCaseId: randomUUID(), fixedAmount: 1000, poolCanonicalIdentifier: 'P-002', currentState: 'closed' },
      ]);
      // Both drives have a file to mark as read, so that each must be left unread for its own reason.
      listPoolStatementUploadsMock.mockImplementation(async (_db: unknown, { poolId }: { poolId: string }) => [
        upload(poolId === POOL_ID ? {} : { statementEventId: '00000000-0000-4000-8000-0000000000d2', poolId: POOL_2 }),
      ]);
      listAlertAttestationsMock.mockResolvedValue([attestation('a', '100000000001'), attestation('b', '100000000001', POOL_2)]);
      // Each in their own drive's line of one number; the first drive's statement is withdrawn mid-run.
      listEntriesForPoolsMock.mockResolvedValue([credit('e1', '100000000001'), credit('e2', '100000000001', { poolId: POOL_2 })]);
      claimMatcherVerdictMock.mockResolvedValueOnce('statement_withdrawn').mockResolvedValue('write');
      const result = await runReconciliationMatch(baseDeps(), envelope());
      expect(result).toMatchObject({ confirmed: 0, mismatched: 0, noop: 2, statementsRead: 0 });
      expect(appendConfirmedMock).not.toHaveBeenCalled();
      expect(appendMismatchMock).not.toHaveBeenCalled();
    });

    it('P2 — the UTR was confirmed for someone else meanwhile: no alarm, the claim is freed, the statement stays unread, later pools see the owner', async () => {
      listCyclePoolsMock.mockResolvedValue([
        { poolId: POOL_ID, claimCaseId: randomUUID(), fixedAmount: 1000, poolCanonicalIdentifier: 'P-001', currentState: 'closed' },
        { poolId: POOL_2, claimCaseId: randomUUID(), fixedAmount: 1000, poolCanonicalIdentifier: 'P-002', currentState: 'closed' },
      ]);
      listPoolStatementUploadsMock.mockImplementation(async (_db: unknown, { poolId }: { poolId: string }) => (poolId === POOL_ID ? [upload()] : []));
      // Both entered the same UTR; `loser` is matched first, in pool 1, and the database already has `owner`'s confirmation.
      listAlertAttestationsMock.mockResolvedValue([attestation('loser', '100000000001'), attestation('owner', '100000000001', POOL_2)]);
      listEntriesForPoolsMock.mockResolvedValue([credit('e1', '100000000001')]);
      appendConfirmedMock.mockRejectedValueOnce(new reconciliation.PaymentAlreadyConfirmedError(ids.alertId(ALERT_ID), 'owner'));
      const matched = vi.spyOn(reconciliation, 'matchPool');
      const store = fakeStore();
      createKeyedStoreMock.mockReturnValue(store);
      const onAlarm = vi.fn();
      const enqueueConfirmedNotify = vi.fn().mockResolvedValue(undefined);
      const result = await runReconciliationMatch(baseDeps({ onAlarm, enqueueConfirmedNotify }), envelope());
      expect(result).toMatchObject({ confirmed: 0, statementsRead: 0 });
      expect(store.release).toHaveBeenCalledTimes(1);
      expect(onAlarm).not.toHaveBeenCalled();
      expect(enqueueConfirmedNotify).not.toHaveBeenCalled();
      expect(matched.mock.calls.map((c) => c[0].poolId)).toEqual([POOL_ID, POOL_2]);
      expect(matched.mock.calls[1]![0].confirmedUtrs?.get('100000000001')).toBe('owner');
      matched.mockRestore();
    });
  });

  describe('nothing is marked as read when the run could not finish', () => {
    beforeEach(() => {
      listPoolStatementUploadsMock.mockResolvedValue([upload()]);
      listAlertAttestationsMock.mockResolvedValue([attestation('m1', '100000000001')]);
      listEntriesForPoolsMock.mockResolvedValue([credit('e1', '100000000001')]);
    });
    const storageCall = () => new ResilientCall('bank-statement-storage', { attempts: 1, sleep: async () => undefined });
    const cases: [string, () => void][] = [
      ['the fetch failed', () => getBytesMock.mockRejectedValue(new Error('down'))],
      ['the file no longer proves its reading', () => parseStatementMock.mockReturnValue({ outcome: 'not_proved', reason: 'balance' })],
      ['the file could not be tried', () => parseStatementMock.mockImplementation(() => { throw new Error('key service down'); })],
      ['the save failed', () => persistStatementEntriesMock.mockRejectedValue(new Error('db'))],
      ['the confirmation append failed', () => appendConfirmedMock.mockRejectedValue(new Error('db'))],
      ['another run holds the claim', () => createKeyedStoreMock.mockReturnValue(fakeStore('already_claimed'))],
      ['the claim itself failed', () => createKeyedStoreMock.mockReturnValue({ ...fakeStore(), claim: vi.fn().mockRejectedValue(new Error('db')) })],
      ['the mismatch append failed', () => {
        listEntriesForPoolsMock.mockResolvedValue([credit('e1', '100000000001', { amount: 1 })]);
        appendMismatchMock.mockRejectedValue(new Error('db'));
      }],
      ['the upload never parsed', () => listPoolStatementUploadsMock.mockResolvedValue([upload({ parsed: false })])],
    ];
    it('control: the same run, nothing failing, does mark it', async () => {
      expect(await runReconciliationMatch(baseDeps(), envelope())).toMatchObject({ statementsRead: 1 });
    });
    for (const [name, arrange] of cases) {
      it(name, async () => {
        arrange();
        expect(await runReconciliationMatch(baseDeps({ storageCall: storageCall() }), envelope())).toMatchObject({ ran: true, statementsRead: 0 });
        expect(appendStatementReadMock).not.toHaveBeenCalled();
      });
    }
    it('review round 2 — a file that parses to no rows IS dealt with, and says so: `empty`, whatever else failed', async () => {
      parseStatementMock.mockReturnValue({ entries: [], rejected: [] });
      appendConfirmedMock.mockRejectedValue(new Error('db'));
      expect(await runReconciliationMatch(baseDeps(), envelope())).toMatchObject({ statementsRead: 1 });
      expect(appendStatementReadMock).toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({ payload: expect.objectContaining({ statementEventId: STATEMENT, empty: true }) }),
      );
    });
    it('an already-written verdict does not hold it back', async () => {
      listExistingVerdictKeysMock.mockResolvedValue({ confirmed: new Set([`${POOL_ID}:m1`]), mismatched: new Set<string>() });
      expect(await runReconciliationMatch(baseDeps(), envelope())).toMatchObject({ confirmed: 0, statementsRead: 1 });
    });
    it('one pool’s failure does not hold back another pool’s statement', async () => {
      listCyclePoolsMock.mockResolvedValue([
        { poolId: POOL_ID, claimCaseId: randomUUID(), fixedAmount: 1000, poolCanonicalIdentifier: 'P-001', currentState: 'closed' },
        { poolId: POOL_2, claimCaseId: randomUUID(), fixedAmount: 1000, poolCanonicalIdentifier: 'P-002', currentState: 'closed' },
      ]);
      listPoolStatementUploadsMock.mockImplementation(async (_db: unknown, { poolId }: { poolId: string }) =>
        [poolId === POOL_ID ? upload() : upload({ poolId: POOL_2, statementEventId: '00000000-0000-4000-8000-0000000000d2' })]);
      appendConfirmedMock.mockRejectedValue(new Error('db'));
      await runReconciliationMatch(baseDeps(), envelope());
      expect(appendStatementReadMock.mock.calls.map((c) => c[1].poolId)).toEqual([POOL_2]);
    });
    it('a failing append alarms and never fails the run', async () => {
      appendStatementReadMock.mockRejectedValue(new Error('db'));
      const onAlarm = vi.fn();
      expect(await runReconciliationMatch(baseDeps({ onAlarm }), envelope())).toMatchObject({ confirmed: 1, statementsRead: 0 });
      expect(onAlarm).toHaveBeenCalledWith(expect.stringMatching(/statement-read append failed/));
    });
  });
});

/** A pool double that answers the LIVE scan with `live`, and the closed scan page by page from `closed`. */
function sweepPool(live: { cycle_id: string; pariwar_id: string }[], closed: string[] = []) {
  const query = vi.fn(async (sqlText: string, params: unknown[]) => {
    if (/current_state = 'live'/.test(sqlText)) return { rows: live };
    const size = params[2] as number;
    const start = params[1] === null ? 0 : closed.indexOf(params[1] as string) + 1;
    return {
      rows: closed.slice(start, start + size).map((id) => ({ alert_id: id, cycle_id: id, pariwar_id: PARIWAR_ID, created_key: `t-${id}` })),
    };
  });
  return { query };
}

describe('runReconciliationMatch — a file that cannot be read (Story 7.14)', () => {
  const NOW = new Date('2026-12-26T06:00:00.000Z');
  const up = (statementEventId: string, objectKey = statementEventId) => ({
    statementEventId, poolId: POOL_ID, claimCaseId: randomUUID(), bankCode: 'sbi', objectKey, uploadedAt: new Date('2026-07-11T19:00:00Z'), parsed: true,
  });
  const deps = (over: Partial<ReconciliationMatchDeps> = {}) =>
    baseDeps({ now: () => NOW, storageCall: new ResilientCall('bank-statement-storage', { attempts: 1, sleep: async () => undefined }), ...over });
  const failures = () => appendStatementReadFailedMock.mock.calls.map((c) => (c[1] as { payload: { statementEventId: string; stage: string; failedAt: string } }).payload);
  const readIds = () => appendStatementReadMock.mock.calls.map((c) => (c[1] as { payload: { statementEventId: string } }).payload.statementEventId);
  const oneEntry = { entry_id: randomUUID(), bank_code: 'sbi', transaction_id_utr: '1', sender_vpa: null, amount: 1, transaction_date: '2026-07-10', entry_type: 'credit', source_account: null, parser_version: 'sbi@1' };

  it.each(['fetch', 'parse', 'save'] as const)('AC3 — a failed %s is recorded with its stage and the worker’s own clock; the next file is still read', async (stage) => {
    listPoolStatementUploadsMock.mockResolvedValue([up('bad'), up('good')]);
    getBytesMock.mockImplementation(async (key: string) => {
      if (stage === 'fetch' && key === 'bad') throw new Error('no such object');
      return new Uint8Array([key === 'bad' ? 0 : 1]);
    });
    parseStatementMock.mockImplementation(({ bytes }: { bytes: Uint8Array }) => {
      if (stage === 'parse' && bytes[0] === 0) return { outcome: 'not_proved', reason: 'balance' };
      return { entries: [oneEntry], rejected: [] };
    });
    persistStatementEntriesMock.mockImplementation(async (_db: unknown, rows: { statementEventId: string }[]) => {
      if (stage === 'save' && rows[0]?.statementEventId === 'bad') throw new Error('insert failed');
      return rows.length;
    });
    const onAlarm = vi.fn();
    await runReconciliationMatch(deps({ onAlarm }), envelope());
    expect(failures()).toEqual([{ poolId: POOL_ID, statementEventId: 'bad', stage, failedAt: NOW.toISOString() }]);
    expect(onAlarm).toHaveBeenCalledTimes(1); // today's alarm stays
    expect(readIds()).toEqual(['good']);
  });

  it('Story 7.19 (AC9) — a file nobody could TRY has not failed: an alarm, ⛔ no record, and the next run tries it', async () => {
    listPoolStatementUploadsMock.mockResolvedValue([up('locked'), up('good')]);
    getBytesMock.mockImplementation(async (key: string) => new Uint8Array([key === 'locked' ? 0 : 1]));
    parseStatementMock.mockImplementation(({ bytes }: { bytes: Uint8Array }) => {
      if (bytes[0] === 0) throw new Error('the key service said RAME1987');
      return { entries: [oneEntry], rejected: [] };
    });
    const onAlarm = vi.fn();
    await runReconciliationMatch(deps({ onAlarm }), envelope());
    expect(failures()).toEqual([]);
    expect(readIds()).toEqual(['good']);
    expect(onAlarm).toHaveBeenCalledTimes(1);
    expect(String(onAlarm.mock.calls[0])).not.toContain('RAME1987');
  });

  it('a locked file the limits ended before it opened has not failed either: an alarm, ⛔ no record', async () => {
    listPoolStatementUploadsMock.mockResolvedValue([up('locked')]);
    parseStatementMock.mockResolvedValue({ outcome: 'not_opened' });
    const onAlarm = vi.fn();
    await runReconciliationMatch(deps({ onAlarm }), envelope());
    expect(failures()).toEqual([]);
    expect(readIds()).toEqual([]);
    expect(onAlarm).toHaveBeenCalledWith(expect.stringMatching(/could not be opened in time/));
  });

  it('a locked file, and a password the key service did not give: nobody tried it — no record', async () => {
    vi.spyOn(reconciliation, 'readStatementPasswords').mockImplementation(async (_db, _crypto, opts) => {
      opts.onUnreached?.();
      return [{ passwordId: ids.statementPasswordId('00000000-0000-4000-8000-0000000000a1'), password: 'one', sealed: 'enc' }];
    });
    listPoolStatementUploadsMock.mockResolvedValue([up('locked')]);
    parseStatementMock.mockImplementation(async ({ passwords }: { passwords: () => Promise<string[]> }) => {
      await passwords();
      return { outcome: 'locked' };
    });
    await runReconciliationMatch(deps(), envelope());
    expect(failures()).toEqual([]);
    expect(readIds()).toEqual([]);
    vi.restoreAllMocks();
  });

  it('Story 7.19 (AC5, AC9) — the upload’s own inputs: the bank’s name, the INDIAN day it was added, the drive’s days; passwords asked for once', async () => {
    const readPasswords = vi.spyOn(reconciliation, 'readStatementPasswords').mockResolvedValue([{ passwordId: ids.statementPasswordId('00000000-0000-4000-8000-0000000000a1'), password: 'one', sealed: 'enc' }]);
    const markUsed = vi.spyOn(reconciliation, 'markStatementPasswordUsed').mockResolvedValue(true);
    const window = { startInclusive: '2026-07-01', endInclusive: '2026-07-15' };
    resolveAlertLiveWindowMock.mockResolvedValue(window);
    listPoolStatementUploadsMock.mockResolvedValue([up('a'), up('b'), up('open')]);
    getBytesMock.mockImplementation(async (key: string) => new Uint8Array([key === 'open' ? 0 : 1]));
    const contexts: unknown[] = [];
    parseStatementMock.mockImplementation(async ({ bytes, context, passwords }: { bytes: Uint8Array; context: unknown; passwords: () => Promise<string[]> }) => {
      contexts.push(context);
      return { entries: [oneEntry], rejected: [], password: bytes[0] === 0 ? null : (await passwords())[0] };
    });
    await runReconciliationMatch(deps(), envelope());
    // 19:00 UTC on the 11th is the 12th in India.
    expect(contexts).toEqual(Array.from({ length: 3 }, () => ({ bankName: 'sbi', addedOn: '2026-07-12', window })));
    expect(readPasswords).toHaveBeenCalledTimes(1);
    expect(markUsed).toHaveBeenCalledTimes(2);
    vi.restoreAllMocks();
  });

  it('F6 — a file the open breaker SKIPPED has not failed: only the five that were tried are recorded', async () => {
    listPoolStatementUploadsMock.mockResolvedValue(['1', '2', '3', '4', '5', '6', '7'].map((id) => up(id)));
    getBytesMock.mockRejectedValue(new Error('down'));
    await runReconciliationMatch(deps(), envelope());
    expect(failures().map((f) => f.statementEventId)).toEqual(['1', '2', '3', '4', '5']);
  });

  it('an EMPTY file is not a failure', async () => {
    listPoolStatementUploadsMock.mockResolvedValue([up('empty')]);
    getBytesMock.mockResolvedValue(new Uint8Array([1]));
    parseStatementMock.mockReturnValue({ entries: [], rejected: [] });
    await runReconciliationMatch(deps(), envelope());
    expect(failures()).toEqual([]);
  });

  it('failing to RECORD a failure only alarms: the run goes on', async () => {
    listPoolStatementUploadsMock.mockResolvedValue([up('bad'), up('good')]);
    getBytesMock.mockImplementation(async (key: string) => {
      if (key === 'bad') throw new Error('gone');
      return new Uint8Array([1]);
    });
    parseStatementMock.mockReturnValue({ entries: [oneEntry], rejected: [] });
    appendStatementReadFailedMock.mockRejectedValue(new Error('stream busy'));
    const onAlarm = vi.fn();
    expect(await runReconciliationMatch(deps({ onAlarm }), envelope())).toMatchObject({ ran: true, statementsRead: 1 });
    expect(onAlarm).toHaveBeenCalledWith(expect.stringMatching(/statement-read-failed append failed/));
  });

  it('AC5 — a file SET ASIDE is never asked of storage, and never recorded as read', async () => {
    listPoolStatementUploadsMock.mockResolvedValue([up('aside')]);
    listSetAsideMock.mockResolvedValue(new Set(['aside']));
    await runReconciliationMatch(deps(), envelope());
    expect(getBytesMock).not.toHaveBeenCalled();
    expect(readIds()).toEqual([]);
  });

  it('Story 7.16 (AC4) — a WITHDRAWN one is never asked of storage, and never recorded as read, though its rows are saved', async () => {
    listPoolStatementUploadsMock.mockResolvedValue([up('fresh'), up('saved'), up('listed')]);
    listWithdrawnMock.mockResolvedValue(new Map(['fresh', 'saved', 'listed'].map((id) => [id, {}])));
    listSavedMock.mockResolvedValue(new Set(['saved']));
    listTranscribedMock.mockResolvedValue(new Set(['listed']));
    await runReconciliationMatch(deps(), envelope());
    expect(getBytesMock).not.toHaveBeenCalled();
    expect(readIds()).toEqual([]);
  });

  it('F7 — a file whose rows are SAVED is not fetched again; it is finished once its verdicts are written', async () => {
    listPoolStatementUploadsMock.mockResolvedValue([up('saved')]);
    listSavedMock.mockResolvedValue(new Set(['saved']));
    getBytesMock.mockRejectedValue(new Error('the stored file is gone'));
    await runReconciliationMatch(deps(), envelope());
    expect(getBytesMock).not.toHaveBeenCalled();
    expect(failures()).toEqual([]);
    expect(readIds()).toEqual(['saved']);
  });

  it('⭐ 7.17 AC7 — a file waiting for a person is skipped; with an accepted list it is never fetched, and is READ, with no deposits too (⛔ `empty`)', async () => {
    const byHand = (id: string) => ({ ...up(id), parsed: false, parserVersion: null });
    listPoolStatementUploadsMock.mockResolvedValue([byHand('waits'), byHand('listed'), byHand('no-deposits'), byHand('done')]);
    listTranscribedMock.mockResolvedValue(new Set(['listed', 'no-deposits', 'done']));
    listSavedMock.mockResolvedValue(new Set(['listed', 'done'])); // the one without deposits saved no line
    listReadStatementEventIdsMock.mockResolvedValue(new Set(['done']));
    await runReconciliationMatch(deps(), envelope());
    expect(getBytesMock).not.toHaveBeenCalled();
    expect(readIds()).toEqual(['listed', 'no-deposits']);
    expect(appendStatementReadMock.mock.calls.map(([, input]) => (input as { payload: { empty?: true } }).payload.empty)).toEqual([undefined, undefined]);
    expect(failures()).toEqual([]);
  });

  it('AC3 / F7 — two runs: rows saved and a verdict fails; the stored file is lost; the next run finishes it, with no failure', async () => {
    listPoolStatementUploadsMock.mockResolvedValue([up('s')]);
    listAlertAttestationsMock.mockResolvedValue([
      { attestationEventId: 'att-m1', memberId: 'm1', poolId: POOL_ID, alertId: ALERT_ID, tr: 'tr-m1', utr: '100000000001' },
    ]);
    listEntriesForPoolsMock.mockResolvedValue([
      { entryId: 'e1', poolId: POOL_ID, transactionIdUtr: '100000000001', amount: 100_000, transactionDate: '2026-07-10', senderVpa: null, entryType: 'credit' },
    ]);
    getBytesMock.mockResolvedValue(new Uint8Array([1]));
    parseStatementMock.mockReturnValue({ entries: [oneEntry], rejected: [] });
    // What has rows is what was really saved, not a preset answer.
    const saved = new Set<string>();
    persistStatementEntriesMock.mockImplementation(async (_db: unknown, rows: { statementEventId: string }[]) => {
      for (const row of rows) saved.add(row.statementEventId);
      return rows.length;
    });
    listSavedMock.mockImplementation(async () => new Set(saved));
    appendConfirmedMock.mockRejectedValueOnce(new Error('db'));
    await runReconciliationMatch(deps(), envelope());
    expect([readIds(), failures()]).toEqual([[], []]);

    getBytesMock.mockClear();
    getBytesMock.mockRejectedValue(new Error('the stored file is gone'));
    await runReconciliationMatch(deps(), envelope());
    expect(getBytesMock).not.toHaveBeenCalled();
    expect([readIds(), failures()]).toEqual([['s'], []]);
  });

  it('review P1 — set aside while it was being read: nothing is saved for it, and it is not marked read', async () => {
    listPoolStatementUploadsMock.mockResolvedValue([up('late-aside')]);
    getBytesMock.mockResolvedValue(new Uint8Array([1]));
    parseStatementMock.mockReturnValue({ entries: [oneEntry], rejected: [] });
    persistUnlessSetAsideMock.mockResolvedValue(null);
    expect(await runReconciliationMatch(deps(), envelope())).toMatchObject({ entriesPersisted: 0, statementsRead: 0 });
    expect(persistUnlessSetAsideMock.mock.calls[0]![1]).toMatchObject({ alertId: ALERT_ID, poolId: POOL_ID, statementEventId: 'late-aside' });
    expect([readIds(), failures()]).toEqual([[], []]);
  });
});

describe('runReconciliationMatchSweep', () => {
  it('Story 7.12 — takes the live cycles first, then EVERY closed one, a page at a time', async () => {
    const send = vi.fn().mockResolvedValue('job-id');
    const closed = Array.from({ length: 5 }, () => randomUUID());
    const pool = sweepPool([{ cycle_id: CYCLE_ID, pariwar_id: PARIWAR_ID }], closed);
    const n = await runReconciliationMatchSweep(baseDeps({ pool: pool as unknown as ReconciliationMatchDeps['pool'], sweepLimit: 2 }), { send });
    expect(n).toBe(6);
    expect(send.mock.calls.map((c) => c[1].payload.cycleId)).toEqual([CYCLE_ID, ...closed]);
  });

  it('re-enqueues one job per live alert (cross-tenant scan)', async () => {
    const send = vi.fn().mockResolvedValue('job-id');
    const pool = sweepPool([{ cycle_id: CYCLE_ID, pariwar_id: PARIWAR_ID }]);
    const reEnqueued = await runReconciliationMatchSweep(baseDeps({ pool: pool as unknown as ReconciliationMatchDeps['pool'] }), { send });
    expect(reEnqueued).toBe(1);
    expect(send).toHaveBeenCalledWith(QUEUE_NAMES.RECONCILIATION_MATCH, expect.anything(), { singletonKey: CYCLE_ID });
  });

  it('alarms (non-silently) when the batch cap is hit', async () => {
    const send = vi.fn().mockResolvedValue('job-id');
    const rows = Array.from({ length: DEFAULT_MATCHER_SWEEP_LIMIT }, () => ({ cycle_id: randomUUID(), pariwar_id: PARIWAR_ID }));
    const pool = sweepPool(rows);
    const onAlarm = vi.fn();
    await runReconciliationMatchSweep(baseDeps({ pool: pool as unknown as ReconciliationMatchDeps['pool'], onAlarm }), { send });
    expect(onAlarm).toHaveBeenCalledWith(expect.stringMatching(/batch cap/));
  });
});

describe('registerReconciliationMatchWorkers', () => {
  it('creates both queues + schedules the sweep cron', async () => {
    const boss = {
      createQueue: vi.fn().mockResolvedValue(undefined),
      work: vi.fn().mockResolvedValue(undefined),
      schedule: vi.fn().mockResolvedValue(undefined),
      send: vi.fn(),
    };
    await registerReconciliationMatchWorkers(boss as never, baseDeps(), { sweepCron: '0 */4 * * *' });
    expect(boss.createQueue).toHaveBeenCalledWith(QUEUE_NAMES.RECONCILIATION_MATCH);
    expect(boss.createQueue).toHaveBeenCalledWith(QUEUE_NAMES.RECONCILIATION_MATCH_SWEEP);
    expect(boss.schedule).toHaveBeenCalledWith(QUEUE_NAMES.RECONCILIATION_MATCH_SWEEP, '0 */4 * * *', {}, { tz: 'Asia/Kolkata' });
  });
});

// UTR reconciliation matcher — the apps/jobs cron worker (Story 9.4, Task 3; AC1/AC3/AC5/AC6/AC8).
//
// The runtime driver for the pure `matchPool` engine (@twt/domain reconciliation). It closes the forward
// contracts Epic 8 + Story 9.3 left standing: the FIRST live producer of `contribution.confirmed` (green) —
// the sole authority the Story 8.3 contributor list / 8.6 Yogdaan Bahi green arm / contribution/history.ts
// have been reading as `[]` — plus `contribution.reconciliation-mismatch` (red) for a deposit found but
// invalid.
//
// ── The run (per cycle) ────────────────────────────────────────────────────────────────────────────
//   Phase 1 — resolve the cycle's alert; do work ONLY when it is `live` or `closed` (Story 7.12, DL3 — see below;
//             any other state is a cheap no-op). Load the cycle's pools, each pool's statement-uploaded provenance, the
//             alert's attestations, and the already-emitted verdict keys (the monotonic + dedup guards).
//   Phase 2 — for each pool's `parsed` statement upload: FETCH the blob (AR-45-wrapped — Task 5), re-parse it
//             (`readStatementFile`: the upload's own reader, with the same inputs), and idempotently PERSIST the entries
//             (Decision D4). Per-blob failure isolation (§5.3): a storage outage / parse crash on one blob is
//             audit-logged + skipped, never a whole-run crash (deferred to the next tick — the cron heals).
//             Story 7.19: a LOCKED file is opened with the passwords the family gave for this drive. They are decrypted once per run and drive,
//             and only when a file turns out to be locked. A key service that is down, or no free thread, is ⛔ the file's failure: alarm, record
//             nothing, try at the next run.
//             Story 7.14: a failure is also RECORDED, at most once per Indian day (`reconciliation.statement-read-failed`), so that a
//             person can set aside a file that keeps failing. A file set aside is never fetched; nor is one whose rows are already saved.
//             Story 7.17: a file the upload could not prove (`parsed: false`) waits for a person and is skipped, UNTIL a list for it is accepted: then
//             its lines are saved, so it is never fetched, and Phase 5 marks it read. With no deposits in it too: a checked statement is ⛔ `empty`.
//             Story 7.16: a statement a reviewer has WITHDRAWN is never fetched, saved, marked read or matched. The withdrawal may come while this run is
//             under way: the save asks again under the lock, and so does every verdict (Phase 4), about the statement its LINE is in.
//   Phase 3 — load the cycle's persisted entries (cross-pool, for wrong-pool detection) and run `matchPool`
//             per pool. ⛔ A pool already `settled` gets no new verdict; its rows still count for the others' wrong-pool check.
//   Phase 4 — EMIT each verdict, guarded by the three-layer monotonic invariant (AC5): the keyed-store claim
//             (concurrent ticks), the monotonic pre-read (`contribution.confirmed` exists ⇒ no re-emit, no
//             red-after-green), and the append-only events_log (a direct un-confirm fails at the DB).
//             ⭐ Phase 1 is a SNAPSHOT, taken before the files are fetched. What it decided is asked again in the verdict's own
//             transaction, under the payment-decision lock (Story 7.12, code review round 1): is the pool settled, is this member
//             confirmed, does another member's confirmation hold this deposit, is the alert still live, has the line's statement been withdrawn?
//
//   Phase 5 — record `reconciliation.statement-read` for each statement this run FINISHED with (Story 7.12, DL10): rows saved,
//             and every verdict of that pool written or already there. A read statement is never fetched again. A file that yields
//             no rows is recorded `empty`: it holds nothing back, and it IS fetched (and alarmed) again, so a parser fix recovers it.
//
// ── Why it runs on a `closed` cycle too (Story 7.12, DL3) ──────────────────────────────────────────
// A payment made on Day 15 appears in a statement that arrives on Day 16 or later. Until 7.12 the worker stopped at the close, so that
// payment was never matched and the member was recorded as having missed the drive — against the Panel's ruling that a late
// confirmation counts (2026-08-05, 2026-08-07). The DEPOSIT must still be dated on or before the close day (the window below, in Indian
// dates); only the STATEMENT may be late. There is ⛔ no cut-off date: matching ends when the drive is `settled`.
//
// After the close a mismatch is RECORDED but its push is ⛔ sent (DL9): it opens a screen that no longer works, and "check or retry" could
// make a member pay twice. A confirmation still sends its push.
//
// ── What the worker deliberately does NOT emit ─────────────────────────────────────────────────────
//   · a `no_statement_entry` mismatch — the pure matcher classifies it (a UTR with no in-window deposit),
//     but the LIVE matcher never emits it: during the open window a member who attested before their nominee
//     uploaded the statement is legitimately PENDING (yellow), not failed. Emitting red there would flip
//     every fresh attester to a mismatch. Only a deposit FOUND-and-REJECTED (wrong_pool / amount_mismatch)
//     is a live mismatch. After the close, the "still no deposit" cases are DERIVED by the review queue for a trustee
//     to decide (Story 7.12, AC6) — still ⛔ an event from here.
//   · ANY reversal / un-confirm event — the matcher NEVER un-confirms (AC5b). The ONLY un-confirm path is
//     the Story 9.8 trustee-attested `reconciliation.confirmation-reversed`. There is no reversal emitter in
//     this worker's or the domain writer's code path (the structural half of the monotonic invariant).

import { alert as alertDomain, cycleCalendar, idempotency, ids, reconciliation, withPariwarScope } from '@twt/domain';
import { READER_VERSION, readStatementFile, type StatementFileReading } from '@twt/bank-parsers';
import { CYCLE_WINDOW_DAYS, type BankStatementStorage } from '@twt/contracts';
import { getLogger } from '@twt/logger';
import { QUEUE_NAMES, type Job, type JobEnvelope, type QueueClient } from '@twt/queue';
import type pg from 'pg';

import { pageClosedCycles } from '../scheduler/closed-cycles.js';
import type { JobsEncryptionDeps } from '../deps.js';
import { errorClass } from '../sms-delivery-correlator.js';
import { ResilientCall, StorageUnavailableError } from './resilience.js';

/** Default recovery-sweep cadence (IST) — the contracted "cron 6×/day" (every 4h). Overridable via env. */
export const DEFAULT_MATCHER_CRON = '0 */4 * * *';
export const MATCHER_SWEEP_TZ = 'Asia/Kolkata';

/** Max LIVE cycles one recovery-sweep run re-enqueues (a full batch is logged — no silent cap), and the PAGE size over closed ones. */
export const DEFAULT_MATCHER_SWEEP_LIMIT = 500;

/** Keyed-store claim TTL for one verdict emit (seconds). Sized with HEADROOM over a single append + its
 *  version retries so a claim never expires mid-emit ([[project_live_db_test_gotchas]] TTL gotcha). */
export const DEFAULT_MATCH_CLAIM_TTL_SECONDS = 300;

/**
 * The mismatch reasons the LIVE matcher EMITS as `contribution.reconciliation-mismatch` — a deposit was
 * FOUND and REJECTED. `no_statement_entry` is deliberately absent (see the header): during the open window
 * a not-yet-reconciled attestation is pending (yellow), never a premature red. `sender_vpa_mismatch` is a
 * forward seam the matcher never produces in v1 (the D3 arm is off) — included so the set is the honest
 * "found-and-rejected" superset the day that arm lights.
 *
 * Exported (Story 5.11b review, C2-P5): the alert SMS send record's OCCASIONS include one `mismatch:<reason>` per entry here
 * (`ALERT_SMS_SEND_OCCASIONS`, 0184's CHECK) — a test pins the two lists together.
 */
export const EMITTABLE_MISMATCH_REASONS: ReadonlySet<reconciliation.MatchMismatchReason> = new Set([
  'wrong_pool',
  'amount_mismatch',
  'sender_vpa_mismatch',
  'entry_already_claimed',
]);

export interface ReconciliationMatchDeps {
  /** BYPASSRLS service pool — the withPariwarScope pool + the keyed-store pool + the cross-tenant sweep scan. */
  readonly pool: pg.Pool;
  /** The bank-statement blob store the matcher re-reads to re-parse (the ONE external call, AR-45-wrapped). */
  readonly bankStatementStorage: BankStatementStorage;
  /** Opens the passwords of a drive's locked files (Story 7.19). ⛔ Optional: without it a locked file could never be matched. */
  readonly encryption: Pick<JobsEncryptionDeps, 'kms' | 'kekRef'>;
  /** Recovery-sweep batch bound. Defaults to {@link DEFAULT_MATCHER_SWEEP_LIMIT}. */
  readonly sweepLimit?: number;
  /** Per-verdict keyed-store claim TTL. Defaults to {@link DEFAULT_MATCH_CLAIM_TTL_SECONDS}. */
  readonly claimTtlSeconds?: number;
  /** Injectable clock for confirmedAt/detectedAt (tests pass a fixed clock). Defaults to the wall clock. */
  readonly now?: () => Date;
  /** Injectable AR-45 wrapper for the blob fetch (tests inject a tuned/observable one). Default constructed. */
  readonly storageCall?: ResilientCall;
  /**
   * Story 9.4 Decision D6 — the confirmed-push seam (best-effort). Fired POST-COMMIT of a
   * `contribution.confirmed` append; a failed enqueue NEVER fails the confirmation (the sweep/next-tick
   * heals a dropped job — the cycle-open enqueue-is-best-effort precedent). Omitted ⇒ no push (tests omit).
   */
  readonly enqueueConfirmedNotify?: (input: {
    readonly pariwarId: string;
    readonly alertId: string;
    readonly poolId: string;
    readonly memberId: string;
    readonly amountPaise: number;
    readonly periodLabel: string;
    readonly requestId: string;
    readonly traceId: string;
  }) => Promise<void>;
  /**
   * Story 9.7 (FR-30/FR-32) — the MISMATCH-push seam (best-effort), the symmetric twin of
   * `enqueueConfirmedNotify`. Fired POST-COMMIT of a `contribution.reconciliation-mismatch` append; a failed
   * enqueue NEVER fails the committed mismatch verdict (the sweep/next-tick heals a dropped job — the 8.8
   * confirmed-seam D6 posture). Omitted ⇒ no push (tests omit). `reason` is the machine reason-code. As of
   * Story 9.11 the committed mismatch payload DOES carry `depositedAmountPaise`/`expectedAmountPaise` for an
   * `amount_mismatch` (the over/under fact) — this notify seam MAY thread the excess for an over-payment push
   * later (optional, not wired in 9.11); for every other reason no amount comparison was made, so none rides.
   */
  readonly enqueueMismatchNotify?: (input: {
    readonly pariwarId: string;
    readonly alertId: string;
    readonly poolId: string;
    readonly memberId: string;
    readonly reason: string;
    readonly requestId: string;
    readonly traceId: string;
  }) => Promise<void>;
  /** Failure alarm sink — a console stub by default. */
  readonly onAlarm?: (message: string) => void;
}

/** RECONCILIATION_MATCH payload (wrapped in a JobEnvelope; pariwarId rides the envelope). NON-PII. */
export interface ReconciliationMatchPayload {
  /** The cycle boundary == cycle_freeze_commits.commit_id == the alert's cycle_id. */
  readonly cycleId: string;
}

/** Result of one RECONCILIATION_MATCH run (stored in the pg-boss job `output`). NON-PII — counts only. */
export interface ReconciliationMatchResult {
  readonly cycleId: string;
  /** `false` on the no-op path: the cycle's alert is neither `live` nor `closed` (AC1 cron scope; Story 7.12, DL3). */
  readonly ran: boolean;
  readonly entriesPersisted: number;
  readonly confirmed: number;
  readonly mismatched: number;
  /** Skipped verdicts (already confirmed / already mismatched / claimed by a concurrent tick). */
  readonly noop: number;
  /** Story 7.12 — statements this run finished with (`reconciliation.statement-read` written). */
  readonly statementsRead: number;
}

/** The envelope context a RECONCILIATION_MATCH enqueue carries (from the upload post-commit or the sweep). */
export interface ReconciliationMatchEnqueueInput {
  readonly cycleId: string;
  readonly pariwarId: string;
  readonly requestId: string;
  readonly actorId: string | null;
  readonly traceId: string;
}

/**
 * Enqueue a RECONCILIATION_MATCH job (send-only, at-least-once). singletonKey = cycle_id so a duplicate
 * enqueue collapses; every verdict is idempotent regardless. The ONE place the queue/envelope is built —
 * both the post-commit upload seam (D7 latency optimizer) and the recovery sweep call it.
 */
export async function enqueueReconciliationMatch(
  boss: Pick<QueueClient, 'send'>,
  input: ReconciliationMatchEnqueueInput,
): Promise<void> {
  await boss.send(
    QUEUE_NAMES.RECONCILIATION_MATCH,
    {
      requestId: input.requestId,
      pariwarId: input.pariwarId,
      actorId: input.actorId,
      traceId: input.traceId,
      payload: { cycleId: input.cycleId },
    } satisfies JobEnvelope<ReconciliationMatchPayload>,
    { singletonKey: input.cycleId },
  );
}

/** Build the (member, alert, entry) idempotency key — the AC1 keyed-store spine. */
function matchClaimKey(pariwarId: string, alertId: string, memberId: string, entryId: string): string {
  return `reconciliation.match:${pariwarId}:${alertId}:${memberId}:${entryId}`;
}

/**
 * The RECONCILIATION_MATCH worker body. Drive it in isolation with a fake pool + storage. Loads the cycle's
 * alert context, re-parses + persists statements, matches per pool, and emits the verdicts idempotently
 * + monotonically. Throws only on a missing pariwarId (a real defect — pg-boss retries/DLQs); a per-blob /
 * per-verdict failure is isolated (audit-logged + skipped), never a whole-run crash (AC8).
 */
export async function runReconciliationMatch(
  deps: ReconciliationMatchDeps,
  envelope: JobEnvelope<ReconciliationMatchPayload>,
): Promise<ReconciliationMatchResult> {
  const alarm = deps.onAlarm ?? ((m: string): void => getLogger().warn(m));
  const { pariwarId: pariwarIdStr } = envelope;
  const { cycleId } = envelope.payload;
  if (!pariwarIdStr) {
    alarm(`[jobs] reconciliation-match: missing pariwarId for cycle ${cycleId}`);
    throw new Error(`[jobs] reconciliation-match: missing pariwarId for cycle ${cycleId}`);
  }
  const pariwarId = ids.pariwarId(pariwarIdStr);
  const cycleFreezeId = ids.cycleFreezeCommitId(cycleId);
  const claimTtl = deps.claimTtlSeconds ?? DEFAULT_MATCH_CLAIM_TTL_SECONDS;
  const storageCall = deps.storageCall ?? new ResilientCall('bank-statement-storage');
  const store = idempotency.createKeyedStore(deps.pool, deps.now ? { clock: deps.now } : {});
  const nowIso = (): string => (deps.now?.() ?? new Date()).toISOString();
  const matcherRun = envelope.traceId || `matcher:${cycleId}`;

  // ── Phase 1 — resolve the alert context (a cheap no-op unless the alert is live or closed) ───────────
  const ctx = await withPariwarScope(deps.pool, pariwarIdStr, async (db) => {
    const alert = await reconciliation.getCycleAlert(db, { pariwarId, cycleId: cycleFreezeId });
    if (alert === null || (alert.currentState !== 'live' && alert.currentState !== 'closed')) return null;
    const pools = await reconciliation.listCyclePools(db, { pariwarId, cycleId: cycleFreezeId });
    const uploadsByPool = new Map<string, reconciliation.StatementUpload[]>();
    for (const p of pools) {
      uploadsByPool.set(p.poolId, await reconciliation.listPoolStatementUploads(db, { pariwarId, poolId: p.poolId }));
    }
    const readStatementIds = await reconciliation.listReadStatementEventIds(db, { pariwarId, poolIds: pools.map((p) => p.poolId) });
    const setAsideIds = await reconciliation.listSetAsideStatementEventIds(db, { pariwarId, poolIds: pools.map((p) => p.poolId) });
    const withdrawnIds = await reconciliation.listWithdrawnStatements(db, { pariwarId, poolIds: pools.map((p) => p.poolId) });
    const transcribedIds = await reconciliation.listTranscribedStatementEventIds(db, { pariwarId, poolIds: pools.map((p) => p.poolId) });
    const savedStatementIds = await reconciliation.listStatementsWithSavedRows(db, { pariwarId, poolIds: pools.map((p) => p.poolId) });
    const attestations = await reconciliation.listAlertAttestations(db, { pariwarId, alertId: alert.alertId });
    const existing = await reconciliation.listExistingVerdictKeys(db, { pariwarId, alertId: alert.alertId });
    const claimedEntryIds = await reconciliation.listConfirmedEntryIds(db, { pariwarId, alertId: alert.alertId });
    const confirmedUtrs = await reconciliation.listLiveConfirmedUtrs(db, { pariwarId, alertId: alert.alertId });
    // The 15 days bound the window before the close is recorded: a late or failed close must ⛔ let a Day-16 deposit in.
    const window = await reconciliation.resolveAlertLiveWindow(db, { pariwarId, alertId: alert.alertId, windowDays: CYCLE_WINDOW_DAYS });
    return {
      alertId: alert.alertId,
      alertLive: alert.currentState === 'live',
      pools,
      uploadsByPool,
      readStatementIds,
      setAsideIds,
      withdrawnIds,
      transcribedIds,
      savedStatementIds,
      attestations,
      existing,
      claimedEntryIds,
      confirmedUtrs,
      window,
    };
  });

  if (ctx === null) {
    return { cycleId, ran: false, entriesPersisted: 0, confirmed: 0, mismatched: 0, noop: 0, statementsRead: 0 };
  }

  // ── Phase 2 — re-parse + persist each pool's parsed statement uploads (AR-45 blob fetch, §5.3 isolation) ─
  let entriesPersisted = 0;
  /** Statements whose rows are saved, by pool — the Phase 5 candidates. */
  const savedByPool = new Map<string, string[]>();
  /** Statements that read as NO rows, by pool: dealt with, and no verdict depends on them. */
  const emptyByPool = new Map<string, string[]>();
  /** Story 7.14 (AC3) — record that a file could not be read. Failing to record it only alarms: the run goes on. */
  const recordFailure = async (poolId: ids.PoolId, statementEventId: string, stage: reconciliation.StatementReadFailureStage): Promise<void> => {
    try {
      await withPariwarScope(deps.pool, pariwarIdStr, (_db, client) =>
        reconciliation.appendStatementReadFailed(client, { pariwarId, poolId, payload: { poolId, statementEventId, stage, failedAt: nowIso() } }),
      );
    } catch (err) {
      alarm(`[jobs] reconciliation-match: statement-read-failed append failed for ${statementEventId} (pool ${poolId}) — ${String(err)}`);
    }
  };
  for (const p of ctx.pools) {
    let kept: Promise<readonly reconciliation.StatementPassword[]> | undefined; // this drive's, asked for once
    let unreached = false; // the key service did not give one of them
    const passwordsOfDrive = (): Promise<readonly reconciliation.StatementPassword[]> =>
      (kept ??= withPariwarScope(deps.pool, pariwarIdStr, (db) =>
        reconciliation.readStatementPasswords(db, deps.encryption, { pariwarId, poolId: p.poolId, onUnreached: () => (unreached = true) }),
      ));
    for (const up of ctx.uploadsByPool.get(p.poolId) ?? []) {
      const isTranscribed = ctx.transcribedIds.has(up.statementEventId); // a list for it was accepted (Story 7.17)
      if (!up.parsed && !isTranscribed) continue; // it waits for a person, and has nothing to match.
      if (ctx.readStatementIds.has(up.statementEventId)) continue; // finished with already — its saved rows are matched below.
      if (ctx.setAsideIds.has(up.statementEventId)) continue; // a person decided: never fetched again (Story 7.14).
      if (ctx.withdrawnIds.has(up.statementEventId)) continue; // … or took it back (Story 7.16).
      if (isTranscribed || ctx.savedStatementIds.has(up.statementEventId)) {
        // Its rows are saved (a save is all or nothing) and only a verdict was missing: ⛔ fetch it again. If the stored file were lost
        // meanwhile, a good statement could never be finished with (Story 7.14, F7).
        savedByPool.set(p.poolId, [...(savedByPool.get(p.poolId) ?? []), up.statementEventId]);
        continue;
      }
      let bytes: Uint8Array;
      try {
        bytes = await storageCall.run(() => deps.bankStatementStorage.getBytes(up.objectKey));
      } catch (err) {
        // A storage outage / breaker-open defers THIS blob to the next tick (the cron heals) — never a crash.
        alarm(
          `[jobs] reconciliation-match: blob fetch failed for pool ${p.poolId} (${up.statementEventId}) — ` +
            `${err instanceof StorageUnavailableError ? `${err.dependency}:${err.kind}` : String(err)} ` +
            `(deferred to the next tick)`,
        );
        // Skipped by the open breaker: nobody tried this file, so it has ⛔ failed.
        if (!(err instanceof StorageUnavailableError && err.kind === 'circuit_open')) await recordFailure(p.poolId, up.statementEventId, 'fetch');
        continue;
      }
      let reading: StatementFileReading;
      try {
        reading = await readStatementFile({
          bytes,
          context: { bankName: up.bankCode, addedOn: cycleCalendar.istDateOf(up.uploadedAt), window: ctx.window },
          passwords: async () => (await passwordsOfDrive()).map((k) => k.password),
        });
        const opened = 'password' in reading ? reading.password : null;
        const used = opened === null ? undefined : (await passwordsOfDrive()).find((k) => k.password === opened);
        if (used) {
          await withPariwarScope(deps.pool, pariwarIdStr, (db) =>
            reconciliation.markStatementPasswordUsed(db, { pariwarId, passwordId: used.passwordId, at: deps.now?.() ?? new Date() }),
          );
        }
      } catch (err) {
        // The key service or the database did not answer, or no thread came free: nobody tried this file, so it has ⛔ failed. ⛔ The error's text.
        // (A fault in reading the file itself is not thrown: the reader answers `not_proved`.)
        alarm(`[jobs] reconciliation-match: statement ${up.statementEventId} (pool ${p.poolId}) could not be tried — ${errorClass(err)} (the next run tries again)`);
        continue;
      }
      if (reading.outcome === 'not_opened') {
        // The limits ended the try before a password opened it (a loaded machine): nothing is known about the file, so it has ⛔ failed. Two such
        // days would let staff set aside a good locked file, which cannot be undone.
        alarm(`[jobs] reconciliation-match: statement ${up.statementEventId} (pool ${p.poolId}) could not be opened in time (the next run tries again)`);
        continue;
      }
      if (reading.outcome === 'locked' && unreached) {
        // Its password may be the one the key service did not give: nobody has tried it, so it has ⛔ failed.
        alarm(`[jobs] reconciliation-match: statement ${up.statementEventId} (pool ${p.poolId}) could not be tried — a password was not to be had (the next run tries again)`);
        continue;
      }
      if (reading.outcome !== 'read') {
        // The upload read it, and this reading does not (§5.3: that file is skipped, never a whole-run crash).
        // ⭐ Also the way out for a file accepted BEFORE Story 7.19: the old readers proved nothing, and a file counts only when it proves itself
        // (`2026-12-26-666`). It is recorded like any other failure, so staff see it and can set it aside, and the family can send it again.
        alarm(
          `[jobs] reconciliation-match: re-parse failed for pool ${p.poolId} (${up.statementEventId}) — ` +
            `${reading.outcome}${'reason' in reading ? `:${reading.reason}` : ''}` +
            ('fault' in reading && reading.fault !== undefined ? ` (a fault of ours: ${reading.fault})` : '') +
            (up.parserVersion === READER_VERSION ? '' : ` (accepted by an older reader: ${up.parserVersion ?? 'unknown'})`),
        );
        await recordFailure(p.poolId, up.statementEventId, 'parse');
        continue;
      }
      const rows = reconciliation.mapParsedEntriesToRows(
        { pariwarId, poolId: p.poolId, statementEventId: up.statementEventId, claimCaseId: p.claimCaseId },
        reading.entries,
      );
      try {
        // Set aside or withdrawn since Phase 1, while this file was being fetched and read? Then nothing of it is saved (asked under the lock).
        const saved = await withPariwarScope(deps.pool, pariwarIdStr, (_db, client) =>
          reconciliation.persistStatementEntriesUnlessSetAside(client, {
            pariwarId, alertId: ctx.alertId, poolId: p.poolId, statementEventId: up.statementEventId, rows,
          }),
        );
        if (saved === null) continue;
        entriesPersisted += saved;
        if (rows.length > 0) {
          savedByPool.set(p.poolId, [...(savedByPool.get(p.poolId) ?? []), up.statementEventId]);
        } else {
          // The upload said the file had rows; this parse found none. It never counts as the late statement (DL4 (c)), and it
          // holds nothing back either: it is recorded as read, `empty`.
          emptyByPool.set(p.poolId, [...(emptyByPool.get(p.poolId) ?? []), up.statementEventId]);
          alarm(`[jobs] reconciliation-match: statement ${up.statementEventId} (pool ${p.poolId}) parsed to no rows — recorded as empty`);
        }
      } catch (err) {
        alarm(`[jobs] reconciliation-match: entry persist failed for pool ${p.poolId} — ${String(err)}`);
        await recordFailure(p.poolId, up.statementEventId, 'save');
      }
    }
  }

  // ── Phase 3 — load the cycle's persisted entries (cross-pool for wrong-pool) + match per pool ────────
  const entries = await withPariwarScope(deps.pool, pariwarIdStr, (db) =>
    reconciliation.listEntriesForPools(db, { pariwarId, poolIds: ctx.pools.map((p) => p.poolId) }),
  );
  // ── Phase 4 — emit the verdicts (monotonic + idempotent) ────────────────────────────────────────────
  let confirmed = 0;
  let mismatched = 0;
  let noop = 0;

  const attByPool = new Map<string, reconciliation.MatcherAttestation[]>();
  for (const a of ctx.attestations) {
    // ⛔ A member already confirmed takes no deposit again — not even one since walked back (never re-confirmed by the matcher). A
    // trustee may have confirmed them on another line than the number they typed, and they would claim someone else's.
    if (ctx.existing.confirmed.has(reconciliation.verdictKey(a.poolId, a.memberId))) {
      noop += 1;
      continue;
    }
    const list = attByPool.get(a.poolId) ?? [];
    list.push(a);
    attByPool.set(a.poolId, list);
  }

  // Entry-exclusivity spine (patch: same entry can never back two members' confirmations): seeded from prior
  // ticks (ctx.claimedEntryIds) and grown as EACH pool's matchPool call claims entries — pools share the one
  // cross-pool `entries` array, so a later pool in this same run must see an earlier pool's claim.
  const claimedEntryIds = new Set(ctx.claimedEntryIds);
  // Story 7.12 (DL11) — and the same spine by UTR, which survives an overlapping statement giving the deposit a new entry id.
  const confirmedUtrs = new Map(ctx.confirmedUtrs);
  /** Pools with a verdict this run could not write (or could not know): their statements are ⛔ marked as read. */
  const unfinishedPools = new Set<string>();
  /** Story 7.16 — the numbers of the confirmations left to the next run: held, but ⛔ said to be taken. */
  const leftUtrs = new Set<string>();
  /**
   * Story 7.16 (AC7) — the line's statement was withdrawn after this run loaded its lines. ⛔ A fault, so no alarm. ⛔ `recordResult`, which would hold the claim:
   * it is RELEASED, and the drive's statements are not marked read, so that the next run decides about this member afresh, without that line.
   */
  const leaveToNextRun = async (key: string, poolId: string): Promise<void> => {
    await store.release(key).catch(() => undefined);
    unfinishedPools.add(poolId);
    noop += 1;
  };

  for (const p of ctx.pools) {
    if (p.currentState === 'settled') continue; // finished (DL12) — no new verdict.
    const result = reconciliation.matchPool({
      poolId: p.poolId,
      attestations: attByPool.get(p.poolId) ?? [],
      entries,
      fixedAmount: p.fixedAmount,
      window: ctx.window,
      claimedEntryIds,
      confirmedUtrs,
    });
    for (const c of result.confirmations) {
      claimedEntryIds.add(c.entryId);
      confirmedUtrs.set(c.utr, c.memberId);
    }

    // Confirmations (green).
    for (const c of result.confirmations) {
      const vkey = reconciliation.verdictKey(c.poolId, c.memberId);
      if (ctx.existing.confirmed.has(vkey)) {
        noop += 1; // monotonic no-op — already confirmed (AC5a).
        continue;
      }
      const key = matchClaimKey(pariwarIdStr, ctx.alertId, c.memberId, c.entryId);
      let claim: Awaited<ReturnType<typeof store.claim>>;
      try {
        claim = await store.claim(key, claimTtl);
      } catch (err) {
        // A transient keyed-store failure is isolated to THIS verdict (§5.3 posture) — never a whole-run
        // crash; the next tick retries (the claim was never acquired, so nothing to release).
        alarm(`[jobs] reconciliation-match: claim failed for member ${c.memberId} pool ${c.poolId} — ${String(err)}`);
        unfinishedPools.add(p.poolId);
        continue;
      }
      if (claim !== 'acquired') {
        noop += 1; // a concurrent tick owns this verdict.
        unfinishedPools.add(p.poolId); // …and whether it gets written is ⛔ known here.
        continue;
      }
      try {
        // Asked again in the append's OWN transaction, under the lock: the drive may have settled, or another run confirmed this
        // member, since Phase 1. The deposit's owner is asked by the writer itself.
        const verdict = await withPariwarScope(deps.pool, pariwarIdStr, async (_db, client) => {
          const allowed = await reconciliation.claimMatcherVerdict(client, {
            pariwarId, alertId: ctx.alertId, poolId: p.poolId, memberId: c.memberId, lineId: c.entryId,
          });
          if (allowed !== 'write') return allowed;
          await reconciliation.appendConfirmedContribution(client, {
            pariwarId,
            alertId: ctx.alertId,
            payload: {
              poolId: c.poolId,
              memberId: c.memberId,
              alertId: c.alertId,
              utr: c.utr,
              confirmedAt: nowIso(),
              matchProvenance: {
                bankStatementEntryId: c.entryId,
                idempotencyKey: key,
                matcherRun,
                senderVpaCheck: c.senderVpaCheck,
              },
            },
          });
          return allowed;
        });
        if (verdict === 'statement_withdrawn') {
          // The number stays held for this run, so that nobody else is CONFIRMED on it from lines loaded before the withdrawal; and nobody is
          // told that it is taken, for no confirmation of it was written. The next run decides.
          leftUtrs.add(c.utr);
          await leaveToNextRun(key, p.poolId);
          continue;
        }
        if (verdict !== 'write') {
          await store.recordResult(key, { skipped: verdict }).catch(() => undefined);
          noop += 1;
          continue;
        }
        await store.recordResult(key, { confirmed: true }).catch(() => undefined);
        (ctx.existing.confirmed as Set<string>).add(vkey);
        confirmed += 1;

        // Decision D6 — best-effort confirmed-push seam (POST-COMMIT). A failed enqueue never fails the
        // committed confirmation (the sweep/next-tick heals a dropped job).
        if (deps.enqueueConfirmedNotify) {
          try {
            await deps.enqueueConfirmedNotify({
              pariwarId: pariwarIdStr,
              alertId: ctx.alertId,
              poolId: c.poolId,
              memberId: c.memberId,
              amountPaise: p.fixedAmount * 100,
              periodLabel: p.poolCanonicalIdentifier,
              requestId: envelope.requestId,
              traceId: matcherRun,
            });
          } catch (err) {
            alarm(`[jobs] reconciliation-match: confirmed-notify enqueue failed for member ${c.memberId} — ${String(err)} (best-effort; will heal)`);
          }
        }
      } catch (err) {
        // The append/commit failed — release the claim so a retry can re-emit; never a whole-run crash.
        await store.release(key).catch(() => undefined);
        unfinishedPools.add(p.poolId);
        if (err instanceof reconciliation.PaymentAlreadyConfirmedError) {
          // Another run (or a trustee) confirmed someone else with this deposit first (DL11). ⛔ A fault: the next run sees that
          // confirmation and records this member as `entry_already_claimed`. The later pools of THIS run see the real owner.
          confirmedUtrs.set(c.utr, err.ownerMemberId);
          noop += 1;
          continue;
        }
        alarm(`[jobs] reconciliation-match: confirm append failed for member ${c.memberId} pool ${c.poolId} — ${String(err)}`);
      }
    }

    // Mismatches (red) — only the found-and-rejected reasons; never a premature no_statement_entry.
    for (const m of result.mismatches) {
      if (!EMITTABLE_MISMATCH_REASONS.has(m.reason)) continue;
      const confirmedVkey = reconciliation.verdictKey(m.poolId, m.memberId);
      if (ctx.existing.confirmed.has(confirmedVkey)) {
        noop += 1; // never a red-after-green (monotonic).
        continue;
      }
      // Dedup keys on (pool, member, REASON) — a member already flagged for THIS reason is not re-flagged
      // every tick, but a NEW reason on a later tick (e.g. wrong_pool → amount_mismatch against a fresh
      // entry) re-emits instead of being silently absorbed by the stale prior reason.
      const mismatchVkey = reconciliation.verdictKey(m.poolId, m.memberId, m.reason);
      if (ctx.existing.mismatched.has(mismatchVkey)) {
        noop += 1; // already flagged for this exact reason — dedup (do not re-emit every tick).
        continue;
      }
      const entryId = m.entryId;
      if (entryId === null) continue; // an emittable mismatch always carries the offending entry.
      if (m.reason === 'entry_already_claimed' && leftUtrs.has(m.utr)) {
        noop += 1;
        unfinishedPools.add(p.poolId);
        continue;
      }
      const key = matchClaimKey(pariwarIdStr, ctx.alertId, m.memberId, `mismatch:${m.reason}:${entryId}`);
      let mismatchClaim: Awaited<ReturnType<typeof store.claim>>;
      try {
        mismatchClaim = await store.claim(key, claimTtl);
      } catch (err) {
        alarm(`[jobs] reconciliation-match: claim failed for member ${m.memberId} pool ${m.poolId} — ${String(err)}`);
        unfinishedPools.add(p.poolId);
        continue;
      }
      if (mismatchClaim !== 'acquired') {
        noop += 1;
        unfinishedPools.add(p.poolId);
        continue;
      }
      try {
        // The same questions, in the same way: ⛔ a red on a settled drive, ⛔ a red after a green another run has just written.
        const verdict = await withPariwarScope(deps.pool, pariwarIdStr, async (db, client) => {
          const allowed = await reconciliation.claimMatcherVerdict(client, {
            pariwarId, alertId: ctx.alertId, poolId: p.poolId, memberId: m.memberId, lineId: entryId,
          });
          if (allowed !== 'write') return allowed;
          await reconciliation.appendReconciliationMismatch(client, {
            pariwarId,
            alertId: ctx.alertId,
            payload: {
              poolId: m.poolId,
              memberId: m.memberId,
              alertId: m.alertId,
              utr: m.utr,
              reason: m.reason,
              bankStatementEntryId: entryId,
              detectedAt: nowIso(),
              matcherRun,
              // Story 9.11 (AC1) — the durable over/under fact. Carry the two amounts ONLY for an
              // `amount_mismatch` (where the pure matcher populated them); NEVER fabricated for a
              // wrong_pool / entry_already_claimed reject (which made no amount comparison). The
              // over/under direction is DERIVED downstream by classifyAmountMismatchDirection.
              ...(m.reason === 'amount_mismatch' &&
              m.depositedAmountPaise !== undefined &&
              m.expectedAmountPaise !== undefined
                ? {
                    depositedAmountPaise: m.depositedAmountPaise,
                    expectedAmountPaise: m.expectedAmountPaise,
                  }
                : {}),
            },
          });
          return (await alertDomain.isAlertLive(db, { pariwarId, alertId: ctx.alertId })) ? 'written_live' : 'written';
        });
        if (verdict === 'statement_withdrawn') {
          await leaveToNextRun(key, p.poolId);
          continue;
        }
        if (verdict === 'pool_settled' || verdict === 'already_confirmed') {
          await store.recordResult(key, { skipped: verdict }).catch(() => undefined);
          noop += 1;
          continue;
        }
        await store.recordResult(key, { mismatch: m.reason }).catch(() => undefined);
        (ctx.existing.mismatched as Set<string>).add(mismatchVkey);
        mismatched += 1;

        // Story 9.7 (FR-30/FR-32) — best-effort MISMATCH-push seam (POST-COMMIT). Symmetric to the
        // confirmed seam above: a failed enqueue NEVER fails the committed mismatch verdict (the 4h
        // recovery sweep re-runs the mismatch path and heals a dropped job). The push deep-links to
        // contributions/:pool_id (→ the red card → the <SelfVerifySurface> recovery entry).
        // Story 7.12 (DL9) — ONLY while the alert is `live`: after the close that screen no longer works, and "retry" could make a
        // member pay twice. The verdict itself is recorded either way. Asked when the verdict was written, ⛔ when the run began; the
        // notify job asks once more before it sends.
        if (deps.enqueueMismatchNotify && verdict === 'written_live') {
          try {
            await deps.enqueueMismatchNotify({
              pariwarId: pariwarIdStr,
              alertId: ctx.alertId,
              poolId: m.poolId,
              memberId: m.memberId,
              reason: m.reason,
              requestId: envelope.requestId,
              traceId: matcherRun,
            });
          } catch (err) {
            alarm(`[jobs] reconciliation-match: mismatch-notify enqueue failed for member ${m.memberId} — ${String(err)} (best-effort; will heal)`);
          }
        }
      } catch (err) {
        await store.release(key).catch(() => undefined);
        unfinishedPools.add(p.poolId);
        alarm(`[jobs] reconciliation-match: mismatch append failed for member ${m.memberId} pool ${m.poolId} — ${String(err)}`);
      }
    }
  }

  // ── Phase 5 — record the statements this run finished with (Story 7.12, DL10) ───────────────────────
  // LAST, so the event is never ahead of the work it vouches for. Failing here writes nothing; the next run reads the file again.
  let statementsRead = 0;
  for (const p of ctx.pools) {
    const done = [
      ...(unfinishedPools.has(p.poolId) ? [] : (savedByPool.get(p.poolId) ?? []).map((id) => ({ id, empty: false }))),
      ...(emptyByPool.get(p.poolId) ?? []).map((id) => ({ id, empty: true })),
    ];
    for (const { id: statementEventId, empty } of done) {
      try {
        const appended = await withPariwarScope(deps.pool, pariwarIdStr, (_db, client) =>
          reconciliation.appendStatementRead(client, {
            pariwarId,
            poolId: p.poolId,
            payload: { poolId: p.poolId, statementEventId, readAt: nowIso(), ...(empty ? { empty: true as const } : {}) },
          }),
        );
        if (appended) statementsRead += 1;
      } catch (err) {
        alarm(`[jobs] reconciliation-match: statement-read append failed for ${statementEventId} (pool ${p.poolId}) — ${String(err)}`);
      }
    }
  }

  getLogger().info(
    { component: 'jobs', cycleId, ran: true, alertLive: ctx.alertLive, entriesPersisted, confirmed, mismatched, noop, statementsRead },
    'reconciliation-match',
  );
  return { cycleId, ran: true, entriesPersisted, confirmed, mismatched, noop, statementsRead };
}

interface LiveAlertRow {
  readonly cycle_id: string;
  readonly pariwar_id: string;
}

/**
 * The RECOVERY sweep body (Decision D7 — the contracted "cron 6×/day"). Scans (cross-tenant, on the BYPASSRLS
 * service pool) for `live` alerts and re-enqueues RECONCILIATION_MATCH per cycle; that scan is bounded per run and a full
 * batch is logged so the cap is never silent. THEN it walks EVERY `closed` alert, page by page (Story 7.12, DL3), so a drive that
 * is never fully checked cannot hide a newer one. Returns the number of cycles re-enqueued.
 */
export async function runReconciliationMatchSweep(
  deps: ReconciliationMatchDeps,
  boss: Pick<QueueClient, 'send'>,
): Promise<number> {
  const alarm = deps.onAlarm ?? ((m: string): void => getLogger().warn(m));
  const limit = Math.max(1, deps.sweepLimit ?? DEFAULT_MATCHER_SWEEP_LIMIT);

  const { rows } = await deps.pool.query<LiveAlertRow>(
    `SELECT cycle_id, pariwar_id
       FROM alerts
      WHERE current_state = 'live'
      ORDER BY created_at ASC
      LIMIT $1`,
    [limit],
  );

  let reEnqueued = 0;
  const reEnqueue = async (row: LiveAlertRow): Promise<void> => {
    try {
      await enqueueReconciliationMatch(boss, {
        cycleId: row.cycle_id,
        pariwarId: row.pariwar_id,
        requestId: `reconciliation.match.sweep:${row.cycle_id}`,
        actorId: null,
        traceId: `reconciliation.match.sweep:${row.cycle_id}`,
      });
      reEnqueued += 1;
    } catch (err) {
      alarm(`[jobs] reconciliation-match-sweep: failed to re-enqueue cycle ${row.cycle_id} — ${String(err)}`);
    }
  };
  for (const row of rows) await reEnqueue(row);

  let closedScanned = 0;
  for await (const page of pageClosedCycles(deps.pool, limit)) {
    closedScanned += page.length;
    for (const row of page) await reEnqueue(row);
  }

  if (rows.length >= limit) {
    alarm(
      `[jobs] reconciliation-match-sweep: hit the ${String(limit)}-cycle batch cap — more live cycles remain; ` +
        `the next tick will pick them up (raise sweepLimit if this recurs)`,
    );
  }
  getLogger().info({ component: 'jobs', reEnqueued, scanned: rows.length, closedScanned, limit }, 'reconciliation-match-sweep');
  return reEnqueued;
}

/**
 * Register the RECONCILIATION_MATCH worker + the recovery-sweep queue/worker/cron (the
 * registerCycleOpenAlertWorkers precedent). The post-commit enqueue seam (D7 latency optimizer) is wired
 * separately in apps/api; the sweep is the contracted 6×/day mechanism.
 */
export async function registerReconciliationMatchWorkers(
  boss: QueueClient,
  deps: ReconciliationMatchDeps,
  opts: { sweepCron?: string; sweepTz?: string } = {},
): Promise<void> {
  await boss.createQueue(QUEUE_NAMES.RECONCILIATION_MATCH);
  await boss.work(QUEUE_NAMES.RECONCILIATION_MATCH, async (jobs: Job[]) => {
    const results: ReconciliationMatchResult[] = [];
    for (const job of jobs) {
      results.push(await runReconciliationMatch(deps, job.data as JobEnvelope<ReconciliationMatchPayload>));
    }
    return { processed: results.length, results };
  });

  const sweepCron = opts.sweepCron ?? DEFAULT_MATCHER_CRON;
  const sweepTz = opts.sweepTz ?? MATCHER_SWEEP_TZ;
  await boss.createQueue(QUEUE_NAMES.RECONCILIATION_MATCH_SWEEP);
  await boss.work(QUEUE_NAMES.RECONCILIATION_MATCH_SWEEP, async (jobs: Job[]) => {
    try {
      const reEnqueued = await runReconciliationMatchSweep(deps, boss);
      getLogger().info({ component: 'jobs', jobs: jobs.length, reEnqueued }, 'reconciliation-match-sweep tick');
      return { reEnqueued };
    } catch (err) {
      getLogger().error({ component: 'jobs', err }, 'reconciliation-match-sweep failed');
      throw err;
    }
  });
  await boss.schedule(QUEUE_NAMES.RECONCILIATION_MATCH_SWEEP, sweepCron, {}, { tz: sweepTz });
}

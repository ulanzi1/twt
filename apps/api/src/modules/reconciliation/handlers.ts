// Bank-statement reconciliation upload handlers — Story 9.3 (Tasks 2/3/4; AC1–AC4).
//
// Two authenticated upload surfaces that share ONE core (`uploadBankStatement`), mirroring the 6.5
// dual-surface (member Ravi-mode + helpline-operator) precedent:
//   · nominee (Sunita) — member Ravi-mode session + `claim_handover` step-up — /member/reconciliation/statements
//   · staff (District-Admin takeover/fallback) — admin scope-tx + `claim.file` — /p/:pariwarId/reconciliation/statements
//
// ── The upload core, in this order (Story 7.19, AC8) ───────────────────────────────────────────────
// size and emptiness → VIRUS-SCAN (AR-45-wrapped) → what kind of file it is, from its bytes → open it and read it, in a limited thread
// (`readStatementFile`) → refuse it, or ask for its password → ONLY THEN store the raw bytes (AR-45-wrapped) → the cycle's lock, the settled
// check, the event and the password, as one transaction.
// ⛔ No database connection is held while the body arrives, the file waits for a thread or it is read (`2026-12-27-686`): 2 threads and about
// 30 seconds would let ten slow uploads take the whole pool. What the reading needs from the database is read in short transactions of its own.
//   · Refused (a photo, a scan, no statement) or still locked: a 422, nothing stored, ⛔ no event, ⛔ no request to staff, one audit line
//     (`2026-12-27-678`; the audit line has a reason code, never the file's name).
//   · Locked, and the limits ended the try before a password opened it, or a password of the drive was not to be had: a 503. Nothing stored, and no
//     password is called wrong. (A key service that fails later, while a new password is sealed for filing, is a 503 too: the stored file is removed.)
//   · A real file that did not prove its reading: stored, and staff are asked to read it (AC2/AC3 of 9.3) — never a crash, never a silent drop.
//   · Read and proved: the `ParseResultSummary`.
//
// ⭐ The matcher reads the stored file again, hours later, with the SAME function and the same inputs (`apps/jobs` matcher-worker).
//
// ── A password (AC9) ───────────────────────────────────────────────────────────────────────────────
// The family's locked file: the drive's kept passwords are tried first; one the family types is kept only when no kept one opened the file and
// the upload is committed. ⛔ Never in an address, a log, an event, an audit line or an error text. Staff have no password to give.
//
// ── AR-45 (AC4) ─────────────────────────────────────────────────────────────────────────────────────
// The two EXTERNAL calls — the object-storage `put` + the virus-scan — are wrapped with retry-with-backoff
// + timeout + a circuit-breaker (`ResilientCall`). A storage/scanner outage degrades to a dignified 503
// (`ServiceUnavailableError` — "please try again shortly"), audit-logged, NEVER a 500 wall. The reader is local; it has its own limits.

import { randomUUID } from 'node:crypto';

import {
  READER_VERSION,
  readStatementFile,
  statementFileKind,
  type NotProvedReason,
  type StatementFileReading,
} from '@twt/bank-parsers';
import {
  BANK_STATEMENT_MAX_BYTES,
  BANK_STATEMENT_PASSWORD_FIELD,
  BANK_STATEMENT_PASSWORD_MAX_CHARS,
  BANK_STATEMENT_REFUSALS,
  CYCLE_WINDOW_DAYS,
  type BankStatementUploadResponse,
  type ParseResultSummary,
  type RejectedRowBreakdown,
} from '@twt/contracts';
import { alert as alertDomain, cycleCalendar, ids, reconciliation } from '@twt/domain';
import { ConcurrencyError, appendEvent, loadEvents } from '@twt/events';
import type { FastifyRequest } from 'fastify';

import type { AuthAuditEventType } from '../../audit/audit-sink.js';
import type { AppDeps } from '../../context.js';
import { BadRequestError, NotFoundError, PayloadTooLargeError, ServiceUnavailableError, UnprocessableError } from '../../http-errors.js';
import type { ScopeTx } from '../../types.js';
import { emitAuthAudit } from '../auth/shared/audit.js';
import { ResilientCall, StorageUnavailableError } from './resilience.js';

/** The staff-transcription SLA marker (whole hours) attached to a fallback task — the 24–48h AC2 window;
 *  the surface renders the RANGE, the machine records the ceiling. */
export const RECON_FALLBACK_SLA_HOURS = 48;

/** Bounded retry budget for the (stream_id, event_version) race on the pool stream (double-submit). */
const MAX_APPEND_RETRIES = 8;

/** Base backoff between append retries (exp — attempt k waits `APPEND_RETRY_BASE_DELAY_MS * 2^(k-1)`),
 *  mirroring `ResilientCall`'s backoff shape so the two retry loops in this module behave consistently
 *  under the exact contention scenario they both name (concurrent uploads to the same pool). */
const APPEND_RETRY_BASE_DELAY_MS = 20;

/** The attribution role of the acting caller (the 9.1-compatible takeover-vs-fallback distinction). */
type ReconActorRole = 'nominee' | 'staff';

/** The audit-type family per caller — keeps the member/staff attribution lines distinct (the 6.5 twin). */
const AUDIT = {
  nominee: {
    uploaded: 'member_reconciliation.statement_uploaded',
    fallback: 'member_reconciliation.fallback_requested',
    rejected: 'member_reconciliation.upload_rejected',
    unavailable: 'member_reconciliation.storage_unavailable',
  },
  staff: {
    uploaded: 'staff_reconciliation.statement_uploaded',
    fallback: 'staff_reconciliation.fallback_requested',
    rejected: 'staff_reconciliation.upload_rejected',
    unavailable: 'staff_reconciliation.storage_unavailable',
  },
} as const;

/** Runs `work` in one transaction of the Pariwar's scope, and commits it (rolls back when it throws). */
export type InScope = <T>(work: (scopeTx: ScopeTx) => Promise<T>) => Promise<T>;

type UnavailableAudit = 'member_reconciliation.storage_unavailable' | 'staff_reconciliation.storage_unavailable';

/** The resolved upload target the two route handlers hand the core (pool + attribution). */
export interface UploadTarget {
  readonly pariwarId: ids.PariwarId;
  readonly poolId: ids.PoolId;
  readonly claimCaseId: ids.ClaimId;
  /** The pool's cycle: names the alert whose payment decisions and settling this upload takes turns with. */
  readonly cycleId: string;
  /** The bank's name as recorded on the claim, or `NO_BANK_RECORDED`. ⛔ How the file is read does not depend on it. */
  readonly bankName: string;
  /** Which of the claim's accounts it is from, as the person who adds it said (Story 7.18). Absent only when the claim has none. */
  readonly accountRank?: 1 | 2;
  /** An app from before Story 7.19 named one of five codes, and reads an answer only with a code in it: that code, echoed. ⛔ Never stored. */
  readonly answerAsBank?: string;
  readonly actorId: string;
  readonly role: ReconActorRole;
}

/**
 * Build the `ParseResultSummary` from a parser result (the counts + provenance the surface renders). The
 * breakdown increment is an exhaustive switch over `RejectedRow['reason']` (the parser's real, closed
 * 5-value union — imported, not re-declared) rather than a permissive `key in breakdown` runtime check: a
 * future 6th reason the parser starts emitting fails TYPE-CHECKING here instead of silently under-counting
 * `rejected_breakdown` against `rows_rejected` at runtime.
 */
function toSummary(bankName: string, result: Extract<StatementFileReading, { outcome: 'read' }>): ParseResultSummary {
  const breakdown: RejectedRowBreakdown = {
    'unparseable-date': 0,
    'missing-amount': 0,
    'empty-row': 0,
    'ambiguous-direction': 0,
    'ambiguous-amount': 0,
  };
  for (const r of result.rejected) {
    breakdown[r.reason] += 1;
  }
  return {
    bank_code: bankName,
    rows_parsed: result.entries.length,
    rows_rejected: result.rejected.length,
    rejected_breakdown: breakdown,
    parser_version: READER_VERSION,
  };
}

/** What the stored file is served as: from its bytes, ⛔ the type the phone or the browser claimed. */
const STORED_TYPE = { pdf: 'application/pdf', text: 'text/plain', excel: 'application/octet-stream' } as const;

type UploadedParts = { readonly buffer: Buffer; readonly truncated: boolean; /** The password typed for a locked file, exactly as typed. */ readonly typed: string | null };

/**
 * Read the multipart body to its END. A password counts only before the file, where the app puts it. ⛔ For staff there is none to give
 * (`2026-12-27-681` DL4), so the field is refused wherever it stands and whatever it holds, also empty. ⛔ Its text is in no error.
 */
async function readUpload(request: FastifyRequest, role: ReconActorRole): Promise<UploadedParts> {
  let file: { readonly buffer: Buffer; readonly truncated: boolean } | null = null;
  let typed: string | null = null;
  let staffGavePassword = false;
  for await (const part of request.parts()) {
    if (part.type === 'file') {
      file = { buffer: await part.toBuffer(), truncated: part.file.truncated };
      continue;
    }
    if (part.fieldname !== BANK_STATEMENT_PASSWORD_FIELD) continue;
    if (role === 'staff') {
      staffGavePassword = true; // said below: the body is read to its end first
      continue;
    }
    if (file !== null) continue;
    if (typeof part.value !== 'string' || part.value.length > BANK_STATEMENT_PASSWORD_MAX_CHARS) {
      throw new BadRequestError('The password field is not usable', 'reconciliation.password_malformed');
    }
    typed = part.value === '' ? null : part.value;
  }
  if (staffGavePassword) throw new BadRequestError('Staff cannot give a password for a statement', 'reconciliation.password_not_accepted');
  if (file === null) throw new BadRequestError('No statement file in the upload', 'reconciliation.no_file');
  return { ...file, typed };
}

/**
 * Append an event on the POOL stream inside the scope tx, with a SAVEPOINT-guarded (stream_id,
 * event_version) retry (concurrent uploads to the same pool — a double-submit — race for the next slot;
 * a raw SAVEPOINT is required because a 23505 aborts the surrounding scope tx otherwise —
 * [[project_domain_limit_clamp_and_savepoint_retry]]).
 */
async function appendPoolEvent(
  scopeTx: ScopeTx,
  input: {
    readonly streamId: string;
    readonly eventType: string;
    readonly payload: unknown;
    readonly payloadSchema: import('zod').ZodTypeAny;
    readonly actorId: string;
  },
): Promise<void> {
  for (let attempt = 0; attempt < MAX_APPEND_RETRIES; attempt += 1) {
    const events = await loadEvents(scopeTx.tx, input.streamId);
    const expectedVersion = events.length > 0 ? events[events.length - 1]!.eventVersion : 0;

    await scopeTx.client.query('SAVEPOINT recon_append');
    try {
      await appendEvent(scopeTx.tx, {
        streamId: input.streamId,
        eventType: input.eventType,
        payload: input.payload,
        expectedVersion,
        actorId: input.actorId,
        pariwarId: scopeTx.pariwarId,
        payloadSchema: input.payloadSchema,
      });
      await scopeTx.client.query('RELEASE SAVEPOINT recon_append');
      return;
    } catch (err) {
      await scopeTx.client.query('ROLLBACK TO SAVEPOINT recon_append');
      if (err instanceof ConcurrencyError) {
        if (attempt < MAX_APPEND_RETRIES - 1) {
          await new Promise((resolve) => setTimeout(resolve, APPEND_RETRY_BASE_DELAY_MS * 2 ** attempt));
        }
        continue; // re-read head, bump version, retry
      }
      throw err;
    }
  }
  // Budget exhausted under sustained contention — a dignified 503, never a bare 500 (the module's own
  // "never a 500 wall" discipline, which this bare `Error` used to break).
  throw new ServiceUnavailableError(
    'We could not process your statement just now — please try again in a little while',
    'reconciliation.append_contention',
  );
}

export function createReconciliationHandlers(deps: AppDeps) {
  // ONE ResilientCall per external dependency (its own breaker state persists across requests). AR-45.
  // Tighter than the ResilientCall defaults (3 attempts × 5s ≈ 15s per call): the scan + store calls sit
  // in the SAME synchronous request AC1 promises "~5s" feedback for, and they run sequentially (scan must
  // clear before store), so the untuned defaults could push a worst-case response past 30s. 2 attempts ×
  // 1.5s keeps the worst case for both calls combined near ~6s — still one real retry, far closer to the
  // UX promise. Breaker threshold/cooldown stay at the defaults (a sustained outage still opens the
  // breaker after repeated requests).
  const storageCall = new ResilientCall('bank-statement-storage', { attempts: 2, timeoutMs: 1_500 });
  const scannerCall = new ResilientCall('statement-scanner', { attempts: 2, timeoutMs: 1_500 });

  /**
   * The shared upload core — the order is in this file's header. Returns the discriminated response, or throws a dignified 4xx / 503.
   * `inScope` runs one short transaction in the Pariwar's scope and commits it. ⛔ The caller holds none open around this call.
   */
  async function uploadBankStatement(
    request: FastifyRequest,
    target: UploadTarget,
    inScope: InScope,
  ): Promise<BankStatementUploadResponse> {
    const audit = AUDIT[target.role];

    // (1) Read the multipart body, and (2) the exact byte cap + emptiness (defense-in-depth beyond the plugin limit).
    const tooLarge = (): PayloadTooLargeError => {
      record(request, target, audit.rejected, 'too_large');
      return new PayloadTooLargeError('Statement exceeds the size limit', 'reconciliation.too_large', { maxBytes: BANK_STATEMENT_MAX_BYTES });
    };
    const { buffer, truncated, typed } = await readUpload(request, target.role).catch((err: unknown) => {
      const code = (err as { code?: string }).code;
      throw code === 'FST_REQ_FILE_TOO_LARGE' || code === 'FST_FILES_LIMIT' ? tooLarge() : err;
    });
    if (truncated || buffer.byteLength > BANK_STATEMENT_MAX_BYTES) throw tooLarge();
    if (buffer.byteLength === 0) {
      throw new BadRequestError('The uploaded statement is empty', 'reconciliation.empty');
    }

    const bytes = new Uint8Array(buffer);

    // (3) Virus-scan quarantine (AR-45-wrapped). An unclean verdict rejects + audit-logs, never stores.
    let scan;
    try {
      scan = await scannerCall.run(() => deps.statementScanner.scan(bytes));
    } catch (err) {
      throw mapStorageOutage(err, request, target, audit.unavailable);
    }
    if (!scan.clean) {
      record(request, target, audit.rejected, 'quarantined', { scan_reason: scan.reason });
      throw new BadRequestError(
        'We could not accept this file — please upload your statement again',
        'reconciliation.file_quarantined',
      );
    }

    // (4) Open it and read it. Nothing is stored yet, and no lock and no database connection is held while it is read.
    const { reading, password, kept } = await read(request, inScope, target, bytes, typed, audit.unavailable);
    if (reading.outcome === 'refused' || reading.outcome === 'locked') {
      const refusal =
        reading.outcome === 'refused'
          ? { code: BANK_STATEMENT_REFUSALS.notAStatementFile, message: 'This is not a statement file we can read', reason: `not_a_statement_file:${reading.reason}` }
          : target.role === 'staff'
            ? { code: BANK_STATEMENT_REFUSALS.fileLocked, message: 'This file is locked', reason: 'file_locked' }
            : typed === null
              ? { code: BANK_STATEMENT_REFUSALS.passwordNeeded, message: 'This file is locked', reason: 'password_needed' }
              : { code: BANK_STATEMENT_REFUSALS.passwordWrong, message: 'This password did not open the file', reason: 'password_wrong' };
      record(request, target, audit.rejected, refusal.reason);
      throw new UnprocessableError(refusal.message, refusal.code);
    }
    // Read with rows, or a file for a person to read. Headings and no payment line is the second: there is nothing to match in it.
    const summary = reading.outcome === 'read' ? toSummary(target.answerAsBank ?? target.bankName, reading) : null;
    const parsed = reading.outcome === 'read' && reading.entries.length > 0;
    const days = parsed ? reading.days : null;
    const notProved: NotProvedReason | 'no_lines' | null = parsed ? null : reading.outcome === 'not_proved' ? reading.reason : 'no_lines';
    const outcome: BankStatementUploadResponse =
      parsed && summary !== null
        ? { outcome: 'parsed', summary }
        : { outcome: 'fallback', fallback: { reason: 'parse_failed', slaHours: RECON_FALLBACK_SLA_HOURS, ...(summary === null ? {} : { summary }) } };

    // (5) Store the raw bytes (AR-45-wrapped; Decision D2 — the blob, never the entries). The object key is opaque + non-PII, minted per
    //     upload (statements accumulate; each daily upload is its own blob).
    const objectKey = `pariwar/${target.pariwarId}/pool/${target.poolId}/${randomUUID()}`;
    const kind = statementFileKind(bytes);
    const contentType = kind === 'pdf' || kind === 'text' ? STORED_TYPE[kind] : STORED_TYPE.excel;
    try {
      await storageCall.run(() => deps.bankStatementStorage.put(objectKey, bytes, { contentType }));
    } catch (err) {
      throw mapStorageOutage(err, request, target, audit.unavailable);
    }

    // (6) File it, in one transaction: the statement-uploaded event (metadata + audit provenance + engagement heartbeat, Decision D6), its password
    //     and, for a file nobody could prove, (7) the "Hum aapke liye padh lenge" task (AC2/AC3): the nominee is NEVER stranded even if she takes no
    //     further action, and the stored `objectKey` rides the task so that staff read the exact blob.
    //     The blob is already stored, so a failure in here removes it again (best effort) instead of leaving it orphaned in Tier-1 storage.
    //     ⛔ Not when the COMMIT itself failed: nobody knows whether it landed, and a filed statement must keep its file.
    let committing = false;
    try {
      await inScope(async (scopeTx) => {
        const opened = password === null ? null : await openingPassword(request, scopeTx, target, password, kept, audit.unavailable);
        // Taken only now, with the file already stored: a settle run either sees this statement (and waits for it to be read) or has
        // finished before it was filed.
        await reconciliation.lockPaymentDecisions(scopeTx.client, alertDomain.deriveAlertId(target.cycleId));
        // Asked again under it: the drive may have settled while the file was on its way, and a settled drive's files are never matched.
        // The catch below removes the stored file.
        if (await reconciliation.isStatementPoolSettled(scopeTx.tx, { pariwarId: target.pariwarId, poolId: target.poolId })) {
          throw target.role === 'staff'
            ? new NotFoundError('No live pool for that claim', 'reconciliation.no_live_pool')
            : new NotFoundError('No active pool to reconcile', 'reconciliation.no_active_pool');
        }
        // ⛔ Before that check: a settled drive keeps no password (`alert/settle.ts` deletes them under this same lock).
        if (opened) await reconciliation.fileStatementPassword(scopeTx.tx, { pariwarId: target.pariwarId, poolId: target.poolId, opened, at: deps.clock() });
        await appendPoolEvent(scopeTx, {
          streamId: target.poolId,
          eventType: reconciliation.RECONCILIATION_STATEMENT_UPLOADED_EVENT_TYPE,
          payloadSchema: reconciliation.ReconciliationStatementUploadedPayloadSchema,
          actorId: target.actorId,
          payload: {
            poolId: target.poolId,
            claimCaseId: target.claimCaseId,
            bankCode: target.bankName,
            objectKey,
            parsed,
            parserVersion: summary?.parser_version ?? null,
            rowsParsed: summary?.rows_parsed ?? 0,
            rowsRejected: summary?.rows_rejected ?? 0,
            uploadedByRole: target.role,
            ...(target.accountRank === undefined ? {} : { accountRank: target.accountRank }),
            // ⛔ Only of a file that was READ: one that waits for staff gets its days from their list (Story 7.18, AC2).
            ...(days === null ? {} : { coversFrom: days.from, coversTo: days.to, daysPrinted: days.printed }),
          },
        });
        if (outcome.outcome === 'fallback') await raiseFallbackTask(scopeTx, request, target, { objectKey });
        committing = true;
      });
    } catch (err) {
      // ⛔ Not deleted when the COMMIT failed: nobody knows whether it landed. Named, so that it can be found if it did not.
      if (committing) request.log.error({ poolId: target.poolId, objectKey }, '[reconciliation] a statement was stored and its filing may not have been saved');
      if (!committing) {
        try {
          // `delete` is optional on the port (not every adapter needs it) — best-effort cleanup either way;
          // the original error is what the caller/audit trail needs, not a cleanup failure.
          await storageCall.run(async () => deps.bankStatementStorage.delete?.(objectKey));
        } catch {
          /* swallowed — see above */
        }
      }
      throw err;
    }
    record(request, target, audit.uploaded, notProved === null ? 'read' : `not_proved:${notProved}`, {
      claim_case_id: target.claimCaseId,
      bank_code: target.bankName,
      outcome: outcome.outcome,
      ...(notProved === null ? {} : { not_proved: notProved }),
      rows_parsed: summary?.rows_parsed ?? 0,
      rows_rejected: summary?.rows_rejected ?? 0,
    });

    return outcome;
  }

  /**
   * One audit line, and one log line that says the same. ⭐ The code stands in the row's `resource_locator`: `context` is only hashed there, and a row would
   * not say why a file was refused. ⛔ `code` is ours, never a word of the file, its name or its password.
   */
  function record(request: FastifyRequest, target: UploadTarget, type: AuthAuditEventType, code: string, context: Record<string, unknown> = {}): void {
    emitAuthAudit(deps, request, type, {
      actorId: target.actorId,
      pariwarId: target.pariwarId,
      context: { pool_id: target.poolId, reason: code, ...context },
      resourceLocator: `statement-pool:${target.poolId.toLowerCase()}:${code}`,
    });
    request.log.info({ poolId: target.poolId, role: target.role, audit: type, code }, '[reconciliation] a statement');
  }

  /**
   * The reading, with the drive's days and passwords. A 503, with nothing stored, when it could not be tried. `password`: the one that opened the file,
   * to be filed with it; `kept`: the drive's, as they were read.
   */
  async function read(
    request: FastifyRequest,
    inScope: InScope,
    target: UploadTarget,
    bytes: Uint8Array,
    typed: string | null,
    auditType: UnavailableAudit,
  ): Promise<{
    readonly reading: Exclude<StatementFileReading, { outcome: 'not_opened' }>;
    readonly password: string | null;
    readonly kept: readonly reconciliation.StatementPassword[];
  }> {
    const alertId = alertDomain.deriveAlertId(target.cycleId);
    // The database's own instant. The event is filed later, never earlier, so the matcher (which takes its day from the event) accepts whatever
    // was accepted here.
    const { window, addedOn } = await inScope(async (scopeTx) => {
      const window = await reconciliation.resolveAlertLiveWindow(scopeTx.tx, { pariwarId: target.pariwarId, alertId, windowDays: CYCLE_WINDOW_DAYS });
      const { rows } = await scopeTx.client.query<{ now: Date }>('SELECT now() AS now');
      return { window, addedOn: cycleCalendar.istDateOf(rows[0]!.now) };
    });
    let kept: readonly reconciliation.StatementPassword[] = [];
    let passwordsFailed = false;
    let unreached = false; // the key service did not give one of the drive's
    try {
      const reading = await readStatementFile({
        bytes,
        context: { bankName: target.bankName, addedOn, window },
        passwords: async () => {
          try {
            kept = await inScope((scopeTx) =>
              reconciliation.readStatementPasswords(scopeTx.tx, deps.encryption, { pariwarId: target.pariwarId, poolId: target.poolId, onUnreached: () => (unreached = true) }),
            );
          } catch (err) {
            passwordsFailed = true;
            throw err;
          }
          return [...kept.map((k) => k.password), ...(typed === null ? [] : [typed])];
        },
      });
      // ⛔ Not "wrong password", which nobody knows, and ⛔ not a file for staff, who could not open it (DL4).
      if (reading.outcome === 'not_opened') throw new StatementNotOpenedError();
      // ⛔ Nor when a password of the drive was not to be had: that one may be the file's.
      if (reading.outcome === 'locked' && unreached) {
        passwordsFailed = true;
        throw new Error('a password of this drive was not to be had');
      }
      if (reading.outcome === 'not_proved' && reading.fault !== undefined) {
        request.log.error({ poolId: target.poolId, fault: reading.fault }, '[reconciliation] a fault of ours while a statement was read');
      }
      return { reading, password: 'password' in reading ? reading.password : null, kept };
    } catch (err) {
      // Too many files at once, or the key service is down. (What goes wrong in our own reading is an answer, `not_proved`: the reader does not throw it.)
      throw untried(request, target, auditType, passwordsFailed ? 'statement-passwords' : 'statement-reader', err);
    }
  }

  /** The password to file with the upload, under the drive's password lock and in the transaction that files it. */
  async function openingPassword(
    request: FastifyRequest,
    scopeTx: ScopeTx,
    target: UploadTarget,
    password: string,
    kept: readonly reconciliation.StatementPassword[],
    auditType: UnavailableAudit,
  ): Promise<reconciliation.OpeningPassword> {
    try {
      await reconciliation.lockStatementPasswords(scopeTx.client, target.poolId);
      // The one that opened it is among those read before (if the daily job has deleted it since, it is kept again). Else it was typed: another upload
      // may have kept it since.
      const held =
        kept.find((k) => k.password === password) ??
        (await reconciliation.readStatementPasswords(scopeTx.tx, deps.encryption, { pariwarId: target.pariwarId, poolId: target.poolId, except: kept.map((k) => k.passwordId) })).find(
          (k) => k.password === password,
        );
      return held ?? { passwordId: null, sealed: await reconciliation.sealStatementPassword(deps.encryption, target.pariwarId, password) };
    } catch (err) {
      throw untried(request, target, auditType, 'statement-passwords', err);
    }
  }

  /** The 503 of a file that could not be tried or filed. ⛔ The error itself: it could quote what it was given. */
  function untried(request: FastifyRequest, target: UploadTarget, auditType: UnavailableAudit, dependency: 'statement-reader' | 'statement-passwords', err: unknown): ServiceUnavailableError {
    request.log.error({ dependency, errorClass: err instanceof Error ? err.name : typeof err }, '[reconciliation] a statement could not be tried');
    record(request, target, auditType, dependency, { dependency, kind: 'exhausted' });
    return new ServiceUnavailableError('We could not process your statement just now — please try again in a little while', 'reconciliation.storage_unavailable');
  }

  /** Map an AR-45 outage (StorageUnavailableError) to a dignified 503 + audit line; anything else comes back as it is. */
  function mapStorageOutage(
    err: unknown,
    request: FastifyRequest,
    target: UploadTarget,
    auditType: UnavailableAudit,
  ): Error {
    if (!(err instanceof StorageUnavailableError)) return err instanceof Error ? err : new Error(String(err));
    record(request, target, auditType, err.dependency, { dependency: err.dependency, kind: err.kind });
    return new ServiceUnavailableError(
      'We could not process your statement just now — please try again in a little while',
      'reconciliation.storage_unavailable',
    );
  }

  /** Raise the `reconciliation.manual_transcription_requested` task + its audit line (AC3). */
  async function raiseFallbackTask(
    scopeTx: ScopeTx,
    request: FastifyRequest,
    target: UploadTarget,
    opts: { readonly objectKey: string },
  ): Promise<void> {
    const audit = AUDIT[target.role];
    await appendPoolEvent(scopeTx, {
      streamId: target.poolId,
      eventType: reconciliation.RECONCILIATION_MANUAL_TRANSCRIPTION_REQUESTED_EVENT_TYPE,
      payloadSchema: reconciliation.ReconciliationManualTranscriptionRequestedPayloadSchema,
      actorId: target.actorId,
      payload: {
        poolId: target.poolId,
        claimCaseId: target.claimCaseId,
        // No bank on the claim: the request names none, and any later statement that has been read answers it.
        bankCode: target.bankName === reconciliation.NO_BANK_RECORDED ? null : target.bankName,
        objectKey: opts.objectKey,
        reason: 'parse_failed',
        slaHours: RECON_FALLBACK_SLA_HOURS,
        requestedByRole: target.role,
      },
    });
    record(request, target, audit.fallback, 'parse_failed', { claim_case_id: target.claimCaseId, sla_hours: RECON_FALLBACK_SLA_HOURS, has_stored_file: true });
  }

  return { uploadBankStatement, raiseFallbackTask, storageCall, scannerCall };
}

/** The limits ended the try before a password opened the file: nothing is known about it, or about the password. */
class StatementNotOpenedError extends Error {
  override readonly name = 'StatementNotOpenedError';
}

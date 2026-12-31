// A statement the system could not read — Story 7.17 (AC2 to AC6, AC9; `2026-12-27-690`, `2026-12-28-692`). Staff download the bank's file, a program on an
// office computer makes a list, staff send the list, the system checks it against the bank's own file, and a second person looks only when it is not sure.
//
// ── ⛔ No database connection while a file is fetched or read (`2026-12-27-686` item 2) ──────────────
// `open` and `send` ask what they need on the scope hook's transaction, END it, and only then go to storage and to the reader's thread. What they need
// from the database after that runs in short transactions of their own. The writers ask everything again, under the payment-decision lock.
//
// ── What is recorded ───────────────────────────────────────────────────────────────────────────────
// Each opening of a file is ONE audit line, written and waited for BEFORE the link is made: no line, no link and no password (503). ⭐ An audit row keeps only
// a hash of `context`; what a person can read later is the `resource_locator`, so the statement's id and the code stand there. Every act is recorded after
// its commit, and every refusal too. ⛔ In a line, a log or an error text: a payment number, an amount, a password, a stored file's key.
//
// ── The password ───────────────────────────────────────────────────────────────────────────────────
// The one exception to "a password leaves only to open the file" (`statement-passwords.ts`): the ONE kept password that opens THIS file goes to the person
// who downloads it (`2026-12-27-691`, dated line). Never the others, never in an address, never cached.

import { StatementReaderBusyError, checkListAgainstFile, savedPaymentNumber, statementFileEnding, statementPasswordFor, type ListCheck } from '@twt/bank-parsers';
import {
  CYCLE_WINDOW_DAYS,
  STATEMENT_FILE_LINK_SECONDS,
  type AcceptTranscriptionRequest,
  type CloseTranscriptionRequest,
  type CloseTranscriptionResponse,
  type OpenStatementResponse,
  type SendBackTranscriptionRequest,
  type SendStatementListRequest,
  type SendStatementListResponse,
  type TranscriptionDecisionResponse,
  type TranscriptionQuery,
  type TranscriptionResponse,
} from '@twt/contracts';
import { audit as auditDomain, cycleCalendar, ids, pool as poolDomain, reconciliation, schema } from '@twt/domain';
import type { FastifyReply, FastifyRequest } from 'fastify';

import { authEventToAuditInput } from '../../audit/audit-log-sink.js';
import type { AuthAuditEventType } from '../../audit/audit-sink.js';
import type { AppDeps } from '../../context.js';
import { AdminDisplayNameMissingError, ConflictError, NotFoundError, ServiceUnavailableError, UnauthorizedError, UnprocessableError } from '../../http-errors.js';
import type { ScopeTx } from '../../types.js';
import { getDisplayName } from '../auth/admin/admin-auth.repo.js';
import { emitAuthAudit } from '../auth/shared/audit.js';
import { closeScopeTx, openScopeTx } from '../multi-tenant/scope-tx.js';
import { holdsPermission } from '../rbac/index.js';
import { ResilientCall } from './resilience.js';
import { ACCEPT_WITHOUT_SECOND_PERSON, LIST_CHECK_KEY } from './statement-list.policy.js';

type Refusal =
  | reconciliation.SendRefusal
  | reconciliation.AcceptRefusal
  | reconciliation.CloseRequestRefusal;

/** What each refusal says to the person. The code is `reconciliation.list_<reason>`. */
const REFUSALS: Readonly<Record<Refusal, string>> = {
  file_not_waiting: 'This file no longer waits for a list',
  drive_settled: 'This drive has been verified, so its statements can no longer change',
  another_waits: 'A list for this file already waits for a second person',
  id_used: 'This list was already sent with other content',
  already_accepted: 'You have already accepted this list',
  already_sent_back: 'You have already sent this list back',
  version_not_waiting: 'Somebody has already decided about this list',
  is_sender: 'You sent a list for this file, so a different person must check it',
  count_required: 'Count the deposits in the bank’s file first',
  count_differs: 'Your count is not the number of deposits in the list',
  already_closed: 'This request has already been closed',
  already_transcribed: 'A list for this file has been accepted',
  list_waits: 'A list for this file waits for a second person: accept it or send it back first',
  other_not_read: 'The other statement you picked has not been read in this drive',
};

interface Actor {
  readonly actorId: string;
  readonly pariwarId: ids.PariwarId;
  /** Lower case, as payloads hold it. */
  readonly statementEventId: string;
}
type AuditFields = { readonly code: string; readonly context?: Record<string, unknown> };

export interface MatchTarget {
  /** A list was accepted: the matcher is told once the answer is sent. */
  readonly cycleId: string | null;
}

export function createStatementListsHandlers(deps: AppDeps) {
  const mayCheck = holdsPermission(LIST_CHECK_KEY, { dimension: 'pariwar' });
  // ⛔ Not the upload's: a few files that are no longer stored would open ITS breaker, and stop the families' uploads. ⛔ And one for EACH Pariwar:
  // one Pariwar's missing file must not stop every other Pariwar's staff.
  const fetchCalls = new Map<string, ResilientCall>();
  const fetchCallOf = ({ pariwarId }: Actor): ResilientCall => {
    let call = fetchCalls.get(pariwarId);
    if (!call) fetchCalls.set(pariwarId, (call = new ResilientCall('bank-statement-storage-read', { attempts: 2, timeoutMs: 5_000 })));
    return call;
  };

  function actorOf(request: FastifyRequest): Actor {
    const { actorId } = request.requestContext;
    if (!request.scopeTx || !actorId) throw new UnauthorizedError('Authentication required', 'auth.session_required');
    const { statementEventId } = request.params as { statementEventId: string };
    return { actorId, pariwarId: ids.pariwarId(request.scopeTx.pariwarId), statementEventId: statementEventId.toLowerCase() };
  }
  const versionOf = (request: FastifyRequest): ids.StatementTranscriptionId => ids.statementTranscriptionId((request.params as { transcriptionId: string }).transcriptionId.toLowerCase());

  const lineOf = (actor: Actor, { code, context = {} }: AuditFields) => ({
    actorId: actor.actorId, pariwarId: actor.pariwarId, context: { statement_event_id: actor.statementEventId, code, ...context }, resourceLocator: `statement:${actor.statementEventId}:${code}`,
  });
  function record(request: FastifyRequest, actor: Actor, type: AuthAuditEventType, fields: AuditFields): void {
    emitAuthAudit(deps, request, type, lineOf(actor, fields));
  }
  /** Record a refusal, and answer it. */
  function refuse(request: FastifyRequest, actor: Actor, type: AuthAuditEventType, code: string, err: Error): never {
    record(request, actor, type, { code });
    throw err;
  }
  const conflict = (reason: Refusal): ConflictError => new ConflictError(REFUSALS[reason], `reconciliation.list_${reason}`);
  const notFound = (): NotFoundError => new NotFoundError('No such statement', 'reconciliation.statement_not_found');

  /** One short transaction in the Pariwar's scope. */
  async function inScope<T>(pariwarId: string, work: (scopeTx: ScopeTx) => Promise<T>): Promise<T> {
    const scopeTx = await openScopeTx(deps, pariwarId);
    let ok = false;
    try {
      const result = await work(scopeTx);
      ok = true;
      return result;
    } finally {
      await closeScopeTx(scopeTx, ok);
    }
  }

  /** The file, on the scope hook's transaction, while it still waits for a person. */
  async function waitingFile(request: FastifyRequest, actor: Actor, rejected: AuthAuditEventType): Promise<reconciliation.StoredStatement> {
    const db = request.scopeTx!.tx;
    const statement = await reconciliation.findStoredStatement(db, actor);
    if (statement === null) return refuse(request, actor, rejected, 'not_found', notFound());
    const reason = await reconciliation.whyFileIsClosed(db, { pariwarId: actor.pariwarId, statement });
    return reason === null ? statement : refuse(request, actor, rejected, reason, conflict(reason));
  }
  const windowOf = (request: FastifyRequest, { pariwarId }: Actor, { alertId }: reconciliation.StoredStatement) =>
    reconciliation.resolveAlertLiveWindow(request.scopeTx!.tx, { pariwarId, alertId, windowDays: CYCLE_WINDOW_DAYS });

  /** ⛔ The storage's own words go nowhere; and it is never called "missing": a file that cannot be had may still be there. */
  async function fetchFile(request: FastifyRequest, actor: Actor, rejected: AuthAuditEventType, objectKey: string): Promise<Uint8Array> {
    try {
      return await fetchCallOf(actor).run(() => deps.bankStatementStorage.getBytes(objectKey));
    } catch (err) {
      request.log.error({ errorClass: classOf(err), statementEventId: actor.statementEventId }, '[reconciliation] a stored statement could not be fetched');
      return refuse(request, actor, rejected, 'file_unavailable', new ServiceUnavailableError('This file could not be opened just now, or is no longer stored', 'reconciliation.list_file_unavailable'));
    }
  }
  const busy = (): ServiceUnavailableError => new ServiceUnavailableError('The system is busy. Try again in a minute.', 'reconciliation.list_reader_busy');

  /** The drive's kept passwords, newest first, in a transaction of their own; `used` marks the one that opened a file, as the matcher does. */
  function passwordsOf({ pariwarId }: Actor, { poolId }: reconciliation.StoredStatement) {
    let kept: readonly reconciliation.StatementPassword[] = [];
    const state = { unreached: false };
    return {
      state,
      read: async (): Promise<readonly string[]> => {
        kept = await inScope(pariwarId, (s) => reconciliation.readStatementPasswords(s.tx, deps.encryption, { pariwarId, poolId, onUnreached: () => (state.unreached = true) }));
        return kept.map((k) => k.password);
      },
      used: async (password: string | null): Promise<void> => {
        const row = password === null ? undefined : kept.find((k) => k.password === password);
        if (row) await inScope(pariwarId, (s) => reconciliation.markStatementPasswordUsed(s.tx, { pariwarId, passwordId: row.passwordId, at: deps.clock() }));
      },
    };
  }

  // ── AC2 — opening the file ──────────────────────────────────────────────────

  async function postOpen(request: FastifyRequest, reply: FastifyReply): Promise<OpenStatementResponse> {
    const actor = actorOf(request);
    const REJECTED = 'admin_reconciliation.statement_file_open_rejected' as const;
    const statement = await waitingFile(request, actor, REJECTED);
    const window = await windowOf(request, actor, statement);
    await closeScopeTx(request.scopeTx!, true); // ⛔ before the file is fetched; the lifecycle hooks find it closed

    const bytes = await fetchFile(request, actor, REJECTED, statement.objectKey);
    const passwords = passwordsOf(actor, statement);
    let passwordsFailed = false;
    let lock: { readonly locked: boolean; readonly password: string | null };
    try {
      lock = await statementPasswordFor(bytes, async () => {
        try {
          return await passwords.read();
        } catch (err) {
          // The key service is down: the file is still the person's to download, and the page says to try again for the password (`-695`).
          request.log.error({ errorClass: classOf(err), statementEventId: actor.statementEventId }, '[reconciliation] the passwords of a drive were not to be had');
          passwordsFailed = true;
          return [];
        }
      });
    } catch (err) {
      if (err instanceof StatementReaderBusyError) return refuse(request, actor, REJECTED, 'reader_busy', busy());
      throw err;
    }
    await passwords.used(lock.password).catch((err: unknown) => {
      request.log.warn({ errorClass: classOf(err) }, '[reconciliation] a used password was not marked'); // its 180 days run on; nothing else depends on it
    });

    // A password the key service did not give may be this file's: ⛔ "we have none" is then not known.
    const unreached = passwordsFailed || passwords.state.unreached;

    // ⭐ WHO opened WHOSE statement, and whether they were shown its password: PERSISTED before either exists for them.
    // ⛔ The code, not the context: an audit row keeps only a hash of its context, so this is what a person can read later.
    const unavailable = lock.locked && lock.password === null && unreached;
    const code = lock.password !== null ? 'password_shown' : unavailable ? 'password_unavailable' : 'password_not_shown';
    try {
      const line = lineOf(actor, { code, context: { pool_id: statement.poolId, password_shown: lock.password !== null, locked: lock.locked, passwords_failed: unreached } });
      await auditDomain.writeAuditEntry(deps.servicePool, authEventToAuditInput({ ...line, type: 'admin_reconciliation.statement_file_opened', traceId: request.requestContext.traceId, at: deps.clock() }));
    } catch (err) {
      request.log.error({ errorClass: classOf(err) }, '[reconciliation] the audit line of an opened statement was not written — nothing returned');
      throw new ServiceUnavailableError('This could not be recorded, so the file was not opened. Try again in a minute.', 'reconciliation.list_audit_unavailable');
    }

    const fileName = `statement-${statement.poolCanonicalIdentifier.replace(/[^A-Za-z0-9-]/g, '-')}.${statementFileEnding(bytes) ?? 'bin'}`;
    let url: string;
    try {
      url = await fetchCallOf(actor).run(() =>
        deps.bankStatementStorage.signedReadUrl(statement.objectKey, STATEMENT_FILE_LINK_SECONDS, { responseType: 'application/octet-stream', attachmentName: fileName }),
      );
    } catch (err) {
      request.log.error({ errorClass: classOf(err) }, '[reconciliation] a link to a stored statement could not be made');
      return refuse(request, actor, REJECTED, 'file_unavailable', new ServiceUnavailableError('This file could not be opened just now, or is no longer stored', 'reconciliation.list_file_unavailable'));
    }
    void reply.header('cache-control', 'no-store');
    return {
      url,
      file_name: fileName,
      expires_at: new Date(deps.clock().getTime() + STATEMENT_FILE_LINK_SECONDS * 1000).toISOString(),
      days: { from: window.startInclusive ?? null, to: window.endInclusive ?? null },
      ...lock,
      password_unavailable: unavailable,
    };
  }

  // ── AC3, AC4 — a list ───────────────────────────────────────────────────────

  async function postList(request: FastifyRequest): Promise<{ readonly body: SendStatementListResponse } & MatchTarget> {
    const actor = actorOf(request);
    const REJECTED = 'admin_reconciliation.statement_list_send_rejected' as const;
    const body = request.body as SendStatementListRequest;
    const db = request.scopeTx!.tx;
    const actorName = await getDisplayName(deps.pool, actor.actorId);
    if (actorName === null) return refuse(request, actor, REJECTED, 'display_name_missing', new AdminDisplayNameMissingError(actor.actorId));
    const statement = await reconciliation.findStoredStatement(db, actor);
    if (statement === null) return refuse(request, actor, REJECTED, 'not_found', notFound());

    const lines = body.lines.map((line, i): schema.TranscribedLine => {
      // A person's text, so in capitals first: the function itself reads a bank's words, and refuses small letters in a NEFT number.
      const number = line.payment_number === null ? null : savedPaymentNumber(line.payment_number.trim().toUpperCase());
      // ⛔ The text itself: an error ends up in logs.
      if (line.payment_number !== null && number === null) return refuse(request, actor, REJECTED, 'number_unusable', new UnprocessableError(`Line ${String(i + 1)}: this is not a payment number`, 'reconciliation.list_number_unusable'));
      return { ...line, payment_number: number };
    });
    const contentDigest = reconciliation.transcriptionDigest({ statementEventId: actor.statementEventId, lines, covers: body.covers, secondPerson: body.second_person });
    const sentBefore = { pariwarId: actor.pariwarId, statement, transcriptionId: ids.statementTranscriptionId(body.transcription_id.toLowerCase()), actorId: actor.actorId, contentDigest };
    const before = await reconciliation.findSentVersion(db, sentBefore);
    if (before !== null) return answerSent(request, actor, sentBefore.transcriptionId, before);

    const reason = await reconciliation.whyFileIsClosed(db, { pariwarId: actor.pariwarId, statement });
    if (reason !== null) return refuse(request, actor, REJECTED, reason, conflict(reason));
    const latest = await reconciliation.getLatestStatementList(db, actor);
    if (latest?.state === 'submitted') return refuse(request, actor, REJECTED, 'another_waits', conflict('another_waits'));
    const window = await windowOf(request, actor, statement);
    const addedOn = cycleCalendar.istDateOf(statement.uploadedAt);
    const wrong = whatIsWrong(body, { window, addedOn });
    if (wrong !== null) return refuse(request, actor, REJECTED, wrong.code, new UnprocessableError(wrong.message, `reconciliation.list_${wrong.code}`));
    const entered = [...(await reconciliation.listEnteredPaymentNumbers(db, { pariwarId: actor.pariwarId, alertId: statement.alertId }))];
    const closedAt = await reconciliation.getAlertClosedAt(db, { pariwarId: actor.pariwarId, alertId: statement.alertId });
    await closeScopeTx(request.scopeTx!, true); // ⛔ before the file is fetched and read

    const bytes = await fetchFile(request, actor, REJECTED, statement.objectKey);
    const passwords = passwordsOf(actor, statement);
    let check: ListCheck;
    try {
      check = await checkListAgainstFile({
        bytes,
        context: { bankName: statement.bankCode, addedOn, window },
        passwords: passwords.read,
        lines: lines.map((l) => ({ date: l.date, paise: l.amount_paise, number: l.payment_number })),
        entered,
      });
      // Its password may be the one the key service did not give: nobody has tried it, so nothing may be concluded about the file.
      if (check.outcome === 'not_proved' && check.reason === 'locked' && passwords.state.unreached) throw new Error('a password of this drive was not to be had');
      await passwords.used(check.password).catch((err: unknown) => {
        request.log.warn({ errorClass: classOf(err) }, '[reconciliation] a used password was not marked'); // ⛔ the check is done: it is not thrown away for this
      });
    } catch (err) {
      // Too many files at once, the key service or the database: nothing is known about the list, and nothing is saved. ⛔ The error's text.
      if (err instanceof StatementReaderBusyError) return refuse(request, actor, REJECTED, 'reader_busy', busy());
      request.log.error({ errorClass: classOf(err), statementEventId: actor.statementEventId }, '[reconciliation] a list could not be checked');
      return refuse(request, actor, REJECTED, 'check_unavailable', new ServiceUnavailableError('The list could not be checked just now. Try again in a minute.', 'reconciliation.list_check_unavailable'));
    }
    const SENT = 'admin_reconciliation.statement_list_sent' as const;
    if (check.outcome === 'disagrees') {
      record(request, actor, SENT, { code: 'disagrees', context: { line_count: lines.length, missing: check.missing.length, added: check.added.length } });
      return { cycleId: null, body: { outcome: 'disagrees', missing: check.missing.map((m) => ({ date: m.date, amount_paise: m.paise })), added: [...check.added] } };
    }
    const daysNeeded = (): never => refuse(request, actor, REJECTED, 'days_required', new UnprocessableError('Enter the first and last day that this statement covers', 'reconciliation.list_days_required'));
    let verdict: Pick<reconciliation.SendStatementListInput, 'covers' | 'coversEntered' | 'daysPrinted' | 'doubts' | 'waitsFor'>;
    if (check.outcome === 'not_proved') {
      if (check.fault !== undefined) request.log.error({ statementEventId: actor.statementEventId, fault: check.fault }, '[reconciliation] a fault of ours while a list was checked');
      // ⭐ Before the days: a check that only ran out of TIME may finish the next time, so nothing is asked and nothing is saved (Story 7.27, AC4). ⛔ Not
      // every `limits`: a file that is damaged or too large never finishes, and "check it again" would be said of it for ever.
      if (check.outOfTime && !body.second_person) {
        record(request, actor, SENT, { code: 'not_finished' });
        return { cycleId: null, body: { outcome: 'not_finished' } };
      }
      if (body.covers === null) return daysNeeded();
      verdict = { covers: body.covers, coversEntered: true, doubts: [], waitsFor: check.outOfTime ? 'not_finished' : 'not_proved' };
    } else {
      const covers = body.covers ?? check.days;
      if (covers === null) return daysNeeded();
      // A file from after the close that ends before the last day can never count as it stands, and an accepted list is never replaced: ask
      // whether the bank printed a later last day (DL7; `2026-12-28-694`). Before the doubts, so that "send to a second person" is not lost.
      const lastDay = window.endInclusive;
      const fromAfterClose = closedAt !== null && statement.uploadedAt.getTime() >= closedAt.getTime();
      // ⛔ Days typed that are the file's own are not "other days": the system accepts them, so they are asked about too.
      const coversEntered = check.days === null || covers.from !== check.days.from || covers.to !== check.days.to;
      if (!coversEntered && body.confirmed_stops_early !== true && fromAfterClose && lastDay !== undefined && covers.to < lastDay) {
        record(request, actor, SENT, { code: 'stops_early', context: { line_count: lines.length } });
        return { cycleId: null, body: { outcome: 'stops_early', last_line: covers.to, last_day: lastDay, printed: check.days?.printed === true } };
      }
      if (check.doubts.length > 0 && !body.second_person) {
        record(request, actor, SENT, { code: 'doubts', context: { line_count: lines.length, doubts: check.doubts.length } });
        return { cycleId: null, body: { outcome: 'doubts', doubts: doubtsForSender(check.doubts) } };
      }
      const waitsFor = check.doubts.length > 0 ? 'numbers' : coversEntered ? 'days' : ACCEPT_WITHOUT_SECOND_PERSON ? null : 'always';
      verdict = { covers, coversEntered, daysPrinted: coversEntered ? null : check.days!.printed, doubts: check.doubts, waitsFor };
    }

    const result = await withBusyStream(request, actor, REJECTED, () =>
      inScope(actor.pariwarId, (s) =>
        reconciliation.sendStatementList(s.client, { ...actor, transcriptionId: sentBefore.transcriptionId, actorName, lines, ...verdict, contentDigest, windowDays: CYCLE_WINDOW_DAYS, now: deps.clock() }),
      ),
    );
    return answerSent(request, actor, sentBefore.transcriptionId, result);
  }

  function answerSent(request: FastifyRequest, actor: Actor, transcriptionId: string, result: reconciliation.SendResult): { readonly body: SendStatementListResponse } & MatchTarget {
    const REJECTED = 'admin_reconciliation.statement_list_send_rejected' as const;
    if (result.outcome === 'not_found') return refuse(request, actor, REJECTED, 'not_found', notFound());
    if (result.outcome === 'refused') return refuse(request, actor, REJECTED, result.reason, conflict(result.reason));
    const waitsFor = result.outcome === 'waiting' ? result.waitsFor : null;
    if (!result.replayed) {
      record(request, actor, 'admin_reconciliation.statement_list_sent', { code: result.outcome, context: { transcription_id: transcriptionId, pool_id: result.poolId, line_count: result.lineCount, waits_for: waitsFor } });
    }
    const said = { transcription_id: transcriptionId, line_count: result.lineCount };
    return waitsFor === null
      ? { cycleId: result.cycleId, body: { outcome: 'accepted', ...said } } // said again after a lost answer, the matcher is told again: it does nothing twice
      : { cycleId: null, body: { outcome: 'waiting', ...said, waits_for: waitsFor } };
  }

  // ── AC5 — the second person ─────────────────────────────────────────────────

  async function getList(request: FastifyRequest, reply: FastifyReply): Promise<TranscriptionResponse> {
    const actor = actorOf(request);
    const db = request.scopeTx!.tx;
    const { deposits_counted: counted } = request.query as TranscriptionQuery;
    const statement = await reconciliation.findStoredStatement(db, actor);
    const list = statement === null ? null : await reconciliation.getLatestStatementList(db, actor);
    if (statement === null || list === null) throw notFound();
    const reason = await reconciliation.whyFileIsClosed(db, { pariwarId: actor.pariwarId, statement });
    if (reason !== null || list.state === 'accepted' || list.waitsFor === null) throw conflict(reason ?? 'file_not_waiting');

    // ⛔ Never to someone who sent ANY version for this file, whatever keys they hold.
    const checker = list.state === 'submitted' && (await mayCheck(request)) && !(await reconciliation.hasSentStatementList(db, actor));
    const count = !checker || !schema.needsBlindCount(list.waitsFor) ? 'not_needed' : counted === undefined ? 'needed' : counted === list.lineCount ? 'agrees' : 'differs';
    const isShown = count === 'not_needed' || count === 'agrees';
    const facts = checker && isShown ? reconciliation.describeLinesForChecker(list.lines, await reconciliation.listEnteredPaymentNumbers(db, { ...actor, alertId: statement.alertId }), statement.fixedAmount) : null;
    const window = await windowOf(request, actor, statement);
    record(request, actor, 'admin_reconciliation.statement_list_read', { code: count === 'not_needed' ? 'read' : `count_${count}`, context: { transcription_id: list.transcriptionId, may_check: checker } });
    void reply.header('cache-control', 'no-store');
    return {
      transcription_id: list.transcriptionId,
      state: list.state,
      waits_for: list.waitsFor,
      sent_at: list.sentAt.toISOString(),
      sent_by: list.sentByName,
      covers: { from: list.coversFrom, to: list.coversTo },
      covers_entered: list.coversEntered,
      days: { from: window.startInclusive ?? null, to: window.endInclusive ?? null },
      may_check: checker,
      count,
      lines: isShown
        ? list.lines.map((line, i) => ({
            ...line,
            ...(facts === null
              ? {}
              : { doubts: list.doubts.flatMap((d) => (d.line === i ? [d.code] : [])), matches_a_member: facts[i]!.matchesAMember, amount_differs: facts[i]!.amountDiffers }),
          }))
        : null,
      ...(checker
        ? {
            left_out_near: [...new Set(list.doubts.flatMap((d) => (d.code === 'number_left_out' ? [d.date] : [])))].sort(),
            numbers_other_side: list.doubts.some((d) => d.code === 'number_other_side'),
          }
        : {}),
      send_back_reason: list.sendBackReason,
    };
  }

  /** What accepting and sending back share. */
  async function decide<Reason extends Refusal>(
    request: FastifyRequest,
    types: { readonly done: AuthAuditEventType; readonly rejected: AuthAuditEventType; readonly doneCode: string },
    act: (s: ScopeTx, input: Actor & { readonly transcriptionId: ids.StatementTranscriptionId; readonly actorName: string; readonly now: Date }) => Promise<reconciliation.CheckResult<Reason>>,
  ): Promise<{ readonly transcriptionId: string; readonly actorName: string; readonly cycleId: string }> {
    const actor = actorOf(request);
    const transcriptionId = versionOf(request);
    const actorName = await getDisplayName(deps.pool, actor.actorId);
    if (actorName === null) return refuse(request, actor, types.rejected, 'display_name_missing', new AdminDisplayNameMissingError(actor.actorId));
    const result = await withBusyStream(request, actor, types.rejected, () => inScope(actor.pariwarId, (s) => act(s, { ...actor, transcriptionId, actorName, now: deps.clock() })));
    if (result.outcome === 'not_found') return refuse(request, actor, types.rejected, 'not_found', notFound());
    if (result.outcome === 'refused') return refuse(request, actor, types.rejected, result.reason, conflict(result.reason));
    record(request, actor, types.done, { code: types.doneCode, context: { transcription_id: transcriptionId, pool_id: result.poolId, line_count: result.lineCount } });
    return { transcriptionId, actorName, cycleId: result.cycleId };
  }

  async function postAccept(request: FastifyRequest): Promise<{ readonly body: TranscriptionDecisionResponse } & MatchTarget> {
    const { deposits_counted: counted } = request.body as AcceptTranscriptionRequest;
    const done = await decide<reconciliation.AcceptRefusal>(
      request,
      { done: 'admin_reconciliation.statement_list_accepted', rejected: 'admin_reconciliation.statement_list_accept_rejected', doneCode: 'accepted' },
      (s, input) => reconciliation.acceptStatementList(s.client, { ...input, depositsCounted: counted ?? null, windowDays: CYCLE_WINDOW_DAYS }),
    );
    return { cycleId: done.cycleId, body: { transcription_id: done.transcriptionId, state: 'accepted', actor_display: done.actorName } };
  }

  async function postSendBack(request: FastifyRequest): Promise<TranscriptionDecisionResponse> {
    const { reason } = request.body as SendBackTranscriptionRequest;
    const done = await decide<reconciliation.CheckRefusal>(
      request,
      { done: 'admin_reconciliation.statement_list_sent_back', rejected: 'admin_reconciliation.statement_list_send_back_rejected', doneCode: reason },
      (s, input) => reconciliation.sendBackStatementList(s.client, { ...input, reason }),
    );
    return { transcription_id: done.transcriptionId, state: 'sent_back', actor_display: done.actorName };
  }

  // ── AC9 — closing the request without a list ────────────────────────────────

  async function postCloseRequest(request: FastifyRequest, reply: FastifyReply): Promise<CloseTranscriptionResponse> {
    const actor = actorOf(request);
    const REJECTED = 'admin_reconciliation.statement_request_close_rejected' as const;
    const { reason_code: reasonCode, read_statement_event_id: other } = request.body as CloseTranscriptionRequest;
    const actorName = await getDisplayName(deps.pool, actor.actorId);
    if (actorName === null) return refuse(request, actor, REJECTED, 'display_name_missing', new AdminDisplayNameMissingError(actor.actorId));
    const now = deps.clock();
    const result = await withBusyStream(request, actor, REJECTED, () =>
      inScope(actor.pariwarId, (s) => reconciliation.closeTranscriptionRequest(s.client, { ...actor, reasonCode, readStatementEventId: other ?? null, now })),
    );
    if (result.outcome === 'not_found') return refuse(request, actor, REJECTED, 'not_found', notFound());
    if (result.outcome === 'refused') return refuse(request, actor, REJECTED, result.reason, conflict(result.reason));
    record(request, actor, 'admin_reconciliation.statement_request_closed', { code: reasonCode, context: { pool_id: result.poolId, read_statement_event_id: other ?? null } });
    void reply.status(201);
    return { statement_event_id: actor.statementEventId, reason_code: reasonCode, closed_at: now.toISOString(), actor_display: actorName };
  }

  /** A stream that stayed busy for the whole retry budget: 409, nothing written. */
  async function withBusyStream<T>(request: FastifyRequest, actor: Actor, rejected: AuthAuditEventType, act: () => Promise<T>): Promise<T> {
    try {
      return await act();
    } catch (err) {
      if (!(err instanceof poolDomain.PoolLifecycleAppendRetryExhaustedError)) throw err;
      return refuse(request, actor, rejected, 'stream_busy', new ConflictError('This drive is busy — reload and try again', 'reconciliation.statement_busy'));
    }
  }

  return { postOpen, postList, getList, postAccept, postSendBack, postCloseRequest };
}

const classOf = (err: unknown): string => (err instanceof Error ? err.name : typeof err);

/** ⛔ For `number_left_out` the sender learns only the day: not the line, for that would say which deposit's number a member entered. One line for each day. */
function doubtsForSender(doubts: Extract<ListCheck, { outcome: 'agrees' }>['doubts']): Extract<SendStatementListResponse, { outcome: 'doubts' }>['doubts'] {
  const days = new Set<string>();
  return doubts.flatMap((d) => {
    if (d.code !== 'number_left_out') return [{ ...d }];
    if (days.has(d.date)) return [];
    days.add(d.date);
    return [{ code: d.code, line: null, date: d.date }];
  });
}

/** What is refused before the bank's file is asked (AC3). `null`: nothing. */
function whatIsWrong(
  { lines, covers, no_deposits: noDeposits }: SendStatementListRequest,
  { window, addedOn }: { readonly window: reconciliation.AlertLiveWindow; readonly addedOn: string },
): { readonly code: string; readonly message: string } | null {
  if (noDeposits !== (lines.length === 0)) {
    return noDeposits ? { code: 'not_empty', message: 'The list holds deposits, and says that there are none' } : { code: 'empty', message: 'The list holds no deposits. Say that the file has none in these days, if that is so' };
  }
  const days = lines.map((l) => l.date).sort();
  const [first, last] = [days[0], days[days.length - 1]];
  const { startInclusive, endInclusive } = window;
  if (first !== undefined && last !== undefined) {
    if ((startInclusive !== undefined && first < startInclusive) || (endInclusive !== undefined && last > endInclusive)) return { code: 'date_outside', message: 'A line is dated outside the days of this drive' };
    if (last > addedOn) return { code: 'date_after_file', message: 'A line is dated after the day this file was added' };
  }
  if (covers !== null) {
    if (covers.from > covers.to) return { code: 'days_reversed', message: 'The first day covered is after the last one' };
    if (covers.to > addedOn) return { code: 'days_after_file', message: 'The last day covered is after the day this file was added' };
    if ((last !== undefined && covers.to < last) || (first !== undefined && covers.from > first)) return { code: 'days_too_short', message: 'A line is dated outside the days you say the statement covers' };
  }
  return null;
}

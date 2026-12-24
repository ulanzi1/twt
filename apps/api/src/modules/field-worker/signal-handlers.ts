// The PATTERNS TO CHECK — the officers' reads and their one write — Story 13.6 (Task 4.3; AC2, AC3; I1, I3, I5; decision `2026-12-24-628`
// QE5 A, QE10 A, QE13 A; the holders confirmed by the Panel, `2026-12-24-630` Q4 A).
//
//   · GET  …/field-workers/signals                         → the queue (`field_worker.read_signals` through the LIST gate: `?district=`
//                                                            named ⇒ district dimension; omitted ⇒ pariwar — a District Admin is 403, TR6)
//   · GET  …/field-workers/signals/count                   → the OPEN count, scoped exactly as the queue (TR12) — ⛔ audited (a count names
//                                                            no one; recorded in `-628`)
//   · GET  …/field-workers/:fieldWorkerId/signals          → one worker's patterns (`perWorker(read_signals)` — the CURRENT district)
//   · POST …/field-workers/:fieldWorkerId/signals/:signalId/review → record what the officer found (`perWorker(review_signal)`)
//
// ⭐⭐ I1 — a pattern NEVER ACTS. This file calls ⛔ lifecycle command and writes ⛔ worker row or event: a review records `outcome`,
//   `context`, the reviewer and the sealed note on the PATTERN, and nothing else — ⛔ the worker, ⛔ the code, ⛔ anyone's credit. Any
//   consequence is one of the acts that already exist (Suspend `under_review`, End), taken separately by a named officer. (The signals
//   source fence — `apps/api/tests/unit/field-worker-signals-fence.test.ts` — fails this file if it names any `commands.ts` export.)
// ⭐ I3 — the wire carries the numbers and the thresholds; ⛔ advice. ⭐ I5 — ⛔ a member: `opens_member_lines` (the 13.4 RP4 pattern) lets the
//   screen link the EXISTING drill-down, under ITS key and audit.
// ⭐ NOTHING IS RELEASED BEFORE A DURABLE, ACTOR-NAMING AUDIT LINE EXISTS (the read-handlers' AD7): each page is read on the hook's
//   transaction, the transaction is RELEASED, then the names and notes are decrypted inside ONE `audit.withCompensatingAudit`
//   (`field_worker.signals_read`). A decrypt failure fails the WHOLE page (503 / 500 — `mapFieldWorkerError`).
// ⭐ TR13 (`-447` item 1) — a move can commit between the per-worker gate and the read: each per-worker handler re-qualifies the worker by the
//   gate's district INSIDE its transaction (⛔ match ⇒ 409 `field_worker.authorization_stale`, no line).
// ⭐ The review (QE13 A; TR14): the CONTENT rules (422) run first, then the note is SEALED with `encryptFieldWorkerField` in `prepare` (NO
//   transaction open), so the domain never sees the plaintext. ⛔ The note in any log line, error, audit locator or hash input.
// ⛔ A name, a note or a code in any audit field other than the locators' ids.

import type {
  FieldWorkerSignal,
  FieldWorkerSignalReviewBody,
  FieldWorkerSignalReviewResult,
  FieldWorkerSignalsCount,
  FieldWorkerSignalsCountQuery,
  FieldWorkerSignalsForWorkerQuery,
  FieldWorkerSignalsPage,
  FieldWorkerSignalsQuery,
} from '@twt/contracts';
import { FIELD_WORKER_SIGNAL_NOTE_MAX_CODE_POINTS, hasVisibleCharacter } from '@twt/contracts';
import { audit, fieldWorker, ids } from '@twt/domain';
import type { FastifyReply, FastifyRequest } from 'fastify';

import type { AppDeps } from '../../context.js';
import { AdminDisplayNameMissingError, ApiError, UnauthorizedError } from '../../http-errors.js';
import type { ScopeTx } from '../../types.js';
import { getDisplayName } from '../auth/admin/admin-auth.repo.js';
import { DIRECTORY_DECRYPT_CONCURRENCY, mapWithConcurrency } from '../kyc/bounded-decrypt.js';
import { closeScopeTx } from '../multi-tenant/scope-tx.js';
import { holdsPermission } from '../rbac/index.js';
import { FIELD_WORKER_READ_BROUGHT_IN_KEY } from './brought-in-handlers.js';
import { mapFieldWorkerError } from './errors.js';
import { decryptFieldWorkerField, encryptFieldWorkerField } from './field-worker-crypto.js';
import { createFieldWorkerWriteSupport, payloadHash, releaseHookTx } from './write-support.js';

/** The queue, its count and a worker's patterns — `district_admin` (own district), `pariwar_admin` (+ super_admin). */
export const FIELD_WORKER_READ_SIGNALS_KEY = 'field_worker.read_signals';
/** Record a finding — the same holders. */
export const FIELD_WORKER_REVIEW_SIGNAL_KEY = 'field_worker.review_signal';

/** The audit actions (each with the `_rolled_back` twin `withCompensatingAudit` writes). */
export const FIELD_WORKER_SIGNALS_READ_ACTION = 'field_worker.signals_read';
export const FIELD_WORKER_SIGNAL_REVIEWED_ACTION = 'field_worker.signal_reviewed';

function scopeOf(request: FastifyRequest): { scopeTx: ScopeTx; actorId: string; traceId: string | null } {
  const scopeTx = request.scopeTx;
  const actorId = request.requestContext.actorId;
  if (!scopeTx || !actorId) throw new UnauthorizedError('Authentication required', 'auth.session_required');
  return { scopeTx, actorId, traceId: request.requestContext.traceId ?? null };
}

/** The VERIFIED result the gate stored for `key` — ⛔ recomputed; a missing one is a route registered without its gate (500). */
function storedAuthorization(request: FastifyRequest, key: string) {
  const authorization = request.authorizations?.[key];
  if (authorization === undefined) throw new Error(`[field-worker signals] a handler ran without the ${key} gate`);
  return authorization;
}

/** The gate's district for a per-worker route — always a string there (a `null` target was refused with 403). */
function gateDistrict(authorization: { target: { dimension: string; value: string | null } }): string {
  if (authorization.target.dimension !== 'district' || typeof authorization.target.value !== 'string') {
    throw new Error('[field-worker signals] a per-worker handler was not gated at the district dimension');
  }
  return authorization.target.value;
}

/** The note's content rule (QE13 A): trimmed, 1–500 CODE POINTS (⛔ `.length`), at least one visible character. `null` when it fails. */
export function normalizeSignalNote(raw: string): string | null {
  const note = raw.trim();
  const n = [...note].length;
  if (n < 1 || n > FIELD_WORKER_SIGNAL_NOTE_MAX_CODE_POINTS) return null;
  // `trim()` does not remove zero-width / format characters, controls, fillers or variation selectors: a note with no VISIBLE character is
  // empty. ONE rule, shared with the review form (`hasVisibleCharacter`, `@twt/contracts`) — ⛔ a second hand-written copy here.
  if (!hasVisibleCharacter(note)) return null;
  return note;
}

/** Decrypt a page's names and notes (bounded) and build the wire rows — inside the audited `mutate` only. */
async function toWire(deps: AppDeps, pariwarId: string, rows: readonly fieldWorker.FieldWorkerSignalRow[]): Promise<FieldWorkerSignal[]> {
  const names = await mapWithConcurrency(rows, DIRECTORY_DECRYPT_CONCURRENCY, (r) => decryptFieldWorkerField(r.nameCiphertext, pariwarId, deps.encryption));
  const notes = await mapWithConcurrency(rows, DIRECTORY_DECRYPT_CONCURRENCY, (r) =>
    r.review?.noteCiphertext ? decryptFieldWorkerField(r.review.noteCiphertext, pariwarId, deps.encryption) : Promise.resolve(null),
  );
  return rows.map((r, n) => ({
    signal_id: r.signalId,
    field_worker_id: r.fieldWorkerId,
    field_worker_name: names[n]!,
    field_worker_state: r.fieldWorkerState,
    district: r.district,
    kind: r.kind,
    window_from: r.windowFrom.toISOString(),
    window_to: r.windowTo.toISOString(),
    observed: r.observed,
    checked: r.checked,
    threshold: { count: r.thresholdCount, percent: r.thresholdPercent },
    opened_at: r.openedAt.toISOString(),
    status: r.status,
    review:
      r.review === null
        ? null
        : {
            outcome: r.review.outcome,
            context: r.review.context,
            note: notes[n] ?? null,
            reviewed_at: r.review.reviewedAt.toISOString(),
            reviewed_by_display: r.review.reviewedByDisplay,
          },
  }));
}

export function createFieldWorkerSignalHandlers(deps: AppDeps) {
  const { tenantWrite } = createFieldWorkerWriteSupport(deps);
  /** I5 / RP4 — the drill-down's own question, asked PURELY (⛔ a denial event, ⛔ an audit line). */
  const opensMemberLines = holdsPermission(FIELD_WORKER_READ_BROUGHT_IN_KEY);

  /** `GET …/field-workers/signals` (AC3) — the queue; one `field_worker.signals_read` line per page, before any decrypt. */
  async function queue(request: FastifyRequest, reply: FastifyReply) {
    const authorization = storedAuthorization(request, FIELD_WORKER_READ_SIGNALS_KEY);
    const { scopeTx, actorId, traceId } = scopeOf(request);
    const q = request.query as FieldWorkerSignalsQuery;
    try {
      const pariwarId = scopeTx.pariwarId;
      const opens = await opensMemberLines(request);
      // A bad cursor throws here — before any audit line (400 `field_worker.cursor_invalid`).
      const page = await fieldWorker.listSignals(scopeTx.client, {
        pariwarId: ids.pariwarId(pariwarId),
        status: q.status,
        ...(q.district === undefined ? {} : { district: q.district }),
        ...(q.cursor === undefined ? {} : { cursor: q.cursor }),
        limit: q.limit,
      });
      await releaseHookTx(request);
      const out = await audit.withCompensatingAudit(deps.servicePool, {
        auditIntent: {
          pariwarId,
          actorId,
          actorRole: authorization.role,
          action: FIELD_WORKER_SIGNALS_READ_ACTION,
          // WHICH patterns (and so which workers' names and notes) the officer saw, in page order (≤ 25 UUIDs ≈ 940 characters < 1,024).
          resourceLocator: `field_worker_signals/${page.items.map((r) => r.signalId).join(',')}`,
          requestPayloadHash: payloadHash({ district: q.district ?? null, status: q.status, cursor: q.cursor ?? null, limit: q.limit }),
          traceId,
        },
        mutate: async (): Promise<FieldWorkerSignalsPage> => ({
          items: await toWire(deps, pariwarId, page.items),
          next_cursor: page.nextCursor,
          opens_member_lines: opens,
        }),
      });
      return reply.header('Cache-Control', 'no-store').send(out);
    } catch (err) {
      return mapFieldWorkerError(err);
    }
  }

  /** `GET …/field-workers/signals/count` (QE10 A; TR12) — the OPEN count in the gate's scope. ⛔ Audited: a count names no one. */
  async function count(request: FastifyRequest, reply: FastifyReply) {
    storedAuthorization(request, FIELD_WORKER_READ_SIGNALS_KEY);
    const { scopeTx } = scopeOf(request);
    const q = request.query as FieldWorkerSignalsCountQuery;
    const n = await fieldWorker.countOpenSignals(scopeTx.client, {
      pariwarId: ids.pariwarId(scopeTx.pariwarId),
      ...(q.district === undefined ? {} : { district: q.district }),
    });
    const out: FieldWorkerSignalsCount = { open_count: n };
    return reply.header('Cache-Control', 'no-store').send(out);
  }

  /** `GET …/field-workers/:fieldWorkerId/signals` (AC3) — one worker's patterns, re-qualified by the gate's district (TR13). */
  async function forWorker(request: FastifyRequest, reply: FastifyReply) {
    const authorization = storedAuthorization(request, FIELD_WORKER_READ_SIGNALS_KEY);
    const district = gateDistrict(authorization);
    const { scopeTx, actorId, traceId } = scopeOf(request);
    const fieldWorkerId = ids.fieldWorkerId((request.params as { fieldWorkerId: string }).fieldWorkerId);
    const q = request.query as FieldWorkerSignalsForWorkerQuery;
    try {
      const pariwarId = scopeTx.pariwarId;
      // TR13 — the worker is still in the district the gate passed, else 409, no line. The row is locked `FOR SHARE` on the hook's
      // transaction (the review's and the code read's precedent): a move takes it `FOR UPDATE`, so it WAITS until `releaseHookTx` below —
      // after the page is read — and a move cannot commit between this check and the page (⛔ names or notes for the old district).
      const worker = await fieldWorker.lockFieldWorkerForCodeRead(scopeTx.tx, ids.pariwarId(pariwarId), fieldWorkerId);
      if (worker === null || worker.district !== district) throw new fieldWorker.FieldWorkerAuthorizationStaleError(fieldWorkerId, district);
      const opens = await opensMemberLines(request);
      const page = await fieldWorker.listSignals(scopeTx.client, {
        pariwarId: ids.pariwarId(pariwarId),
        fieldWorkerId,
        status: q.status,
        ...(q.cursor === undefined ? {} : { cursor: q.cursor }),
        limit: q.limit,
      });
      await releaseHookTx(request);
      const out = await audit.withCompensatingAudit(deps.servicePool, {
        auditIntent: {
          pariwarId,
          actorId,
          actorRole: authorization.role,
          action: FIELD_WORKER_SIGNALS_READ_ACTION,
          resourceLocator: `field_worker/${fieldWorkerId}/signals`,
          // The page's pattern ids are IN the hash (one worker — the locator names them); ⛔ `undefined` in the shape.
          requestPayloadHash: payloadHash({ field_worker_id: fieldWorkerId, district, status: q.status, cursor: q.cursor ?? null, signals: page.items.map((r) => r.signalId) }),
          traceId,
        },
        mutate: async (): Promise<FieldWorkerSignalsPage> => ({
          items: await toWire(deps, pariwarId, page.items),
          next_cursor: page.nextCursor,
          opens_member_lines: opens,
        }),
      });
      return reply.header('Cache-Control', 'no-store').send(out);
    } catch (err) {
      return mapFieldWorkerError(err);
    }
  }

  /**
   * `POST …/field-workers/:fieldWorkerId/signals/:signalId/review` (AC3; I6) — `open → reviewed`, once. `Idempotency-Key` (the module's
   * write convention; the pattern id is in its namespace). Order: the content rules (422) and the reviewer's display name (409) and the
   * note's SEAL — all in `prepare`, NO transaction open; then, on the write's own scope transaction: the worker re-qualified by the gate's
   * district under `FOR SHARE` (TR13 — a move waits for the review), the pattern's PRE-READ (404 unknown / 409 already reviewed, ⛔ line),
   * then ONE `field_worker.signal_reviewed` line whose `mutate` records the review and COMMITS. ⛔ Anything else is written (I1).
   */
  async function review(request: FastifyRequest, reply: FastifyReply) {
    const authorization = storedAuthorization(request, FIELD_WORKER_REVIEW_SIGNAL_KEY);
    const district = gateDistrict(authorization);
    const params = request.params as { fieldWorkerId: string; signalId: string };
    const fieldWorkerId = ids.fieldWorkerId(params.fieldWorkerId);
    const signalId = params.signalId.toLowerCase();
    const body = request.body as FieldWorkerSignalReviewBody;
    const out = await tenantWrite(
      request,
      (p, a) => `field_worker.review_signal:${p}:${a}:${signalId}`,
      async (ctx) => {
        // CONTENT rules (422) — after the guards, before any KMS call.
        const note = normalizeSignalNote(body.note);
        if (note === null) throw new ApiError(422, 'field_worker.signal_note_invalid', 'Write what you found, in 1 to 500 characters');
        if (body.context !== undefined && body.outcome !== 'has_reason') {
          throw new ApiError(422, 'field_worker.signal_context_invalid', 'A reason can be given only with "There is a reason"');
        }
        const reviewedByDisplay = await getDisplayName(deps.pool, ctx.actorId);
        if (reviewedByDisplay === null) throw new AdminDisplayNameMissingError(ctx.actorId);
        // TR14 — sealed HERE, before the domain write; the plaintext goes no further.
        const noteCiphertext = await encryptFieldWorkerField(note, ctx.pariwarId, deps.encryption);
        return { noteCiphertext, reviewedByDisplay };
      },
      async (ctx, pre): Promise<FieldWorkerSignalReviewResult> => {
        const pariwarId = ids.pariwarId(ctx.pariwarId);
        const worker = await fieldWorker.lockFieldWorkerForCodeRead(ctx.scopeTx.tx, pariwarId, fieldWorkerId);
        if (worker === null || worker.district !== district) throw new fieldWorker.FieldWorkerAuthorizationStaleError(fieldWorkerId, district);
        const status = await fieldWorker.getSignalStatus(ctx.scopeTx.client, { pariwarId, fieldWorkerId, signalId });
        if (status === null) throw new fieldWorker.FieldWorkerSignalNotFoundError(signalId);
        if (status !== 'open') throw new fieldWorker.FieldWorkerSignalAlreadyReviewedError(signalId);
        return audit.withCompensatingAudit(deps.servicePool, {
          auditIntent: {
            pariwarId: ctx.pariwarId,
            actorId: ctx.actorId,
            actorRole: authorization.role,
            action: FIELD_WORKER_SIGNAL_REVIEWED_ACTION,
            resourceLocator: `field_worker_signal/${signalId}`,
            // ⛔ The note (or any hash of it) — the outcome and context are closed values, not personal data.
            requestPayloadHash: payloadHash({ signal_id: signalId, field_worker_id: fieldWorkerId, outcome: body.outcome, context: body.context ?? null }),
            traceId: ctx.traceId,
          },
          mutate: async () => {
            const done = await fieldWorker.reviewSignal(ctx.scopeTx.client, {
              pariwarId,
              fieldWorkerId,
              signalId,
              outcome: body.outcome,
              context: body.context ?? null,
              noteCiphertext: pre.noteCiphertext,
              reviewedBy: ctx.actorId,
              reviewedByDisplay: pre.reviewedByDisplay,
            });
            await closeScopeTx(ctx.scopeTx, true); // COMMIT — inside `mutate`, so a failed COMMIT writes the compensating line
            return { signal_id: signalId, status: 'reviewed' as const, outcome: body.outcome, reviewed_at: done.reviewedAt.toISOString() };
          },
        });
      },
    );
    return reply.code(200).send(out);
  }

  return { queue, count, forWorker, review };
}

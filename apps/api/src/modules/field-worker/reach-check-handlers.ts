// "People who cannot be reached" — the officers' list, count, answer and number — Story 13.6a (Tasks 3.3, 6; AC6–AC8, AC11; I1, I5; decisions
// `2026-12-29-721` QE4 A, QE5 A, QE7 A, `2026-12-29-722` Q1 B, Q2 A).
//
//   · GET  …/field-workers/reach-checks                                    → the list (`field_worker.read_reach_checks` through the LIST gate: `?district=` named
//                                                                            ⇒ district dimension; omitted ⇒ pariwar — a District Admin is 403)
//   · GET  …/field-workers/reach-checks/count                              → the OPEN count, same gate and filter. ⛔ Audited: it names no one
//   · POST …/field-workers/:fieldWorkerId/reach-checks/:checkId/close      → one of three closed answers, once (`perWorker(close_reach_check)`)
//   · POST …/field-workers/:fieldWorkerId/reach-checks/:checkId/mobile     → the person's full number, ONE showing
//                                                                            (`perWorker(member.reveal_mobile_for_reach_check)`)
//
// ⭐ I1 — an answer NEVER ACTS: one row of one table is written — ⛔ the member, ⛔ the worker, ⛔ the code, ⛔ anyone's credit.
// ⭐ AC7 — a person who is erased, removed, or whose death is reported and stands is on no list, in no count, ⛔ answerable and ⛔ callable: the domain's
//   ONE predicate decides, and "not on the list" is the same 404 as unknown. ⛔ This file asks why.
// ⭐ The reads: the hook's transaction ends BEFORE any key-service call; ONE chained line naming the page's check ids is written BEFORE any decrypt; a decrypt
//   failure fails the WHOLE page (503 / 500 — the 13.4 rule, its own reader of a member's name).
// ⭐ The number (the identity check's shape, ⛔ its key): judged and answered in ONE transaction that still holds the person's claim-intake lock, so a death
//   cannot be reported between the judgement and the showing; the line — actor, member, time, ⛔ the number — is PERSISTED before the number is returned,
//   and when it cannot be written the answer is a 503 and ⛔ the number. ⛔ An Idempotency-Key: every press is a showing of its own.

import type {
  FieldWorkerReachCheckCloseBody,
  FieldWorkerReachCheckCloseResult,
  FieldWorkerReachCheckMobile,
  FieldWorkerReachChecksCount,
  FieldWorkerReachChecksCountQuery,
  FieldWorkerReachChecksPage,
  FieldWorkerReachChecksQuery,
} from '@twt/contracts';
import { audit, fieldWorker, ids, member as memberDomain, waOptIn } from '@twt/domain';
import type { FastifyReply, FastifyRequest } from 'fastify';

import type { AppDeps } from '../../context.js';
import { AdminDisplayNameMissingError, ApiError, UnauthorizedError } from '../../http-errors.js';
import type { ScopeTx } from '../../types.js';
import { getDisplayName } from '../auth/admin/admin-auth.repo.js';
import { decryptMobile } from '../auth/shared/mobile-index.js';
import { DIRECTORY_DECRYPT_CONCURRENCY, mapWithConcurrency } from '../kyc/bounded-decrypt.js';
import { withKmsOutageClassification } from '../kyc/name-render.js';
import { closeScopeTx, openScopeTx } from '../multi-tenant/scope-tx.js';
import { mapMemberNameError, readMemberName } from './brought-in-handlers.js';
import { mapFieldWorkerError } from './errors.js';
import { decryptFieldWorkerField } from './field-worker-crypto.js';
import { createFieldWorkerWriteSupport, payloadHash, releaseHookTx } from './write-support.js';

/** The list and its count — `district_admin` (own district), `pariwar_admin` (+ super_admin) (`-722` Q1 B). */
export const FIELD_WORKER_READ_REACH_CHECKS_KEY = 'field_worker.read_reach_checks';
/** Record the answer — the same holders. */
export const FIELD_WORKER_CLOSE_REACH_CHECK_KEY = 'field_worker.close_reach_check';
/** See the person's full number while the question is open — the same holders (`-722` Q2 A). */
export const MEMBER_REVEAL_MOBILE_FOR_REACH_CHECK_KEY = 'member.reveal_mobile_for_reach_check';

export const REACH_CHECKS_READ_ACTION = 'field_worker.reach_checks_read';
export const REACH_CHECK_CLOSED_ACTION = 'field_worker.reach_check_closed';
export const REACH_CHECK_NUMBER_SHOWN_ACTION = 'field_worker.reach_check_number_shown';

function scopeOf(request: FastifyRequest): { scopeTx: ScopeTx; actorId: string; traceId: string | null } {
  const scopeTx = request.scopeTx;
  const actorId = request.requestContext.actorId;
  if (!scopeTx || !actorId) throw new UnauthorizedError('Authentication required', 'auth.session_required');
  return { scopeTx, actorId, traceId: request.requestContext.traceId ?? null };
}

/** The VERIFIED result the gate stored for `key` — ⛔ recomputed; a missing one is a route registered without its gate (500). */
function storedAuthorization(request: FastifyRequest, key: string) {
  const authorization = request.authorizations?.[key];
  if (authorization === undefined) throw new Error(`[field-worker reach-checks] a handler ran without the ${key} gate`);
  return authorization;
}

/** The gate's district for a per-worker route — always a string there (a `null` target was refused with 403). */
function gateDistrict(authorization: { target: { dimension: string; value: string | null } }): string {
  if (authorization.target.dimension !== 'district' || typeof authorization.target.value !== 'string') {
    throw new Error('[field-worker reach-checks] a per-worker handler was not gated at the district dimension');
  }
  return authorization.target.value;
}

const checkOf = (request: FastifyRequest) => {
  const params = request.params as { fieldWorkerId: string; checkId: string };
  return { fieldWorkerId: ids.fieldWorkerId(params.fieldWorkerId), checkId: params.checkId.toLowerCase() };
};

export function createFieldWorkerReachCheckHandlers(deps: AppDeps) {
  const { tenantWrite } = createFieldWorkerWriteSupport(deps);

  /** `GET …/field-workers/reach-checks` (AC6). */
  async function list(request: FastifyRequest, reply: FastifyReply) {
    const authorization = storedAuthorization(request, FIELD_WORKER_READ_REACH_CHECKS_KEY);
    const { scopeTx, actorId, traceId } = scopeOf(request);
    const q = request.query as FieldWorkerReachChecksQuery;
    try {
      const pariwarId = scopeTx.pariwarId;
      // A bad cursor throws here — before any audit line (400 `field_worker.cursor_invalid`).
      const page = await fieldWorker.listReachChecks(scopeTx.client, {
        pariwarId: ids.pariwarId(pariwarId),
        status: q.status,
        ...(q.district === undefined ? {} : { district: q.district }),
        ...(q.cursor === undefined ? {} : { cursor: q.cursor }),
        limit: q.limit,
      });
      await releaseHookTx(request);
      const enc = withKmsOutageClassification(deps.encryption);
      const out = await audit.withCompensatingAudit(deps.servicePool, {
        auditIntent: {
          pariwarId,
          actorId,
          actorRole: authorization.role,
          action: REACH_CHECKS_READ_ACTION,
          // WHICH lines (and so whose names) the officer saw, in page order (≤ 25 UUIDs ≈ 950 characters < 1,024).
          resourceLocator: `field_worker_reach_checks/${page.items.map((i) => i.checkId).join(',')}`,
          requestPayloadHash: payloadHash({ district: q.district ?? null, status: q.status, cursor: q.cursor ?? null, limit: q.limit }),
          traceId,
        },
        mutate: async (): Promise<FieldWorkerReachChecksPage> => {
          const people = await mapWithConcurrency(page.items, DIRECTORY_DECRYPT_CONCURRENCY, (i) => readMemberName(i.personNameCiphertext, pariwarId, enc));
          const workers = await mapWithConcurrency(page.items, DIRECTORY_DECRYPT_CONCURRENCY, (i) =>
            decryptFieldWorkerField(i.workerNameCiphertext, pariwarId, deps.encryption),
          );
          return {
            items: page.items.map((i, n) => ({
              check_id: i.checkId,
              person_name: people[n] ?? null,
              person_district: i.personDistrict,
              joined_on: i.joinedOn,
              field_worker_id: i.fieldWorkerId,
              field_worker_name: workers[n]!,
              field_worker_state: i.workerState,
              asked_on: i.askedOn,
              status: i.status,
              answer:
                i.answer === null
                  ? null
                  : { outcome: i.answer.outcome, checked_at: i.answer.checkedAt.toISOString(), checked_by_display: i.answer.checkedByDisplay },
            })),
            next_cursor: page.nextCursor,
          };
        },
      });
      return reply.header('Cache-Control', 'no-store').send(out);
    } catch (err) {
      return mapMemberNameError(err);
    }
  }

  /** `GET …/field-workers/reach-checks/count` — ⛔ audited (a count names no one). */
  async function count(request: FastifyRequest, reply: FastifyReply) {
    storedAuthorization(request, FIELD_WORKER_READ_REACH_CHECKS_KEY);
    const { scopeTx } = scopeOf(request);
    const q = request.query as FieldWorkerReachChecksCountQuery;
    const out: FieldWorkerReachChecksCount = {
      open_count: await fieldWorker.countOpenReachChecks(scopeTx.client, {
        pariwarId: ids.pariwarId(scopeTx.pariwarId),
        ...(q.district === undefined ? {} : { district: q.district }),
      }),
    };
    return reply.header('Cache-Control', 'no-store').send(out);
  }

  /**
   * `POST …/:fieldWorkerId/reach-checks/:checkId/close` (AC8; I6) — `open → checked`, once. The officer's display name first (409), with no transaction
   * open; then, on the write's own transaction: the worker re-qualified by the gate's district under `FOR SHARE` (a move, and the worker's own take-back,
   * wait), the PRE-READ (404 unknown or not on the list / 409 already closed, ⛔ line), then ONE line whose `mutate` records the answer and COMMITS.
   */
  async function close(request: FastifyRequest, reply: FastifyReply) {
    const authorization = storedAuthorization(request, FIELD_WORKER_CLOSE_REACH_CHECK_KEY);
    const district = gateDistrict(authorization);
    const { fieldWorkerId, checkId } = checkOf(request);
    const { outcome } = request.body as FieldWorkerReachCheckCloseBody;
    const out = await tenantWrite(
      request,
      (p, a) => `field_worker.close_reach_check:${p}:${a}:${checkId}`,
      async (ctx) => {
        const checkedByDisplay = await getDisplayName(deps.pool, ctx.actorId);
        if (checkedByDisplay === null) throw new AdminDisplayNameMissingError(ctx.actorId);
        return { checkedByDisplay };
      },
      async (ctx, pre): Promise<FieldWorkerReachCheckCloseResult> => {
        const pariwarId = ids.pariwarId(ctx.pariwarId);
        const worker = await fieldWorker.lockFieldWorkerForCodeRead(ctx.scopeTx.tx, pariwarId, fieldWorkerId);
        if (worker === null || worker.district !== district) throw new fieldWorker.FieldWorkerAuthorizationStaleError(fieldWorkerId, district);
        const status = await fieldWorker.getReachCheckStatus(ctx.scopeTx.client, { pariwarId, fieldWorkerId, checkId });
        if (status === null) throw new fieldWorker.FieldWorkerReachCheckNotFoundError(checkId);
        if (status !== 'open') throw new fieldWorker.FieldWorkerReachCheckAlreadyClosedError();
        return audit.withCompensatingAudit(deps.servicePool, {
          auditIntent: {
            pariwarId: ctx.pariwarId,
            actorId: ctx.actorId,
            actorRole: authorization.role,
            action: REACH_CHECK_CLOSED_ACTION,
            resourceLocator: `field_worker/${fieldWorkerId}/reach_check/${checkId}`,
            requestPayloadHash: payloadHash({ check_id: checkId, field_worker_id: fieldWorkerId, outcome }),
            traceId: ctx.traceId,
          },
          mutate: async () => {
            const done = await fieldWorker.closeReachCheck(ctx.scopeTx.client, {
              pariwarId,
              fieldWorkerId,
              checkId,
              outcome,
              checkedBy: ctx.actorId,
              checkedByDisplay: pre.checkedByDisplay,
            });
            await closeScopeTx(ctx.scopeTx, true); // COMMIT — inside `mutate`, so a failed COMMIT writes the compensating line
            return { check_id: checkId, status: 'checked' as const, outcome, checked_at: done.checkedAt.toISOString() };
          },
        });
      },
    );
    return reply.code(200).send(out);
  }

  /** `POST …/:fieldWorkerId/reach-checks/:checkId/mobile` (AC11; `-722` Q2 A) — ONE showing. The transaction only judges and locks: it is rolled back. */
  async function mobile(request: FastifyRequest, reply: FastifyReply) {
    const authorization = storedAuthorization(request, MEMBER_REVEAL_MOBILE_FOR_REACH_CHECK_KEY);
    const district = gateDistrict(authorization);
    const { scopeTx: hookTx, actorId, traceId } = scopeOf(request);
    const p = hookTx.pariwarId;
    const { fieldWorkerId, checkId } = checkOf(request);
    try {
      await releaseHookTx(request);
      const scopeTx = await openScopeTx(deps, p);
      let shown: string;
      try {
        const pariwarId = ids.pariwarId(p);
        const memberId = await fieldWorker.readReachCheckMemberForNumber(scopeTx.client, { pariwarId, fieldWorkerId, checkId, district });
        const ciphertext = await waOptIn.getMemberMobileCiphertext(scopeTx.tx, { pariwarId, memberId });
        const unavailable = (): ApiError => new ApiError(409, 'field_worker.reach_number_unavailable', "This person's number can no longer be shown here");
        if (ciphertext === null) throw unavailable();
        let number: string;
        try {
          number = await decryptMobile(ciphertext, deps.encryption);
        } catch (err) {
          // By class name only (⛔ the ciphertext, ⛔ the member).
          request.log.error({ err: err instanceof Error ? err.name : 'unknown' }, 'field-worker reach-checks: mobile decrypt failed');
          throw new ApiError(503, 'field_worker.decrypt_unavailable', 'The number cannot be read just now — please try again shortly');
        }
        if (number === memberDomain.ANONYMIZED_SENTINEL || number.trim() === '') throw unavailable();
        // The line first, on the audit pool's own connection, while this transaction still holds the person's intake lock.
        let recorded = false;
        try {
          shown = await audit.withCompensatingAudit(deps.servicePool, {
            auditIntent: {
              pariwarId: p,
              actorId,
              actorRole: authorization.role,
              action: REACH_CHECK_NUMBER_SHOWN_ACTION,
              resourceLocator: `member/${memberId}/reach_check/${checkId}`,
              requestPayloadHash: payloadHash({ member_id: memberId, field_worker_id: fieldWorkerId, check_id: checkId }),
              traceId,
            },
            mutate: async () => {
              recorded = true;
              return number;
            },
          });
        } catch (err) {
          if (recorded) throw err;
          request.log.error({ err: err instanceof Error ? err.name : 'unknown' }, 'field-worker reach-checks: the audit line of a showing was not written — nothing returned');
          throw new ApiError(503, 'field_worker.audit_unavailable', 'This could not be recorded, so it was not shown');
        }
      } finally {
        await closeScopeTx(scopeTx, false);
      }
      const out: FieldWorkerReachCheckMobile = { mobile: shown };
      return reply.header('Cache-Control', 'no-store').send(out);
    } catch (err) {
      return mapFieldWorkerError(err);
    }
  }

  return { list, count, close, mobile };
}

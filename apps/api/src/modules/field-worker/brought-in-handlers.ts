// "Members brought in" — Story 13.4 (Task 4; AC1–AC3, AC7, AC8; I4, I5, I8, I9; decisions `2026-12-10-576` QE1 B / QE8 / QE10 / RP1–RP4,
// `2026-11-27-522` F3 A, `2026-12-10-577` Q2 A / Q3 A / Q4 A, `2026-12-10-578` Q1 A / Q2 C).
//
//   · GET …/field-workers/brought-in                   → the counts page (`field_worker.read_brought_in_counts`; district dim. when
//                                                         `?district=` is given, else pariwar — RP2)
//   · GET …/field-workers/brought-in/allocation-flags  → the flags section (`field_worker.read_brought_in`, pariwar dimension — C9)
//   · GET …/field-workers/:fieldWorkerId/brought-in    → one worker's members (`field_worker.read_brought_in`, pariwar dimension — I8)
//
// ⭐ I5 — NOTHING IS RELEASED BEFORE A DURABLE, ACTOR-NAMING AUDIT LINE EXISTS. Each read runs on the hook's scope transaction (the door
//   — `attribution-code-access.ts`; the reach fence keeps every attribution-code read there), RELEASES it, then decrypts inside ONE
//   `audit.withCompensatingAudit` (the intent line first; `…_rolled_back` when the decrypt fails). ⛔ `emit` the read as well (TR8).
//   Locators (≤ 1,024 characters): `field_workers/<the page's worker ids>`; `field_worker/<id>/member_attribution/<the page's attribution
//   ids>` (≈ 993 at 25 — AT THE EDGE, add nothing); `field_workers/allocation-flags` (⛔ the fenced table name, ⛔ 200 ids — they go into
//   the payload hash).
// ⭐ I8 — the drill-down DEPARTS from 13.1d CR24 on purpose: its key is Pariwar-wide, so a worker unknown here (or another Pariwar's,
//   hidden by RLS) is 404 `field_worker.not_found` — answered BEFORE any audit line or decrypt.
// ⭐ RP3 / RP4 — the counts response is a function of the REQUEST (⛔ the role is sniffed); `opens_member_lines` is the PURE twin of the
//   drill-down's gate (`holdsPermission`) — ⛔ a denial event for a District Admin who only reads counts.
// ⭐ QE10 / AC8 — a decrypt failure fails the WHOLE response: the key service ⇒ 503 `field_worker.decrypt_unavailable`; a stored name that
//   cannot be read ⇒ 500 `field_worker.identity_unreadable`. A worker's name through `decryptFieldWorkerField` (mapped by
//   `mapFieldWorkerError`); a MEMBER's name classified the KYC way (13.3b's `people.ts` precedent, F21) with this module's own classes
//   and messages. A decrypted `[anonymized]` is `name: null`, ⛔ a failure.
// ⛔ A name, a code or a member id in any log line, error or audit field other than the locators' ids.

import type {
  FieldWorkerAllocationFlagsPage,
  FieldWorkerBroughtInCounts,
  FieldWorkerBroughtInMembersPage,
  FieldWorkerBroughtInMembersQuery,
  FieldWorkerBroughtInSummary,
  FieldWorkerBroughtInSummaryQuery,
} from '@twt/contracts';
import { audit, encryption, fieldWorker, ids, member as memberDomain } from '@twt/domain';
import { getLogger } from '@twt/logger';
import type { FastifyReply, FastifyRequest } from 'fastify';

import type { AppDeps } from '../../context.js';
import { ApiError, UnauthorizedError } from '../../http-errors.js';
import type { ScopeTx } from '../../types.js';
import { DIRECTORY_DECRYPT_CONCURRENCY, mapWithConcurrency } from '../kyc/bounded-decrypt.js';
import { KmsOutageError, withKmsOutageClassification } from '../kyc/name-render.js';
import { holdsPermission } from '../rbac/index.js';
import {
  listAllocationFlagsForRequest,
  pageBroughtInMembersForRequest,
  summariseBroughtInForRequest,
} from './attribution-code-access.js';
import { mapFieldWorkerError } from './errors.js';
import { decryptFieldWorkerField } from './field-worker-crypto.js';
import { payloadHash, releaseHookTx } from './write-support.js';

/** The per-member lines and the allocation flags (`-522` F3 A's readers) — `pariwar_admin` (+ super_admin). */
export const FIELD_WORKER_READ_BROUGHT_IN_KEY = 'field_worker.read_brought_in';
/** The counts page — `pariwar_admin`, `district_admin` (own district) (+ super_admin). */
export const FIELD_WORKER_READ_BROUGHT_IN_COUNTS_KEY = 'field_worker.read_brought_in_counts';

/** The three chained audit actions (each with the `_rolled_back` twin `withCompensatingAudit` writes). */
export const BROUGHT_IN_SUMMARY_READ_ACTION = 'field_worker.brought_in_summary_read';
export const BROUGHT_IN_MEMBERS_READ_ACTION = 'field_worker.brought_in_members_read';
export const BROUGHT_IN_FLAGS_READ_ACTION = 'field_worker.brought_in_flags_read';

/** The flags section's bound — the domain's clamp (F10). */
const FLAGS_SHOWN = 200;

/** The key service failed while a MEMBER's name was being read (503 — retry helps). */
class BroughtInMemberNameServiceUnavailableError extends Error {
  public readonly name = 'BroughtInMemberNameServiceUnavailableError';
}

/** A member's stored name could not be read (500 — an integrity incident; retry never helps). */
class BroughtInMemberNameUnreadableError extends Error {
  public readonly name = 'BroughtInMemberNameUnreadableError';
  public constructor(public readonly stage: string) {
    super("a member's stored name could not be read");
  }
}

/** Map this module's errors, then the field-worker table's; rethrow anything else unchanged. ⛔ Returns. Exported for Story 13.6a's list. */
export function mapMemberNameError(err: unknown): never {
  if (err instanceof BroughtInMemberNameServiceUnavailableError) {
    throw new ApiError(503, 'field_worker.decrypt_unavailable', 'The names cannot be read just now — please try again shortly');
  }
  if (err instanceof BroughtInMemberNameUnreadableError) {
    // Meant to be loud: logged by class and stage only (⛔ a member, ⛔ a worker, ⛔ a code).
    getLogger().error({ component: 'field-worker brought-in', stage: err.stage }, "a member's stored name could not be read");
    throw new ApiError(500, 'field_worker.identity_unreadable', "A member's stored name cannot be read. Tell the maintainer.");
  }
  return mapFieldWorkerError(err);
}

function scopeOf(request: FastifyRequest): { scopeTx: ScopeTx; actorId: string; traceId: string | null } {
  const scopeTx = request.scopeTx;
  const actorId = request.requestContext.actorId;
  if (!scopeTx || !actorId) throw new UnauthorizedError('Authentication required', 'auth.session_required');
  return { scopeTx, actorId, traceId: request.requestContext.traceId ?? null };
}

/** The VERIFIED result the gate stored for `key` — ⛔ recomputed; a missing one is a route registered without its gate (500). */
function storedRole(request: FastifyRequest, key: string): string {
  const authorization = request.authorizations?.[key];
  if (authorization === undefined) throw new Error(`[field-worker brought-in] a read ran without the ${key} gate`);
  return authorization.role;
}

/** The domain's counts → the wire's (the 13.3b-family fields stay in the domain — the lockstep's, ⛔ shown). */
function wireCounts(c: {
  usedCode: number;
  joined: number;
  joinedIdentityChecked: number;
  feeWithin30Days: number;
  joinedFirstContribution: number;
  meetsAll: number;
  canStillMeet: number;
  canNoLongerMeet: number;
}): FieldWorkerBroughtInCounts {
  return {
    used_code: c.usedCode,
    joined: c.joined,
    joined_identity_checked: c.joinedIdentityChecked,
    fee_within_30_days: c.feeWithin30Days,
    joined_first_contribution: c.joinedFirstContribution,
    meets_all: c.meetsAll,
    can_still_meet: c.canStillMeet,
    can_no_longer_meet: c.canNoLongerMeet,
  };
}

/** I5 of 13.3b — the stored name, display whitespace collapsed; the erasure placeholder is `null`. */
function displayName(stored: string): string | null {
  if (stored === memberDomain.ANONYMIZED_SENTINEL) return null;
  return stored.trim().replace(/\s+/g, ' ');
}

/**
 * A MEMBER's stored name, whole — `null` with none, or for one who was erased. Classified the KYC way; its failures are `mapMemberNameError`'s. `enc` is the
 * `withKmsOutageClassification` wrapper. Extracted for its second reader (Story 13.6a's list) — one rule for a member's name on the officers' pages.
 */
export async function readMemberName(ciphertext: string | null, pariwarId: string, enc: ReturnType<typeof withKmsOutageClassification>): Promise<string | null> {
  if (ciphertext === null) return null;
  let stored: string;
  try {
    stored = await encryption.decryptKycField(ciphertext, pariwarId, enc);
  } catch (e) {
    if (e instanceof KmsOutageError) throw new BroughtInMemberNameServiceUnavailableError('key service unavailable', { cause: e });
    throw new BroughtInMemberNameUnreadableError(e instanceof Error ? e.name : 'unknown');
  }
  return displayName(stored);
}

export function createFieldWorkerBroughtInHandlers(deps: AppDeps) {
  /** RP4 — the drill-down's own question, asked PURELY (⛔ a denial event, ⛔ an audit line). */
  const opensMemberLines = holdsPermission(FIELD_WORKER_READ_BROUGHT_IN_KEY);

  /** `GET …/field-workers/brought-in` (AC1) — one `field_worker.brought_in_summary_read` line per page, before any decrypt. */
  async function summary(request: FastifyRequest, reply: FastifyReply) {
    const actorRole = storedRole(request, FIELD_WORKER_READ_BROUGHT_IN_COUNTS_KEY);
    const { scopeTx, actorId, traceId } = scopeOf(request);
    const q = request.query as FieldWorkerBroughtInSummaryQuery;
    try {
      const pariwarId = scopeTx.pariwarId;
      // On the hook's transaction: the grants (RP4) and the read. A bad cursor throws here — before any audit line.
      const opens = await opensMemberLines(request);
      const s = await summariseBroughtInForRequest(request, scopeTx, {
        ...(q.district === undefined ? {} : { district: q.district }),
        ...(q.cursor === undefined ? {} : { cursor: q.cursor }),
        limit: q.limit,
      });
      await releaseHookTx(request);
      const out = await audit.withCompensatingAudit(deps.servicePool, {
        auditIntent: {
          pariwarId,
          actorId,
          actorRole,
          action: BROUGHT_IN_SUMMARY_READ_ACTION,
          // WHICH workers' names the officer saw, in page order (≤ 25 UUIDs ≈ 940 characters < 1,024).
          resourceLocator: `field_workers/${s.workers.map((w) => w.fieldWorkerId).join(',')}`,
          // ⛔ `undefined` in the shape (one constant hash); the cursor is in so two pages differ. Not personal data.
          requestPayloadHash: payloadHash({ district: q.district ?? null, cursor: q.cursor ?? null, limit: q.limit }),
          traceId,
        },
        mutate: async (): Promise<FieldWorkerBroughtInSummary> => {
          const names = await mapWithConcurrency(s.workers, DIRECTORY_DECRYPT_CONCURRENCY, (w) =>
            decryptFieldWorkerField(w.nameCiphertext, pariwarId, deps.encryption),
          );
          return {
            pariwar: s.pariwar === null ? null : wireCounts(s.pariwar),
            districts: s.districts === null ? null : s.districts.map((d) => ({ district: d.district, ...wireCounts(d.counts) })),
            code_not_matched: s.codeNotMatched,
            items: s.workers.map((w, n) => ({
              field_worker_id: w.fieldWorkerId,
              name: names[n]!,
              district: w.district,
              state: w.state,
              ...wireCounts(w.counts),
            })),
            next_cursor: s.nextCursor,
            opens_member_lines: opens,
          };
        },
      });
      return reply.header('Cache-Control', 'no-store').send(out);
    } catch (err) {
      return mapMemberNameError(err);
    }
  }

  /** `GET …/field-workers/:fieldWorkerId/brought-in` (AC2) — one `field_worker.brought_in_members_read` line, before any decrypt. */
  async function members(request: FastifyRequest, reply: FastifyReply) {
    const actorRole = storedRole(request, FIELD_WORKER_READ_BROUGHT_IN_KEY);
    const { scopeTx, actorId, traceId } = scopeOf(request);
    const fieldWorkerId = ids.fieldWorkerId((request.params as { fieldWorkerId: string }).fieldWorkerId);
    const q = request.query as FieldWorkerBroughtInMembersQuery;
    try {
      const pariwarId = scopeTx.pariwarId;
      // I8 — existence first (RLS hides another Pariwar's): 404, ⛔ an audit line, ⛔ a decrypt.
      const notFound = (): ApiError => new ApiError(404, 'field_worker.not_found', 'This field worker was not found');
      if ((await fieldWorker.getFieldWorker(scopeTx.tx, ids.pariwarId(pariwarId), fieldWorkerId)) === null) throw notFound();
      // The lines, the worker's name ciphertext and code, the Pariwar's name — all on the scope transaction, BEFORE it is released.
      const page = await pageBroughtInMembersForRequest(request, scopeTx, {
        fieldWorkerId,
        status: q.status,
        ...(q.cursor === undefined ? {} : { cursor: q.cursor }),
        limit: q.limit,
      });
      if (page === null) throw notFound();
      await releaseHookTx(request);
      const attributionIds = page.lines.map((l) => l.attributionId);
      const enc = withKmsOutageClassification(deps.encryption);
      const out = await audit.withCompensatingAudit(deps.servicePool, {
        auditIntent: {
          pariwarId,
          actorId,
          actorRole,
          action: BROUGHT_IN_MEMBERS_READ_ACTION,
          // "Who saw this member's line" is answerable from the row (≤ 25 UUIDs — ≈ 993 characters, AT THE EDGE: add nothing — TR15).
          resourceLocator:
            attributionIds.length === 0 ? `field_worker/${fieldWorkerId}` : `field_worker/${fieldWorkerId}/member_attribution/${attributionIds.join(',')}`,
          requestPayloadHash: payloadHash({ status: q.status, cursor: q.cursor ?? null, limit: q.limit, attribution_ids: attributionIds }),
          traceId,
        },
        mutate: async (): Promise<FieldWorkerBroughtInMembersPage> => {
          const workerName = await decryptFieldWorkerField(page.fieldWorkerNameCiphertext, pariwarId, deps.encryption);
          const names = await mapWithConcurrency(page.lines, DIRECTORY_DECRYPT_CONCURRENCY, (l) => readMemberName(l.nameCiphertext, pariwarId, enc));
          return {
            field_worker_name: workerName,
            field_worker_code: page.fieldWorkerCode,
            pariwar_name: page.pariwarName,
            items: page.lines.map((l, n) => ({
              attribution_id: l.attributionId,
              name: names[n] ?? null,
              district: l.district,
              joined_on: l.joinedOn,
              fee_paid: l.feePaid,
              fee_paid_on: l.feePaidOn,
              fee_within_30_days: l.feeWithin30Days,
              identity_checked: l.identityChecked,
              first_contribution: l.firstContribution,
              standing: l.standing,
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

  /** `GET …/field-workers/brought-in/allocation-flags` (AC7) — the newest 200 flags; one `field_worker.brought_in_flags_read` line. */
  async function flags(request: FastifyRequest, reply: FastifyReply) {
    const actorRole = storedRole(request, FIELD_WORKER_READ_BROUGHT_IN_KEY);
    const { scopeTx, actorId, traceId } = scopeOf(request);
    try {
      const pariwarId = scopeTx.pariwarId;
      const rows = await listAllocationFlagsForRequest(request, scopeTx, { limit: FLAGS_SHOWN });
      await releaseHookTx(request);
      const flagIds = rows.map((r) => r.flagId);
      const out = await audit.withCompensatingAudit(deps.servicePool, {
        auditIntent: {
          pariwarId,
          actorId,
          actorRole,
          action: BROUGHT_IN_FLAGS_READ_ACTION,
          // ⛔ the flag ids (200 ≈ 7,400 characters > 1,024) and ⛔ the fenced table name — the ids are hashed below.
          resourceLocator: 'field_workers/allocation-flags',
          requestPayloadHash: payloadHash({ flag_ids: [...flagIds].sort() }),
          traceId,
        },
        mutate: async (): Promise<FieldWorkerAllocationFlagsPage> => ({
          flags: rows.map((r) => ({
            flag_id: r.flagId,
            attempts: r.attempts,
            actor_display: r.actorDisplay,
            flagged_at: r.flaggedAt.toISOString(),
          })),
          at_limit: rows.length === FLAGS_SHOWN,
        }),
      });
      return reply.header('Cache-Control', 'no-store').send(out);
    } catch (err) {
      return mapMemberNameError(err);
    }
  }

  return { summary, members, flags };
}

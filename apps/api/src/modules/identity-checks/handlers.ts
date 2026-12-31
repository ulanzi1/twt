// Staff check a TYPED-IN identity while the member is alive — Story 3.13 (Task 3.4; DL4–DL9, DL11, DL13; AC8–AC12).
//
//   · GET  …/admin/members/identity-checks                  — the QUEUE (DL11; ⛔ PII) — `member.reveal_mobile_for_identity_check`
//   · GET  …/admin/members/:memberId/identity-check         — the DETAIL (DL8; one audited view) — `member.validate_identity`
//   · POST …/admin/members/:memberId/identity-check         — RECORD the act (DL1–DL3; Idempotency-Key) — `member.validate_identity`
//   · POST …/admin/members/:memberId/identity-check/mobile  — the full number, ONE audited press (DL6a) — the reveal key
//
// `2026-11-25-502` Q1 A (Trustee-ratified): an original government photo ID, in person or on a video call; *"nothing is
// copied or kept"*. Q3 B (widened): staff see the member's number *"for this purpose"*, one press at a time, every showing
// audited — ⛔ the number in the line (the `-328` rule). "For this purpose" is STRUCTURAL: the press is refused unless the
// member is awaiting a check right now (DL4), and under a standing death report (the DL5 lock, FIRST).
//
// ⭐ Decrypt-after-authorize: every route's chain has already held its key at the member's (or the caller's) scope.
// ⭐ Mutations audit AFTER the transaction closes; ⛔ a name, a date of birth, the note or the number in any audit line.
// ⭐ A DISCLOSURE (the detail's one view, the number's one showing) is audited FIRST: the line is PERSISTED (awaited) before the
//    identity or the number is returned, and a line that cannot be written is a 503 and ⛔ the data (`2026-11-26-504` item 2).
// ⚠ ⛔ CI gate scans this module (F7b) — the human-actor chain on each route is proved by its own API tests (AC12).

import type {
  IdentityCheckAadhaarDestroyRequest,
  IdentityCheckAadhaarDestroyResponse,
  IdentityCheckDetailResponse,
  IdentityCheckDocumentsReviewRequest,
  IdentityCheckHistoryEntry,
  IdentityCheckMobileResponse,
  IdentityCheckQueueQuery,
  IdentityCheckQueueResponse,
  IdentityCheckRecordRequest,
  IdentityCheckRecordResponse,
  IdentityDocumentLinkResponse,
} from '@twt/contracts';
import { IDENTITY_DOCUMENT_URL_TTL_SECONDS } from '@twt/contracts';
import { IDENTITY_CHECK_ERROR_CODES as CODES } from '@twt/contracts';
import { audit as auditDomain, claim, idempotency, ids, kyc, member as memberDomain, rbac, waOptIn } from '@twt/domain';
import type { FastifyReply, FastifyRequest } from 'fastify';

import { authEventToAuditInput } from '../../audit/audit-log-sink.js';
import type { AppDeps } from '../../context.js';
import {
  AdminDisplayNameMissingError,
  BadRequestError,
  ConflictError,
  NotFoundError,
  ServiceUnavailableError,
  UnauthorizedError,
} from '../../http-errors.js';
import { getDisplayName } from '../auth/admin/admin-auth.repo.js';
import { emitAuthAudit } from '../auth/shared/audit.js';
import { decryptMobile, maskMobile } from '../auth/shared/mobile-index.js';
import { decryptKycField } from '../kyc/kyc-crypto.js';
import { readAfterAmbiguousCommit } from '../../lib/intake-readback.js';
import { closeScopeTx, openScopeTx } from '../multi-tenant/scope-tx.js';
import { loadActorGrants } from '../rbac/index.js';
import { decryptIdentityDocumentKey } from '../kyc-documents/crypto.js';
import { askPhotoStore } from '../registration-draft/photo-objects.js';
import { decryptIdentityCheckNote, encryptIdentityCheckNote } from './crypto.js';

/** DL6 — the CHECK key: the detail and the record (`district_admin`, `pariwar_admin`; + derived super_admin). */
export const VALIDATE_IDENTITY_KEY = 'member.validate_identity';
/** DL6a — the REVEAL key: the number press AND the queue (DA, PA, verifier, helpline; + derived super_admin). */
export const REVEAL_MOBILE_KEY = 'member.reveal_mobile_for_identity_check';

/** How long a record's idempotency claim is held — the personal-event precedent. */
const RECORD_IDEMPOTENCY_TTL_SECONDS = 300;

type Log = FastifyRequest['log'];
type RefusalReason = memberDomain.IdentityValidationRefusedError['reason'];

function scopeOf(request: FastifyRequest) {
  const scopeTx = request.scopeTx;
  const actorId = request.requestContext.actorId;
  if (!scopeTx || !actorId) throw new UnauthorizedError('Authentication required', 'auth.session_required');
  return { scopeTx, actorId, p: scopeTx.pariwarId, pariwarId: ids.pariwarId(scopeTx.pariwarId) };
}

const locator = (memberId: string) => `member:${memberId.toLowerCase()}`;
const shortId = (memberId: string) => memberId.toLowerCase().replace(/-/g, '').slice(0, 8);

/** The staff words of each refusal — the API message (the admin shows its own DL12 lines by CODE). ⛔ A name or a number. */
const REFUSAL_MESSAGES: Record<RefusalReason, string> = {
  not_found: 'Member not found',
  invalid_shape: 'The identity check does not fit together. Open it again.',
  not_eligible: 'This member does not need an identity check.',
  death_reported: 'The Trust has been told this member has died. Their identity is checked on the claim instead.',
};

/** Map a refusal onto HTTP: `identity_validation.<reason>` — 404 `not_found`, 400 `invalid_shape`, else 409. */
function translate(err: unknown): never {
  if (err instanceof memberDomain.IdentityValidationRefusedError) {
    const code = `identity_validation.${err.reason}`;
    const message = REFUSAL_MESSAGES[err.reason];
    if (err.reason === 'not_found') throw new NotFoundError(message, code);
    if (err.reason === 'invalid_shape') throw new BadRequestError(message, code);
    throw new ConflictError(message, code);
  }
  if (err instanceof memberDomain.MemberStreamConcurrencyError || isOneLiveViolation(err)) {
    throw new ConflictError('The member changed while the identity check was being recorded — please try again', CODES.concurrent);
  }
  throw err;
}

/** A 23505 on 0218's one-live index (drizzle wraps the driver error; the SQLSTATE may be on `.cause`). */
function isOneLiveViolation(err: unknown): boolean {
  if (typeof err !== 'object' || err === null) return false;
  const e = err as { code?: unknown; constraint?: unknown; cause?: { code?: unknown; constraint?: unknown } | null };
  return (e.code ?? e.cause?.code) === '23505' && (e.constraint ?? e.cause?.constraint) === 'member_identity_validations_one_live_per_member_uq';
}

/**
 * The REVEAL's refusal (`2026-11-26-504` item 4): a death claim is answered with the SAME generic `not_eligible` as every other
 * member who is not awaiting a check — verifiers and helpline operators are ⛔ told a claim stands. The audit line's CONTEXT
 * carries the real reason (`auditReason` is read off the ORIGINAL error); the DA / PA detail keeps its banner (DL5).
 * ⚠ (`2026-11-26-505` item 2) The house sink persists a context ONLY as `request_payload_hash` (an unsalted sha256 of its
 * canonical JSON — `audit_log_entries` has ⛔ context column), so the reason is READ BACK by hashing each candidate context over
 * the closed reason list and matching the stored hash — ⛔ by a plain query. The API spec does exactly that on the persisted row.
 */
function translateForReveal(err: unknown): never {
  if (err instanceof memberDomain.IdentityValidationRefusedError && err.reason === 'death_reported') {
    throw new ConflictError(REFUSAL_MESSAGES.not_eligible, CODES.notEligible);
  }
  return translate(err);
}

/** The bounded reason code a refusal is audited with — ⛔ a message with data in it. In lockstep with `translate`. */
function auditReason(err: unknown): string {
  if (err instanceof memberDomain.IdentityValidationRefusedError) return err.reason;
  if (err instanceof memberDomain.MemberStreamConcurrencyError || isOneLiveViolation(err)) return 'concurrent';
  return err instanceof Error ? err.name : 'unknown';
}

export function createIdentityCheckHandlers(deps: AppDeps) {
  const enc = deps.encryption;
  const idempotencyStore = idempotency.createKeyedStore(deps.pool);

  /** Best-effort audit emit: a failed audit write must ⛔ turn a committed act into a 500, or mask a refusal. */
  function audit(request: FastifyRequest, type: Parameters<typeof emitAuthAudit>[2], fields: Parameters<typeof emitAuthAudit>[3]): void {
    try {
      emitAuthAudit(deps, request, type, fields);
    } catch (err) {
      request.log.error({ err: err instanceof Error ? err.name : 'unknown' }, 'identity-check: audit emit failed');
    }
  }

  /**
   * ⭐ A DISCLOSURE's audit line (`2026-11-26-504` item 2). DL8 names the AWAITED `audit.writeAuditEntry` precedent
   * (`adminMemberSearch`) and `-502` item 5 says *"every showing is recorded"*: the line is PERSISTED before the identity or
   * the number leaves the server, and when it cannot be written the answer is a 503 and ⛔ the data (the decrypted value is
   * dropped with the exception). ⛔ The best-effort `audit` above would have shown the number and lost the line. The row is
   * the sink's own (`authEventToAuditInput`), so the two kinds of line cannot drift apart.
   */
  async function auditDisclosure(
    request: FastifyRequest,
    type: Parameters<typeof emitAuthAudit>[2],
    fields: { actorId: string; pariwarId: string; resourceLocator: string; context: Record<string, unknown> },
    unavailableMessage = 'This could not be recorded, so it was not shown.',
  ): Promise<void> {
    try {
      await auditDomain.writeAuditEntry(
        deps.servicePool,
        authEventToAuditInput({
          type,
          actorId: fields.actorId,
          pariwarId: fields.pariwarId,
          traceId: request.requestContext.traceId,
          context: fields.context,
          resourceLocator: fields.resourceLocator,
          at: deps.clock(),
        }),
      );
    } catch (err) {
      request.log.error(
        { err: err instanceof Error ? err.name : 'unknown' },
        'identity-check: the audit line of a disclosure was not written — nothing returned',
      );
      throw new ServiceUnavailableError(unavailableMessage, CODES.auditUnavailable);
    }
  }

  /**
   * The typed-in identity of a member awaiting a check, decrypted (DL8; `2026-11-26-504` item 1). The name and the date of birth
   * MUST be readable, and a photo that exists MUST decrypt: staff compare the original ID with these, and a blank beside a live
   * "Confirm identity" (irreversible, DL10) is how someone confirms against nothing. ⛔ A field degrading to `null` — an
   * unreadable field is a 503, logged by class name only (⛔ the ciphertext, ⛔ the value). A photo may be ABSENT (it is optional).
   */
  async function readTypedInIdentity(
    kyc: { nameCiphertext: string | null; dobCiphertext: string | null; photoCiphertext: string | null },
    p: string,
    log: Log,
  ): Promise<{ name: string; date_of_birth: string; photo: string | null }> {
    const unreadable = (field: string, err?: unknown): ServiceUnavailableError => {
      log.error({ err: err instanceof Error ? err.name : 'none', field }, 'identity-check: a typed-in field could not be read');
      return new ServiceUnavailableError('The typed-in details could not be read.', CODES.identityUnreadable);
    };
    const open = async (ct: string | null, field: string): Promise<string | null> => {
      if (ct === null) return null;
      let value: string;
      try {
        value = await decryptKycField(ct, p, enc);
      } catch (err) {
        throw unreadable(field, err);
      }
      // An erased or EMPTY value reads as absent — the contract's `name` / `date_of_birth` are non-empty strings (R3-P7), so an
      // empty one is the same 503 as a missing one, ⛔ a 500 from the response schema.
      return value === memberDomain.ANONYMIZED_SENTINEL || value.trim() === '' ? null : value;
    };
    const name = await open(kyc.nameCiphertext, 'name');
    const dob = await open(kyc.dobCiphertext, 'dob');
    const photo = await open(kyc.photoCiphertext, 'photo');
    if (name === null) throw unreadable('name');
    if (dob === null) throw unreadable('dob');
    return { name, date_of_birth: dob, photo };
  }

  /** Does the caller hold `key` at any of its OWN grants in this Pariwar? (The queue's `can_check`.) */
  async function holdsAnywhereHere(request: FastifyRequest, key: string): Promise<boolean> {
    const { scopeTx, actorId } = scopeOf(request);
    const grants = request.scopeGrants ?? (await loadActorGrants(scopeTx, actorId));
    return grants.some(
      (g) =>
        g.pariwarId === scopeTx.pariwarId &&
        rbac.hasPermission([g], key, { dimension: g.scopeDimension, value: g.scopeValue, pariwarId: g.pariwarId }),
    );
  }

  /**
   * RECORD an act (DL13), shared by 3.13's route A and Story 3.16's E review (each with its own Idempotency-Key namespace and
   * `route`): the idempotency claim → the scope tx opened INSIDE the try → COMMIT → the claim is no longer released (`settled`) →
   * the audit line → THEN `recordResult`, whose failure is logged and ⛔ a 500 ([[project_idempotent_write_handler_shape]];
   * `2026-11-26-504`, code review P13). Lifted out of `postRecord` unchanged (Story 3.16).
   */
  async function recordAct(
    request: FastifyRequest,
    reply: FastifyReply,
    act: {
      readonly idemPrefix: string;
      readonly outcome: IdentityCheckRecordRequest['outcome'];
      readonly evidenceKind: memberDomain.IdentityValidationShape['evidenceKind'];
      readonly documentKind: memberDomain.IdentityValidationShape['documentKind'];
      readonly notConfirmedReason: memberDomain.IdentityValidationShape['notConfirmedReason'];
      readonly note: string | undefined;
    } & (
      | { readonly route: 'in_person' | 'destroy' }
      // Story 3.16a DL6 (I4) — the review names the set staff saw.
      | { readonly route: 'uploaded_documents'; readonly reviewedSetId: string }
    ),
  ): Promise<IdentityCheckRecordResponse> {
      const { actorId, p, pariwarId } = scopeOf(request);
      const { memberId } = request.params as { memberId: string };
      const raw = request.headers['idempotency-key'];
      const key = (Array.isArray(raw) ? raw[0] : raw)?.trim();
      if (!key) throw new BadRequestError('An Idempotency-Key header is required', CODES.idempotencyKeyRequired);

      const idemKey = `${act.idemPrefix}:${p}:${memberId.toLowerCase()}:${actorId}:${key}`;
      const claimed = await idempotencyStore.claim(idemKey, RECORD_IDEMPOTENCY_TTL_SECONDS);
      if (claimed === 'already_claimed') {
        const stored = await idempotencyStore.getResult(idemKey);
        if (stored !== null) {
          void reply.status(200);
          return stored as IdentityCheckRecordResponse;
        }
        throw new ConflictError('A request with this Idempotency-Key is already in progress — please wait and retry', CODES.idempotencyInProgress);
      }

      let settled = false;
      try {
        let result: memberDomain.RecordIdentityValidationResult | undefined;
        let failure: unknown;
        try {
          const display = await getDisplayName(deps.pool, actorId);
          if (display == null || display.trim() === '') throw new AdminDisplayNameMissingError(actorId);
          const notePlain = act.note !== undefined && act.note !== '' ? act.note : null;
          const shape = {
            outcome: act.outcome,
            evidenceKind: act.evidenceKind,
            documentKind: act.documentKind,
            notConfirmedReason: act.notConfirmedReason,
          };
          // The SHAPE first — before anything is encrypted or read (the writer's own step 0, the same function).
          const problem = memberDomain.identityValidationShapeProblem({ ...shape, noteCiphertext: notePlain });
          if (problem !== null) throw new memberDomain.IdentityValidationRefusedError(memberId, 'invalid_shape', problem);
          const noteCiphertext = notePlain !== null ? await encryptIdentityCheckNote(notePlain, p, enc) : null;

          const scopeTx = await openScopeTx(deps, p);
          let ok = false;
          try {
            const common = { ...shape, noteCiphertext, pariwarId, memberId: ids.memberId(memberId), actorId, actorDisplay: display };
            result = await memberDomain.recordIdentityValidation(
              scopeTx.client,
              act.route === 'uploaded_documents'
                ? { ...common, route: 'uploaded_documents', reviewedSetId: act.reviewedSetId }
                : { ...common, route: act.route },
            );
            ok = true;
          } finally {
            await closeScopeTx(scopeTx, ok);
          }
        } catch (err) {
          failure = err;
        }

        if (failure !== undefined || result === undefined) {
          audit(request, 'admin_identity_check.identity_check_rejected', {
            actorId,
            pariwarId: p,
            resourceLocator: locator(memberId),
            context: { member_id: memberId.toLowerCase(), outcome: act.outcome, reason: auditReason(failure) },
          });
          return translate(failure);
        }

        const response: IdentityCheckRecordResponse = {
          validation_id: result.validationId,
          outcome: result.outcome,
          superseded_validation_id: result.supersededValidationId,
          state: result.state,
          kyc_completed: result.kycCompleted,
        };
        // ⭐ COMMITTED (`2026-11-26-504`, code review P13): from here the claim is ⛔ released — a retry must not re-run an act that
        // landed — and the audit line goes out STRAIGHT after the COMMIT, before the idempotency result is stored, so a failing
        // `recordResult` can neither lose the line nor turn a committed act into a 500.
        settled = true;
        // ⛔ The note, the reason's words, a name. The outcome and the reason CODE are the record's.
        audit(request, 'admin_identity_check.identity_check_recorded', {
          actorId,
          pariwarId: p,
          resourceLocator: locator(memberId),
          context: {
            member_id: memberId.toLowerCase(),
            validation_id: result.validationId,
            outcome: result.outcome,
            evidence_kind: act.evidenceKind,
            document_kind: act.documentKind,
            not_confirmed_reason: act.notConfirmedReason,
            superseded_validation_id: result.supersededValidationId,
            kyc_completed: result.kycCompleted,
          },
        });
        try {
          await idempotencyStore.recordResult(idemKey, response);
        } catch (err) {
          // The act and its audit line are done; only a REPLAY of this key is affected (it answers "in progress" until the hold ends).
          request.log.error({ err: err instanceof Error ? err.name : 'unknown' }, 'identity-check: idempotency result not stored');
        }
        void reply.status(201);
        return response;
      } finally {
        // Any failure after the claim releases it, so the SAME key can be retried at once.
        if (!settled) await idempotencyStore.release(idemKey).catch(() => undefined);
      }
    }

  return {
    /**
     * GET — the QUEUE (DL11; `2026-11-26-504` item 3: a member with a death claim is ⛔ listed, and `has_more` says another page
     * follows). Gated on the caller's OWN scope for the reveal key (every holder of the check key holds it
     * too); a district caller's page is pushed into SQL, then EVERY row is kept only if the caller's grant scope contains
     * the member's district target (the per-member gate's predicate). ⛔ PII, ⛔ decrypt — so ⛔ audit line.
     */
    async getQueue(request: FastifyRequest, reply: FastifyReply): Promise<IdentityCheckQueueResponse> {
      const { scopeTx, pariwarId, p } = scopeOf(request);
      // Staff-only member metadata (ids, districts, dates, outcomes): ⛔ cached by the browser or an intermediary (code review
      // R3-P11), on every answer — the empty one included.
      void reply.header('cache-control', 'no-store');
      const q = request.query as IdentityCheckQueueQuery;
      const scope = request.identityCheckScope;
      if (!scope || scope.value === null) return { entries: [], can_check: false, has_more: false };
      const page = await memberDomain.listIdentityCheckQueuePage(scopeTx.tx, pariwarId, {
        at: deps.clock(),
        district: scope.dimension === 'district' ? scope.value : null,
        ...(q.limit !== undefined ? { limit: q.limit } : {}),
        ...(q.offset !== undefined ? { offset: q.offset } : {}),
      });
      const grantScope: rbac.GrantScope = { dimension: scope.dimension, value: scope.value };
      const kept = page.entries.filter((r) =>
        rbac.scopeContains(
          grantScope,
          r.district !== null ? { dimension: 'district', value: r.district } : { dimension: 'pariwar', value: p },
        ),
      );
      return {
        entries: kept.map((r) => ({
          member_id: r.memberId,
          short_member_id: shortId(r.memberId),
          signed_up_at: r.signedUpAt.toISOString(),
          state: r.state as 'lock-in' | 'pending-valid',
          district: r.district,
          latest_outcome: r.latestOutcome,
          latest_decided_at: r.latestDecidedAt?.toISOString() ?? null,
          attempt_count: r.attemptCount,
          route: r.documentsHeld ? 'documents' : 'typed',
          new_set_to_check: r.newPhotos,
        })),
        can_check: await holdsAnywhereHere(request, VALIDATE_IDENTITY_KEY),
        has_more: page.hasMore,
      };
    },

    /**
     * GET — the DETAIL (DL8; `2026-11-26-504` item 1). Decrypts the typed-in name, date of birth and photo ONLY while a check is
     * AWAITED (the forms' own predicate: DL4-eligible, no death claim standing) — for every other member the detail shows the
     * state, the posting and the history, ⛔ the identity, ⛔ the number — and ONLY the live act's note; the mobile is MASKED (the
     * full number is the reveal press). An unreadable field is a 503. ONE audit line per view, PERSISTED before anything is returned. An
     * anonymized member shows ⛔ identity.
     */
    async getDetail(request: FastifyRequest, reply: FastifyReply): Promise<IdentityCheckDetailResponse> {
      const { scopeTx, actorId, pariwarId, p } = scopeOf(request);
      const { memberId } = request.params as { memberId: string };
      const mid = ids.memberId(memberId);
      const d = await memberDomain.readIdentityCheckDetail(scopeTx.tx, pariwarId, mid, deps.clock());
      if (!d) throw new NotFoundError('Member not found', CODES.notFound);
      const anonymized = d.state === 'anonymized';
      const awaited = d.ineligibility === null && !d.deathReported;

      const identity = !anonymized && d.kyc !== null && awaited ? await readTypedInIdentity(d.kyc, p, request.log) : null;
      // The masked number follows the identity: shown only while a check is AWAITED (`2026-11-26-504` item 1) — a member who
      // needs no check, or has a death claim standing, has nothing for staff to arrange.
      let maskedMobile: string | null = null;
      if (!anonymized && awaited) {
        const ct = await waOptIn.getMemberMobileCiphertext(scopeTx.tx, { pariwarId, memberId: mid });
        if (ct !== null) {
          try {
            maskedMobile = maskMobile(await decryptMobile(ct, enc));
          } catch (err) {
            request.log.error({ err: err instanceof Error ? err.name : 'unknown' }, 'identity-check: mobile decrypt failed');
          }
        }
      }
      let liveNote: string | null = null;
      if (d.liveNoteCiphertext !== null) {
        try {
          const v = await decryptIdentityCheckNote(d.liveNoteCiphertext, p, enc);
          liveNote = v === memberDomain.ANONYMIZED_SENTINEL ? null : v;
        } catch (err) {
          request.log.error({ err: err instanceof Error ? err.name : 'unknown' }, 'identity-check: note decrypt failed');
        }
      }

      // ⭐ WHO opened WHOSE typed-in identity — ⛔ the identity itself, ⛔ the note, ⛔ the number. PERSISTED first (item 2):
      // `identity_opened` is true only when the name and date of birth were actually read.
      await auditDisclosure(request, 'admin_identity_check.identity_check_read', {
        actorId,
        pariwarId: p,
        resourceLocator: locator(memberId),
        context: {
          member_id: memberId.toLowerCase(),
          identity_opened: identity !== null,
          live_validation_id: d.history.find((h) => h.live)?.validationId ?? null,
          eligible: d.ineligibility === null,
          death_reported: d.deathReported,
        },
      });

      const history: IdentityCheckHistoryEntry[] = d.history.map((h) => ({
        validation_id: h.validationId,
        outcome: h.outcome,
        evidence_kind: h.evidenceKind,
        document_kind: h.documentKind,
        not_confirmed_reason: h.notConfirmedReason,
        decided_by_display: h.decidedByDisplay,
        decided_at: h.decidedAt.toISOString(),
        live: h.live,
        note: h.live ? liveNote : null,
      }));
      // Story 3.16 (DL9 (a), DL8a) — the HELD photos of the SUBMITTED set the reach rule admits (any state but `anonymized`;
      // under a standing death report the Aadhaar photo only), ⛔ bytes; and whether the E form is shown.
      const set = anonymized ? null : await kyc.readSubmittedIdentityDocumentSet(scopeTx.tx, pariwarId, mid);
      const reachableOf = (s: { readonly documents: readonly kyc.IdentityDocumentCopy[] }) =>
        kyc
          .heldCopies(s)
          .filter((c) => kyc.identityDocumentAccessIneligibility({ state: d.state, deathReported: d.deathReported, kind: c.kind }) === null)
          .map((c) => ({ document_id: c.documentId, kind: c.kind, captured_at: c.capturedAt.toISOString() }));
      const reachable = set === null ? [] : reachableOf(set);
      // Story 3.16a (DL7 (b)) — the EARLIER sets' held photos under the same reach rule; a set with none to show is left out.
      const earlier = anonymized ? [] : await kyc.readEarlierIdentityDocumentSets(scopeTx.tx, pariwarId, mid);
      const earlierDocuments = earlier
        .map((e) => ({ set_id: e.setId, sent_at: e.submittedAt.toISOString(), documents: reachableOf(e) }))
        .filter((e) => e.documents.length > 0);
      const documentsReviewable =
        awaited && d.kyc?.verificationStrength === 'documents_uploaded' && set !== null && kyc.holdsEveryKind(set);

      // ⛔ A decrypted identity, a masked number and a note: never cached by the browser or an intermediary.
      void reply.header('cache-control', 'no-store');
      return {
        member_id: memberId.toLowerCase(),
        short_member_id: shortId(memberId),
        state: d.state,
        signed_up_at: d.signedUpAt.toISOString(),
        kyc_source: d.kyc?.source ?? null,
        identity,
        masked_mobile: maskedMobile,
        posting: d.posting ? { district: d.posting.district, workplace_name: d.posting.workplaceName } : null,
        designation: d.designation, // Story 3.20 (`-633` Q3 B) — for every member, as the posting is
        death_reported: d.deathReported,
        eligible: awaited,
        history,
        documents: reachable.length === 0 ? null : reachable,
        documents_set_id: set?.setId ?? null,
        documents_sent_at: set?.submittedAt.toISOString() ?? null,
        earlier_documents: earlierDocuments,
        new_set_to_check: d.newPhotos,
        documents_reviewable: documentsReviewable,
        sent_photos: d.kyc?.verificationStrength === 'documents_uploaded',
      };
    },

    /**
     * POST — RECORD the act (DL13): the idempotency claim → the scope tx opened INSIDE the try → COMMIT → the claim is no
     * longer released (`settled`) → the audit line → THEN `recordResult`, whose failure is logged and ⛔ a 500
     * ([[project_idempotent_write_handler_shape]]; `2026-11-26-504`, code review P13).
     */
    async postRecord(request: FastifyRequest, reply: FastifyReply): Promise<IdentityCheckRecordResponse> {
      const body = request.body as IdentityCheckRecordRequest;
      return recordAct(request, reply, {
        idemPrefix: 'identity_validation.record',
        outcome: body.outcome,
        evidenceKind: body.evidence_kind ?? null,
        documentKind: body.document_kind ?? null,
        notConfirmedReason: body.not_confirmed_reason ?? null,
        note: body.note,
        // Story 3.16 DL2 (h) — route A: the writer refuses `uploaded_documents` and the two upload-only reasons here (400
        // `identity_validation.invalid_shape`); the E review and the destroy act have their own routes.
        route: 'in_person',
      });
    },

    /**
     * Story 3.16 (DL9 (b), DL8a, I6) — ONE photo, as ONE audited 300 s signed link. The same chain and key as the detail; the
     * photo must be HELD in the member's SUBMITTED set (else 404 — a destroyed copy, a draft copy, another member's or another
     * Pariwar's); the death report is read WITHOUT the lock ("a read never takes it") and under a standing report only the
     * AADHAAR photo is served (`-531` Q4 A) — the PAN and the selfie answer the generic 409 `not_eligible` (the `-504` item 4
     * shape), the audit reason keeping `death_reported`. The audit line is PERSISTED before the link is minted (a failed write
     * is a 503 and ⛔ link); an undecryptable key is a 503 on this route (Trap 11); the response is ⛔ cached.
     * ⚠ DELIBERATE — the unlocked death read: a view takes no lock, so a claim filed a moment later can still see one link that was
     * allowed a moment earlier (a link is read-only and lives 300 s). RE-EXAMINE WHEN a link is ever used to authorise a write, or
     * when the Panel rules that a report must also stop a view of the Aadhaar photo (`-531` Q4's legal half — Row 61 (b)).
     */
    async getDocumentLink(request: FastifyRequest, reply: FastifyReply): Promise<IdentityDocumentLinkResponse> {
      const { scopeTx, actorId, pariwarId, p } = scopeOf(request);
      const { memberId, documentId } = request.params as { memberId: string; documentId: string };
      const mid = ids.memberId(memberId);
      const docId = documentId.toLowerCase();
      const refuse = (reason: string, err: Error): never => {
        audit(request, 'admin_identity_check.identity_document_view_rejected', {
          actorId,
          pariwarId: p,
          resourceLocator: locator(memberId),
          context: { member_id: memberId.toLowerCase(), document_id: docId, reason },
        });
        throw err;
      };
      // Story 3.16a (DL2 (d), DL7 (b)) — the photo may be in the CURRENT set or an EARLIER one (both kept, both reachable).
      const set = await kyc.readSubmittedIdentityDocumentSet(scopeTx.tx, pariwarId, mid);
      const earlier = await kyc.readEarlierIdentityDocumentSets(scopeTx.tx, pariwarId, mid);
      const copy =
        [...(set?.documents ?? []), ...earlier.flatMap((e) => e.documents)].find((d) => d.documentId === docId && d.destroyedAt === null) ?? null;
      if (copy === null || copy.storageObjectKeyCiphertext === null) {
        return refuse('not_found', new NotFoundError('Photo not found', CODES.notFound));
      }
      const state = await memberDomain.getCurrentMemberState(scopeTx.tx, mid);
      const deathReported = await claim.isDeathReportStanding(scopeTx.tx, pariwarId, mid);
      const why = kyc.identityDocumentAccessIneligibility({ state, deathReported, kind: copy.kind });
      if (why !== null) return refuse(why, new ConflictError(REFUSAL_MESSAGES.not_eligible, CODES.notEligible));
      let objectKey: string;
      try {
        objectKey = await decryptIdentityDocumentKey(copy.storageObjectKeyCiphertext, p, enc);
      } catch (err) {
        request.log.error({ err: err instanceof Error ? err.name : 'unknown' }, 'identity-check: a photo key could not be decrypted');
        throw new ServiceUnavailableError('This photo could not be opened. Try again later.', CODES.documentUnreadable);
      }
      // ⭐ WHO opened WHICH photo — ⛔ the bytes, ⛔ the key. PERSISTED before the link exists.
      await auditDisclosure(request, 'admin_identity_check.identity_document_viewed', {
        actorId,
        pariwarId: p,
        resourceLocator: locator(memberId),
        context: { member_id: memberId.toLowerCase(), document_id: docId, kind: copy.kind, death_reported: deathReported },
      });
      const url = await askPhotoStore(() => deps.identityDocumentStorage.signedReadUrl(objectKey, IDENTITY_DOCUMENT_URL_TTL_SECONDS));
      void reply.header('cache-control', 'no-store');
      return { url, expires_at: new Date(deps.clock().getTime() + IDENTITY_DOCUMENT_URL_TTL_SECONDS * 1000).toISOString() };
    },

    /**
     * Story 3.16 (DL9 (d)) — the "Check the uploaded photos" form: 3.13's record with the evidence kind FIXED `uploaded_documents`
     * and `route: 'uploaded_documents'` (the writer requires the strength `documents_uploaded` and a submitted set holding every
     * photo, read under the intake lock). The same idempotency, COMMIT-then-audit and refusal mapping as route A.
     */
    async postDocumentsReview(request: FastifyRequest, reply: FastifyReply): Promise<IdentityCheckRecordResponse> {
      const body = request.body as IdentityCheckDocumentsReviewRequest;
      return recordAct(request, reply, {
        idemPrefix: 'identity_validation.documents_review',
        outcome: body.outcome,
        evidenceKind: 'uploaded_documents',
        documentKind: null,
        notConfirmedReason: body.not_confirmed_reason ?? null,
        note: body.note,
        route: 'uploaded_documents',
        // Story 3.16a DL6 (I4) — a decision lands only on the photos staff saw; a set re-sent since ⇒ "the photos changed".
        reviewedSetId: body.set_id,
      });
    },

    /**
     * Story 3.16 (DL8, DL8a) — destroy the Aadhaar photo that shows the whole number. ONE transaction: the intake lock FIRST (a
     * standing death report does NOT refuse this act — `-531` Q4 A); the reach rule (⛔ `anonymized`; the NAMED `document_id` must
     * be a held Aadhaar photo of a SUBMITTED set — the current one or, Story 3.16a DL7 (c), an earlier one — else 409); the copy
     * marked `aadhaar_number_visible`; THEN — only for a CURRENT-set photo (PQ3 A), while the member is awaiting a check
     * and ⛔ death report stands — 3.13's record `not_confirmed` / `uploaded_documents` / `aadhaar_number_visible` (`route:
     * 'destroy'`); otherwise ⛔ record (the member is told nothing — `-531` Q1 (c) A). After COMMIT the object is deleted at once;
     * a failure leaves it to the sweep (`object_deleted: false`). The audit line (⛔ the note, ⛔ the bytes) is awaited after COMMIT —
     * a failed write is a 503 but the destruction stands.
     */
    async postAadhaarDestroy(request: FastifyRequest, reply: FastifyReply): Promise<IdentityCheckAadhaarDestroyResponse> {
      const { actorId, p, pariwarId } = scopeOf(request);
      const { memberId } = request.params as { memberId: string };
      const mid = ids.memberId(memberId);
      const body = request.body as IdentityCheckAadhaarDestroyRequest;
      const raw = request.headers['idempotency-key'];
      const key = (Array.isArray(raw) ? raw[0] : raw)?.trim();
      if (!key) throw new BadRequestError('An Idempotency-Key header is required', CODES.idempotencyKeyRequired);
      const idemKey = `identity_validation.aadhaar_destroy:${p}:${memberId.toLowerCase()}:${actorId}:${key}`;
      const claimed = await idempotencyStore.claim(idemKey, RECORD_IDEMPOTENCY_TTL_SECONDS);
      if (claimed === 'already_claimed') {
        const stored = await idempotencyStore.getResult(idemKey);
        if (stored !== null) {
          void reply.status(200);
          return stored as IdentityCheckAadhaarDestroyResponse;
        }
        throw new ConflictError('A request with this Idempotency-Key is already in progress — please wait and retry', CODES.idempotencyInProgress);
      }
      const rejected = (reason: string): void =>
        audit(request, 'admin_identity_check.identity_document_destroy_rejected', {
          actorId,
          pariwarId: p,
          resourceLocator: locator(memberId),
          context: { member_id: memberId.toLowerCase(), reason },
        });

      let settled = false;
      try {
        const display = await getDisplayName(deps.pool, actorId);
        if (display == null || display.trim() === '') throw new AdminDisplayNameMissingError(actorId);
        let destroyed: kyc.DestroyedCopy | undefined;
        let recordWritten = false;
        let inEarlierSet = false;
        const scopeTx = await openScopeTx(deps, p);
        let ok = false;
        let commitError: unknown;
        try {
          const deathReported = await claim.lockAndReadDeathReport(scopeTx.client, pariwarId, mid);
          if (!(await memberDomain.memberExists(scopeTx.tx, pariwarId, mid))) {
            rejected('not_found');
            throw new NotFoundError('Member not found', CODES.notFound);
          }
          const state = await memberDomain.getCurrentMemberState(scopeTx.tx, mid);
          // Story 3.16a (DL7 (c)) — the NAMED Aadhaar photo, HELD in the current set or an EARLIER one (⛔ a draft's).
          const docId = body.document_id.toLowerCase();
          const set = await kyc.readSubmittedIdentityDocumentSet(scopeTx.tx, pariwarId, mid);
          const inCurrent = set === null ? undefined : kyc.heldCopies(set).find((c) => c.documentId === docId && c.kind === 'aadhaar_masked');
          const inEarlier =
            inCurrent !== undefined
              ? undefined
              : (await kyc.readEarlierIdentityDocumentSets(scopeTx.tx, pariwarId, mid))
                  .flatMap((e) => kyc.heldCopies(e))
                  .find((c) => c.documentId === docId && c.kind === 'aadhaar_masked');
          const aadhaar = inCurrent ?? inEarlier;
          inEarlierSet = inEarlier !== undefined;
          const why = aadhaar === undefined ? 'no_held_aadhaar' : kyc.identityDocumentAccessIneligibility({ state, deathReported, kind: aadhaar.kind });
          if (aadhaar === undefined || why !== null) {
            rejected(why ?? 'no_held_aadhaar');
            throw new ConflictError(REFUSAL_MESSAGES.not_eligible, CODES.notEligible);
          }
          [destroyed] = await kyc.destroyIdentityDocuments(scopeTx.client, {
            pariwarId,
            memberId: mid,
            documentIds: [aadhaar.documentId],
            reason: 'aadhaar_number_visible',
            actorId,
          });
          if (destroyed === undefined) {
            rejected('no_held_aadhaar');
            throw new ConflictError(REFUSAL_MESSAGES.not_eligible, CODES.notEligible);
          }
          // 3.13's record ONLY while the member is awaiting a check (its eligibility rule, ⛔ a death report standing) — and,
          // Story 3.16a PQ3 A (`2026-12-02-547` item 3; `-532` item 9 as amended), ONLY for a photo of the CURRENT set: an EARLIER
          // set's Aadhaar deleted during a check tells the member nothing (the writer's `destroy` EXISTS is the belt).
          const detail = inCurrent === undefined ? null : await memberDomain.readIdentityCheckDetail(scopeTx.tx, pariwarId, mid, deps.clock());
          if (detail !== null && detail.ineligibility === null && !deathReported) {
            await memberDomain.recordIdentityValidation(scopeTx.client, {
              outcome: 'not_confirmed',
              evidenceKind: 'uploaded_documents',
              documentKind: null,
              notConfirmedReason: 'aadhaar_number_visible',
              noteCiphertext: await encryptIdentityCheckNote(body.note, p, enc),
              pariwarId,
              memberId: mid,
              actorId,
              actorDisplay: display,
              route: 'destroy',
            });
            recordWritten = true;
          }
          ok = true;
        } catch (err) {
          if (!(err instanceof NotFoundError) && !(err instanceof ConflictError)) rejected(auditReason(err));
          // The SAME mapping the record routes use (code review R20): a refusal → its code, a concurrent member change or the
          // one-live race → 409 `concurrent` (the claim is released below, so a retry works), anything else rethrown.
          return translate(err);
        } finally {
          try {
            await closeScopeTx(scopeTx, ok);
          } catch (e) {
            // Only a COMMIT can throw here (a ROLLBACK's failure is swallowed): the destruction may have LANDED with its answer lost —
            // read it back below. ⛔ Rethrown from a `finally`.
            commitError = e;
          }
        }
        if (commitError !== undefined) {
          // Code review R4 (the upload's Z1 shape): ONLY a destruction that certainly did not land is an error the caller may retry.
          // If it landed, everything after the COMMIT still happens — the object delete, the audit line, the answer — and the retry
          // of a lost answer would otherwise find no held Aadhaar photo (409) and the audit line would never be written.
          // Code review R30 — the read-back WAITS (bounded) for the member's intake lock the original transaction still holds, and
          // answers for THIS act (the same reason and the same actor): after a COMMIT that really rolled back, another staff
          // member's destroy, a withdrawal, an erasure or the sweep may have marked the same copy — ⛔ that is not this act's landing.
          let landed = false;
          try {
            const gone = destroyed;
            landed =
              gone !== undefined &&
              (await readAfterAmbiguousCommit(deps, p, pariwarId, mid, async (tx) =>
                kyc.destructionIsByThisAct(await kyc.readIdentityDocumentDestruction(tx.tx, pariwarId, gone.documentId), {
                  actorId,
                  reason: 'aadhaar_number_visible',
                }),
              ));
          } catch {
            landed = false; // the read-back failed too: unknown — the caller sees the original failure and may retry (a retry that finds it gone is a 409)
          }
          if (!landed) throw commitError;
        }
        // ⭐ COMMITTED — the destruction stands; from here the claim is ⛔ released.
        settled = true;
        let objectDeleted = false;
        try {
          await deps.identityDocumentStorage.delete(await decryptIdentityDocumentKey(destroyed.storageObjectKeyCiphertext, p, enc));
          const tx = await openScopeTx(deps, p);
          let done = false;
          try {
            objectDeleted = await kyc.recordIdentityDocumentObjectDeleted(tx.tx, pariwarId, destroyed.documentId);
            done = true;
          } finally {
            await closeScopeTx(tx, done);
          }
        } catch (err) {
          objectDeleted = false;
          request.log.warn({ err: err instanceof Error ? err.name : 'unknown' }, 'identity-check: the destroyed photo was not deleted now — the sweep retries it');
        }
        const response: IdentityCheckAadhaarDestroyResponse = { document_id: destroyed.documentId, record_written: recordWritten, object_deleted: objectDeleted };
        // The line (⛔ the note, ⛔ the bytes) — awaited, and written BEFORE the idempotency result is stored (code review R4; the
        // `-504` P13 order `recordAct` follows above): when the write fails the answer is a 503, the destruction stands, and the
        // result is NOT stored — so a replay of the same key is never answered with a 200 for an act whose line was lost. The
        // admin re-reads the detail on any API error, so after that 503 the page already shows the photo gone.
        await auditDisclosure(request, 'admin_identity_check.identity_document_destroyed', {
          actorId,
          pariwarId: p,
          resourceLocator: locator(memberId),
          context: {
            member_id: memberId.toLowerCase(),
            document_id: destroyed.documentId,
            reason: 'aadhaar_number_visible',
            earlier_set: inEarlierSet,
            record_written: recordWritten,
            object_deleted: objectDeleted,
          },
        }, 'The photo was deleted, but the record of it could not be written. Reload the page to see where it stands.');
        try {
          await idempotencyStore.recordResult(idemKey, response);
        } catch (err) {
          request.log.error({ err: err instanceof Error ? err.name : 'unknown' }, 'identity-check: idempotency result not stored');
        }
        void reply.status(200);
        return response;
      } finally {
        if (!settled) await idempotencyStore.release(idemKey).catch(() => undefined);
      }
    },

    /**
     * POST — the member's FULL number, ONE showing (DL6a). ⛔ Idempotency-Key: every press is a separate, audited showing.
     * The death lock FIRST, then DL4, in a transaction of its own (nothing is written; it is rolled back). A death claim is
     * refused with the generic `not_eligible` (`2026-11-26-504` item 4) — the audit line keeps `death_reported`.
     */
    async postRevealMobile(request: FastifyRequest, reply: FastifyReply): Promise<IdentityCheckMobileResponse> {
      const { actorId, p, pariwarId } = scopeOf(request);
      const { memberId } = request.params as { memberId: string };
      const mid = ids.memberId(memberId);
      let mobile: string | undefined;
      let failure: unknown;
      try {
        const scopeTx = await openScopeTx(deps, p);
        try {
          await memberDomain.assertIdentityCheckAwaited(scopeTx.client, pariwarId, mid);
          const ct = await waOptIn.getMemberMobileCiphertext(scopeTx.tx, { pariwarId, memberId: mid });
          if (ct === null) throw new ConflictError("This member's number can no longer be shown here.", CODES.mobileUnavailable);
          let canonical: string;
          try {
            canonical = await decryptMobile(ct, enc);
          } catch (err) {
            // A number that EXISTS but cannot be decrypted (KMS outage, a rotated key, a corrupt ciphertext): a typed 503 and a
            // bounded audit reason (code review R3-P12) — ⛔ an untyped 500, ⛔ the raw error class as the reason. Logged by
            // class name only (⛔ the ciphertext).
            request.log.error({ err: err instanceof Error ? err.name : 'unknown' }, 'identity-check: mobile decrypt failed');
            throw new ServiceUnavailableError('The number could not be read.', CODES.mobileUnreadable);
          }
          if (canonical === memberDomain.ANONYMIZED_SENTINEL || canonical.trim() === '') {
            throw new ConflictError("This member's number can no longer be shown here.", CODES.mobileUnavailable);
          }
          // ⭐ EVERY press — actor, member, time. ⛔ The number (`-328`'s rule). PERSISTED before the number is returned
          // (`2026-11-26-504` item 2; `-502` item 5: "every showing is recorded") — a line that cannot be written is a 503 and
          // ⛔ the number. ⭐ Written WHILE this transaction is still open, so the intake lock it took FIRST is still HELD: a death
          // claim cannot be filed between the check and the showing (the awaited write would otherwise widen that window). ⚠ The
          // line itself goes through the audit pool on its OWN connection (`deps.servicePool`) and commits on its own — it is ⛔
          // part of this (read-only, rolled-back) transaction (code review R3-P14).
          await auditDisclosure(request, 'admin_identity_check.member_mobile_shown', {
            actorId,
            pariwarId: p,
            resourceLocator: locator(memberId),
            context: { member_id: memberId.toLowerCase() },
          });
          mobile = canonical;
        } finally {
          // Read-only: nothing to keep (the advisory lock ends with the transaction).
          await closeScopeTx(scopeTx, false);
        }
      } catch (err) {
        failure = err;
      }
      if (failure !== undefined || mobile === undefined) {
        audit(request, 'admin_identity_check.member_mobile_reveal_rejected', {
          actorId,
          pariwarId: p,
          resourceLocator: locator(memberId),
          // ⚠ The context is persisted ONLY as its hash (`2026-11-26-505` item 2): `reason` is one of a CLOSED list — the
          // refusal reasons, `concurrent`, `mobile_unavailable`, `mobile_unreadable`, `audit_unavailable` — or, for an
          // unexpected failure, its error class name; it is recovered by hashing each candidate `{ member_id, reason }` and
          // matching the stored `request_payload_hash`.
          context: {
            member_id: memberId.toLowerCase(),
            reason:
              failure instanceof ConflictError
                ? 'mobile_unavailable'
                : failure instanceof ServiceUnavailableError
                  ? failure.code === CODES.mobileUnreadable
                    ? 'mobile_unreadable'
                    : 'audit_unavailable'
                  : auditReason(failure),
          },
        });
        if (failure instanceof ConflictError || failure instanceof ServiceUnavailableError) throw failure;
        return translateForReveal(failure);
      }
      void reply.header('cache-control', 'no-store');
      return { mobile };
    },
  };
}

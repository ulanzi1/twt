// Story 6.22c, Task 5 — payment on proof of succession: recording a person, their papers, giving way, and the trustee's yes, no and taking-back
// (AC11–AC13; `2026-12-25-649` Q4, `2026-12-26-651` Q1 (b)). The rules live in `@twt/domain` `claim/succession-persist.ts`.
//
// WHO READS WHAT: the helpline and the trustee read the same record; the trustee's OWN note is ⛔ shown to the helpline. A paper opens through a
// short-lived link, ONE at a time, for the trustee, and every opening is an audit line (AC12).

import { randomUUID } from 'node:crypto';

import {
  CLAIM_DOCUMENT_MAX_BYTES,
  SUCCESSION_PROOF_MIME_TYPES,
  isMemorialTextBlank,
  type DeciderNote,
  type ReadableErasable,
  type SuccessionActResponse,
  type SuccessionDecisionRequest,
  type SuccessionDeclineRequest,
  type SuccessionGivesWayRequest,
  type SuccessionPaperResponse,
  type SuccessionPersonRequest,
  type SuccessionPersonView,
  type SuccessionProofResponse,
  type SuccessionResponse,
} from '@twt/contracts';
import { claim, encryption, ids, rbac } from '@twt/domain';
import type { FastifyReply, FastifyRequest } from 'fastify';

import type { AppDeps } from '../../context.js';
import { AdminDisplayNameMissingError, ApiError, BadRequestError, ConflictError, ForbiddenError, NotFoundError, PayloadTooLargeError, UnsupportedMediaTypeError } from '../../http-errors.js';
import { FILE_REFUSED_MESSAGE, scanUpload, uploadDoor } from '../../lib/scan-upload.js';
import { emitAuthAudit } from '../auth/shared/audit.js';
import { closeScopeTx, openScopeTx } from '../multi-tenant/scope-tx.js';
import { geoTreeResolverForRequest, loadActorGrants } from '../rbac/index.js';
import { SUCCESSION_DECIDE_KEY, SUCCESSION_RECORD_KEY, actorDisplayOf, adminScope } from './claims.nominee-investigation.handlers.js';
import { decryptFindingField, encryptFindingField, toReadable } from './nominee-finding-crypto.js';

const CLASS = encryption.CLAIM_SUCCESSION_FIELD_CLASS;
/** Long enough to open one paper, short enough that a copied link is soon worthless. */
const PAPER_URL_TTL_SECONDS = 120;

/** `succession.<reason>`. ⛔ Never the domain's detail text. */
export function translateSuccessionRefusal(err: unknown): never {
  if (err instanceof claim.SuccessionRefusedError) {
    const code = `succession.${err.reason}`;
    switch (err.reason) {
      case 'claim_not_found':
      case 'person_not_found':
        throw new NotFoundError('Not found', code);
      case 'missing_note':
      case 'missing_told_missing':
      case 'not_confirmed':
        throw new BadRequestError('The record is incomplete', code);
      case 'review_running':
        throw new ConflictError('The act was refused', code, { ends_on: err.reviewEndsOn });
      default:
        throw new ConflictError('The act was refused', code);
    }
  }
  if (err instanceof claim.ClaimStreamConcurrencyError) {
    throw new ConflictError('The claim changed while this was being recorded — please try again', 'succession.concurrent');
  }
  throw err;
}

const auditReason = (err: unknown): string =>
  err instanceof claim.SuccessionRefusedError
    ? err.reason
    : err instanceof AdminDisplayNameMissingError
      ? 'missing_display'
      : err instanceof Error
        ? err.name
        : 'unknown';

export function createSuccessionHandlers(deps: AppDeps) {
  const enc = deps.encryption;
  const seal = (value: string, pariwarId: string) => encryptFindingField(value, CLASS, pariwarId, enc);
  /** A note that draws nothing is a missing note (the 6.22 rule). */
  const sealNote = async (value: string, pariwarId: string) => (isMemorialTextBlank(value) ? '' : seal(value, pariwarId));

  type Base = Omit<claim.DecideSuccessionInput, 'noteCiphertext'>;
  const params = (request: FastifyRequest) => request.params as { claimCaseId: string; successionClaimId?: string; proofId?: string };

  /** One act in its OWN transaction, then its audit line — the refusal's too. A replay writes ⛔ line. */
  async function act(
    request: FastifyRequest,
    reply: FastifyReply,
    name: string,
    successionClaimId: string,
    actor: 'operator' | 'trustee',
    prepare: (pariwarId: string) => Promise<(client: Parameters<typeof claim.authoriseSuccession>[0], base: Base) => Promise<claim.SuccessionActResult>>,
  ): Promise<SuccessionActResponse> {
    const { actorId, pariwarId } = adminScope(request);
    const { claimCaseId } = params(request);
    const audited = (fields: Record<string, unknown>) => ({
      actorId,
      pariwarId,
      resourceLocator: `claim:${claimCaseId.toLowerCase()}`,
      context: { claim_case_id: claimCaseId.toLowerCase(), succession_claim_id: successionClaimId.toLowerCase(), act: name, ...fields },
    });
    try {
      const actorDisplay = await actorDisplayOf(deps, actorId);
      const write = await prepare(pariwarId); // the KMS work, ⛔ under a lock
      const scopeTx = await openScopeTx(deps, pariwarId);
      let ok = false;
      let result: claim.SuccessionActResult;
      try {
        result = await write(scopeTx.client, {
          claimCaseId: ids.claimId(claimCaseId), pariwarId, successionClaimId: ids.claimSuccessionClaimId(successionClaimId), actorId, actorDisplay, actor,
        });
        ok = true;
      } finally {
        await closeScopeTx(scopeTx, ok);
      }
      if (!result.replayed) emitAuthAudit(deps, request, 'admin_claim.succession_act_recorded', audited({ status: result.status, claims_to_approve_again: result.movedBackClaimIds }));
      void reply.status(result.replayed ? 200 : 201);
      return {
        claim_case_id: claimCaseId.toLowerCase(),
        succession_claim_id: result.successionClaimId,
        status: result.status,
        claims_to_approve_again: [...result.movedBackClaimIds],
        replayed: result.replayed,
      };
    } catch (err) {
      emitAuthAudit(deps, request, 'admin_claim.succession_act_rejected', audited({ reason: auditReason(err) }));
      return translateSuccessionRefusal(err);
    }
  }

  const decision =
    (name: string, write: (client: Parameters<typeof claim.authoriseSuccession>[0], input: claim.DecideSuccessionInput) => Promise<claim.SuccessionActResult>) =>
    (request: FastifyRequest, reply: FastifyReply) =>
      act(request, reply, name, params(request).successionClaimId!, 'trustee', async (p) => {
        const noteCiphertext = await sealNote((request.body as SuccessionDecisionRequest).note, p);
        return (client, base) => write(client, { ...base, noteCiphertext });
      });

  return {
    postPerson: (request: FastifyRequest, reply: FastifyReply) => {
      const b = request.body as SuccessionPersonRequest;
      return act(request, reply, 'record', b.succession_claim_id, 'operator', async (p) => {
        const [nameCiphertext, mobileCiphertext, addressCiphertext] = [await seal(b.name, p), await seal(b.mobile, p), await seal(b.address, p)];
        const noteCiphertext = b.note === undefined || isMemorialTextBlank(b.note) ? null : await seal(b.note, p);
        return (client, base) =>
          claim.recordSuccessionClaim(client, {
            ...base, nameCiphertext, mobileCiphertext, addressCiphertext, noteCiphertext, relationship: b.relationship, confirmedNotAPersonFound: b.not_a_person_found,
          });
      });
    },

    postGivesWay: (request: FastifyRequest, reply: FastifyReply) => {
      const b = request.body as SuccessionGivesWayRequest;
      return act(request, reply, 'gives_way', params(request).successionClaimId!, 'operator', async (p) => {
        const noteCiphertext = await sealNote(b.note, p);
        return (client, base) => claim.recordSuccessionYield(client, { ...base, yieldsToId: b.to_succession_claim_id, basis: b.basis, noteCiphertext });
      });
    },

    postAuthorise: decision('authorise', (client, input) => claim.authoriseSuccession(client, input)),
    postWithdraw: decision('withdraw', (client, input) => claim.withdrawSuccession(client, input)),
    postDecline: (request: FastifyRequest, reply: FastifyReply) => {
      const b = request.body as SuccessionDeclineRequest;
      return act(request, reply, 'decline', params(request).successionClaimId!, 'trustee', async (p) => {
        const [noteCiphertext, toldMissingCiphertext] = [await sealNote(b.note, p), await sealNote(b.told_missing, p)];
        return (client, base) => claim.declineSuccession(client, { ...base, noteCiphertext, toldMissingCiphertext });
      });
    },

    /**
     * ONE paper (multipart). ⭐ Each TRY has its own object key (the client-minted `proof_id` and a fresh suffix) — a later paper ⛔ overwrites an
     * earlier one. The row is written AFTER the object; where ⛔ row can exist the object is deleted, best-effort.
     */
    async postPaper(request: FastifyRequest, reply: FastifyReply): Promise<SuccessionProofResponse> {
      const { scopeTx: requestTx, actorId, pariwarId } = adminScope(request);
      const { claimCaseId, successionClaimId } = params(request) as { claimCaseId: string; successionClaimId: string };
      const proofId = ids.claimSuccessionProofId((request.query as { proof_id: string }).proof_id);
      const audited = (fields: Record<string, unknown>) => ({
        actorId,
        pariwarId,
        resourceLocator: `claim:${claimCaseId.toLowerCase()}`,
        context: { claim_case_id: claimCaseId.toLowerCase(), succession_claim_id: successionClaimId.toLowerCase(), proof_id: proofId, ...fields },
      });
      // ⭐ EVERY refusal of an upload leaves a line, the file's own included.
      const refused = (reason: string) => emitAuthAudit(deps, request, 'admin_claim.succession_paper_rejected', audited({ reason }));
      const data = await request.file();
      if (!data) {
        refused('no_file');
        throw new BadRequestError('No file in the upload', 'succession.no_file');
      }
      if (!SUCCESSION_PROOF_MIME_TYPES.includes(data.mimetype)) {
        refused('unsupported_media_type');
        throw new UnsupportedMediaTypeError('Unsupported file type — upload a JPEG, PNG, or PDF', 'succession.unsupported_media_type', { allowed: SUCCESSION_PROOF_MIME_TYPES });
      }
      const tooLarge = () => {
        refused('too_large');
        return new PayloadTooLargeError('The file is too large', 'succession.too_large', { maxBytes: CLAIM_DOCUMENT_MAX_BYTES });
      };
      let buffer: Buffer;
      try {
        buffer = await data.toBuffer();
      } catch (err) {
        const code = (err as { code?: string }).code;
        if (code === 'FST_REQ_FILE_TOO_LARGE' || code === 'FST_FILES_LIMIT') throw tooLarge();
        throw err;
      }
      if (data.file.truncated || buffer.byteLength > CLAIM_DOCUMENT_MAX_BYTES) throw tooLarge();
      if (buffer.byteLength === 0) {
        refused('empty');
        throw new BadRequestError('The file is empty', 'succession.empty');
      }
      // Story 7.23 — ⭐ asked before the scan: a paper already on file answers as the replay even while the scanner is down, and one that cannot be recorded is
      // refused unscanned, so that the scan's audit line names only a claim and a person that are there.
      try {
        const replay = await claim.precheckSuccessionProof(requestTx.tx, {
          claimCaseId: ids.claimId(claimCaseId), pariwarId, successionClaimId: ids.claimSuccessionClaimId(successionClaimId), actorId, proofId,
        });
        if (replay !== null) {
          void reply.status(200);
          return { proof_id: proofId, replayed: true };
        }
      } catch (err) {
        refused(auditReason(err));
        return translateSuccessionRefusal(err);
      }
      // ⛔ Inside the `try` below: its `finally` would ask the store to delete what it never had.
      const bytes = await scanUpload(
        deps,
        request,
        new Uint8Array(buffer),
        uploadDoor('succession_paper', { actorId, pariwarId, record: `claim:${claimCaseId}` }, () => new BadRequestError(FILE_REFUSED_MESSAGE, 'succession.file_refused')),
      ).catch((err: unknown) => {
        refused(err instanceof ApiError ? err.code : auditReason(err));
        throw err;
      });

      // The upload's own id is part of the key, so a refused retry can ⛔ delete the object an accepted one stored.
      const objectKey = `pariwar/${pariwarId}/claim/${claimCaseId.toLowerCase()}/succession/${successionClaimId.toLowerCase()}/${proofId}/${randomUUID()}`;
      let keep = false;
      try {
        const actorDisplay = await actorDisplayOf(deps, actorId);
        const objectKeyCiphertext = await seal(objectKey, pariwarId);
        await deps.claimDocumentStorage.put(objectKey, bytes, { contentType: data.mimetype });
        const scopeTx = await openScopeTx(deps, pariwarId);
        let ok = false;
        let result: Awaited<ReturnType<typeof claim.addSuccessionProof>>;
        try {
          result = await claim.addSuccessionProof(scopeTx.client, {
            claimCaseId: ids.claimId(claimCaseId), pariwarId, successionClaimId: ids.claimSuccessionClaimId(successionClaimId), actorId, actorDisplay, actor: 'operator',
            proofId, objectKeyCiphertext, contentType: data.mimetype as claim.AddSuccessionProofInput['contentType'], sizeBytes: buffer.byteLength,
          });
          ok = true;
        } finally {
          // ⛔ Delete on an UNKNOWN outcome: from here on the COMMIT may land though its answer is lost, and a row whose object is gone is
          // worse than an orphan object. ⛔ Anything before this wrote no row, and the object goes.
          if (ok) keep = true;
          await closeScopeTx(scopeTx, ok);
        }
        keep = !result.replayed;
        if (!result.replayed) emitAuthAudit(deps, request, 'admin_claim.succession_paper_added', audited({ content_type: data.mimetype, size_bytes: buffer.byteLength }));
        void reply.status(result.replayed ? 200 : 201);
        return { proof_id: proofId, replayed: result.replayed };
      } catch (err) {
        emitAuthAudit(deps, request, 'admin_claim.succession_paper_rejected', audited({ reason: auditReason(err) }));
        return translateSuccessionRefusal(err);
      } finally {
        if (!keep) await deps.claimDocumentStorage.delete?.(objectKey).catch(() => request.log.warn({ claimCaseId }, 'succession: an unused paper object could not be deleted'));
      }
    },

    async getSuccession(request: FastifyRequest, reply: FastifyReply): Promise<SuccessionResponse> {
      const { scopeTx, actorId, pariwarId } = adminScope(request);
      const { claimCaseId } = params(request);
      const row = await claim.getClaimCase(scopeTx.tx, pariwarId, ids.claimId(claimCaseId));
      if (!row) throw new NotFoundError('Not found', 'succession.claim_not_found');
      const grants = request.scopeGrants ?? (await loadActorGrants(scopeTx, actorId));
      const holds = (key: string) => rbac.hasPermission(grants, key, { dimension: 'pariwar', value: pariwarId, pariwarId }, { resolver: geoTreeResolverForRequest(request) });
      const trustee = holds(SUCCESSION_DECIDE_KEY) && (await claim.isTrusteePanelMember(scopeTx.tx, actorId, pariwarId));
      const declaration = await claim.getEffectiveNomineeDeclaration(scopeTx.tx, pariwarId, row.claimCaseId);
      const people = await claim.listSuccessionClaims(scopeTx.tx, pariwarId, row.claimCaseId);
      const { investigations } = await claim.readNomineeInvestigationsOfDeath(scopeTx.tx, pariwarId, row.deceasedMemberId);
      const hadAPart = trustee && claim.hadAPartInDeath(investigations, actorId);

      let decrypted = 0;
      const readable = async (what: string, c: string): Promise<ReadableErasable> => {
        decrypted += 1;
        return toReadable(request, what, () => decryptFindingField(c, CLASS, pariwarId, enc));
      };
      const own = async (what: string, c: string): Promise<DeciderNote> => (trustee ? readable(what, c) : { state: 'withheld' });
      const views: SuccessionPersonView[] = [];
      for (const { person: s, proofs } of people) {
        const isVoid = s.status === 'authorised' && declaration.successionClaimId !== s.successionClaimId;
        views.push({
          succession_claim_id: s.successionClaimId,
          status: isVoid ? 'void' : s.status,
          name: await readable('name', s.nameCiphertext),
          mobile: await readable('mobile', s.mobileCiphertext),
          address: await readable('address', s.addressCiphertext),
          relationship: s.relationship,
          note: s.noteCiphertext === null ? null : await own('note', s.noteCiphertext),
          recorded_by_display: s.recordedByDisplay,
          recorded_at: s.recordedAt.toISOString(),
          gives_way:
            s.yieldsToId === null
              ? null
              : {
                  to_succession_claim_id: s.yieldsToId,
                  basis: s.yieldBasis!,
                  note: await own('yield_note', s.yieldNoteCiphertext!),
                  by_display: s.yieldedByDisplay!,
                  at: s.yieldedAt!.toISOString(),
                },
          decision:
            s.decidedAt === null
              ? null
              : {
                  by_display: s.decidedByDisplay!,
                  at: s.decidedAt.toISOString(),
                  note: await own('decision_note', s.decisionNoteCiphertext!),
                  told_missing: s.toldMissingCiphertext === null ? null : await readable('told_missing', s.toldMissingCiphertext),
                },
          withdrawal: s.withdrawnAt === null ? null : { by_display: s.withdrawnByDisplay!, at: s.withdrawnAt.toISOString(), note: await own('withdrawal_note', s.withdrawalNoteCiphertext!) },
          papers: proofs.map((p) => ({
            proof_id: p.proofId, content_type: p.contentType, size_bytes: p.sizeBytes, uploaded_by_display: p.uploadedByDisplay, uploaded_at: p.uploadedAt.toISOString(),
          })),
        });
      }
      void reply.header('cache-control', 'no-store');
      if (people.length > 0) {
        emitAuthAudit(deps, request, 'admin_claim.succession_read', {
          actorId, pariwarId, resourceLocator: `claim:${claimCaseId.toLowerCase()}`,
          context: { claim_case_id: claimCaseId.toLowerCase(), people: people.length, fields_decrypted: decrypted },
        });
      }
      const inWindow = (claim.NOMINEE_DOUBT_RAISABLE_STATES as readonly string[]).includes(row.currentState);
      return {
        claim_case_id: row.claimCaseId,
        claim_state: row.currentState,
        can_record: holds(SUCCESSION_RECORD_KEY) && inWindow && declaration.emptiedBy === 'disqualification',
        can_decide: trustee && inWindow && !hadAPart,
        viewer_had_a_part: hadAPart,
        people: views,
      };
    },

    /** ONE paper's short-lived link. ⛔ A list of links: each opening is its own audit line (AC12). */
    async getPaper(request: FastifyRequest, reply: FastifyReply): Promise<SuccessionPaperResponse> {
      const { scopeTx, actorId, pariwarId } = adminScope(request);
      const { claimCaseId, proofId } = params(request) as { claimCaseId: string; proofId: string };
      // ⭐ AC9 — an identity or court paper is read by those who DECIDE: the office, ⛔ only the key (which a derived `super_admin` holds).
      if (!(await claim.isTrusteePanelMember(scopeTx.tx, actorId, pariwarId))) {
        throw new ForbiddenError('A Trustee Panel member of this Pariwar opens a paper', 'succession.not_trustee');
      }
      const paper = await claim.getSuccessionProof(scopeTx.tx, pariwarId, ids.claimId(claimCaseId), proofId.toLowerCase());
      if (!paper) throw new NotFoundError('Not found', 'succession.paper_not_found');
      const key = await toReadable(request, 'object_key', () => decryptFindingField(paper.objectKeyCiphertext, CLASS, pariwarId, enc));
      if (key.state !== 'readable') throw new ConflictError('This paper can no longer be opened', 'succession.paper_unavailable');
      const signedUrl = await deps.claimDocumentStorage.signedReadUrl(key.value, PAPER_URL_TTL_SECONDS);
      emitAuthAudit(deps, request, 'admin_claim.succession_paper_read', {
        actorId, pariwarId, resourceLocator: `claim:${claimCaseId.toLowerCase()}`,
        context: { claim_case_id: claimCaseId.toLowerCase(), succession_claim_id: paper.successionClaimId, proof_id: paper.proofId },
      });
      void reply.header('cache-control', 'no-store');
      return { signed_url: signedUrl, content_type: paper.contentType, expires_in_seconds: PAPER_URL_TTL_SECONDS };
    },
  };
}

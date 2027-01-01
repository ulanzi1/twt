// What a FAMILY writes and sends with its review — Story 6.43 (Tasks 3.2 to 3.5, 3.9; AC2 to AC13). Trustee-ratified `2026-12-28-699`, `2026-12-30-737`; build
// decisions `2026-12-30-734`, `-735`. The rules live in `@twt/domain`: `claim/appeal-family.ts` (who may open it) and `claim/appeal-family-persist.ts` (the writers).
//
//   · the app      — `postMemberWords`, `postMemberPaper`: the session on the dead member's account; ⛔ a code (DL4).
//   · the helpline — `postWordsCode`, `postHelplineWords`: only for the person who made the request, after a code to their phone (DL6).
//   · a paper by hand — `getReceivers`, `postStaffPaper`: a District Admin of the member's district who did ⛔ refuse the claim (DL7).
//   · reading      — `getFamily`, `getPaper`, `getPaperPage`, `postDarken`: ONE rule, `familyAccess`, for all four pages.
//
// ⛔ In an audit line, a log, an error or a URL: a word, a storage key, a file name, or how much there is. ⛔ To whoever refused the claim: that anything was sent
// (AC6): their answer is the same bytes either way, the audit line's too.

import { randomUUID } from 'node:crypto';

import {
  APPEAL_FAMILY_FULL,
  APPEAL_FAMILY_ID_CONFLICT,
  APPEAL_FAMILY_NOT_READER,
  APPEAL_FAMILY_UNREAD,
  APPEAL_NOT_A_PAPER_RECEIVER,
  APPEAL_PAPER_CHANGED,
  APPEAL_PAPER_NOT_DRAWABLE,
  APPEAL_PAPER_NOT_FOUND,
  APPEAL_PAPER_ORIGINAL_WAITING,
  APPEAL_PAPER_RECEIVER_REFUSED,
  APPEAL_PAPER_REFUSED,
  APPEAL_PAPER_UNAVAILABLE,
  APPEAL_REVIEW_FINISHED,
  type AppealFamilyAddedResponse,
  type AppealFamilyPaper,
  type AppealFamilyPaperLinkResponse,
  type AppealFamilyPaperPageResponse,
  type AppealFamilyResponse,
  type AppealPaperDarkenRequest,
  type AppealPaperDarkenResponse,
  type AppealPaperReceiversResponse,
  type FamilySeen,
  type ReadableErasable,
  type HelplineAppealWordsCodeRequest,
  type HelplineAppealWordsRequest,
  type HelplineAppealWordsResponse,
  type HelplineCodeSendResponse,
  type MemberAppealWordsRequest,
} from '@twt/contracts';
import { claim, encryption, ids, kyc, rbac } from '@twt/domain';
import type { FastifyReply, FastifyRequest } from 'fastify';

import type { AuthAuditEventType } from '../../audit/audit-sink.js';
import type { AppDeps } from '../../context.js';
import { AdminDisplayNameMissingError, ApiError, ConflictError, ForbiddenError, NotFoundError, ServiceUnavailableError, UnauthorizedError, UnsupportedMediaTypeError } from '../../http-errors.js';
import { FILE_REFUSED_MESSAGE, madeByServer, scanUpload, uploadDoor } from '../../lib/scan-upload.js';
import type { ScopeTx } from '../../types.js';
import { emitAuthAudit } from '../auth/shared/audit.js';
import { decryptKycField } from '../kyc/kyc-crypto.js';
import { KmsOutageError, withKmsOutageClassification } from '../kyc/name-render.js';
import { closeScopeTx, openScopeTx } from '../multi-tenant/scope-tx.js';
import { geoTreeResolverForRequest, loadActorGrants } from '../rbac/index.js';
import { type ClaimPaperFile, readClaimPaperFile } from './claim-paper-file.js';
import { helplineCodeCalls } from './claims.helpline-caller-code.handlers.js';
import { actorDisplayOf, adminScope } from './claims.nominee-investigation.handlers.js';
import { appealWordsPurpose } from './helpline-caller-code.js';
import { decryptFindingField, encryptFindingField, toReadable } from './nominee-finding-crypto.js';
import { PaperNotDrawnError, darkenPaper, drawPaperPage } from './paper-pages.js';

const CLASS = encryption.CLAIM_APPEAL_FAMILY_FIELD_CLASS;
/** Long enough to open one paper, short enough that a copied link is soon worthless (S10). */
const PAPER_URL_TTL_SECONDS = 120;

/** ⛔ Never the domain's detail text. Exhaustive: a new refusal must be given its status here. `false` ⇒ ⛔ one of these. */
export function translateAppealFamilyRefusal(err: unknown): void {
  if (!(err instanceof claim.AppealFamilyRefusedError)) return;
  switch (err.reason) {
    case 'claim_not_found':
      throw new NotFoundError('Claim not found', 'claim.not_found');
    case 'no_appeal':
      throw new ConflictError('This claim has no appeal journey', 'appeal.no_journey');
    case 'review_finished':
      throw new ConflictError('This review is finished, so nothing can be added', APPEAL_REVIEW_FINISHED);
    case 'full':
      throw new ConflictError('No more can be added to this review here', APPEAL_FAMILY_FULL);
    case 'id_conflict':
      throw new ConflictError('That id was used for something else', APPEAL_FAMILY_ID_CONFLICT);
    case 'paper_receiver_refused':
      throw new ConflictError('You refused this claim before, so you cannot take this paper', APPEAL_PAPER_RECEIVER_REFUSED);
    case 'not_a_paper_receiver':
      throw new ForbiddenError('This paper is given to somebody else', APPEAL_NOT_A_PAPER_RECEIVER);
    case 'paper_not_found':
      throw new NotFoundError('Not found', APPEAL_PAPER_NOT_FOUND);
    case 'paper_changed':
      throw new ConflictError('This paper was darkened meanwhile: look at the new picture', APPEAL_PAPER_CHANGED);
    case 'original_waiting':
      throw new ConflictError('The first copy could not be deleted yet', APPEAL_PAPER_ORIGINAL_WAITING);
    case 'unread':
      throw new ConflictError('The family has sent something you have not opened', APPEAL_FAMILY_UNREAD);
    default: {
      const unreachable: never = err.reason;
      throw new ConflictError('The act was refused', `appeal.${String(unreachable)}`);
    }
  }
}

function translate(err: unknown): never {
  translateAppealFamilyRefusal(err);
  if (err instanceof PaperNotDrawnError) {
    if (err.reason === 'busy') throw new ServiceUnavailableError('Other papers are being drawn just now', 'appeal.paper_busy');
    if (err.reason === 'no_such_page') throw new NotFoundError('Not found', APPEAL_PAPER_NOT_FOUND);
    throw new ConflictError('This file cannot be shown as a picture', APPEAL_PAPER_NOT_DRAWABLE);
  }
  throw err;
}

/** A code, ⛔ a message: it goes into an audit line. */
const auditReason = (err: unknown): string => {
  if (err instanceof claim.AppealFamilyRefusedError || err instanceof PaperNotDrawnError) return err.reason;
  if (err instanceof AdminDisplayNameMissingError) return 'missing_display';
  if (err instanceof ApiError) return err.code;
  return err instanceof Error ? err.name : 'unknown';
};

/** The deciding page's claim about what it had open, in the domain's words (DL12). */
export const familySeenOf = (seen: FamilySeen | undefined): claim.FamilySeen | null => (seen === undefined ? null : { statements: seen.statements, openedPaperIds: seen.opened_paper_ids });

/** Which of the keys the table asks about the caller holds, with the route gate's own predicate and scopes. ⛔ An audit line for a "no". */
export async function familyReaderKeysOf(request: FastifyRequest, scopeTx: ScopeTx, actorId: string): Promise<claim.FamilyReaderKeys> {
  const grants = request.scopeGrants ?? (await loadActorGrants(scopeTx, actorId));
  const resolver = geoTreeResolverForRequest(request);
  const holds = (key: string, dimension: rbac.ScopeDimension, value: string | null): boolean => rbac.hasPermission(grants, key, { dimension, value, pariwarId: scopeTx.pariwarId }, { resolver });
  return {
    review: holds('claim.appeal_review', 'district', request.decisionDistrict ?? null),
    vote: holds('claim.appeal_vote', 'pariwar', scopeTx.pariwarId),
    final: holds('claim.appeal_final', 'pariwar', scopeTx.pariwarId),
    finalVote: holds('cycle.freeze', 'pariwar', scopeTx.pariwarId),
  };
}

export function createAppealFamilyHandlers(deps: AppDeps) {
  const enc = deps.encryption;
  const code = helplineCodeCalls(deps);
  const seal = (value: string, pariwarId: string) => encryptFindingField(value, CLASS, pariwarId, enc);
  const claimIdOf = (request: FastifyRequest) => ids.claimId((request.params as { claimCaseId: string }).claimCaseId.toLowerCase());
  const paperIdOf = (request: FastifyRequest) => ids.claimAppealPaperId((request.params as { paperId: string }).paperId);

  function audit(request: FastifyRequest, type: AuthAuditEventType, actorId: string, pariwarId: string, claimCaseId: string, context: Record<string, unknown> = {}): void {
    emitAuthAudit(deps, request, type, { actorId, pariwarId, resourceLocator: `claim:${claimCaseId}`, context: { claim_case_id: claimCaseId, ...context } });
  }

  /** `fn` in its OWN transaction. */
  async function ownTx<T>(pariwarId: string, fn: (tx: ScopeTx) => Promise<T>, onCommit?: () => void): Promise<T> {
    const tx = await openScopeTx(deps, pariwarId);
    let ok = false;
    try {
      const out = await fn(tx);
      ok = true;
      return out;
    } finally {
      if (ok) onCommit?.();
      await closeScopeTx(tx, ok);
    }
  }

  const added = (reply: FastifyReply, a: claim.AddedToAppeal): AppealFamilyAddedResponse => {
    void reply.status(a.replayed ? 200 : 201);
    return { saved_at: a.at.toISOString(), replayed: a.replayed };
  };

  // ── The app (AC2) ───────────────────────────────────────────────────────────────────────────────────────────────

  /** The session, and its OWN claim: the claim's dead member is the session member, else 404 — the sibling member routes' rule, for every claim state. */
  async function memberAct(
    request: FastifyRequest,
    act: string,
    run: (a: { memberId: ids.MemberId; pariwarId: ids.PariwarId; claimCaseId: ids.ClaimId; own: (tx: ScopeTx) => Promise<claim.FamilyClaim>; refused: (reason: string) => void }) => Promise<AppealFamilyAddedResponse>,
  ): Promise<AppealFamilyAddedResponse> {
    const { actorId, pariwarId: pariwar } = request.requestContext;
    if (!actorId || !pariwar) throw new UnauthorizedError('Authentication required', 'auth.session_required');
    const [memberId, pariwarId, claimCaseId] = [ids.memberId(actorId), ids.pariwarId(pariwar), claimIdOf(request)];
    let said = false;
    const refused = (reason: string): void => {
      said = true;
      audit(request, 'member_claim.appeal_family_rejected', actorId, pariwarId, claimCaseId, { act, reason });
    };
    const own = async (tx: ScopeTx): Promise<claim.FamilyClaim> => {
      const row = await claim.getClaimCase(tx.tx, pariwarId, claimCaseId);
      if (!row || row.deceasedMemberId !== memberId) throw new NotFoundError('Claim not found', 'claim.not_found');
      return row;
    };
    try {
      return await run({ memberId, pariwarId, claimCaseId, own, refused });
    } catch (err) {
      if (!said) refused(auditReason(err));
      return translate(err);
    }
  }

  /**
   * Scan one read file, store it and write its row. ⭐ Each TRY has its own object key. The object goes where ⛔ row can exist: a refusal, a replay (the first file stays)
   * or a failure before the COMMIT. ⛔ On an UNKNOWN outcome: a row whose file is gone is worse than a file nothing points at.
   */
  async function storePaper(
    request: FastifyRequest,
    pariwarId: ids.PariwarId,
    claimCaseId: ids.ClaimId,
    file: ClaimPaperFile,
    input: Pick<claim.AddAppealPaperInput, 'paperId' | 'channel' | 'actorId' | 'actorDisplay'>,
  ): Promise<claim.AddedToAppeal> {
    // The safety scan (Story 7.23). ⛔ Inside `storage()`, which turns every error into its own, ⛔ inside the `try`, whose `finally` deletes. 415: the app
    // picks its sentence by the status.
    const bytes = await scanUpload(
      deps,
      request,
      file.bytes,
      uploadDoor(
        'appeal_paper',
        { actorId: input.actorId, pariwarId, record: `claim:${claimCaseId}` },
        () => new UnsupportedMediaTypeError(FILE_REFUSED_MESSAGE, APPEAL_PAPER_REFUSED),
      ),
    );
    const objectKey = `pariwar/${pariwarId}/claim/${claimCaseId}/appeal/${input.paperId}/${randomUUID()}`;
    let keep = false;
    try {
      const objectKeyCiphertext = await seal(objectKey, pariwarId);
      await storage(request, 'put', () => deps.claimDocumentStorage.put(objectKey, bytes, { contentType: file.contentType }));
      const result = await ownTx(
        pariwarId,
        (tx) => claim.addAppealPaper(tx.client, { ...input, pariwarId, claimCaseId, objectKeyCiphertext, contentType: file.contentType, sizeBytes: file.bytes.byteLength }),
        () => {
          keep = true;
        },
      );
      keep = !result.replayed;
      return result;
    } finally {
      if (!keep) await deleteQuietly(request, objectKey);
    }
  }
  /** ⛔ The storage's own error goes no further: its message can name the file's address, and an unexpected error is logged whole (AC13). */
  async function storage<T>(request: FastifyRequest, act: string, run: () => Promise<T>): Promise<T> {
    try {
      return await run();
    } catch (err) {
      request.log.error({ claimCaseId: claimIdOf(request), act, errorName: err instanceof Error ? err.name : typeof err }, 'appeal-family: the file storage did not answer');
      throw new ServiceUnavailableError('The file could not be reached just now', 'appeal.paper_storage_unavailable');
    }
  }
  /** Best-effort, and ⛔ the key in the log. */
  async function deleteQuietly(request: FastifyRequest, objectKey: string): Promise<boolean> {
    try {
      if (typeof deps.claimDocumentStorage.delete !== 'function') throw new Error('this storage cannot delete');
      await deps.claimDocumentStorage.delete(objectKey);
      return true;
    } catch (err) {
      request.log.error({ claimCaseId: claimIdOf(request), errorName: err instanceof Error ? err.name : typeof err }, 'appeal-family: a file could not be deleted');
      return false;
    }
  }

  // ── Reading (AC4 to AC7) ────────────────────────────────────────────────────────────────────────────────────────

  async function accessOf(request: FastifyRequest) {
    const { scopeTx, actorId, pariwarId } = adminScope(request);
    const claimCaseId = claimIdOf(request);
    const row = await claim.getClaimCase(scopeTx.tx, pariwarId, claimCaseId);
    if (!row) throw new NotFoundError('Claim not found', 'claim.not_found');
    const keys = await familyReaderKeysOf(request, scopeTx, actorId);
    const access = claim.familyAccess(await claim.readFamilyAccessFacts(scopeTx.tx, pariwarId, row, { actorId, keys }));
    return { scopeTx, actorId, pariwarId, claimCaseId, access };
  }

  /** The same gate and rule for one paper; ⛔ a reader ⇒ 403, whatever the reason. */
  async function readerOf(request: FastifyRequest, act: string) {
    const a = await accessOf(request);
    if (a.access !== 'readable') {
      audit(request, 'admin_appeal.family_rejected', a.actorId, a.pariwarId, a.claimCaseId, { act, reason: a.access });
      throw new ForbiddenError('What a family sends with its review is open only to the people who decide', APPEAL_FAMILY_NOT_READER);
    }
    const paper = await claim.getAppealPaper(a.scopeTx.tx, a.pariwarId, a.claimCaseId, paperIdOf(request));
    if (!paper) {
      audit(request, 'admin_appeal.family_rejected', a.actorId, a.pariwarId, a.claimCaseId, { act, reason: APPEAL_PAPER_NOT_FOUND });
      throw new NotFoundError('Not found', APPEAL_PAPER_NOT_FOUND);
    }
    return { ...a, paper };
  }

  /** AC13 — every refusal has its line: `run`, and a line for whatever it throws. */
  async function lined<T>(request: FastifyRequest, at: { actorId: string; pariwarId: string; claimCaseId: string }, context: Record<string, unknown>, run: () => Promise<T>): Promise<T> {
    try {
      return await run();
    } catch (err) {
      audit(request, 'admin_appeal.family_rejected', at.actorId, at.pariwarId, at.claimCaseId, { ...context, reason: auditReason(err) });
      if (err instanceof PaperNotDrawnError && err.reason === 'busy') request.log.warn({ claimCaseId: at.claimCaseId }, 'appeal-family: a paper was not drawn: no slot, no time or no thread');
      return translate(err);
    }
  }

  /**
   * ⭐ A stored value, for somebody who must have SEEN it before a final "no" (DL12). "Unreadable" counts as opened on the page (a broken file must ⛔ block a
   * decision for good), so it is said only of a value that will ⛔ open later either. An outage is 503: ⛔ counted, try again.
   */
  async function readSealed(request: FastifyRequest, what: string, pariwarId: string, ciphertext: string): Promise<ReadableErasable> {
    let outage = false;
    // The codebase's rule (11b.3b): only KMS's `code: 3` is THIS envelope's fault; any other failure of the key service, one with no code too, is an outage.
    const read = await toReadable(request, what, () =>
      decryptFindingField(ciphertext, CLASS, pariwarId, withKmsOutageClassification(enc)).catch((err: unknown) => {
        outage = err instanceof KmsOutageError;
        throw err;
      }),
    );
    if (outage) throw new ServiceUnavailableError('It could not be read just now', 'appeal.family_unavailable');
    return read;
  }
  const keyOf = async (request: FastifyRequest, pariwarId: string, ciphertext: string): Promise<string> => {
    const key = await readSealed(request, 'appeal_family.object_key', pariwarId, ciphertext);
    if (key.state !== 'readable') throw new ConflictError('This paper can no longer be opened', APPEAL_PAPER_UNAVAILABLE);
    return key.value;
  };
  const bytesOf = async (request: FastifyRequest, pariwarId: string, ciphertext: string): Promise<Uint8Array> => {
    const key = await keyOf(request, pariwarId, ciphertext);
    const read = await storage(request, 'read', () =>
      deps.claimDocumentStorage.getBytes(key).catch((err: unknown) => {
        // A file that is NOT THERE will not be there later: GCS answers 404, the two local stores say so in words.
        if ((err as { code?: unknown }).code === 404 || (err instanceof Error && err.message.includes('no object at key'))) return null;
        throw err;
      }),
    );
    if (read === null) throw new ConflictError('This paper can no longer be opened', APPEAL_PAPER_UNAVAILABLE);
    return read;
  };

  type PaperRow = NonNullable<Awaited<ReturnType<typeof claim.getAppealPaper>>>;
  const paperView = (p: PaperRow): AppealFamilyPaper => ({
    paper_id: p.paperId,
    content_type: p.contentType,
    size_bytes: p.sizeBytes,
    channel: p.channel,
    uploaded_by_display: p.uploadedByDisplay,
    uploaded_at: p.uploadedAt.toISOString(),
    darkened: p.darkenedAt === null ? null : { by_display: p.darkenedByDisplay!, at: p.darkenedAt.toISOString() },
    original_waiting: p.originalKeyCiphertext !== null,
  });

  /** Delete a darkened paper's first file, and only then record it as gone. FALSE — it still waits (S12). */
  async function deleteOriginal(request: FastifyRequest, pariwarId: ids.PariwarId, claimCaseId: ids.ClaimId, paperId: ids.ClaimAppealPaperId, originalKeyCiphertext: string): Promise<boolean> {
    const key = await keyOf(request, pariwarId, originalKeyCiphertext).catch(() => null);
    if (key === null || !(await deleteQuietly(request, key))) return false;
    try {
      await ownTx(pariwarId, (tx) => claim.recordAppealPaperOriginalDeleted(tx.tx, { pariwarId, claimCaseId, paperId, originalKeyCiphertext }));
      return true;
    } catch (err) {
      // The file is gone; the next press deletes nothing and records it.
      request.log.error({ claimCaseId, errorName: err instanceof Error ? err.name : typeof err }, 'appeal-family: a deleted first copy could not be recorded');
      return false;
    }
  }

  return {
    /** POST …/member/claims/:claimCaseId/appeal/words */
    postMemberWords: (request: FastifyRequest, reply: FastifyReply): Promise<AppealFamilyAddedResponse> =>
      memberAct(request, 'words', async ({ memberId, pariwarId, claimCaseId, own }) => {
        const body = request.body as MemberAppealWordsRequest;
        const target = { pariwarId, claimCaseId, statementId: ids.claimAppealStatementId(body.statement_id), channel: 'member_app' as const };
        const before = await ownTx(pariwarId, async (tx) => {
          await own(tx);
          return claim.precheckAppealStatement(tx.tx, target);
        });
        if (before !== null) return added(reply, before);
        const familyWordsCiphertext = await seal(body.text, pariwarId); // ⛔ under a lock
        const result = await ownTx(pariwarId, (tx) => claim.addAppealStatement(tx.client, { ...target, familyWordsCiphertext, actorId: memberId, actorDisplay: null }));
        if (!result.replayed) audit(request, 'member_claim.appeal_words_added', memberId, pariwarId, claimCaseId, { statement_id: target.statementId });
        return added(reply, result);
      }),

    /** POST …/member/claims/:claimCaseId/appeal/papers?paper_id= (multipart). The checks that need ⛔ file come first (Trap 7). */
    postMemberPaper: (request: FastifyRequest, reply: FastifyReply): Promise<AppealFamilyAddedResponse> =>
      memberAct(request, 'paper', async ({ memberId, pariwarId, claimCaseId, own, refused }) => {
        const paperId = ids.claimAppealPaperId((request.query as { paper_id: string }).paper_id);
        const by = { paperId, channel: 'member_app' as const, actorId: memberId as string, actorDisplay: null };
        const before = await ownTx(pariwarId, async (tx) => claim.precheckAppealPaper(tx.tx, { ...by, pariwarId, claim: await own(tx) }));
        if (before !== null) return added(reply, before);
        const result = await storePaper(request, pariwarId, claimCaseId, await readClaimPaperFile(request, refused), by);
        if (!result.replayed) audit(request, 'member_claim.appeal_paper_added', memberId, pariwarId, claimCaseId, { paper_id: paperId });
        return added(reply, result);
      }),

    // ── The helpline (AC3; DL6) ───────────────────────────────────────────────────────────────────────────────────

    /** POST …/appeal/family/words/code — ⛔ through `refusedClaim`, which bars refusals on suspicion: their reviews are asked for ONLY through the helpline (F18). */
    async postWordsCode(request: FastifyRequest): Promise<HelplineCodeSendResponse> {
      const { operatorId, scopeTx } = code.scopeOf(request);
      const claimCaseId = claimIdOf(request);
      return lined(request, { actorId: operatorId, pariwarId: scopeTx.pariwarId, claimCaseId }, { act: 'words_code' }, async () => {
        const { pariwarId, row } = await openReviewOf(request);
        // ⛔ A text to the family for words that cannot be saved (the helpline's ten are used).
        await claim.precheckAppealStatement(scopeTx.tx, { pariwarId, claimCaseId, statementId: ids.claimAppealStatementId(randomUUID()), channel: 'helpline' });
        return code.send(request, scopeTx, appealWordsPurpose(pariwarId, claimCaseId, row.deceasedMemberId), `claim:${claimCaseId}`, (request.body as HelplineAppealWordsCodeRequest).locale);
      });
    },

    /**
     * POST …/appeal/family/words — the order is Trap 12's: encrypt → the same save again? → open, and room → the code → the row, the last two in the REQUEST's own
     * transaction (the code's shared key on the death, then the appeal's key, then the claim row). A wrong code saves nothing, and says nothing more.
     */
    async postHelplineWords(request: FastifyRequest, reply: FastifyReply): Promise<HelplineAppealWordsResponse> {
      const { operatorId, scopeTx } = code.scopeOf(request);
      const body = request.body as HelplineAppealWordsRequest;
      const pariwarId = ids.pariwarId(scopeTx.pariwarId);
      const claimCaseId = claimIdOf(request);
      try {
        const row = await claim.getClaimCase(scopeTx.tx, pariwarId, claimCaseId);
        if (!row) throw new NotFoundError('Claim not found', 'claim.not_found');
        const actorDisplay = await actorDisplayOf(deps, operatorId);
        const target = { pariwarId, claimCaseId, statementId: ids.claimAppealStatementId(body.statement_id), channel: 'helpline' as const };
        const familyWordsCiphertext = await seal(body.text, pariwarId);
        if ((await claim.precheckAppealStatement(scopeTx.tx, target)) !== null) return { verified: true };
        if (!(await code.verify(request, scopeTx, appealWordsPurpose(pariwarId, claimCaseId, row.deceasedMemberId), `claim:${claimCaseId}`, body.code))) return { verified: false };
        const result = await claim.addAppealStatement(scopeTx.client, { ...target, familyWordsCiphertext, actorId: operatorId, actorDisplay });
        if (!result.replayed) {
          audit(request, 'helpline_claim.appeal_words_added', operatorId, pariwarId, claimCaseId, { statement_id: target.statementId });
          void reply.status(201);
        }
        return { verified: true };
      } catch (err) {
        audit(request, 'admin_appeal.family_rejected', operatorId, pariwarId, claimCaseId, { act: 'helpline_words', reason: auditReason(err) });
        return translate(err);
      }
    },

    // ── A paper by hand (AC8; DL7, DL8, DL19) ─────────────────────────────────────────────────────────────────────

    async getReceivers(request: FastifyRequest, reply: FastifyReply): Promise<AppealPaperReceiversResponse> {
      const { scopeTx, actorId, pariwarId } = adminScope(request);
      const { claimCaseId, row } = await lined(request, { actorId, pariwarId, claimCaseId: claimIdOf(request) }, { act: 'receivers' }, () => openReviewOf(request));
      const { receivers } = await claim.listPaperReceivers(scopeTx.tx, pariwarId, row);
      const you = receivers.some((r) => claim.isSameActorId(r.actorId, actorId)) ? 'can' : (await claim.hasRefusedBefore(scopeTx.tx, pariwarId, claimCaseId, actorId)) ? 'refused' : 'not_on_the_list';
      const { review } = await familyReaderKeysOf(request, scopeTx, actorId);
      const nameCiphertext = review ? await kyc.getMemberNameCiphertext(scopeTx.tx, pariwarId, row.deceasedMemberId) : null;
      void reply.header('cache-control', 'no-store');
      audit(request, 'admin_appeal.paper_receivers_read', actorId, pariwarId, claimCaseId, { you, name_shown: nameCiphertext !== null });
      return {
        names: receivers.map((r) => ({ display: r.displayName, office: r.office })),
        you,
        can_send_in_app: row.intakeChannels.includes('member_app'),
        member_name: nameCiphertext === null ? null : await toReadable(request, 'appeal_family.member_name', () => decryptKycField(nameCiphertext, pariwarId, enc)),
      };
    },

    async postStaffPaper(request: FastifyRequest, reply: FastifyReply): Promise<AppealFamilyAddedResponse> {
      const { scopeTx, actorId, pariwarId } = adminScope(request);
      const claimCaseId = claimIdOf(request);
      let said = false;
      const refused = (reason: string): void => {
        said = true;
        audit(request, 'admin_appeal.family_rejected', actorId, pariwarId, claimCaseId, { act: 'paper', reason });
      };
      try {
        const row = await claim.getClaimCase(scopeTx.tx, pariwarId, claimCaseId);
        if (!row) throw new NotFoundError('Claim not found', 'claim.not_found');
        const paper = { paperId: ids.claimAppealPaperId((request.query as { paper_id: string }).paper_id), channel: 'staff' as const, actorId };
        const before = await claim.precheckAppealPaper(scopeTx.tx, { ...paper, pariwarId, claim: row });
        if (before !== null) return added(reply, before);
        // The request's connection goes back BEFORE the name is read (from the pool) and the file (slowly): the row is written in a transaction of its own, and
        // ⛔ one request holds two.
        await closeScopeTx(scopeTx, true);
        const by = { ...paper, actorDisplay: await actorDisplayOf(deps, actorId) };
        const result = await storePaper(request, pariwarId, claimCaseId, await readClaimPaperFile(request, refused), by);
        if (!result.replayed) audit(request, 'admin_appeal.family_paper_taken_in', actorId, pariwarId, claimCaseId, { paper_id: by.paperId });
        return added(reply, result);
      } catch (err) {
        if (!said) refused(auditReason(err));
        return translate(err);
      }
    },

    // ── Reading ───────────────────────────────────────────────────────────────────────────────────────────────────

    /** GET …/appeal/family — ⭐ 200 with the ANSWER for whoever may open the page. ⛔ A row is read, and ⛔ a word decrypted, before the answer is `readable`. */
    async getFamily(request: FastifyRequest, reply: FastifyReply): Promise<AppealFamilyResponse> {
      const { scopeTx, actorId, pariwarId, claimCaseId, access } = await accessOf(request);
      const sentAt = claim.familyMarkOf(await claim.readFamilyMarks(scopeTx.tx, pariwarId, [claimCaseId], actorId), claimCaseId).familySentAt;
      const response: AppealFamilyResponse = { access, family_sent_at: sentAt?.toISOString() ?? null, statements: [], papers: [] };
      if (access === 'readable') {
        await lined(request, { actorId, pariwarId, claimCaseId }, { act: 'open' }, async () => {
          const { statements, papers } = await claim.listAppealFamily(scopeTx.tx, pariwarId, claimCaseId);
          for (const s of statements) {
            response.statements.push({
              statement_id: s.statementId,
              text: await readSealed(request, 'appeal_family.words', pariwarId, s.familyWordsCiphertext),
              channel: s.channel,
              recorded_by_display: s.recordedByDisplay,
              recorded_at: s.recordedAt.toISOString(),
            });
          }
          response.papers.push(...papers.map(paperView));
        });
      }
      void reply.header('cache-control', 'no-store');
      audit(request, 'admin_appeal.family_read', actorId, pariwarId, claimCaseId, { access });
      return response;
    },

    /** GET …/family/papers/:paperId — ONE paper's short-lived link, asked for one at a time; each opening is its own line. */
    async getPaper(request: FastifyRequest, reply: FastifyReply): Promise<AppealFamilyPaperLinkResponse> {
      const { actorId, pariwarId, claimCaseId, paper } = await readerOf(request, 'open_paper');
      return lined(request, { actorId, pariwarId, claimCaseId }, { act: 'open_paper', paper_id: paper.paperId }, async () => {
        const key = await keyOf(request, pariwarId, paper.objectKeyCiphertext);
        const signedUrl = await storage(request, 'link', () => deps.claimDocumentStorage.signedReadUrl(key, PAPER_URL_TTL_SECONDS));
        audit(request, 'admin_appeal.family_paper_read', actorId, pariwarId, claimCaseId, { paper_id: paper.paperId });
        void reply.header('cache-control', 'no-store');
        return { signed_url: signedUrl, content_type: paper.contentType, expires_in_seconds: PAPER_URL_TTL_SECONDS };
      });
    },

    /** GET …/papers/:paperId/pages/:page — the server's own picture of one page: what the darkening box is drawn on (AC10). */
    async getPaperPage(request: FastifyRequest, reply: FastifyReply): Promise<AppealFamilyPaperPageResponse> {
      const { actorId, pariwarId, claimCaseId, paper } = await readerOf(request, 'open_page');
      return lined(request, { actorId, pariwarId, claimCaseId }, { act: 'open_page', paper_id: paper.paperId }, async () => {
        const { page } = request.params as { page: number };
        const drawn = await drawPaperPage(await bytesOf(request, pariwarId, paper.objectKeyCiphertext), paper.contentType, page);
        audit(request, 'admin_appeal.family_paper_read', actorId, pariwarId, claimCaseId, { paper_id: paper.paperId, page });
        void reply.header('cache-control', 'no-store');
        return {
          page: drawn.page,
          pages: drawn.pages,
          picture: `data:image/jpeg;base64,${Buffer.from(drawn.jpeg).toString('base64')}`,
          width: drawn.width,
          height: drawn.height,
          darkened_at: paper.darkenedAt?.toISOString() ?? null,
        };
      });
    },

    /**
     * POST …/papers/:paperId/darken — draw → store the new file → swap the row in its own transaction → delete the first file after the COMMIT. ⛔ KMS, ⛔ storage and
     * ⛔ drawing under the row's lock. Where the swap is refused the NEW file goes; where the first file cannot be deleted the paper says so, and an empty
     * `boxes` tries again (S12).
     */
    async postDarken(request: FastifyRequest): Promise<AppealPaperDarkenResponse> {
      const { scopeTx, actorId, pariwarId, claimCaseId, paper } = await readerOf(request, 'darken');
      // Read, then given back: the drawing takes seconds and the swap is a transaction of its own — ⛔ one request holds two connections.
      await closeScopeTx(scopeTx, true);
      const { boxes, darkened_at: drawnOn } = request.body as AppealPaperDarkenRequest;
      const refuse = (reason: 'paper_changed' | 'original_waiting', detail: string) => new claim.AppealFamilyRefusedError(claimCaseId, reason, detail);
      const done = async (originalDeleted: boolean): Promise<AppealPaperDarkenResponse> => {
        audit(request, 'admin_appeal.family_paper_darkened', actorId, pariwarId, claimCaseId, { paper_id: paper.paperId, darkened: boxes.length > 0, first_copy_deleted: originalDeleted });
        const now = await ownTx(pariwarId, (tx) => claim.getAppealPaper(tx.tx, pariwarId, claimCaseId, paper.paperId));
        if (!now) throw new NotFoundError('Not found', APPEAL_PAPER_NOT_FOUND);
        return { paper: paperView(now) };
      };
      try {
        if (boxes.length === 0) {
          return await done(paper.originalKeyCiphertext === null || (await deleteOriginal(request, pariwarId, claimCaseId, paper.paperId, paper.originalKeyCiphertext)));
        }
        // ⛔ A box drawn on one picture, painted on another.
        if ((paper.darkenedAt?.toISOString() ?? null) !== drawnOn) throw refuse('paper_changed', 'the boxes were drawn on another picture');
        if (paper.originalKeyCiphertext !== null) throw refuse('original_waiting', 'the last file darkened is not deleted yet');
        const actorDisplay = await actorDisplayOf(deps, actorId);
        const dark = madeByServer(await darkenPaper(await bytesOf(request, pariwarId, paper.objectKeyCiphertext), paper.contentType, boxes)); // ⛔ an upload: not scanned
        const objectKey = `pariwar/${pariwarId}/claim/${claimCaseId}/appeal/${paper.paperId}/${randomUUID()}`;
        const objectKeyCiphertext = await seal(objectKey, pariwarId);
        let keep = false;
        try {
          await storage(request, 'put', () => deps.claimDocumentStorage.put(objectKey, dark, { contentType: paper.contentType }));
          await ownTx(
            pariwarId,
            (tx) =>
              claim.darkenAppealPaper(tx.tx, {
                pariwarId, claimCaseId, paperId: paper.paperId, drawnFromKeyCiphertext: paper.objectKeyCiphertext, objectKeyCiphertext, contentType: paper.contentType,
                sizeBytes: dark.byteLength, actorId, actorDisplay,
              }),
            () => {
              keep = true; // from here on the COMMIT may land though its answer is lost
            },
          );
        } finally {
          if (!keep) await deleteQuietly(request, objectKey);
        }
        return await done(await deleteOriginal(request, pariwarId, claimCaseId, paper.paperId, paper.objectKeyCiphertext));
      } catch (err) {
        audit(request, 'admin_appeal.family_rejected', actorId, pariwarId, claimCaseId, { act: 'darken', paper_id: paper.paperId, reason: auditReason(err) });
        return translate(err);
      }
    },
  };

  /** The claim, while its review is OPEN — for the two reads that only then mean something. */
  async function openReviewOf(request: FastifyRequest) {
    const { scopeTx, pariwarId } = adminScope(request);
    const claimCaseId = claimIdOf(request);
    const row = await claim.getClaimCase(scopeTx.tx, pariwarId, claimCaseId);
    if (!row) throw new NotFoundError('Claim not found', 'claim.not_found');
    const journey = await claim.getAppealJourney(scopeTx.tx, pariwarId, claimCaseId);
    if (!journey) return translate(new claim.AppealFamilyRefusedError(claimCaseId, 'no_appeal', 'no review was asked for'));
    if (journey.status !== 'open') return translate(new claim.AppealFamilyRefusedError(claimCaseId, 'review_finished', 'the review has ended'));
    return { pariwarId, claimCaseId, row };
  }
}

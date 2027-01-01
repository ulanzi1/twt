// The family memorial's MEMBER handlers (Story 11b.4 — AC1 / AC4 / AC7 / AC8 / AC10 / AC19; `#decision-2026-10-24-398`).
//
// The principal is the Ravi-mode session-as-deceased (the family signs in to the DECEASED member's account); the GETs are
// ⛔ step-up-gated (the nominee-console precedent); the writes need the NOMINEE's handover code (`claim_handover` — which,
// after MA19, ONLY the nominee route mints). The server switch (MA17) answers before the step-up gate (routes.ts).
//
// ⭐ The load-bearing invariant: the family's words are stored VERBATIM (Trap 6 — ⛔ trim, ⛔ normalisation; validation runs
// on a DERIVED view) and authorised AT SEND, in this surface (`-162` cl.3 — AC4): the permission columns ride the SAME row,
// written in the SAME transaction.
//
// Send's order (AC7, as amended by the Y-server round — migration 0183, BigDev 2026-10-24 "Key on the row"): session →
// step-up → the `Idempotency-Key` header (required, and of the storable shape) → parse (Trap 11) → resolve the drive AND look
// the key up in that pool (found ⇒ the REPLAY, 200, before anything is validated, uploaded or audited) → validate → resolve
// the nominee the handover code was addressed to (MA5; ⛔ none ⇒ 409, before any `put`) → strip the photo's metadata and
// `put` it (MA8) → encrypt (⛔ never inside the lock) → `openScopeTx`: lock → the drive is still the session's → the key
// again (a concurrent same-key Send committed while this one queued ⇒ the replay, with ⛔ no audit line) →
// `withCompensatingAudit` (intent; chain head → canSend → current version → keepPreviousPhoto's key → insert WITH the key →
// COMMIT, inside `mutate`) → 201.
//
// ⭐ The key lives ON the submission row (`UNIQUE (pool_id, idempotency_key)`), written in the insert's own transaction —
// ⛔ the shared keyed store, ⛔ a claim, ⛔ a TTL, ⛔ `recordResult`: a retry with the same key replays the row at ANY age, a
// crash rolls the key back WITH the row (⛔ nothing is ever left pending), and ⛔ `409 memorial.idempotency_in_progress` no
// longer exists (a duplicate in flight waits on the pool lock, then replays). A replay answers `200` with the 201's body,
// built from the existing row. A photo `put` BY THIS REQUEST (including one whose acknowledgement was lost) is deleted
// best-effort on any failure up to the COMMIT AND on a replay found after the `put` (the replayed row references ITS OWN
// object, ⛔ this one) — ⛔ never a reused `keepPreviousPhoto` object, which still belongs to the earlier version, and ⛔ never
// after the COMMIT (R3: the committed row references it).
//
// ⭐ A COMMIT that THROWS is ambiguous (review Z1 — closes T14 / R31 (b)): its acknowledgement may be all that was lost. The
// key is read back on a fresh scope tx under the pool lock: the row this request inserted ⇒ committed (the photo kept, 201,
// ⛔ `_rolled_back` line); ⛔ row ⇒ the rollback path (the photo deleted, compensated); another same-key row ⇒ the replay; the
// read-back itself failed ⇒ the outcome is unknown: the photo is KEPT, ⛔ `_rolled_back` line, 500 (a same-key retry replays
// if it landed).

import { createHash, randomUUID } from 'node:crypto';

import {
  MEMORIAL_ALT_TEXT_MAX_CODE_POINTS,
  MEMORIAL_BODY_MAX_CODE_POINTS,
  MEMORIAL_PHOTO_MAX_BYTES,
  MEMORIAL_PHOTO_URL_TTL_SECONDS,
  MEMORIAL_SEND_FIELDS,
  MEMORIAL_SEND_FILE_FIELD,
  MemorialSendResponse,
  isMemorialTextBlank,
  memorialCodePointLength,
  type MemorialEntryResponse,
  type MemorialKinshipEntry,
  type MemorialMemberView,
  type MemorialMemberViewResponse,
  type MemorialWithdrawResponse,
} from '@twt/contracts';
import {
  audit,
  canonicalJsonStringify,
  claim,
  ids,
  kyc as kycDomain,
  memorial,
  nominee as nomineeDomain,
  type Db,
} from '@twt/domain';
import type { FastifyReply, FastifyRequest } from 'fastify';

import type { AppDeps } from '../../context.js';
import { BadRequestError, ConflictError, NotFoundError, UnauthorizedError } from '../../http-errors.js';
import type { ScopeTx } from '../../types.js';
import { emitAuthAudit } from '../auth/shared/audit.js';
import { normalizeMobile } from '../auth/shared/mobile-index.js';
import { resolveMemberFacingName } from '../kyc/member-facing-name.js';
import { resolvePoolNamePresentationModeForRequest } from '../member-pool/pool-identity.js';
import { closeScopeTx, openScopeTx } from '../multi-tenant/scope-tx.js';
import { decryptNomineeField } from '../nominee/nominee-crypto.js';
import { decryptMemorialField, encryptMemorialField } from './memorial-crypto.js';
import { memorialKinshipPlaintext, parseMemorialKinship } from './memorial-kinship.js';
import { stripMemorialPhotoMetadata } from '../../lib/photo-metadata.js';
import { scanUpload, uploadDoor } from '../../lib/scan-upload.js';

/** The write actions (the hash-chain sink, through `withCompensatingAudit` — MA11). */
export const MEMORIAL_SUBMISSION_CREATE_ACTION = 'memorial.submission.create';
export const MEMORIAL_SUBMISSION_WITHDRAW_ACTION = 'memorial.submission.withdraw';

/**
 * A Send whose `Idempotency-Key` already wrote a version in this pool (0183) — thrown out of the locked section so the
 * one cleanup path deletes the photo THIS request `put` (the replayed row references its own), then answered as the 200
 * replay. ⛔ Never reaches the client as an error.
 */
class MemorialSendReplay extends Error {
  constructor(
    readonly submissionId: string,
    readonly found: 'under_lock' | 'unique_backstop' | 'after_failed_commit',
  ) {
    super('memorial send replay');
    this.name = 'MemorialSendReplay';
  }
}

/**
 * Review Z1 (closes T14 / R31 (b)) — the bound on the read-back's wait for the pool lock. A COMMIT whose acknowledgement
 * was lost leaves the original transaction's outcome unknown until its backend finishes (commits) or aborts — and until
 * then it HOLDS the pool lock. Waiting on that lock makes the read-back's answer definitive; the bound keeps a stuck
 * backend from hanging the request (a timeout is a failed read-back: the outcome stays unknown — keep the photo, 500).
 */
const MEMORIAL_COMMIT_READBACK_LOCK_TIMEOUT = '5s';

/**
 * The Send's COMMIT threw (review Z1): did the version land? Read back by `(pariwar_id, pool_id, idempotency_key)` on a
 * FRESH scope tx (the failed one's client is gone; RLS-scoped as every other read here), AFTER taking the pool lock — the
 * original transaction holds it until it has committed or aborted, so the row read under it is the final answer. Returns
 * the row this key wrote (whoever wrote it) or `null`; ⛔ never swallows its own failure (the caller treats a throw as
 * "outcome unknown").
 */
async function readBackSendAfterAmbiguousCommit(
  deps: AppDeps,
  pariwarIdStr: string,
  where: { readonly pariwarId: ids.PariwarId; readonly poolId: ids.PoolId; readonly idempotencyKey: string },
): Promise<{ readonly submissionId: string } | null> {
  const readTx = await openScopeTx(deps, pariwarIdStr);
  let ok = false;
  try {
    await readTx.client.query(`SET LOCAL lock_timeout = '${MEMORIAL_COMMIT_READBACK_LOCK_TIMEOUT}'`);
    await memorial.lockMemorialPool(readTx.tx, where.poolId);
    const row = await memorial.readMemorialSubmissionByIdempotencyKey(readTx.tx, where);
    ok = true;
    return row === null ? null : { submissionId: row.submissionId };
  } finally {
    await closeScopeTx(readTx, ok);
  }
}

/** The 201's body, and — rebuilt from the existing row — the 200 replay's (the first result, at any age). */
function sendResponse(submissionId: string): MemorialSendResponse {
  return { submissionId, memorialState: 'with_the_trust' };
}

/** Multipart limits for THIS route (Trap 11): `fieldSize` ≥ 32 KiB (6,000 astral code points are 24,000 bytes). */
const MEMORIAL_MULTIPART_LIMITS = {
  files: 1,
  fileSize: MEMORIAL_PHOTO_MAX_BYTES + 1,
  fields: 10,
  fieldSize: 32 * 1024,
  parts: 12,
} as const;

/** The ONE neutral member 404 — the switch off, an id that is ⛔ theirs, ⛔ a drive (Trap 8). */
export function memorialNotFound(): NotFoundError {
  return new NotFoundError('Not found', 'memorial.not_found');
}

function sha256Hex(input: string): string {
  return createHash('sha256').update(input).digest('hex');
}

/** A Postgres unique-violation on EITHER the direct code or `err.cause.code` — the domain convention (`rtbf/handlers.ts`,
 *  `member-data-rights/handlers.ts`). ⛔ Never a direct-only check: it misses every error drizzle wraps, which left the
 *  Trap 12 `23505 → 409 memorial.try_again` mapping inert (a Send that lost the unlocked-insert race answered a 500). */
function isUniqueViolation(err: unknown): boolean {
  if (err === null || typeof err !== 'object') return false;
  const direct = (err as { code?: unknown }).code;
  const cause = (err as { cause?: { code?: unknown } }).cause?.code;
  return direct === '23505' || cause === '23505';
}

interface ParsedSend {
  readonly fields: Readonly<Record<string, string>>;
  readonly photo: { readonly bytes: Buffer; readonly truncated: boolean } | null;
}

/**
 * Read the Send's multipart body (Trap 11): `request.parts()` with per-request limits, fields in any order, the photo
 * optional, an explicit allow-list of field names, a duplicate field or a second file refused, and ⭐ `valueTruncated` /
 * `fieldnameTruncated` on ANY field part refused — `@fastify/multipart` passes an over-long text field through CUT and
 * raises ⛔ no error (⛔ there is ⛔ no `FST_FIELD_SIZE_LIMIT` code — helpdesk's catch arm for it is dead). The first
 * violation is recorded and the stream DRAINED (the helpdesk review-hardening), then thrown.
 */
async function readSendMultipart(request: FastifyRequest): Promise<ParsedSend> {
  if (!request.isMultipart()) throw new BadRequestError('Expected a multipart/form-data body', 'memorial.field_not_allowed');
  const allowed = new Set<string>(MEMORIAL_SEND_FIELDS);
  const fields: Record<string, string> = {};
  let photo: { bytes: Buffer; truncated: boolean } | null = null;
  let pending: BadRequestError | null = null;
  const fail = (message: string, code: string): void => {
    pending ??= new BadRequestError(message, code);
  };
  try {
    for await (const part of request.parts({ limits: MEMORIAL_MULTIPART_LIMITS })) {
      if (part.type === 'file') {
        if (pending !== null || part.fieldname !== MEMORIAL_SEND_FILE_FIELD) {
          if (part.fieldname !== MEMORIAL_SEND_FILE_FIELD) fail('A part is not allowed here', 'memorial.field_not_allowed');
          part.file.resume();
          continue;
        }
        if (photo !== null) {
          fail('A part was sent twice', 'memorial.duplicate_field');
          part.file.resume();
          continue;
        }
        const bytes = await part.toBuffer();
        photo = { bytes, truncated: part.file.truncated };
        continue;
      }
      if (part.fieldnameTruncated || part.valueTruncated) {
        fail('A field is too long', 'memorial.field_too_long');
        continue;
      }
      if (!allowed.has(part.fieldname)) {
        fail('A field is not allowed here', 'memorial.field_not_allowed');
        continue;
      }
      if (Object.prototype.hasOwnProperty.call(fields, part.fieldname)) {
        fail('A field was sent twice', 'memorial.duplicate_field');
        continue;
      }
      if (typeof part.value !== 'string') {
        fail('A field is not allowed here', 'memorial.field_not_allowed');
        continue;
      }
      fields[part.fieldname] = part.value;
    }
  } catch (err) {
    const code = (err as { code?: string }).code;
    if (code === 'FST_FILES_LIMIT') throw new BadRequestError('A part was sent twice', 'memorial.duplicate_field');
    if (code === 'FST_REQ_FILE_TOO_LARGE') throw new BadRequestError('The photo is too large', 'memorial.photo_too_large');
    if (code === 'FST_FIELDS_LIMIT' || code === 'FST_PARTS_LIMIT') {
      throw new BadRequestError('A field is not allowed here', 'memorial.field_not_allowed');
    }
    throw err;
  }
  if (pending !== null) throw pending;
  return { fields, photo };
}

type HandoverResolution =
  | { readonly ok: true; readonly recipient: memorial.MemorialHandoverRecipient; readonly nomineeRef: string }
  | { readonly ok: false };

/**
 * MA5 — the nominee the handover code is addressed to AT SEND TIME, taking the SAME branch `sendHandoverOtp` takes
 * (`claims.service.ts`): while a `-239` suspicion refusal stands, the at-death nominee by version id; else the deceased's
 * PRIMARY nominee, whose version ref is the rank-1 head of the declaration history. ⛔ None resolvable (refusal `kind:
 * 'none'`, ⛔ primary nominee, an undeliverable number, ⛔ rank-1 version row) ⇒ `{ ok: false }` — the Send refuses with
 * `409 memorial.nominee_unresolved` and ⛔ never writes a null recipient. The decrypts run OUTSIDE any transaction.
 */
async function resolveHandoverNominee(
  deps: AppDeps,
  pariwarIdStr: string,
  deceasedMemberId: ids.MemberId,
): Promise<HandoverResolution> {
  const pariwarId = ids.pariwarId(pariwarIdStr);
  const scopeTx = await openScopeTx(deps, pariwarIdStr);
  let ok = false;
  let read:
    | { readonly kind: 'at_death' | 'survivor'; readonly versionId: string; readonly mobileCiphertext: string | null }
    | { readonly kind: 'latest'; readonly mobileCiphertext: string; readonly versionId: string | null }
    | { readonly kind: 'none' };
  try {
    // Story 6.22c DL9 — the ONE resolver the code's sender uses: the `-239` branch first, then the honest nominee after a finding.
    const recipient = await claim.resolveClaimNomineeRecipient(scopeTx.tx, pariwarId, deceasedMemberId);
    if (recipient.kind !== 'latest') {
      if (recipient.kind === 'none') {
        read = { kind: 'none' };
      } else {
        const [version] = await nomineeDomain.getNomineeVersionsByIds(scopeTx.tx, pariwarId, [recipient.versionId]);
        read = { kind: recipient.kind, versionId: recipient.versionId, mobileCiphertext: version?.mobileCiphertext ?? null };
      }
    } else {
      const primary = (await nomineeDomain.getMemberNominees(scopeTx.tx, pariwarId, deceasedMemberId))[0];
      if (!primary) {
        read = { kind: 'none' };
      } else {
        const versionId = await memorial.readLatestPrimaryNomineeVersionId(scopeTx.tx, { pariwarId, memberId: deceasedMemberId });
        read = { kind: 'latest', mobileCiphertext: primary.mobileCiphertext, versionId };
      }
    }
    ok = true;
  } finally {
    await closeScopeTx(scopeTx, ok);
  }
  if (read.kind === 'none') return { ok: false };
  if (read.kind !== 'latest') {
    const canonical = await claim.resolveCorrectionMobile(read.mobileCiphertext, 'member_nominee', pariwarIdStr, deps.encryption);
    return canonical === null ? { ok: false } : { ok: true, recipient: read.kind, nomineeRef: read.versionId };
  }
  if (read.versionId === null) return { ok: false };
  const canonical = normalizeMobile(await decryptNomineeField(read.mobileCiphertext, pariwarIdStr, deps.encryption));
  return canonical === null ? { ok: false } : { ok: true, recipient: 'latest', nomineeRef: read.versionId };
}

// The deceased's name for the intro (MA14) — the shared resolver (`../kyc/member-facing-name.ts`, moved there by `2026-10-27-409`).

export function createMemorialHandlers(deps: AppDeps) {
  function memberCtx(request: FastifyRequest): { memberIdStr: string; pariwarIdStr: string } {
    const memberIdStr = request.requestContext.actorId;
    const pariwarIdStr = request.requestContext.pariwarId;
    if (!memberIdStr || !pariwarIdStr) throw new UnauthorizedError('Authentication required', 'auth.session_required');
    return { memberIdStr, pariwarIdStr };
  }

  function logMultiple(request: FastifyRequest, resolved: memorial.ResolvedMemorialDrive): void {
    if (resolved.matchCount > 1) {
      request.log.warn(
        { matchCount: resolved.matchCount, chosenPoolId: resolved.drive.poolId },
        'memorial: the member has more than one closed drive — writing about only one',
      );
    }
  }

  async function signedPhotoUrl(
    request: FastifyRequest,
    ctx: { memberIdStr: string; pariwarIdStr: string },
    submissionId: string,
    key: string,
  ): Promise<string | null> {
    try {
      const url = await deps.memorialPhotoStorage.signedReadUrl(key, MEMORIAL_PHOTO_URL_TTL_SECONDS);
      emitAuthAudit(deps, request, 'memorial.photo.url', {
        actorId: ctx.memberIdStr,
        pariwarId: ctx.pariwarIdStr,
        context: { submission_id: submissionId, viewer: 'family' },
        resourceLocator: `memorial:${submissionId}`,
      });
      return url;
    } catch (err) {
      request.log.warn({ err, submissionId }, 'memorial: photo url failed — showing the words without the photo');
      return null;
    }
  }

  return {
    /** GET /api/v1/member/memorial/entry — the home probe (AC1): ⛔ no decrypt, ⛔ no audit line. */
    async entry(request: FastifyRequest): Promise<MemorialEntryResponse> {
      if (!deps.config.memorialAuthorshipEnabled) return { memorialEntry: false };
      const { memberIdStr, pariwarIdStr } = memberCtx(request);
      let scopeTx: ScopeTx | undefined;
      let ok = false;
      try {
        scopeTx = await openScopeTx(deps, pariwarIdStr);
        const resolved = await memorial.resolveMemorialDrive(scopeTx.tx, {
          pariwarId: ids.pariwarId(pariwarIdStr),
          memberId: ids.memberId(memberIdStr),
        });
        ok = true;
        return { memorialEntry: resolved !== null };
      } catch (err) {
        request.log.error({ err }, 'memorial: entry probe failed — no entry');
        ok = true; // read-only
        return { memorialEntry: false };
      } finally {
        if (scopeTx) await closeScopeTx(scopeTx, ok);
      }
    },

    /** GET /api/v1/member/memorial — the family's own view (AC1 / AC10). */
    async view(request: FastifyRequest): Promise<MemorialMemberViewResponse> {
      if (!deps.config.memorialAuthorshipEnabled) return { memorial: null };
      const ctx = memberCtx(request);
      const pariwarId = ids.pariwarId(ctx.pariwarIdStr);
      const memberId = ids.memberId(ctx.memberIdStr);

      const scopeTx = await openScopeTx(deps, ctx.pariwarIdStr);
      let ok = false;
      let resolved: memorial.ResolvedMemorialDrive | null;
      let chain: memorial.MemorialChainLink[] = [];
      // Story 11b.5b — the helpline's kinship removal markers of the pool (positions only — ⛔ no name).
      let removals: Awaited<ReturnType<typeof memorial.readMemorialKinshipRemovals>> = [];
      let nameCiphertext: string | null = null;
      let presentationMode: Awaited<ReturnType<typeof resolvePoolNamePresentationModeForRequest>> | null = null;
      try {
        resolved = await memorial.resolveMemorialDrive(scopeTx.tx, { pariwarId, memberId });
        if (resolved !== null) {
          chain = await memorial.readMemorialChain(scopeTx.tx, { pariwarId, poolId: resolved.drive.poolId });
          removals = await memorial.readMemorialKinshipRemovals(scopeTx.tx, { pariwarId, poolId: resolved.drive.poolId });
          nameCiphertext = (await kycDomain.getMemberKycProfile(scopeTx.tx, pariwarId, memberId))?.nameCiphertext ?? null;
          presentationMode = await resolvePoolNamePresentationModeForRequest(scopeTx.tx, pariwarId);
        }
        ok = true;
      } finally {
        await closeScopeTx(scopeTx, ok);
      }
      if (resolved === null || presentationMode === null) return { memorial: null };
      logMultiple(request, resolved);

      // ── Decrypt AFTER the transaction (⛔ KMS inside a tx). ─────────────────────────────────────────────────────────
      let fieldsDecrypted = 0;
      const intro = await resolveMemberFacingName(deps, request, { pariwarId, ciphertext: nameCiphertext, presentationMode }, 'memorial');
      if (intro.decrypted) fieldsDecrypted += 1;

      // Story 11b.4a (Trap 18) — the CHAIN's state: `taken_down` is ⛔ never read off the head alone.
      const state = memorial.deriveMemorialChainState(chain);
      const takenDown = state === 'taken_down';
      const latest = chain.length === 0 ? null : chain[chain.length - 1]!;
      let body: string | null = null;
      let altText: string | null = null;
      let kinship: MemorialKinshipEntry[] | null = null;
      let unavailable: 'memorial.unavailable_now' | null = null;
      // Which read failed — the log names the family list apart from the words (the error NAME only, ⛔ no plaintext).
      let reading: 'words' | 'family list' = 'words';
      if (latest !== null) {
        try {
          body = await decryptMemorialField(latest.submission.bodyCiphertext, ctx.pariwarIdStr, deps.encryption);
          fieldsDecrypted += 1;
          if (latest.submission.altTextCiphertext !== null) {
            altText = await decryptMemorialField(latest.submission.altTextCiphertext, ctx.pariwarIdStr, deps.encryption);
            fieldsDecrypted += 1;
          }
          // Story 11b.5a (KL9) — the family list as SENT. A decrypt or parse failure is the words' failure: `unavailable`, and
          // `canSend` false — else a re-send with ⛔ no list would silently take the list off the page at the next approval.
          if (latest.submission.kinshipCiphertext !== null) {
            reading = 'family list';
            const plain = await decryptMemorialField(latest.submission.kinshipCiphertext, ctx.pariwarIdStr, deps.encryption);
            fieldsDecrypted += 1;
            kinship = parseMemorialKinship(plain);
            if (kinship === null) throw new Error('memorial: the family list did not parse');
          }
        } catch (err) {
          // AC1 — a FAIL-SOFT 200 (responses are PARSED — ⛔ a 500); the app can neither send nor withdraw until it reads.
          request.log.warn(
            { errorName: err instanceof Error ? err.name : typeof err },
            reading === 'words' ? 'memorial: words decrypt failed — unavailable now' : 'memorial: family list unreadable — unavailable now',
          );
          body = null;
          altText = null;
          kinship = null;
          unavailable = memorial.MEMORIAL_UNAVAILABLE_NOW;
        }
      }
      // ── Story 11b.5b (KR7) — what the helpline removed from the version SHOWN (⚠ ⛔ not the head: `[A, pending]` shows v1). ──
      // `-428` PC1 A: "the family is told in the app which entry and why". When the shown version IS the head, its list is the one
      // decrypted above (11b.5a's whole-view rule applies unchanged); otherwise the shown list is decrypted too, and ITS failure blanks
      // only these lines (`kinshipRemovedUnavailable` — copy K-10): the head's words, Send and Withdraw are untouched (BigDev, KR7).
      const shownLink = memorial.shownMemorialLink(chain);
      const shownRemoved = shownLink === null ? [] : memorial.kinshipRemovedIndexesOf(removals, shownLink.submission.submissionId);
      let kinshipRemovedOnRequest: { relation: MemorialKinshipEntry['relation']; name: string }[] = [];
      let kinshipRemovedUnavailable = false;
      if (shownLink !== null && shownRemoved.length > 0) {
        let shownList: MemorialKinshipEntry[] | null = null;
        if (shownLink === latest) {
          shownList = kinship;
        } else if (shownLink.submission.kinshipCiphertext !== null) {
          try {
            const plain = await decryptMemorialField(shownLink.submission.kinshipCiphertext, ctx.pariwarIdStr, deps.encryption);
            fieldsDecrypted += 1;
            shownList = parseMemorialKinship(plain);
            if (shownList === null) throw new Error('memorial: the shown family list did not parse');
          } catch (err) {
            request.log.warn({ errorName: err instanceof Error ? err.name : typeof err }, 'memorial: shown family list unreadable — removal lines unavailable');
            kinshipRemovedUnavailable = true;
          }
        }
        if (shownList !== null) {
          kinshipRemovedOnRequest = shownRemoved.flatMap((i) => {
            const e = shownList![i];
            return e === undefined ? [] : [{ relation: e.relation, name: e.name }];
          });
        }
      }
      // KR8 — the HEAD's own removed positions: "Start from the list I sent" copies the head and must omit them, also after a
      // take-down or a withdraw-approval (which leave nothing shown — `kinshipRemovedOnRequest` is then `[]`).
      const kinshipRemovedFromHead = latest === null ? [] : memorial.kinshipRemovedIndexesOf(removals, latest.submission.submissionId);

      const photoKey = latest?.submission.photoObjectKey ?? null;
      const photoUrl =
        latest !== null && photoKey !== null ? await signedPhotoUrl(request, ctx, latest.submission.submissionId, photoKey) : null;

      emitAuthAudit(deps, request, 'memorial.member.read', {
        actorId: ctx.memberIdStr,
        pariwarId: ctx.pariwarIdStr,
        context: { fields_decrypted: fieldsDecrypted, memorial_state: state },
        resourceLocator: `memorial-pool:${resolved.drive.poolId}`,
      });

      const decision = latest?.decision ?? null;
      const withdrawal = latest?.withdrawal ?? null;
      const view: MemorialMemberView = {
        driveId: resolved.drive.poolId,
        deceasedName: intro.name,
        memorialState: state,
        submissionId: latest?.submission.submissionId ?? null,
        // Z2 — the LATEST version's Send key, picked by name (the family's own random client id; ⛔ on any review DTO).
        idempotencyKey: latest?.submission.idempotencyKey ?? null,
        body,
        altText,
        unavailable,
        hasPhoto: photoKey !== null,
        photoUrl,
        omissions: decision?.omissions.map((o) => ({ field: o.field, start: o.start, end: o.end, reason: o.reason })) ?? [],
        photoLeftOut: decision?.photoLeftOutReason ? { reason: decision.photoLeftOutReason } : null,
        kinship,
        kinshipLeftOut: decision?.kinshipOmissions.map((k) => ({ index: k.index, reason: k.reason })) ?? [],
        kinshipRemovedOnRequest,
        kinshipRemovedUnavailable,
        kinshipRemovedFromHead,
        // KL16 — the registry's flag for the latest version (⛔ a version-id match); an unknown id ⇒ false.
        guardianDeclaration: latest !== null && memorial.memorialVersionCarriesGuardianDeclaration(latest.submission.authorisationCopyVersion),
        // Under `taken_down` (11b.4a MP9) ⛔ no Trust reason rides beside it — the head may carry an older `trust` withdrawal.
        reasonCode: takenDown ? null : withdrawal?.withdrawnBy === 'trust' ? withdrawal.reasonCode : (decision?.reasonCode ?? null),
        earlierApprovalWithdrawn: takenDown ? null : memorial.deriveEarlierApprovalWithdrawn(chain),
        earlierApprovalStands: takenDown ? false : memorial.deriveEarlierApprovalStands(chain),
        canSend: unavailable === null && memorial.memorialCanSend(state),
        canWithdraw: unavailable === null && memorial.memorialCanWithdraw(state),
        authorisation: memorial.currentMemorialAuthorisation(),
      };
      return { memorial: view };
    },

    /** POST /api/v1/member/memorial/submissions — Send (AC4 / AC7). 201, or 200 replaying the version this key wrote. */
    async send(request: FastifyRequest, reply: FastifyReply): Promise<MemorialSendResponse> {
      const ctx = memberCtx(request);
      const pariwarId = ids.pariwarId(ctx.pariwarIdStr);
      const memberId = ids.memberId(ctx.memberIdStr);

      // (1) The Idempotency-Key — required, and of the shape the row stores (0183's CHECK; a longer or odd key could only be a
      //     client bug, so it is refused with the same code rather than a new one the app has no copy for).
      const rawKey = request.headers['idempotency-key'];
      const key = (Array.isArray(rawKey) ? rawKey[0] : rawKey)?.trim();
      if (!key) throw new BadRequestError('An Idempotency-Key header is required', 'memorial.idempotency_key_required');
      if (!memorial.isMemorialSendIdempotencyKey(key)) {
        throw new BadRequestError('A valid Idempotency-Key header is required', 'memorial.idempotency_key_required');
      }

      // (2) Parse (Trap 11).
      const { fields, photo } = await readSendMultipart(request);

      // (3) Resolve the drive (⛔ none ⇒ the neutral 404) AND look the key up in its pool: a version this key already wrote is
      //     the REPLAY — at any age, before anything is validated, uploaded, encrypted or audited (⛔ an audit line).
      const resolveTx = await openScopeTx(deps, ctx.pariwarIdStr);
      let resolveOk = false;
      let resolved: memorial.ResolvedMemorialDrive | null;
      let earlier: { readonly submissionId: string } | null = null;
      try {
        resolved = await memorial.resolveMemorialDrive(resolveTx.tx, { pariwarId, memberId });
        if (resolved !== null) {
          earlier = await memorial.readMemorialSubmissionByIdempotencyKey(resolveTx.tx, {
            pariwarId,
            poolId: resolved.drive.poolId,
            idempotencyKey: key,
          });
        }
        resolveOk = true;
      } finally {
        await closeScopeTx(resolveTx, resolveOk);
      }
      if (resolved === null) throw memorialNotFound();
      logMultiple(request, resolved);
      const drive = resolved.drive;
      if (earlier !== null) {
        request.log.info({ submissionId: earlier.submissionId, found: 'before_upload' }, 'memorial: Send replayed — this key already wrote a version');
        void reply.status(200);
        return sendResponse(earlier.submissionId);
      }

      // (4) Validate — on a DERIVED view; the stored body is the exact string received (Trap 6).
      const body = fields['body'];
      if (body === undefined || isMemorialTextBlank(body)) {
        throw new BadRequestError('Please write a few words before sending', 'memorial.body_blank');
      }
      if (memorialCodePointLength(body) > MEMORIAL_BODY_MAX_CODE_POINTS) {
        throw new BadRequestError('The words are longer than the page can hold', 'memorial.body_too_long');
      }
      const keepRaw = fields['keepPreviousPhoto'];
      if (keepRaw !== undefined && keepRaw !== 'true' && keepRaw !== 'false') {
        throw new BadRequestError('A field is not allowed here', 'memorial.field_not_allowed');
      }
      const keepPreviousPhoto = keepRaw === 'true';
      if (keepPreviousPhoto && photo !== null) {
        throw new BadRequestError('Send a new photo or keep the earlier one, not both', 'memorial.photo_conflict');
      }
      const withPhoto = photo !== null || keepPreviousPhoto;
      const altTextRaw = fields['altText'];
      let altText: string | null = null;
      if (withPhoto) {
        if (altTextRaw === undefined || isMemorialTextBlank(altTextRaw)) {
          throw new BadRequestError('Please describe the photo in a few words', 'memorial.alt_text_required');
        }
        if (memorialCodePointLength(altTextRaw) > MEMORIAL_ALT_TEXT_MAX_CODE_POINTS) {
          throw new BadRequestError('The photo description is too long', 'memorial.alt_text_too_long');
        }
        altText = altTextRaw;
      } else if (altTextRaw !== undefined && altTextRaw !== '') {
        // ⛔ Never silently dropped: a description with no photo is refused, ⛔ discarded.
        throw new BadRequestError('A photo description needs a photo', 'memorial.field_not_allowed');
      }
      const copyVersion = fields['authorisationCopyVersion'];
      if (copyVersion === undefined || copyVersion === '') {
        throw new ConflictError('The permission text has changed — please read it again', 'memorial.authorisation_outdated');
      }
      const locale = fields['authorisationLocale'];
      if (locale !== 'hi' && locale !== 'en') {
        throw new BadRequestError('A field is not allowed here', 'memorial.field_not_allowed');
      }
      // Story 11b.5a (KL8 / KL15) — the family list: present ONLY when non-empty. Malformed JSON, an unknown relation, > 20 entries,
      // a blank or > 200-code-point name, an extra key, `inPhoto` other than `true`, an empty array (the app never sends `[]` — ⛔
      // never coerced to "no list"), or a tick when the Send carries ⛔ no photo ⇒ ONE code, before anything is stored.
      const kinshipRaw = fields['kinship'];
      let kinshipPlain: string | null = null;
      if (kinshipRaw !== undefined) {
        const entries = parseMemorialKinship(kinshipRaw);
        if (entries === null || (!withPhoto && entries.some((e) => e.inPhoto === true))) {
          throw new BadRequestError('We could not read the family list', 'memorial.kinship_invalid');
        }
        kinshipPlain = memorialKinshipPlaintext(entries);
      }
      let stripped: { bytes: Uint8Array; mime: 'image/jpeg' | 'image/png' } | null = null;
      if (photo !== null) {
        if (photo.truncated || photo.bytes.byteLength > MEMORIAL_PHOTO_MAX_BYTES) {
          throw new BadRequestError('The photo is too large', 'memorial.photo_too_large');
        }
        const r = stripMemorialPhotoMetadata(new Uint8Array(photo.bytes));
        if (!r.ok) {
          throw new BadRequestError(
            r.problem === 'photo_type'
              ? 'Please choose a JPEG or PNG photo'
              : r.problem === 'photo_too_large'
                ? 'The photo is too large'
                : 'The photo could not be read',
            `memorial.${r.problem}`,
          );
        }
        stripped = { bytes: r.bytes, mime: r.mime };
      }

      // (5) The nominee the handover code was addressed to (MA5) — BEFORE any `put`, so ⛔ no orphaned object.
      const handover = await resolveHandoverNominee(deps, ctx.pariwarIdStr, memberId);
      if (!handover.ok) {
        throw new ConflictError('We could not find the nominee for this account', 'memorial.nominee_unresolved');
      }

      // The safety scan of the stripped photo (Story 7.23): with no transaction open, and before anything that a refusal would have to undo.
      const photoBytes =
        stripped === null
          ? null
          : await scanUpload(
              deps,
              request,
              stripped.bytes,
              uploadDoor('memorial_photo', { actorId: ctx.memberIdStr, pariwarId: ctx.pariwarIdStr }, () => new BadRequestError('This photo cannot be accepted', 'memorial.photo_refused')),
            );

      // (6) Strip done above; `put` it (a fresh key per Send — never client-supplied). The `put` sits INSIDE the cleanup
      //     `try` and `putKey` is set before it is awaited, so a `put` that stored the object and then threw (a lost
      //     acknowledgement) still gets its object deleted below.
      // `committed` flips the moment the version's row has committed (R3) — INSIDE `mutate`, right after the COMMIT (or
      // the read-back that proved it, Z1): from then on the row references the photo (⛔ never delete it).
      // `outcomeUnknown` — the COMMIT threw AND the read-back failed (Z1): the row may exist, so the photo is KEPT (a
      // possibly-orphaned object is better than a row whose photo was deleted) and ⛔ no `_rolled_back` line is written (a
      // rollback that cannot be proved is ⛔ asserted); the family gets a 500 and the same key replays if it landed.
      let committed = false;
      let outcomeUnknown = false;
      let putKey: string | null = null;
      try {
        if (stripped !== null && photoBytes !== null) {
          putKey = `pariwar/${ctx.pariwarIdStr}/memorial/${drive.poolId}/${randomUUID()}`;
          await deps.memorialPhotoStorage.put(putKey, photoBytes, { contentType: stripped.mime });
        }

        // (7) Encrypt — ⛔ never inside the lock.
        const bodyCiphertext = await encryptMemorialField(body, ctx.pariwarIdStr, deps.encryption);
        const altTextCiphertext = altText === null ? null : await encryptMemorialField(altText, ctx.pariwarIdStr, deps.encryption);
        const kinshipCiphertext =
          kinshipPlain === null ? null : await encryptMemorialField(kinshipPlain, ctx.pariwarIdStr, deps.encryption);

        // (8) The locked section. The scope tx is opened and the pool lock taken BEFORE the audit intent, so the key's
        //     second lookup — a same-key Send that committed while this one queued on the lock — answers the replay with ⛔ no
        //     audit line (ADR-0030: the idempotent no-op pre-check runs BEFORE `withCompensatingAudit`). The write itself runs
        //     under the compensating audit, and the COMMIT is inside `mutate` (a failed COMMIT is compensated).
        const tx = await openScopeTx(deps, ctx.pariwarIdStr);
        let outcome:
          | { readonly kind: 'committed'; readonly submissionId: string }
          | { readonly kind: 'unknown'; readonly err: unknown };
        try {
          await memorial.lockMemorialPool(tx.tx, drive.poolId);
          const again = await memorial.resolveMemorialDrive(tx.tx, { pariwarId, memberId });
          if (again === null || again.drive.poolId !== drive.poolId) throw memorialNotFound();
          const queuedBehind = await memorial.readMemorialSubmissionByIdempotencyKey(tx.tx, {
            pariwarId,
            poolId: drive.poolId,
            idempotencyKey: key,
          });
          if (queuedBehind !== null) throw new MemorialSendReplay(queuedBehind.submissionId, 'under_lock');

          outcome = await audit.withCompensatingAudit(deps.servicePool, {
            auditIntent: {
              pariwarId,
              actorId: ctx.memberIdStr,
              actorRole: null,
              action: MEMORIAL_SUBMISSION_CREATE_ACTION,
              resourceLocator: `memorial-pool:${drive.poolId}`,
              requestPayloadHash: sha256Hex(
                canonicalJsonStringify({
                  pool_id: drive.poolId,
                  // ⛔ No digest of the words (or the description): the audit chain is append-only and erasure never
                  // reaches it, and a hash of short or formulaic text is guessable (the personal-event handlers' rule).
                  has_photo: withPhoto,
                  // Story 11b.5a (KL8) — whether a family list rode with it; ⛔ never a digest of the list (names are short and
                  // guessable — the same rule as the words).
                  has_kinship: kinshipPlain !== null,
                  keep_previous_photo: keepPreviousPhoto,
                  authorisation_copy_version: copyVersion,
                  authorisation_locale: locale,
                  handover_recipient: handover.recipient,
                }),
              ),
              traceId: request.requestContext.traceId ?? null,
            },
            mutate: async () => {
              const chain = await memorial.readMemorialChain(tx.tx, { pariwarId, poolId: drive.poolId });
              const decision = memorial.decideMemorialSend(chain, { authorisationCopyVersion: copyVersion, keepPreviousPhoto });
              if (!decision.ok) {
                switch (decision.refusal) {
                  case 'already_reviewed':
                    throw new ConflictError('The Trust has already approved this memorial', 'memorial.already_reviewed');
                  case 'authorisation_outdated':
                    throw new ConflictError('The permission text has changed — please read it again', 'memorial.authorisation_outdated');
                  case 'no_previous_photo':
                    throw new BadRequestError('There is no earlier photo to keep', 'memorial.no_previous_photo');
                }
              }
              const photoKey = decision.keptPhoto?.objectKey ?? putKey;
              const photoMime = decision.keptPhoto?.mime ?? stripped?.mime ?? null;
              let write: Awaited<ReturnType<typeof memorial.insertMemorialSubmission>>;
              try {
                write = await memorial.insertMemorialSubmission(tx.tx, {
                  pariwarId,
                  poolId: drive.poolId,
                  claimCaseId: drive.claimCaseId,
                  deceasedMemberId: memberId,
                  supersedesSubmissionId: decision.supersedesSubmissionId,
                  bodyCiphertext,
                  altTextCiphertext,
                  kinshipCiphertext,
                  photoObjectKey: photoKey,
                  photoMime,
                  authorisationCopyVersion: copyVersion,
                  authorisationLocale: locale,
                  handoverRecipient: handover.recipient,
                  handoverNomineeRef: handover.nomineeRef,
                  idempotencyKey: key,
                });
              } catch (err) {
                // The unique indexes are a BACKSTOP an unlocked insert can reach (Trap 12). A collision whose key is now
                // on a row was already turned into a replay by the insert; any other is the chain's index.
                if (isUniqueViolation(err)) {
                  throw new ConflictError('Please try sending again', 'memorial.try_again');
                }
                throw err;
              }
              // An UNLOCKED writer with this same key won the index: nothing was written here (the SAVEPOINT rolled the
              // attempt back), so the intent is compensated and the family gets the replay.
              if (write.kind === 'replay') throw new MemorialSendReplay(write.row.submissionId, 'unique_backstop');
              const inserted = write.row.submissionId;
              try {
                await closeScopeTx(tx, true); // COMMIT — inside `mutate`, so a failed COMMIT writes the compensating line
              } catch (commitErr) {
                // Z1 — a COMMIT that threw is AMBIGUOUS (its acknowledgement may be all that was lost): read back by the key.
                let landed: { readonly submissionId: string } | null;
                try {
                  landed = await readBackSendAfterAmbiguousCommit(deps, ctx.pariwarIdStr, {
                    pariwarId,
                    poolId: drive.poolId,
                    idempotencyKey: key,
                  });
                } catch (readErr) {
                  request.log.error(
                    {
                      errorName: commitErr instanceof Error ? commitErr.name : typeof commitErr,
                      readBackErrorName: readErr instanceof Error ? readErr.name : typeof readErr,
                      poolId: drive.poolId,
                    },
                    'memorial: Send COMMIT failed and the read-back failed — outcome unknown, the photo is kept',
                  );
                  // Returned, ⛔ thrown: a throw out of `mutate` would write a `_rolled_back` line for a row that may exist.
                  return { kind: 'unknown', err: commitErr } as const;
                }
                if (landed === null) throw commitErr; // ⛔ row ⇒ it rolled back: compensate, delete the photo (below)
                if (landed.submissionId !== inserted) {
                  // This transaction rolled back and a same-key Send that queued behind it wrote the key's row: that row
                  // is the first result — the replay (compensated: THIS attempt wrote nothing; this request's photo goes).
                  throw new MemorialSendReplay(landed.submissionId, 'after_failed_commit');
                }
                request.log.warn(
                  { errorName: commitErr instanceof Error ? commitErr.name : typeof commitErr, submissionId: inserted },
                  'memorial: Send COMMIT reported a failure but the version landed (read back by key) — answered as committed',
                );
              }
              // The row has committed and references `putKey`; nothing below may undo it (R3).
              committed = true;
              return { kind: 'committed', submissionId: inserted } as const;
            },
          });
        } finally {
          await closeScopeTx(tx, false); // ROLLBACK on every path that did not COMMIT (a no-op once committed)
        }

        if (outcome.kind === 'unknown') {
          outcomeUnknown = true;
          throw outcome.err;
        }
        void reply.status(201);
        return sendResponse(outcome.submissionId);
      } catch (err) {
        // Only an object THIS request `put` — never a reused `keepPreviousPhoto` object, never one the committed row
        // references, and ⛔ never while the COMMIT's outcome is unknown (Z1). On a replay the replayed row references ITS
        // OWN object (or none), so this one is unreferenced too.
        if (putKey !== null && !committed && !outcomeUnknown) {
          const orphan = putKey;
          await deps.memorialPhotoStorage.delete(orphan).catch((cleanupErr: unknown) => {
            request.log.warn({ err: cleanupErr }, 'memorial: photo cleanup after a failed Send failed');
          });
        }
        if (err instanceof MemorialSendReplay) {
          request.log.info({ submissionId: err.submissionId, found: err.found }, 'memorial: Send replayed — this key already wrote a version');
          void reply.status(200);
          return sendResponse(err.submissionId);
        }
        throw err;
      }
    },

    /** POST /api/v1/member/memorial/submissions/:id/withdraw — the family withdraws before review (AC8). */
    async withdraw(request: FastifyRequest): Promise<MemorialWithdrawResponse> {
      const ctx = memberCtx(request);
      const pariwarId = ids.pariwarId(ctx.pariwarIdStr);
      const memberId = ids.memberId(ctx.memberIdStr);
      const { id } = request.params as { id: string };
      await audit.withCompensatingAudit(deps.servicePool, {
        auditIntent: {
          pariwarId,
          actorId: ctx.memberIdStr,
          actorRole: null,
          action: MEMORIAL_SUBMISSION_WITHDRAW_ACTION,
          resourceLocator: `memorial:${id.toLowerCase()}`,
          requestPayloadHash: sha256Hex(canonicalJsonStringify({ submission_id: id, withdrawn_by: 'family' })),
          traceId: request.requestContext.traceId ?? null,
        },
        mutate: async () => {
          const tx = await openScopeTx(deps, ctx.pariwarIdStr);
          let txOk = false;
          try {
            await withLockedSessionChain(tx.tx, { pariwarId, memberId }, async (chain) => {
              const verdict = memorial.decideFamilyWithdraw(chain, id);
              if (verdict === 'not_found') throw memorialNotFound();
              if (verdict === 'not_withdrawable') {
                throw new ConflictError('This version can no longer be withdrawn', 'memorial.not_withdrawable');
              }
              await memorial.insertMemorialWithdrawal(tx.tx, {
                submissionId: id,
                pariwarId,
                withdrawnBy: 'family',
                reasonCode: null,
                internalNoteCiphertext: null,
                actorId: ctx.memberIdStr,
                actorDisplay: null,
              });
            });
            txOk = true;
          } finally {
            await closeScopeTx(tx, txOk);
          }
        },
      });
      return { memorialState: 'withdrawn' };
    },
  };
}

/** Resolve the session's drive (⛔ none ⇒ 404), take the pool lock FIRST, then read the chain (MA9). */
async function withLockedSessionChain(
  tx: Db,
  who: { readonly pariwarId: ids.PariwarId; readonly memberId: ids.MemberId },
  fn: (chain: memorial.MemorialChainLink[]) => Promise<void>,
): Promise<void> {
  const resolved = await memorial.resolveMemorialDrive(tx, who);
  if (resolved === null) throw memorialNotFound();
  await memorial.lockMemorialPool(tx, resolved.drive.poolId);
  const chain = await memorial.readMemorialChain(tx, { pariwarId: who.pariwarId, poolId: resolved.drive.poolId });
  await fn(chain);
}

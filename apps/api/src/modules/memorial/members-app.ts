// The family memorial on the MEMBERS' APP drive screen (Story 11b.5c — `2026-10-31-428` item 1 + rider, `2026-10-31-432` R1 A;
// build decisions MC1–MC10 of `2026-12-19-617`).
//
//   GET /api/v1/member/drive-detail/:driveToken/memorial        — the memorial (JSON; MC1)
//   GET /api/v1/member/drive-detail/:driveToken/memorial-photo  — its photo (bytes; MC4)
//
// ⭐ KEPT IN STEP WITH THE PUBLIC PAGE (`-432` R1 A's accepted cost): the SAME version the public page shows (`readPublicMemorial`
// inside `readMembersAppMemorial`), the SAME decrypt-and-compose rule (`composeFamilyMemorial` — ⛔ never a second copy), the SAME
// metadata-free photo variant (`memorialPhotoVariant` — ⛔ never the STORED object, whose ICC profile keeps description and date
// tags), the SAME per-Pariwar publication switch (MC5 — `-160` cl.4(e): it *"turns publication off irrespective of the underlying
// member authorisation"*). PLUS the one limit the public page does ⛔ not have: the version SHOWN must have been sent under a
// permission that names the members' app (MC2 — *"memorials sent earlier … never appear in the app"*).
//
// ⭐ TWO UNIFORM ANSWERS on the read, ⛔ never more: `404 memorial.not_found` = the drive is ⛔ not visible to this member (a NUL
// byte, an unknown token, a `spawned` pool, another Pariwar's drive — exactly the drive detail's own 404 set, so it reveals
// nothing new); `200 {familyMemorial: null}`, byte-identical, for every hidden memorial (the memorial switch off, ⛔ no shown
// version, an earlier permission, the publication switch off, a take-down, an erased member, a bad envelope, nothing left).
// The photo route answers ONE empty 404 for every refusal (⛔ never JSON — an image request) — a missing or stale `?v=` marker
// included (`-617` note 15). The ONE departure: a malformed / extra query is `400` — Fastify validates the query BEFORE the session
// guard (so a bearer-less malformed request is 400, ⛔ not 401, and skips the limit hook); it names nothing about any drive.
//
// ⚠ MC10 — A NAMED DEPARTURE FROM MA11: every other AUTHENTICATED memorial read that decrypts writes one read line
// (`memorial.member.read` / `.review.read` / `.takedown.read`). This one writes ⛔ none: the content is exactly what the
// unauthenticated public page shows (which writes none), and a per-member line would build a record of which member viewed whose
// memorial. The drive detail's own `member_drive_detail.coordinates_viewed` line is ⛔ not duplicated. (A member who trips the photo
// route's limit gets the platform's generic `rate_limit.exceeded` line — member key and route pattern, ⛔ never the drive token.)
// ⚠ COST (AC4): each open decrypts up to three Tier-1 fields (words; the description when a photo is shown; the list) and each
// decrypt fires the KMS `decryptDek` audit hook — the same per-render cost the public page pays on a cache miss. ⛔ No DEK cache.

import { createHash } from 'node:crypto';

import type { MemberDriveMemorialParams, MemberDriveMemorialPhotoQuery, MemberDriveMemorialResponse } from '@twt/contracts';
import { ids, memorial, member as memberDomain } from '@twt/domain';
import type { FastifyReply, FastifyRequest } from 'fastify';

import type { AppDeps } from '../../context.js';
import { UnauthorizedError } from '../../http-errors.js';
import { withKmsOutageClassification } from '../kyc/name-render.js';
import { closeScopeTx, openScopeTx } from '../multi-tenant/scope-tx.js';
import { memorialPhotoVariant } from '../public-pages/memorial-photo-variant.js';
import { composeFamilyMemorial } from '../public-pages/memorial-public-read.js';
import { memorialNotFound } from './handlers.js';

/** The memorial value every hidden case answers — ONE shape, so a member can ⛔ never tell the cases apart. */
const NO_MEMORIAL: MemberDriveMemorialResponse = { familyMemorial: null, photoVersion: null };

/**
 * `2026-12-19-617` dated notes 11 + 15 — the shown photo's opaque version marker: 16 hex of a SHA-256 over the shown version and
 * its stored object (⛔ either one on the wire). The app puts it in the photo address, so Android's image pipeline (which caches
 * by address, whatever `Cache-Control` says) can ⛔ never redraw an earlier version's photo after the photo shown changed — and
 * the photo route REFUSES an address whose marker is ⛔ not the one it would compute now (note 15), so a version change between
 * the read and the photo request can ⛔ never put the NEW photo's bytes at the OLD address.
 */
function photoVersionOf(submissionId: string, objectKey: string): string {
  return createHash('sha256').update(`${submissionId}\n${objectKey}`).digest('hex').slice(0, 16);
}

export function createMembersAppMemorialHandlers(deps: AppDeps) {
  /** The authenticated member's Pariwar (from the SESSION only — ⛔ never a client-supplied id) or 401. */
  function memberPariwar(request: FastifyRequest): string {
    const memberIdStr = request.requestContext.actorId;
    const pariwarIdStr = request.requestContext.pariwarId;
    if (!memberIdStr || !pariwarIdStr) throw new UnauthorizedError('Authentication required', 'auth.session_required');
    return pariwarIdStr;
  }

  return {
    /**
     * GET …/drive-detail/:driveToken/memorial — MC1. The memorial switch is read AFTER the session guard (the module's GET order:
     * a bearer-less request is 401 even with the switch off) and answers the empty shape, ⛔ never a 404. A KMS outage is
     * classified and propagates (⇒ 500), ⛔ never swallowed as a quiet `null`.
     */
    async memorial(request: FastifyRequest): Promise<MemberDriveMemorialResponse> {
      const pariwarIdStr = memberPariwar(request);
      const { driveToken } = request.params as MemberDriveMemorialParams;
      if (!deps.config.memorialAuthorshipEnabled) return NO_MEMORIAL;
      // ⚠ A NUL byte is a 404, ⛔ not a 500 (Postgres `22021`), and the guard is HERE — ⛔ never a tighter param regex, whose 400
      // would become an oracle (the drive detail's own guard, `member-pool/handlers.ts`).
      if (driveToken.includes('\u0000')) throw memorialNotFound();
      const pariwarId = ids.pariwarId(pariwarIdStr);

      const scopeTx = await openScopeTx(deps, pariwarIdStr);
      let ok = false;
      let shown: memorial.PublicMemorialVersion | null;
      try {
        const read = await memorial.readMembersAppMemorial(scopeTx.tx, { pariwarId, driveToken });
        if (read === null) throw memorialNotFound();
        // MC5 — the per-Pariwar publication switch hides the memorial here too (kept in step with the public page).
        const publicationEnabled = await memberDomain.resolveDirectoryPublicationEnabled(scopeTx.tx, pariwarId);
        shown = publicationEnabled ? read.version : null;
        ok = true;
      } finally {
        await closeScopeTx(scopeTx, ok);
      }
      if (shown === null) return NO_MEMORIAL;
      // ⭐ Decrypted OUTSIDE the scope tx (⛔ no connection held across KMS calls); the one rule both surfaces share.
      const familyMemorial = await composeFamilyMemorial(request.log, shown, {
        pariwarIdStr,
        encryption: withKmsOutageClassification(deps.encryption),
        surface: 'members-app',
      });
      if (familyMemorial === null) return NO_MEMORIAL;
      const photoVersion =
        familyMemorial.photo === null || shown.photo === null ? null : photoVersionOf(shown.submissionId, shown.photo.objectKey);
      return { familyMemorial, photoVersion };
    },

    /**
     * GET …/drive-detail/:driveToken/memorial-photo — MC4. DECRYPT-FREE (like the public photo route), so it can ⛔ not know that
     * the read dropped the memorial for a bad envelope — the app asks for it only when the read returned a photo. EVERY refusal
     * is the same empty 404 — a missing or stale `?v=` marker too (note 15); the read is wrapped so a throw (a NUL that slipped
     * through, a DB fault) is that 404 too — ⛔ never the public route's bare `try/finally`. `Cache-Control: private` — a shared cache must ⛔ never key a member route.
     */
    async memorialPhoto(request: FastifyRequest, reply: FastifyReply): Promise<FastifyReply> {
      const pariwarIdStr = memberPariwar(request);
      const { driveToken } = request.params as MemberDriveMemorialParams;
      const refuse = (): FastifyReply => reply.status(404).send();
      if (!deps.config.memorialAuthorshipEnabled) return refuse();
      if (driveToken.includes('\u0000')) return refuse();
      const pariwarId = ids.pariwarId(pariwarIdStr);

      let target: { readonly objectKey: string; readonly mime: string; readonly submissionId: string } | null = null;
      try {
        const scopeTx = await openScopeTx(deps, pariwarIdStr);
        let ok = false;
        try {
          const publicationEnabled = await memberDomain.resolveDirectoryPublicationEnabled(scopeTx.tx, pariwarId);
          if (publicationEnabled) target = await memorial.readMembersAppMemorialPhotoTarget(scopeTx.tx, pariwarId, driveToken);
          ok = true;
        } finally {
          await closeScopeTx(scopeTx, ok);
        }
      } catch (err) {
        request.log.error({ errorName: err instanceof Error ? err.name : typeof err }, 'members-app: memorial photo target read failed — 404');
        return refuse();
      }
      if (target === null) return refuse();
      // `-617` note 15 — FAIL CLOSED on the version marker: the address must name the photo shown NOW. An absent `v` (a hand-made
      // request) or a stale one (the Trust changed the shown version between the app's read and this request) is the same empty
      // 404 — so the new photo's bytes are ⛔ never cached by the phone at the old version's address.
      const { v } = request.query as MemberDriveMemorialPhotoQuery;
      if (v === undefined || v !== photoVersionOf(target.submissionId, target.objectKey)) return refuse();

      let stored: Uint8Array | null;
      try {
        stored = await deps.memorialPhotoStorage.getBytes(target.objectKey);
      } catch (err) {
        // The object key is ⛔ never logged (it names the Pariwar and the version).
        request.log.error({ errorName: err instanceof Error ? err.name : typeof err }, 'members-app: memorial photo read failed — 404');
        return refuse();
      }
      if (stored === null) return refuse();
      let jpeg: Buffer;
      try {
        jpeg = await memorialPhotoVariant(stored);
      } catch (err) {
        request.log.error({ errorName: err instanceof Error ? err.name : typeof err }, 'members-app: memorial photo re-encode failed — 404');
        return refuse();
      }
      // 300 s — the public page's take-down latency (its edge `s-maxage`); `private` keeps it off every shared cache.
      return reply
        .status(200)
        .header('Content-Type', 'image/jpeg')
        .header('Cache-Control', 'private, max-age=300')
        .header('X-Content-Type-Options', 'nosniff')
        .send(jpeg);
    },
  };
}

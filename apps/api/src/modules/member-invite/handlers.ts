// Member invite handlers — Story 13.7 (Task 3; AC5; Decision `2026-12-25-640` QE1 A, QE2, QE5 A, QE10 A, QE11 A).
//
// ONE scope tx (`openScopeTx` — `twt_app` under RLS): the Pariwar's passport names, the member's one code (`findOrCreateInviteLink`, the
// ONE writer and the ONE gate) and the name's CIPHERTEXT. It commits; THEN the name is decrypted (⛔ KMS inside a tx) — a failure there
// loses the NAME only, ⛔ the link (the message then ends at the link).
// ⛔ The code, the link or the name in a log line, an audit line or an error (I4). `invite: null` never says why.

import { buildAppLinkUrl, type MemberInviteLinkResponse } from '@twt/contracts';
import { ids, kyc as kycDomain, member as memberDomain, passport as passportDomain } from '@twt/domain';
import type { FastifyReply, FastifyRequest } from 'fastify';

import type { AppDeps } from '../../context.js';
import { UnauthorizedError } from '../../http-errors.js';
import { emitAuthAudit } from '../auth/shared/audit.js';
import { decryptKycField } from '../kyc/kyc-crypto.js';
import { normalisePublicName } from '../kyc/name-render.js';
import { closeScopeTx, openScopeTx } from '../multi-tenant/scope-tx.js';

const NO_INVITE: MemberInviteLinkResponse = { invite: null };

export interface MemberInviteHandlers {
  link(request: FastifyRequest, reply: FastifyReply): Promise<MemberInviteLinkResponse>;
}

export function createMemberInviteHandlers(deps: AppDeps): MemberInviteHandlers {
  /**
   * QE2 — the member's OWN name, in FULL, as registered (⛔ `resolveMemberFacingName`: it applies the Pariwar's presentation mode, which
   * shortens a name for OTHER readers; ⛔ `splitFirstNameLastInitial`). `null` on ⛔ profile, the erasure sentinel, ⛔ a visible character, or
   * any decrypt failure — logged by the error's NAME alone.
   */
  async function ownFullName(request: FastifyRequest, pariwarId: ids.PariwarId, ciphertext: string | null): Promise<string | null> {
    if (ciphertext === null) return null;
    try {
      const stored = await decryptKycField(ciphertext, pariwarId, deps.encryption);
      if (stored === memberDomain.ANONYMIZED_SENTINEL) return null;
      return normalisePublicName(kycDomain.publicNameTokens(stored).join(' '));
    } catch (err) {
      request.log.warn({ errorName: err instanceof Error ? err.name : typeof err }, 'member-invite: name decrypt failed — the link without a name');
      return null;
    }
  }

  return {
    /** POST /api/v1/member/invite-link — the session member's own link, or `{ invite: null }`. */
    async link(request, reply) {
      const memberIdStr = request.requestContext.actorId;
      const pariwarIdStr = request.requestContext.pariwarId;
      if (!memberIdStr || !pariwarIdStr) throw new UnauthorizedError('Authentication required', 'auth.session_required');
      void reply.header('cache-control', 'private, no-store');

      const { enabled, origin } = deps.config.inviteLinks;
      if (!enabled || origin === null) return NO_INVITE;

      const pariwarId = ids.pariwarId(pariwarIdStr);
      const memberId = ids.memberId(memberIdStr);
      const scopeTx = await openScopeTx(deps, pariwarIdStr);
      let ok = false;
      try {
        // The passport FIRST: ⛔ names ⇒ ⛔ message to put a link in ⇒ ⛔ a row written.
        const passport = await passportDomain.getPariwarPassport(scopeTx.tx, pariwarId);
        const invite = passport === null ? null : await memberDomain.findOrCreateInviteLink(scopeTx.client, { pariwarId, memberId });
        // The name's ciphertext ALONE (review round 2, CR2-P9 — ⛔ the whole profile row: nothing else of it is used here).
        const ciphertext = invite === null ? null : await kycDomain.getMemberNameCiphertext(scopeTx.tx, pariwarId, memberId);
        ok = true;
        await closeScopeTx(scopeTx, true);
        if (passport === null || invite === null) return NO_INVITE;

        if (invite.created) emitAuthAudit(deps, request, 'member.invite_link_created', { actorId: memberIdStr, pariwarId: pariwarIdStr });
        return {
          invite: {
            link: buildAppLinkUrl(origin, 'invite', invite.code),
            inviterName: await ownFullName(request, pariwarId, ciphertext),
            pariwarNameEn: passport.displayNameEn,
            pariwarNameHi: passport.displayNameHi,
          },
        };
      } finally {
        await closeScopeTx(scopeTx, ok);
      }
    },
  };
}

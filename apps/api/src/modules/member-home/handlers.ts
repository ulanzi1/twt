// Member home-screen read handlers — Story 3.7 (Task 3; AC1/AC2).
//
// ONE route: GET /api/v1/member/lock-in-status — the read seam that drives the topmost home-screen
// lock-in clock widget. A thin SURFACE over data that already exists on the member's event stream
// (the Story 3.6b `member.lock_in_entered` marker) — NO write path, NO new event, NO schema change.
//
// ── Module naming (Project Structure Notes) ────────────────────────────────────────────────────────
// Own `member-home/` module rather than folding into `vyawastha-shulk/` (that is the PAYMENT surface,
// not lifecycle/home) — mirrors 3.6b's choice to keep a self-contained module and avoid premature
// coupling with the Epic-8 "My Pool" surface that eventually replaces this widget (AC3).
//
// ── Server-authoritative clock (Dev Notes "Server-authoritative computation") ───────────────────────
// `unlockDate` + `daysRemaining` are computed HERE from `deps.clock()` so the figure is canonical and
// the client never re-derives policy. `unlockDate` uses leap-safe `setDate` arithmetic (NOT fixed-ms
// addition — `setDate` handles month/year rollover; mirrors the 3.6b P9 `validThrough` fix,
// `vyawastha-shulk/handlers.ts:138-140`). `daysRemaining` uses ms subtraction between two UTC instants —
// that is fine (ms arithmetic only breaks for *additions* spanning months, not for differences). Clamped ≥0.

import { ids, marketplace, member as memberDomain } from '@twt/domain';
import type {
  MemberHomeSectionsResponse,
  MemberIdentityCheckNoticeResponse,
  MemberJoiningNextStepResponse,
  MemberLockInStatusResponse,
} from '@twt/contracts';
import type { FastifyReply, FastifyRequest } from 'fastify';

import type { AppDeps } from '../../context.js';
import { ApiError, UnauthorizedError } from '../../http-errors.js';
import { isManualFallbackEnabled } from '../kyc/manual-fallback-seam.js';
import { closeScopeTx, openScopeTx } from '../multi-tenant/scope-tx.js';

const MS_PER_DAY = 24 * 60 * 60 * 1000;

/**
 * The widget's two figures (Story 3.7; Story 3.14 AC2). `unlockDate` is the ONE shared definition
 * (`member.lockInUnlockAt` — the lock-in expiry tick uses the same function), so "0 days remaining" is
 * shown exactly when the tick treats the lock-in as due: `daysRemaining === 0` ⇔ `member.isLockInDue`.
 * Exported for that pin (`tests/unit/member-home-lock-in-figures.test.ts`).
 */
export function lockInClockFigures(
  clock: { enteredAt: Date; lockInDaysAtJoin: number },
  now: Date,
): { unlockDate: Date; daysRemaining: number } {
  const unlockDate = memberDomain.lockInUnlockAt(clock.enteredAt, clock.lockInDaysAtJoin);
  const daysRemaining = Math.max(0, Math.ceil((unlockDate.getTime() - now.getTime()) / MS_PER_DAY));
  return { unlockDate, daysRemaining };
}

/** Story 12.4 (QE10, I8) — `GET /member/home-sections` never stores in a device or proxy cache. */
const PRIVATE_NO_STORE = 'private, no-store';

/**
 * Story 12.4 (code review P8; I8) — the id-free diagnostic code of an unexpected failure: the error's own `code`, else its `cause`'s (drizzle's
 * `DrizzleQueryError` carries the driver's error on `cause` and has NO `code` — the standing readers run through `db.execute`, so a pool, RLS or
 * connection failure there arrives wrapped; `memorial` / `rtbf` / `member-data-rights` read both levels the same way). ⚠ Only a SHORT
 * alphanumeric / underscore string passes (a SQLSTATE such as `53300` or `42501`, an errno such as `ECONNRESET`): free text, a hyphenated UUID
 * and anything long are refused, because the code is the one part of an unexpected error that is logged. ⛔ `cause.message`: Drizzle's message
 * embeds the query's params, which carry the member id. Never throws — a throwing getter or Proxy trap yields no code, and the caller still
 * answers the ONE 500.
 */
const SAFE_ERROR_CODE = /^[A-Za-z0-9_]{1,32}$/;
function errorCodeOf(err: unknown): string | undefined {
  try {
    for (const candidate of [err, typeof err === 'object' && err !== null ? (err as { cause?: unknown }).cause : undefined]) {
      if (typeof candidate !== 'object' || candidate === null || !('code' in candidate)) continue;
      const code = (candidate as { code?: unknown }).code;
      if (typeof code === 'string' && SAFE_ERROR_CODE.test(code)) return code;
    }
  } catch {
    // a throwing getter / trap: no code
  }
  return undefined;
}

/**
 * Story 12.4 (I8) — the home-sections read's ONE 500: the cause is logged by NAME and error CODE only (the SQLSTATE / errno — no id), so
 * ⛔ a member id ever sits beside "offers" in a log line (the global handler would log `err` whole, message included).
 */
export class MemberHomeSectionsInternalError extends ApiError {
  public constructor() {
    super(500, 'member_home.sections_internal', 'Something went wrong');
  }
}

export function createMemberHomeHandlers(deps: AppDeps) {
  /** Read the authenticated member's (memberId, pariwarId) or fail 401. */
  function memberCtx(request: FastifyRequest): { memberIdStr: string; pariwarIdStr: string } {
    const memberIdStr = request.requestContext.actorId;
    const pariwarIdStr = request.requestContext.pariwarId;
    if (!memberIdStr || !pariwarIdStr) {
      throw new UnauthorizedError('Authentication required', 'auth.session_required');
    }
    return { memberIdStr, pariwarIdStr };
  }

  return {
    /**
     * GET /api/v1/member/lock-in-status — the home widget's read. Returns the current lifecycle
     * `state` always; the `lockIn` clock figures ONLY while `state === 'lock-in'` (else `null`, so the
     * widget self-suppresses — AC1 "ONLY for members in lock-in state" + AC3 expiry behavior).
     */
    async lockInStatus(request: FastifyRequest): Promise<MemberLockInStatusResponse> {
      const { memberIdStr, pariwarIdStr } = memberCtx(request);
      const memberId = ids.memberId(memberIdStr);
      const now = deps.clock();

      const scopeTx = await openScopeTx(deps, pariwarIdStr);
      let ok = false;
      try {
        const state = await memberDomain.getMemberStateAt(scopeTx.tx, memberId, now);

        // Not in lock-in → no clock; the widget renders nothing (AC1/AC3 self-suppression).
        if (state !== 'lock-in') {
          ok = true;
          return { state, lockIn: null };
        }

        const clock = await memberDomain.getLockInClock(scopeTx.tx, memberId, now);
        // In `lock-in` but no readable clock-start marker (absent or malformed payload) — fail-soft to
        // a null clock rather than 500; the widget simply does not render (Dev Notes home fail-soft).
        if (!clock) {
          ok = true;
          return { state, lockIn: null };
        }

        const { unlockDate, daysRemaining } = lockInClockFigures(clock, now);

        const result: MemberLockInStatusResponse = {
          state,
          lockIn: {
            enteredAt: clock.enteredAt.toISOString(),
            unlockDate: unlockDate.toISOString(),
            daysRemaining,
            lockInDays: clock.lockInDaysAtJoin,
            clauseId: memberDomain.LOCK_IN_POLICY_CLAUSE_ID,
            clauseVersion: clock.lockInPolicyVersion,
          },
        };
        ok = true;
        return result;
      } finally {
        await closeScopeTx(scopeTx, ok);
      }
    },

    /**
     * Story 3.13a (DL5, N3, N4) — GET /api/v1/member/identity-check-notice. The SESSION's member, read inside the session's
     * Pariwar scope (0218's RLS is Pariwar-wide; the domain read filters `member_id`). `{ notice: { reason, resend } }` while staff
     * could ⛔ confirm them and they still await a check; else `{ notice: null }`. A read failure THROWS (⇒ 500) — ⛔
     * fail-soft to `null`: a silent `null` would hide a real message (the app hides the card on an error, DL6). ⛔ write.
     * `Cache-Control: no-store` (R2-P4) — the reason is the member's own data and must not sit in a device or proxy HTTP cache
     * (the other personal-data member reads set the same header; the app's own query cache is kept clear by `gcTime: 0`).
     */
    async identityCheckNotice(request: FastifyRequest, reply: FastifyReply): Promise<MemberIdentityCheckNoticeResponse> {
      void reply.header('cache-control', 'no-store');
      const { memberIdStr, pariwarIdStr } = memberCtx(request);
      const scopeTx = await openScopeTx(deps, pariwarIdStr);
      let ok = false;
      try {
        const pariwarId = ids.pariwarId(pariwarIdStr);
        const notice = await memberDomain.readMemberIdentityCheckNotice(scopeTx.tx, pariwarId, ids.memberId(memberIdStr), {
          // Story 3.16a DL9 — the fallback seam (the DigiLocker-only switch, PQ5 A) is the API's; the domain asks it only when
          // nothing else has already decided `resend`, so a read costs at most one lookup.
          resolveRouteClosed: async (memberState) =>
            !(await isManualFallbackEnabled(deps, scopeTx.tx, {
              pariwarId,
              memberState,
              onError: (err) => request.log.warn({ err }, 'identity-check-notice: manual-fallback flag lookup failed, using config default'),
            })),
        });
        // Story 3.14 (`-584` Q2 (b) A) — asked ONLY when there is no notice: a member staff could ⛔ confirm sees that card only.
        const waiting =
          notice === null ? await memberDomain.readMemberIdentityConfirmationWaiting(scopeTx.tx, pariwarId, ids.memberId(memberIdStr)) : false;
        ok = true;
        // N3 — mapped BY HAND: the closed reason and the closed `resend` code, ⛔ anything else the domain object might grow.
        return { notice: notice === null ? null : { reason: notice.reason, resend: notice.resend }, waiting };
      } finally {
        await closeScopeTx(scopeTx, ok);
      }
    },

    /**
     * Story 3.18 (DL2, DL3) — GET /api/v1/member/joining/next-step. The step the SESSION's member stopped at while joining, or
     * `null` once they have joined (or are terminal) — the Home card "Finish joining" opens it. ONE domain call
     * (`getJoiningNextStep` — the rule reads the lock-in gate once), inside the member's scope transaction, `now = deps.clock()`.
     * Read-only: ⛔ audit line (the member reading their own progress, like `/vyawastha-shulk/status`), ⛔ write. A read failure
     * THROWS (⇒ 500); the app hides the card on any error (DL5). `no-store` — the member's own progress on a possibly shared phone.
     */
    async joiningNextStep(request: FastifyRequest, reply: FastifyReply): Promise<MemberJoiningNextStepResponse> {
      void reply.header('cache-control', 'no-store');
      const { memberIdStr, pariwarIdStr } = memberCtx(request);
      const now = deps.clock();
      const scopeTx = await openScopeTx(deps, pariwarIdStr);
      let ok = false;
      try {
        const nextStep = await memberDomain.getJoiningNextStep(
          scopeTx.tx,
          ids.pariwarId(pariwarIdStr),
          ids.memberId(memberIdStr),
          now,
        );
        ok = true;
        return { nextStep };
      } finally {
        await closeScopeTx(scopeTx, ok);
      }
    },

    /**
     * Story 12.4 (Decision `2026-12-02-542` QE1 B, QE10; I5, I8) — GET /api/v1/member/home-sections. Is there an offers section on the
     * SESSION member's home right now? `true` only when it would show something; `false` for a member with nothing to show AND for a
     * member the Trust shows no offers to (frozen, death-reported, …) — byte-identical (QE1 B). The phone mounts the offers section, and
     * calls the offer routes at all, only on a fresh `true`. ⭐ This read is an ADDITION in front of 12.3's seven offer routes, ⛔ a
     * replacement: they still refuse a stopped member themselves (I5). ONE call into the domain (`readOfferSectionPresence` — 12.3's
     * own standing stop and shelf page; ⛔ an offer rule here, the AC8 token fence). Inside the member's scope transaction (RLS — the
     * frozen read needs `app.pariwar_id`). `private, no-store`. Any failure → ONE 500, logged ⛔ with an id (I8).
     */
    async homeSections(request: FastifyRequest, reply: FastifyReply): Promise<MemberHomeSectionsResponse> {
      void reply.header('cache-control', PRIVATE_NO_STORE);
      const { memberIdStr, pariwarIdStr } = memberCtx(request);
      try {
        const scopeTx = await openScopeTx(deps, pariwarIdStr);
        let ok = false;
        try {
          const offers = await marketplace.readOfferSectionPresence(scopeTx.tx, scopeTx.client, {
            pariwarId: ids.pariwarId(pariwarIdStr.toLowerCase()),
            memberId: ids.memberId(memberIdStr.toLowerCase()),
          });
          ok = true;
          return { offers };
        } finally {
          await closeScopeTx(scopeTx, ok);
        }
      } catch (err) {
        if (err instanceof ApiError) throw err;
        // By NAME and CODE only (I8): the message and the cause can carry a member / module id (a pg constraint message quotes the key; a Drizzle
        // message embeds the params). The shape-checked `code` (`errorCodeOf`) carries none — and it is what tells a pool exhaustion, an RLS
        // refusal and a plain bug apart, also when drizzle wrapped the driver error.
        const code = errorCodeOf(err);
        request.log.error(
          { route: 'home-sections', error: err instanceof Error ? err.name : typeof err, ...(code === undefined ? {} : { code }) },
          '[member-home] unexpected error',
        );
        throw new MemberHomeSectionsInternalError();
      }
    },
  };
}

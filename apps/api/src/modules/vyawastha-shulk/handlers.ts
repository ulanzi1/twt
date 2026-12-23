// Signup ₹110 Vyawastha Shulk handlers — Story 3.6b (Task 6; AC1/AC2/AC3/AC4).
//
// The wizard's FINAL step — it closes the signup loop. THREE routes:
//   · intent  — build a SERVER-authoritative UPI Intent URL (VPA + amount from config; never
//               client-named — R4) + the `tr` idempotency nonce. No DB; the OS UPI app handles payment.
//   · confirm — THE load-bearing path. Self-attest the UTR → ALWAYS persist the AR-67 receipt (D3),
//               then evaluate the 5-condition
//               lock-in gate (AC2) and emit member.vyawastha_shulk_paid + member.lock_in_entered ONLY
//               when all five hold (R2). The receipt and the gated transition run in TWO scope-txs so a
//               gate-fail / policy-503 leaves the receipt durably committed (R2 ordering decision).
//   · status  — the UI's paid / lock-in view.
//   · submit  — Story 3.17: "Continue without paying" — joining WITHOUT a payment while the fee is optional.
//   · homeCards — Story 3.19b: may Home show the three fee cards? `feeCards: false` ⇔ a death report stands
//               (`-620`). ⛔ Add a reason for `false` without a ruling — it would hide fee cards from a member the
//               Panel did not name.
//
// ── Story 3.17 — the fee OPTIONAL by default (`joining_fee_required` off; Decision `2026-11-28-524`) ──────
// The switch is read ONCE per request on `deps.serviceDb` BEFORE any scope transaction (`joining-fee-seam.ts`,
// TR14). Where the fee is optional, a `pending-fee` member's Confirm joins by `member.joining_submitted` — a
// payer's Confirm is their Submit (DL2) — and Submit joins without a receipt. Where it is required, the confirm
// is exactly `891f5529`'s and Submit is 409. Both run the ONE `enterLockIn` (`enter-lock-in.ts`): an advisory
// lock + an unbounded state re-read serialise the joining act (I3).
//
// ── Module naming (flag, R4 / Project Structure Notes) ──────────────────────────────────────────────
// The architecture names a generic `modules/payment/` for UPI Intent dispatch (L4286/L4599), but that
// is Epic 8's contribution (member→nominee) surface; 3.6b keeps the signup-fee path in its own
// `vyawastha-shulk/` module to avoid prematurely coupling with the Epic-8 payment-module shape.
//
// ── First PRODUCTION caller of member.vyawastha_shulk_paid + member.lock_in_entered (R1) ─────────────
// Both event types + the pending-fee → lock-in transition were FROZEN by Story 3.1; every prior
// reference was a test seed. 3.6b EMITS them in production. actorId is the member's uuid — NEVER the
// string 'system' on the actor_id uuid column (R7; the actor PAYLOAD field is 'member').

import { randomUUID } from 'node:crypto';

import type {
  VyawasthaShulkConfirmRequest,
  VyawasthaShulkConfirmResponse,
  VyawasthaShulkHomeCardsResponse,
  VyawasthaShulkIntentResponse,
  VyawasthaShulkRenewalConfirmResponse,
  VyawasthaShulkRenewalStatusResponse,
  VyawasthaShulkStatusResponse,
  VyawasthaShulkSubmitResponse,
} from '@twt/contracts';
import { claim as claimDomain, ids, member as memberDomain, payment as paymentDomain } from '@twt/domain';
import type { FastifyReply, FastifyRequest } from 'fastify';

import type { AppDeps } from '../../context.js';
import { ConflictError, ServiceUnavailableError, UnauthorizedError } from '../../http-errors.js';
import { emitAuthAudit } from '../auth/shared/audit.js';
import { closeScopeTx, openScopeTx } from '../multi-tenant/scope-tx.js';
import { enterLockIn, LOCK_IN_OR_PAST, TERMINAL_STATES, type EnterLockInInput, type JoiningEvent } from './enter-lock-in.js';
import { joiningFeeAccessLogger, readJoiningFeeRequired } from './joining-fee-seam.js';

/** Options a live-DB spec passes to drive the race legs (DL13); production passes none. */
export interface VyawasthaShulkHandlerTestHooks {
  /** Awaited inside `enterLockIn` after the advisory lock + state read, before any append. */
  afterJoiningStateRead?: EnterLockInInput['afterStateRead'];
}

/**
 * States a RENEWAL confirm accepts — a renewing member is already POST-lock-in (Story 3.8, Task 4).
 * Restricting to these three is load-bearing: it keeps a renewal from ever routing through the
 * reducer's `pending-fee → lock-in` arm (which would re-apply lock-in — exactly what AC3 forbids).
 * `active` (early renewal before grace) is identity in the reducer → just extends `validThrough`.
 */
const RENEWABLE_STATES = new Set(['active', 'active-in-grace', 'lapsed-unpaid']);

/** Story 3.19b (as `member-home`'s `home-sections`) — `GET /home-cards` never stores in a device or proxy cache. */
const PRIVATE_NO_STORE = 'private, no-store';

/** Mask a UTR for audit/logging — last 4 only (never the full self-attested transaction ref). */
function maskUtr(utr: string): string {
  return utr.length <= 4 ? '****' : `****${utr.slice(-4)}`;
}

export function createVyawasthaShulkHandlers(deps: AppDeps, hooks: VyawasthaShulkHandlerTestHooks = {}) {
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
     * POST /api/v1/member/vyawastha-shulk/intent — build the server-constructed UPI Intent URL. The
     * VPA + amount come from config (server-authoritative — never client-supplied; R4). 503 when the
     * trust VPA is unconfigured (a server gap, like 3.6a's pariwar-unconfigured 503).
     */
    async intent(request: FastifyRequest): Promise<VyawasthaShulkIntentResponse> {
      const { memberIdStr, pariwarIdStr } = memberCtx(request);
      const vpa = deps.config.vyawasthaShulkVpa;
      const amountInr = deps.config.vyawasthaShulkAmountInr;
      if (!vpa) {
        emitAuthAudit(deps, request, 'member_vyawastha_shulk.failure', {
          actorId: memberIdStr,
          pariwarId: pariwarIdStr,
          context: { reason: 'unconfigured' },
        });
        throw new ServiceUnavailableError(
          'The signup fee is not available',
          'vyawastha_shulk.unconfigured',
        );
      }

      // Build the tr idempotency nonce + the upi://pay URL SERVER-side (R4 — the client never names the
      // amount or payee). tn = the human-readable note; tr = the idempotency key echoed to confirm.
      const tr = `signup-${memberIdStr}-${randomUUID()}`;
      const tn = `signup-shulk-${memberIdStr}`;
      const upiUrl =
        `upi://pay?pa=${encodeURIComponent(vpa)}&am=${amountInr}&cu=INR` +
        `&tn=${encodeURIComponent(tn)}&tr=${encodeURIComponent(tr)}`;

      emitAuthAudit(deps, request, 'member_vyawastha_shulk.intent', {
        actorId: memberIdStr,
        pariwarId: pariwarIdStr,
        context: { amount_inr: amountInr },
      });
      return { upiUrl, tr, amountInr, vpa };
    },

    /**
     * POST /api/v1/member/vyawastha-shulk/confirm — the load-bearing path (AC1/AC2/AC3/AC4). See the
     * module header for the two-scope-tx ordering rationale (R2).
     */
    async confirm(request: FastifyRequest): Promise<VyawasthaShulkConfirmResponse> {
      const body = request.body as VyawasthaShulkConfirmRequest;
      const { memberIdStr, pariwarIdStr } = memberCtx(request);
      const memberId = ids.memberId(memberIdStr);
      const pariwarId = ids.pariwarId(pariwarIdStr);
      const now = deps.clock();
      const amountInr = deps.config.vyawasthaShulkAmountInr;

      // ── Story 3.17 (DL2) — the switch, read BEFORE any scope tx (TR14). A read ERROR counts as the fee
      //    REQUIRED (I8): the payment is kept and the member joins by today's event, judged by the fee date —
      //    never less generous than the day of Submit. ⚠ PERMANENT for that member (the recorded event decides,
      //    I4) — the one departure from `-522` F4 A's "everyone", recorded in `-524` item 3. ──
      let feeRequired: boolean;
      try {
        feeRequired = await readJoiningFeeRequired(deps, pariwarIdStr, now, joiningFeeAccessLogger(request.log));
      } catch (err) {
        request.log.warn({ err }, '[vyawastha-shulk] joining_fee_required unreadable at confirm — the fee counts as required');
        feeRequired = true;
      }

      // ── tx-1: persist the receipt and COMMIT (D3 — receipt always retained, even if the gate/policy
      //    step in tx-2 later fails). ⛔ Reference Code is captured here any more: Story 3.15 (DL6) moved it to
      //    its own signup step (`modules/member-attribution/`), the ONE writer of `member_attribution` (N6). ──
      let receiptView: VyawasthaShulkConfirmResponse['receipt'] | undefined;
      let idempotent = false;
      const scopeTx1 = await openScopeTx(deps, pariwarIdStr);
      let ok1 = false;
      try {
        const exists = await memberDomain.memberExists(scopeTx1.tx, pariwarId, memberId);
        if (!exists) {
          throw new ConflictError('Member not found', 'vyawastha_shulk.member_not_found');
        }
        // ⭐ Story 3.19 (DL7 (B), `-587` item 7) — the claim INTAKE key FIRST, then the state UNBOUNDED under it: a receipt
        // written here (from any non-terminal state — `active` / `active-in-grace` included) moves the membership year's P, so
        // it SERIALISES with the renewal tick (which takes the same key first and reads P under it) — a payment can never
        // land between the tick's reads and its `grace_entered` append. ⛔ Any other advisory lock before it.
        await claimDomain.lockAndReadDeathReport(scopeTx1.client, pariwarId, memberId);
        const state = await memberDomain.getCurrentMemberState(scopeTx1.tx, memberId);
        if (TERMINAL_STATES.has(state)) {
          throw new ConflictError(
            'Member is in a terminal state — the signup fee cannot be recorded',
            'vyawastha_shulk.member_terminal',
          );
        }

        // P9: setFullYear handles leap years correctly (365×24h fixed-ms is 1 day short on ~25% of cohorts).
        // ⚠ Story 3.19 (DL4 (A)): the payment's own horizon (FR-1 record) — ⛔ the membership year; renewal reads
        // `member/membership-year.ts` (Story 3.19, `-585`).
        const validThrough = new Date(now);
        validThrough.setFullYear(now.getFullYear() + 1);
        try {
          const row = await paymentDomain.insertVyawasthaShulkReceipt(scopeTx1.tx, {
            memberId,
            pariwarId,
            tr: body.tr,
            utr: body.utr,
            amountInr,
            paymentMethod: 'upi_intent',
            validThrough,
          });
          receiptView = {
            paidAt: row.paidAt.toISOString(),
            validThrough: row.validThrough.toISOString(),
            amountInr: row.amountInr,
            utr: row.utr,
            paymentMethod: row.paymentMethod,
          };
          // Receipt inserted — commit it (AR-67; D3).
          ok1 = true;
        } catch (err) {
          // Same-`tr` re-confirm (AC1): the UNIQUE violation marks the idempotent path — do NOT insert
          // a second receipt or re-capture; load the existing receipt below and re-evaluate lock-in.
          // (The tx is aborted after this error; closeScopeTx COMMIT becomes a no-op ROLLBACK.)
          if (paymentDomain.isReceiptTrDuplicate(err)) {
            idempotent = true;
          } else {
            throw err;
          }
        }
      } catch (err) {
        await closeScopeTx(scopeTx1, false);
        emitAuthAudit(deps, request, 'member_vyawastha_shulk.failure', {
          actorId: memberIdStr,
          pariwarId: pariwarIdStr,
          context: { reason: err instanceof ConflictError ? err.code : 'error' },
        });
        throw err;
      }
      await closeScopeTx(scopeTx1, ok1);

      // ── tx-2: evaluate the gate + (if satisfied) emit the two events + write the snapshot column ──
      const scopeTx2 = await openScopeTx(deps, pariwarIdStr);
      let ok2 = false;
      // Set only when projectMemberState is actually called for member.lock_in_entered in this
      // request — the correct axis for the lock_in_entered audit (distinct from `idempotent` which
      // is about the receipt tr, and from `lockInEntered` which conflates two different paths).
      let lockInEnteredEventEmitted = false;
      let lockInPolicyVersion: string | undefined;
      try {
        // For an idempotent re-confirm the receipt was not (re)created in tx-1 — load it now.
        // P3: Filter by memberId to prevent cross-member receipt exposure (member B submitting member
        // A's tr would otherwise retrieve A's row and enter lock-in on A's behalf).
        if (idempotent) {
          const existing = await paymentDomain.getReceiptByTr(
            scopeTx2.tx,
            pariwarId,
            memberId,
            body.tr,
          );
          if (!existing) {
            // Vanishingly unlikely (the duplicate proved a row exists) — treat as a not-found.
            throw new ConflictError('Receipt not found', 'vyawastha_shulk.receipt_not_found');
          }
          receiptView = {
            paidAt: existing.paidAt.toISOString(),
            validThrough: existing.validThrough.toISOString(),
            amountInr: existing.amountInr,
            utr: existing.utr,
            paymentMethod: existing.paymentMethod,
          };
        }
        if (!receiptView) {
          // Unreachable: tx-1 set it on the fresh path, the block above on the idempotent path.
          throw new Error('[vyawastha-shulk] receipt view missing after persistence');
        }

        // P7 (kept, inside `enterLockIn`): terminal states are re-checked at tx-2 — a concurrent withdrawal
        // between tx-1 commit and tx-2 open would otherwise produce a misleading outstanding:['kyc'] rather than
        // a 409. The receipt is already committed (tx-1); a 409 rejects only the transition attempt.
        //
        // Story 3.17 — ONE lock-in entry (DL3): the advisory lock + the unbounded state re-read, the gate, the
        // policy (503 when unprovisioned), then the joining event. Where the fee is REQUIRED (or the switch read
        // errored): today's joining `member.vyawastha_shulk_paid` with the STORED receipt's UTR (`-475`). Where it
        // is optional (the default): `member.joining_submitted` — a payer's Confirm is their Submit (DL2). A
        // Confirm from `LOCK_IN_OR_PAST` stores the receipt (tx-1) and emits nothing, either way (DL6 (a)).
        const joiningEvent: JoiningEvent = feeRequired
          ? { kind: 'paid', utr: receiptView.utr, amountInr }
          : { kind: 'submitted' };
        const entered = await enterLockIn(scopeTx2, {
          memberId,
          pariwarId,
          memberIdStr,
          now,
          joiningEvent,
          ...(hooks.afterJoiningStateRead ? { afterStateRead: hooks.afterJoiningStateRead } : {}),
        });
        const lockInEntered = entered.lockInEntered;
        const lockInDaysAtJoin = entered.lockInDaysAtJoin;
        const outstanding: VyawasthaShulkConfirmResponse['outstanding'] = entered.outstanding;
        lockInEnteredEventEmitted = entered.emitted;
        lockInPolicyVersion = entered.lockInPolicyVersion;

        const result: VyawasthaShulkConfirmResponse = {
          receipt: receiptView,
          lockInEntered,
          ...(lockInDaysAtJoin !== undefined ? { lockInDaysAtJoin } : {}),
          outstanding,
        };
        ok2 = true;

        // Fire-and-forget audits, AFTER ok2 — NO PII (masked UTR + amount; the snapshot is non-PII).
        //
        // `paid`  — fires iff a NEW receipt was persisted in this request (= !idempotent). The
        //   `!idempotent || lockInEntered` original condition was wrong: it fired even when idempotent
        //   and the member was already in lock-in (LOCK_IN_OR_PAST path), but no new receipt was
        //   written. Correct axis: "was a new receipt row inserted?"
        //
        // `lock_in_entered` — fires iff projectMemberState was actually called for that event this
        //   request (lockInEnteredEventEmitted). The `!idempotent` original condition had two bugs:
        //   (1) suppressed the audit on policy-503 re-confirms where events WERE emitted (idempotent=true
        //       because same tr, but lock_in_entered happened for the first time); (2) fired spuriously
        //   on already-locked-in fresh-tr confirms (idempotent=false but LOCK_IN_OR_PAST, no events).
        if (!idempotent) {
          emitAuthAudit(deps, request, 'member_vyawastha_shulk.paid', {
            actorId: memberIdStr,
            pariwarId: pariwarIdStr,
            context: { masked_utr: maskUtr(body.utr), amount_inr: amountInr },
          });
        }
        if (lockInEnteredEventEmitted && lockInDaysAtJoin !== undefined) {
          emitAuthAudit(deps, request, 'member.lock_in_entered', {
            actorId: memberIdStr,
            pariwarId: pariwarIdStr,
            context: {
              lock_in_days_at_join: lockInDaysAtJoin,
              lock_in_policy_version: lockInPolicyVersion,
            },
          });
        }
        return result;
      } catch (err) {
        // P5: Emit failure for ALL tx-2 errors, including lock_in.policy_unavailable — that 503 is
        // operationally significant (the Pariwar's clause is missing) and must leave an audit trace.
        // The prior ServiceUnavailableError guard incorrectly suppressed it.
        emitAuthAudit(deps, request, 'member_vyawastha_shulk.failure', {
          actorId: memberIdStr,
          pariwarId: pariwarIdStr,
          context: {
            reason: err instanceof ServiceUnavailableError ? err.code : 'lock_in_step_error',
          },
        });
        throw err;
      } finally {
        await closeScopeTx(scopeTx2, ok2);
      }
    },

    /**
     * POST /api/v1/member/vyawastha-shulk/submit — Story 3.17 (DL3): "Continue without paying". While the fee
     * is optional in the member's Pariwar (the default), a `pending-fee` member whose four other gate
     * conditions hold joins WITHOUT a receipt: `member.joining_submitted` + `member.lock_in_entered` +
     * `setLockInDaysAtJoin`, through the SAME `enterLockIn` a payer's Confirm uses (I5). Where the fee is
     * required: 409 `vyawastha_shulk.fee_required`, nothing written. A switch that cannot be read: 503
     * `vyawastha_shulk.fee_switch_unavailable` (retryable), nothing written. The audit fires AFTER the COMMIT
     * (unlike the confirm's, which fires before its `finally` close).
     */
    async submit(request: FastifyRequest): Promise<VyawasthaShulkSubmitResponse> {
      const { memberIdStr, pariwarIdStr } = memberCtx(request);
      const memberId = ids.memberId(memberIdStr);
      const pariwarId = ids.pariwarId(pariwarIdStr);
      const now = deps.clock();

      let feeRequired: boolean;
      try {
        feeRequired = await readJoiningFeeRequired(deps, pariwarIdStr, now, joiningFeeAccessLogger(request.log));
      } catch (err) {
        request.log.warn({ err }, '[vyawastha-shulk] joining_fee_required unreadable at submit — 503');
        emitAuthAudit(deps, request, 'member_vyawastha_shulk.failure', {
          actorId: memberIdStr,
          pariwarId: pariwarIdStr,
          context: { reason: 'vyawastha_shulk.fee_switch_unavailable', kind: 'submit' },
        });
        throw new ServiceUnavailableError(
          'Finishing without paying is not available right now',
          'vyawastha_shulk.fee_switch_unavailable',
        );
      }

      const scopeTx = await openScopeTx(deps, pariwarIdStr);
      let committed = false;
      let entered: Awaited<ReturnType<typeof enterLockIn>>;
      try {
        const exists = await memberDomain.memberExists(scopeTx.tx, pariwarId, memberId);
        if (!exists) {
          throw new ConflictError('Member not found', 'vyawastha_shulk.member_not_found');
        }
        if (feeRequired) {
          // The order DL3 names: terminal and already-joined answers come first (a member already in lock-in
          // gets 200 even where the fee is now required); only a member who would JOIN is refused.
          const state = await memberDomain.getCurrentMemberState(scopeTx.tx, memberId);
          if (TERMINAL_STATES.has(state)) {
            throw new ConflictError('Member is in a terminal state', 'vyawastha_shulk.member_terminal');
          }
          if (!LOCK_IN_OR_PAST.has(state)) {
            throw new ConflictError(
              'Paying the membership fee is required in this Pariwar',
              'vyawastha_shulk.fee_required',
            );
          }
        }
        entered = await enterLockIn(scopeTx, {
          memberId,
          pariwarId,
          memberIdStr,
          now,
          joiningEvent: { kind: 'submitted' },
          ...(hooks.afterJoiningStateRead ? { afterStateRead: hooks.afterJoiningStateRead } : {}),
        });
        await closeScopeTx(scopeTx, true);
        committed = true;
      } catch (err) {
        if (!committed) await closeScopeTx(scopeTx, false);
        emitAuthAudit(deps, request, 'member_vyawastha_shulk.failure', {
          actorId: memberIdStr,
          pariwarId: pariwarIdStr,
          context: {
            reason: err instanceof ConflictError || err instanceof ServiceUnavailableError ? err.code : 'error',
            kind: 'submit',
          },
        });
        throw err;
      }

      // AFTER the COMMIT (F5: the confirm's audit fires before its COMMIT — Submit's must not). NO PII.
      if (entered.emitted && entered.lockInDaysAtJoin !== undefined) {
        emitAuthAudit(deps, request, 'member_vyawastha_shulk.submitted', {
          actorId: memberIdStr,
          pariwarId: pariwarIdStr,
          context: { lock_in_days_at_join: entered.lockInDaysAtJoin },
        });
        emitAuthAudit(deps, request, 'member.lock_in_entered', {
          actorId: memberIdStr,
          pariwarId: pariwarIdStr,
          context: {
            lock_in_days_at_join: entered.lockInDaysAtJoin,
            lock_in_policy_version: entered.lockInPolicyVersion,
          },
        });
      }
      return {
        lockInEntered: entered.lockInEntered,
        ...(entered.lockInDaysAtJoin !== undefined ? { lockInDaysAtJoin: entered.lockInDaysAtJoin } : {}),
        outstanding: entered.outstanding,
      };
    },

    /** GET /api/v1/member/vyawastha-shulk/status — the UI's paid / lock-in view. */
    async status(request: FastifyRequest): Promise<VyawasthaShulkStatusResponse> {
      const { memberIdStr, pariwarIdStr } = memberCtx(request);
      const memberId = ids.memberId(memberIdStr);
      const pariwarId = ids.pariwarId(pariwarIdStr);
      const now = deps.clock();
      // Story 3.17 (DL3) — read BEFORE the scope tx (TR14). A thrown read answers the shipped default, the fee
      // optional — Submit re-reads the switch itself (I8): 503 `fee_switch_unavailable` if it is still unreadable, 409
      // `fee_required` where it reads required.
      let feeRequired: boolean;
      try {
        feeRequired = await readJoiningFeeRequired(deps, pariwarIdStr, now, joiningFeeAccessLogger(request.log));
      } catch (err) {
        request.log.warn({ err }, '[vyawastha-shulk] joining_fee_required unreadable at status — answering the default, optional');
        feeRequired = false;
      }
      const scopeTx = await openScopeTx(deps, pariwarIdStr);
      let ok = false;
      try {
        const latest = await paymentDomain.getLatestReceipt(scopeTx.tx, pariwarId, memberId);
        const state = await memberDomain.getMemberStateAt(scopeTx.tx, memberId, now);
        const gate = await memberDomain.evaluateLockInGate(scopeTx.tx, pariwarId, memberId, now);
        // ⭐ Story 3.19 (AC9) — `validThrough` is P, the membership year's paid-through date (⛔ the latest receipt's own
        // `valid_through`); undefined for a payer with no year yet (identity not confirmed) or a member who never paid.
        const year = await memberDomain.getMembershipYear(scopeTx.tx, pariwarId, memberId, now);
        const result: VyawasthaShulkStatusResponse = {
          paid: latest !== null,
          ...(year.paidThrough ? { validThrough: year.paidThrough.toISOString() } : {}),
          lockInEntered: LOCK_IN_OR_PAST.has(state),
          outstanding: gate.outstanding,
          feeOptional: !feeRequired,
        };
        ok = true;
        return result;
      } finally {
        await closeScopeTx(scopeTx, ok);
      }
    },

    /**
     * Story 3.19b (Decision `2026-12-23-620` option A; `-621` DL1 A, DL2 A) — GET /api/v1/member/vyawastha-shulk/home-cards. May
     * the SESSION member's Home show the three cards that ask for the membership fee (the never-paid card, the renewal card, the
     * paid-member card)? `feeCards: false` ⇔ a death report stands (`-620`: from the day a claim for the member's death is filed
     * until a District Admin finds them alive and innocent) — the claim module's ONE predicate, by call (⛔ a copy of its SQL; ⛔ the
     * locking variant — a read takes no intake lock). ⛔ Add a reason for `false` without a ruling — it would hide fee cards from a
     * member the Panel did not name. `private, no-store`, set FIRST. ⛔ The answer is logged at any level (the route logs at `warn`);
     * an unexpected failure reaches the global handler, which logs `{ err }` through the logger's serializer.
     */
    async homeCards(request: FastifyRequest, reply: FastifyReply): Promise<VyawasthaShulkHomeCardsResponse> {
      void reply.header('cache-control', PRIVATE_NO_STORE);
      const { memberIdStr, pariwarIdStr } = memberCtx(request);
      const memberId = ids.memberId(memberIdStr);
      const pariwarId = ids.pariwarId(pariwarIdStr);
      const scopeTx = await openScopeTx(deps, pariwarIdStr);
      let ok = false;
      try {
        const standing = await claimDomain.isDeathReportStanding(scopeTx.tx, pariwarId, memberId);
        ok = true;
        return { feeCards: !standing };
      } finally {
        await closeScopeTx(scopeTx, ok);
      }
    },

    /**
     * GET /api/v1/member/vyawastha-shulk/renewal-status — the canonical FR-12A `vyawastha_shulk_status`
     * payload (Story 3.8, AC4/AC5). Computed live per request from events + the membership year (Story 3.19 —
     * `paid_through` is P, ⛔ a receipt's own date; no cache) → trivially within the ≤60s freshness invariant. The domain field `daysUntilGraceEnds`
     * maps to the wire `days_until_lapse` (the FR-12A vocabulary, fixed by PRD line 252).
     */
    async renewalStatus(request: FastifyRequest): Promise<VyawasthaShulkRenewalStatusResponse> {
      const { memberIdStr, pariwarIdStr } = memberCtx(request);
      const memberId = ids.memberId(memberIdStr);
      const pariwarId = ids.pariwarId(pariwarIdStr);
      const now = deps.clock();
      const scopeTx = await openScopeTx(deps, pariwarIdStr);
      let ok = false;
      try {
        const status = await memberDomain.getVyawasthaShulkStatus(
          scopeTx.tx,
          pariwarId,
          memberId,
          now,
        );
        const result: VyawasthaShulkRenewalStatusResponse = {
          paid_through: status.paidThrough ? status.paidThrough.toISOString() : null,
          days_until_lapse: status.daysUntilGraceEnds,
          in_renewal_grace: status.inRenewalGrace,
          grace_remaining_days: status.graceRemainingDays,
        };
        ok = true;
        return result;
      } finally {
        await closeScopeTx(scopeTx, ok);
      }
    },

    /**
     * POST /api/v1/member/vyawastha-shulk/renew/intent — the renewal UPI Intent (Story 3.8, AC2).
     * Identical to the signup intent (server-authoritative VPA + amount; `tr` idempotency nonce) but
     * with the renewal `tn` grammar `renewal-shulk-{memberId}-{year}` (year from the injected clock).
     */
    async renewIntent(request: FastifyRequest): Promise<VyawasthaShulkIntentResponse> {
      const { memberIdStr, pariwarIdStr } = memberCtx(request);
      const vpa = deps.config.vyawasthaShulkVpa;
      const amountInr = deps.config.vyawasthaShulkAmountInr;
      if (!vpa) {
        emitAuthAudit(deps, request, 'member_vyawastha_shulk.failure', {
          actorId: memberIdStr,
          pariwarId: pariwarIdStr,
          context: { reason: 'unconfigured', kind: 'renewal' },
        });
        throw new ServiceUnavailableError(
          'The renewal fee is not available',
          'vyawastha_shulk.unconfigured',
        );
      }

      const year = deps.clock().getFullYear();
      const tr = `renewal-${memberIdStr}-${randomUUID()}`;
      const tn = `renewal-shulk-${memberIdStr}-${year}`;
      const upiUrl =
        `upi://pay?pa=${encodeURIComponent(vpa)}&am=${amountInr}&cu=INR` +
        `&tn=${encodeURIComponent(tn)}&tr=${encodeURIComponent(tr)}`;

      emitAuthAudit(deps, request, 'member_vyawastha_shulk.intent', {
        actorId: memberIdStr,
        pariwarId: pariwarIdStr,
        context: { amount_inr: amountInr, kind: 'renewal' },
      });
      return { upiUrl, tr, amountInr, vpa };
    },

    /**
     * POST /api/v1/member/vyawastha-shulk/renew/confirm — self-attest the UTR → persist a renewal
     * receipt + emit member.vyawastha_shulk_paid (kind: 'renewal') in ONE scope-tx (Story 3.8, AC2/AC3).
     *
     * Differs from the signup confirm: (a) NO lock-in gate — a renewing member is post-lock-in;
     * (b) only renewable states (active / active-in-grace / lapsed-unpaid) are accepted (a pre-active
     * state would route the reducer through `pending-fee → lock-in`, re-applying lock-in — AC3 forbids
     * it); (c) receipt + event commit ATOMICALLY (no gate to separate them). Idempotent on the `tr`:
     * a same-`tr` re-confirm returns the existing receipt and re-emits NOTHING (the pre-check on
     * `getReceiptByTr` keeps the single tx un-aborted; the UNIQUE constraint is the race backstop).
     */
    async renewConfirm(request: FastifyRequest): Promise<VyawasthaShulkRenewalConfirmResponse> {
      const body = request.body as VyawasthaShulkConfirmRequest;
      const { memberIdStr, pariwarIdStr } = memberCtx(request);
      const memberId = ids.memberId(memberIdStr);
      const pariwarId = ids.pariwarId(pariwarIdStr);
      const now = deps.clock();
      const amountInr = deps.config.vyawasthaShulkAmountInr;

      const scopeTx = await openScopeTx(deps, pariwarIdStr);
      let ok = false;
      let renewed = false;
      try {
        const exists = await memberDomain.memberExists(scopeTx.tx, pariwarId, memberId);
        if (!exists) {
          throw new ConflictError('Member not found', 'vyawastha_shulk.member_not_found');
        }
        // ⭐ Story 3.19 (DL7 (B)) — the claim INTAKE key FIRST, then the state UNBOUNDED under it (⛔ the bounded
        // `getMemberStateAt`): the renewal tick takes the same key first, so a renewal payment and the tick's
        // `grace_entered` SERIALISE — a member who has just paid is never graced by a tick that read them before the payment.
        await claimDomain.lockAndReadDeathReport(scopeTx.client, pariwarId, memberId);
        const state = await memberDomain.getCurrentMemberState(scopeTx.tx, memberId);
        if (!RENEWABLE_STATES.has(state)) {
          // Pre-active / lock-in / terminal — renewal does not apply (would re-apply lock-in or be a
          // no-op on a member who hasn't completed signup). The UI surfaces renewal only post-lock-in.
          throw new ConflictError(
            'Member is not in a renewable state',
            'vyawastha_shulk.not_renewable',
          );
        }

        // Idempotency pre-check: an existing receipt for this `tr` means a re-confirm — return it and
        // emit nothing (keeps the single tx un-aborted, unlike relying on the UNIQUE-violation abort).
        const existing = await paymentDomain.getReceiptByTr(scopeTx.tx, pariwarId, memberId, body.tr);
        let receiptRow = existing;
        if (!existing) {
          // P9: setFullYear handles leap years (365×24h fixed-ms is a day short on ~25% of cohorts).
          // ⚠ Story 3.19 (DL4 (A)): the payment's own horizon (FR-1 record) — ⛔ the membership year; renewal reads
          // `member/membership-year.ts` (Story 3.19, `-585`). A renewal from `active` is a PREPAYMENT of the next year.
          const validThrough = new Date(now);
          validThrough.setFullYear(now.getFullYear() + 1);
          // P2 + D2: SAVEPOINT guards the insert so a 23505 race doesn't abort the outer tx. After a
          // violation we roll back to the savepoint, leaving the tx in a clean (non-aborted) state, and
          // then either re-read the committed receipt (same-`tr` race → idempotent path) or raise a
          // 409 (same-UTR within the pariwar → D2 payment-integrity guard).
          await scopeTx.client.query(`SAVEPOINT renewal_confirm_insert`);
          try {
            receiptRow = await paymentDomain.insertVyawasthaShulkReceipt(scopeTx.tx, {
              memberId,
              pariwarId,
              tr: body.tr,
              utr: body.utr,
              amountInr,
              paymentMethod: 'upi_intent',
              validThrough,
            });
            await scopeTx.client.query(`RELEASE SAVEPOINT renewal_confirm_insert`);
            // Emit the renewal transition in the SAME scope-tx (atomic with the receipt). The reducer
            // routes active-in-grace/lapsed-unpaid → active and is identity from active — NEVER through
            // pending-fee → lock-in, so AC3's "no re-lock-in" holds by construction. actorId = member.
            await memberDomain.projectMemberState(scopeTx.client, {
              memberId,
              pariwarId,
              eventType: 'member.vyawastha_shulk_paid',
              payload: {
                from_state: state,
                to_state: 'active',
                trigger: 'vyawastha_shulk_paid',
                actor: 'member',
                utr: body.utr,
                amount_inr: amountInr,
                kind: 'renewal',
              },
              actorId: memberIdStr,
            });
            renewed = true;
          } catch (insertErr) {
            await scopeTx.client.query(`ROLLBACK TO SAVEPOINT renewal_confirm_insert`);
            if (paymentDomain.isReceiptTrDuplicate(insertErr)) {
              // Concurrent same-`tr` race resolved in another request — re-read the committed receipt.
              receiptRow = await paymentDomain.getReceiptByTr(
                scopeTx.tx,
                pariwarId,
                memberId,
                body.tr,
              );
            } else if (paymentDomain.isReceiptPariwarUtrDuplicate(insertErr)) {
              throw new ConflictError(
                'This payment reference has already been used within your trust',
                'vyawastha_shulk.utr_already_used',
              );
            } else {
              throw insertErr;
            }
          }
        }
        if (!receiptRow) {
          throw new Error('[vyawastha-shulk] renewal receipt row missing after persistence');
        }

        const result: VyawasthaShulkRenewalConfirmResponse = {
          receipt: {
            paidAt: receiptRow.paidAt.toISOString(),
            validThrough: receiptRow.validThrough.toISOString(),
            amountInr: receiptRow.amountInr,
            utr: receiptRow.utr,
            paymentMethod: receiptRow.paymentMethod,
          },
          renewed,
        };
        ok = true;
        if (renewed) {
          emitAuthAudit(deps, request, 'member_vyawastha_shulk.paid', {
            actorId: memberIdStr,
            pariwarId: pariwarIdStr,
            context: { masked_utr: maskUtr(body.utr), amount_inr: amountInr, kind: 'renewal' },
          });
        }
        return result;
      } catch (err) {
        emitAuthAudit(deps, request, 'member_vyawastha_shulk.failure', {
          actorId: memberIdStr,
          pariwarId: pariwarIdStr,
          context: {
            reason: err instanceof ConflictError ? err.code : 'error',
            kind: 'renewal',
          },
        });
        throw err;
      } finally {
        await closeScopeTx(scopeTx, ok);
      }
    },
  };
}

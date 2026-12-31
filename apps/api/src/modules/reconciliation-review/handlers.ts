// Reconciliation review-queue handlers — Story 9.8 (Task 5; AC1–AC7).
//
// The trustee ADJUDICATION surface: the deadline-ordered open-case queue read, the per-case detail read
// (identity decrypted + screenshot signed-URL minted at THIS boundary), and the four step-up-gated actions:
//   · confirm  → the EXISTING `appendConfirmedContribution` (the ONLY manual confirm path, D2); the member
//                greens everywhere via the already-wired 9.5 reads. Names the reconciled deposit (a real
//                bank-statement entry) — green = confirmed money (the confirmed-money invariant).
//   · reject   → a NEW `reconciliation.contribution-rejected` event (D1); the member stays red, case closes.
//   · recover  → facilitate-recovery: an audited action ONLY, NO outcome event (D7 — the Story 7.6 no-silent-
//                remap invariant); the case stays OPEN.
//   · reverse  → `reconciliation.confirmation-reversed` (D3); green→held. A fresh confirm re-greens.
//
// ── The 6.11 attributed-decision template (cloned) ──────────────────────────────────────────────────
// (1) ACTOR-DISPLAY (R5) resolves FIRST, before any write — server-side from users.display_name; missing →
//     AdminDisplayNameMissingError (409) fail-closed, no event, no audit. NO fallback ([[project_admin_display_name_attribution]]).
// (2) AUDIT IS A POST-COMMIT SINK — NON-PII (case_key + pool_id + member_id + reason_code + actor); NEVER
//     the rationale. Rejected attempts are audited too.
// (3) The member notification on reject/reverse is BEST-EFFORT post-commit (D9) — it never fails the
//     committed verdict (Task 6 owns the enqueue seam).

import {
  type ReconciliationActionResponse,
  type ReconciliationCaseDetail,
  type ReconciliationConfirmRequest,
  type ReconciliationQueueQuery,
  type ReconciliationQueueResponse,
  type ReconciliationRecoverRequest,
  type ReconciliationRejectRequest,
  type ReconciliationReverseRequest,
} from '@twt/contracts';
import { contribution, cycleCalendar, ids, member as memberDomain, reconciliation } from '@twt/domain';
import type { FastifyReply, FastifyRequest } from 'fastify';

import type { AppDeps } from '../../context.js';
import type { ScopeTx } from '../../types.js';
import type { AuthAuditEventType } from '../../audit/audit-sink.js';
import {
  AdminDisplayNameMissingError,
  BadRequestError,
  ConflictError,
  UnauthorizedError,
} from '../../http-errors.js';
import { emitAuthAudit } from '../auth/shared/audit.js';
import { getDisplayName } from '../auth/admin/admin-auth.repo.js';
import { decryptMobile, maskMobile } from '../auth/shared/mobile-index.js';
import { decryptKycField } from '../kyc/kyc-crypto.js';
import { accountView, staffLabels } from '../reconciliation/account-labels.js';
import { closeScopeTx, openScopeTx } from '../multi-tenant/scope-tx.js';
import { enqueueReconciliationMemberNotify } from './notify.js';

/** Short-lived signed-URL TTL for the self-verify screenshot (the 6.7/6.10 300s precedent). */
const SCREENSHOT_SIGNED_URL_TTL_SECONDS = 300;

interface ActorContext {
  actorId: string;
  pariwarId: ids.PariwarId;
  actorDisplay: string;
}

export function createReconciliationReviewHandlers(deps: AppDeps) {
  /** Resolve the actor + tenant + the R5 display snapshot FIRST (fail-closed on a missing display name). */
  async function contextOf(request: FastifyRequest): Promise<ActorContext> {
    const scopeTx = request.scopeTx;
    const actorId = request.requestContext.actorId;
    if (!scopeTx || !actorId) {
      throw new UnauthorizedError('Authentication required', 'auth.session_required');
    }
    const actorDisplay = await getDisplayName(deps.pool, actorId);
    if (actorDisplay === null) throw new AdminDisplayNameMissingError(actorId);
    return { actorId, pariwarId: ids.pariwarId(scopeTx.pariwarId), actorDisplay };
  }

  function audit(
    request: FastifyRequest,
    type: AuthAuditEventType,
    ctx: Pick<ActorContext, 'actorId' | 'pariwarId'>,
    context: Record<string, unknown>,
  ): void {
    emitAuthAudit(deps, request, type, { actorId: ctx.actorId, pariwarId: ctx.pariwarId, context });
  }

  /** Audit a rejected action ATTEMPT (guard/precondition failure) before throwing — "rejected attempts are
   *  audited too" (module header (2)) applies to precondition fail-closes, not just write-primitive errors. */
  function auditedReject(
    request: FastifyRequest,
    ctx: ActorContext,
    caseKey: string,
    outcome: string,
    reasonCode: string,
    err: Error,
  ): never {
    audit(request, 'admin_reconciliation.action_rejected', ctx, { case_key: caseKey, outcome, reason_code: reasonCode });
    throw err;
  }

  /** Fail-soft decrypt — a single corrupt/rotated envelope yields null for THAT field, never a throw. */
  async function safeDecrypt(fn: () => Promise<string>, request: FastifyRequest, what: string): Promise<string | null> {
    try {
      return await fn();
    } catch (err) {
      request.log.warn({ err, what }, 'reconciliation-review: field decrypt failed; returning null');
      return null;
    }
  }

  return {
    /** GET the deadline-ordered open-case queue (AC1). Audited read (the 6.10 audited-read precedent). */
    async getQueue(request: FastifyRequest): Promise<ReconciliationQueueResponse> {
      const scopeTx = request.scopeTx;
      const actorId = request.requestContext.actorId;
      if (!scopeTx || !actorId) throw new UnauthorizedError('Authentication required', 'auth.session_required');
      const pariwarId = ids.pariwarId(scopeTx.pariwarId);
      const query = request.query as ReconciliationQueueQuery;

      const holidayWindows = await cycleCalendar.listHolidayWindows(scopeTx.tx, pariwarId, {});
      const result = await reconciliation.listOpenReconciliationCases(scopeTx.tx, {
        pariwarId,
        now: deps.clock(),
        ...(query.limit !== undefined ? { limit: query.limit } : {}),
        holidayWindows,
      });

      audit(request, 'admin_reconciliation.read', { actorId, pariwarId }, {
        kind: 'queue',
        row_count: result.rows.length,
        truncated: result.truncated,
      });

      return {
        rows: result.rows.map((r) => ({
          case_key: r.caseKey,
          case_type: r.caseType,
          pool_id: r.poolId,
          alert_id: r.alertId,
          member_id: r.memberId,
          mismatch_reason: r.mismatchReason,
          deadline_at: r.deadlineAt ? r.deadlineAt.toISOString() : null,
          raised_at: r.raisedAt.toISOString(),
          // in_recovery is a best-effort UX flag; recover writes only an audit line (D7 — no event), and
          // the v1 audit sink is not queryable, so it defaults false (tracked forward gap; the load-bearing
          // AC5 property — recover changes NO outcome — is unaffected).
          in_recovery: false,
          // Story 9.11 (AC3) — flag an over-payment in the list (non-null only when direction is `over`).
          overpayment_excess_paise: r.overpaymentExcessPaise,
          // Story 7.12 (AC6) — what a closed drive's takeover row is waiting for.
          missing_statement: r.missingStatement ?? null,
        })),
        truncated: result.truncated,
      };
    },

    /** GET one case's full review context (AC2) — identity decrypted + screenshot URL minted here. */
    async getCaseDetail(request: FastifyRequest, reply: FastifyReply): Promise<ReconciliationCaseDetail> {
      const scopeTx = request.scopeTx;
      const actorId = request.requestContext.actorId;
      if (!scopeTx || !actorId) throw new UnauthorizedError('Authentication required', 'auth.session_required');
      const pariwarId = ids.pariwarId(scopeTx.pariwarId);
      const { caseKey } = request.params as { caseKey: string };

      const holidayWindows = await cycleCalendar.listHolidayWindows(scopeTx.tx, pariwarId, {});
      const detail = await reconciliation.getReconciliationCaseDetail(scopeTx.tx, {
        pariwarId,
        caseKey,
        now: deps.clock(),
        holidayWindows,
      });
      if (detail === null) throw new BadRequestError('Unknown or malformed case', 'reconciliation_review.unknown_case');

      // Member identity — decrypted fail-soft at THIS boundary (a null field = "unavailable", never a 500).
      let member: ReconciliationCaseDetail['member'] = null;
      if (detail.memberId !== null) {
        const rows = await memberDomain.searchMembers(scopeTx.tx, {
          pariwarId,
          criteria: { by: 'memberId', memberId: ids.memberId(detail.memberId) },
        });
        const row = rows[0];
        if (row) {
          const name =
            row.nameCiphertext != null
              ? await safeDecrypt(() => decryptKycField(row.nameCiphertext!, pariwarId, deps.encryption), request, 'kyc.name')
              : null;
          const mobile =
            row.mobileCiphertext != null
              ? await safeDecrypt(async () => maskMobile(await decryptMobile(row.mobileCiphertext!, deps.encryption)), request, 'identity.mobile')
              : null;
          member = { name, mobile };
        }
      }

      // The screenshot signed URL — minted on demand (the event stores only the object key).
      let screenshotUrl: string | null = null;
      if (detail.screenshotObjectKey !== null) {
        try {
          screenshotUrl = await deps.selfVerifyScreenshotStorage.signedReadUrl(
            detail.screenshotObjectKey,
            SCREENSHOT_SIGNED_URL_TTL_SECONDS,
          );
        } catch (err) {
          request.log.warn({ err }, 'reconciliation-review: screenshot signed-url mint failed; returning null');
          screenshotUrl = null;
        }
      }

      // Story 7.18 (AC6) — the family's two accounts, by the label staff read. ⛔ A number is read only where both are at one bank.
      const { familyBanks, statementCoverage } = detail;
      let accounts: ReconciliationCaseDetail['statement_accounts'] = [];
      let labels: ReadonlyMap<number, string> = new Map();
      if (statementCoverage !== null && familyBanks.length > 1) {
        const numbers = await reconciliation.listFamilyAccountNumbers(scopeTx.tx, { pariwarId, claimCaseIds: [detail.claimCaseId], only: 'at_one_bank' });
        const log = (failed: object): void => request.log.warn({ ...failed, what: 'nominee_bank.account_number' }, 'reconciliation-review: field decrypt failed');
        labels = await staffLabels(familyBanks, numbers.get(detail.claimCaseId), { pariwarId, encryption: deps.encryption, log });
        accounts = [...labels].map(([rank, label]) => accountView(rank, label, statementCoverage, detail.lastDay));
      }
      void reply.header('cache-control', 'no-store');

      audit(request, 'admin_reconciliation.read', { actorId, pariwarId }, {
        kind: 'case',
        case_key: caseKey,
        case_status: detail.status,
      });

      return {
        case_key: detail.caseKey,
        case_type: detail.caseType,
        status: detail.status,
        pool_id: detail.poolId,
        alert_id: detail.alertId,
        member_id: detail.memberId,
        mismatch_reason: detail.mismatchReason,
        deadline_at: detail.deadlineAt ? detail.deadlineAt.toISOString() : null,
        raised_at: detail.raisedAt ? detail.raisedAt.toISOString() : null,
        in_recovery: false,
        member,
        attestation: detail.attestation
          ? {
              utr: detail.attestation.utr,
              tr: null,
              attested_at: detail.attestation.attestedAt ? detail.attestation.attestedAt.toISOString() : null,
              expected_amount_inr: detail.attestation.expectedAmountInr,
            }
          : null,
        bank_entries: detail.bankEntries.map((e) => ({
          entry_id: e.entryId,
          amount_paise: e.amountPaise,
          value_date: e.valueDate,
          description: e.transactionIdUtr,
        })),
        screenshot_url: screenshotUrl,
        notes: detail.notes.map((n) => ({ kind: n.kind, at: n.at.toISOString(), detail: n.detail })),
        confirmed_event_id: detail.confirmedEventId,
        // Story 9.11 (AC3) — the derived over/under direction + signed excess (paise) for an amount_mismatch
        // case; null otherwise. "over by ₹X" / "under by ₹X" on the one-screen review context.
        amount_mismatch: detail.amountMismatch
          ? { direction: detail.amountMismatch.direction, excess_paise: detail.amountMismatch.excessPaise }
          : null,
        // Story 7.14 (AC7) — what the trustee is told before rejecting anyone.
        unchecked_statements: {
          set_aside: detail.uncheckedStatements.setAside,
          empty: detail.uncheckedStatements.empty,
          awaiting_transcription: detail.uncheckedStatements.awaitingTranscription,
          not_yet_read: detail.uncheckedStatements.notYetRead,
        },
        family_banks: detail.familyBanks.map((b) => ({ bank_name: b.bankName, branch: b.branch })),
        statement_accounts: accounts,
        // Story 7.17 (AC8) — which days a statement read from a list covers.
        hand_read_statements: detail.handReadStatements.map((s) => ({ bank_code: s.bankCode, account_label: s.accountRank === null ? null : (labels.get(s.accountRank) ?? null), covers_from: s.coversFrom, covers_to: s.coversTo, starts_late: s.startsLate })),
        // Story 7.16 (AC9) — which statements were withdrawn from this drive, and whether its statement from after the close has been read.
        withdrawn_statements: detail.withdrawnStatements.map((w) => ({ at: w.at.toISOString(), reason_code: reconciliation.StatementWithdrawReasonCode.parse(w.reasonCode) })),
        statements_checked: detail.statementsChecked,
        payment_unsearchable: detail.paymentUnsearchable,
      };
    },

    /** POST confirm (AC3) — the ONLY manual confirm path; reuses appendConfirmedContribution (D2). */
    async postConfirm(request: FastifyRequest, reply: FastifyReply): Promise<ReconciliationActionResponse> {
      const ctx = await contextOf(request);
      const { caseKey } = request.params as { caseKey: string };
      const body = request.body as ReconciliationConfirmRequest;
      const detail = await loadCase(request, ctx, caseKey);
      if (!reconciliation.isReasonCodeValidForOutcome('confirm', body.reason_code)) {
        auditedReject(
          request,
          ctx,
          caseKey,
          'confirm',
          body.reason_code,
          new BadRequestError('Reason code is not valid for confirm', 'reconciliation_review.invalid_reason_code'),
        );
      }
      if (detail.memberCaseExists === false) auditedReject(request, ctx, caseKey, 'confirm', body.reason_code, noOpenCase());
      if (detail.status !== 'open') {
        auditedReject(
          request,
          ctx,
          caseKey,
          'confirm',
          body.reason_code,
          new ConflictError('This case is already resolved', 'reconciliation_review.already_resolved'),
        );
      }
      if (detail.memberId === null || detail.alertId === null) {
        auditedReject(
          request,
          ctx,
          caseKey,
          'confirm',
          body.reason_code,
          new BadRequestError('This case has no member/alert to confirm', 'reconciliation_review.not_confirmable'),
        );
      }
      const utr = detail.attestation?.utr;
      if (utr == null || utr.length === 0) {
        auditedReject(
          request,
          ctx,
          caseKey,
          'confirm',
          body.reason_code,
          new BadRequestError('The member has no UTR attestation to confirm', 'reconciliation_review.no_attestation'),
        );
      }
      const line = detail.bankEntries.find((e) => e.entryId === body.bank_statement_entry_id);
      if (line === undefined) {
        // Story 7.16 (AC7) — the ordinary late press: the page was opened before the statement was withdrawn, and the line has left the list since.
        const lineIds = [body.bank_statement_entry_id.toLowerCase()];
        const withdrawnFrom = (await reconciliation.findWithdrawnLines(request.scopeTx!.tx, { pariwarId: ctx.pariwarId, lineIds })).get(lineIds[0]!);
        if (withdrawnFrom === detail.poolId) auditedReject(request, ctx, caseKey, 'confirm', body.reason_code, depositWithdrawn());
        auditedReject(
          request,
          ctx,
          caseKey,
          'confirm',
          body.reason_code,
          new BadRequestError(
            'The bank-statement entry does not belong to this case',
            'reconciliation_review.invalid_bank_entry',
          ),
        );
      }

      // The number of the DEPOSIT, when the line shows a usable one. Without it the member's own typing is recorded, and MARKED as
      // theirs: it is then ⛔ treated as anyone's deposit.
      const lineUtr =
        line.transactionIdUtr !== null && contribution.CONTRIBUTION_UTR_REGEX.test(line.transactionIdUtr) ? line.transactionIdUtr : null;

      const now = deps.clock();
      const scopeTx = await openScopeTx(deps, ctx.pariwarId);
      let ok = false;
      let eventId: string;
      try {
        await assertStillOpen(scopeTx, ctx, caseKey, ids.alertId(detail.alertId));
        eventId = await reconciliation.appendConfirmedContribution(scopeTx.client, {
          pariwarId: ctx.pariwarId,
          alertId: ids.alertId(detail.alertId),
          payload: {
            poolId: detail.poolId,
            memberId: detail.memberId,
            alertId: detail.alertId,
            // The number of the DEPOSIT the trustee picked — it is what "one deposit, one member" is checked on. The member's own typing
            // is used only when the line has no usable number. Nothing shows this to the member: they see what they typed.
            utr: lineUtr ?? utr,
            confirmedAt: now.toISOString(),
            matchProvenance: {
              bankStatementEntryId: body.bank_statement_entry_id,
              idempotencyKey: `manual:${caseKey}`,
              matcherRun: `trustee:${ctx.actorId}`,
              senderVpaCheck: { available: false, reason: 'member_vpa_not_collected' },
              ...(lineUtr === null ? { utrFromMember: true as const } : {}),
            },
          },
        });
        ok = true;
      } catch (err) {
        audit(request, 'admin_reconciliation.action_rejected', ctx, { case_key: caseKey, outcome: 'confirm', reason_code: body.reason_code });
        await closeScopeTx(scopeTx, false);
        throw translateWriteError(err);
      }
      await closeScopeTx(scopeTx, ok);

      audit(request, 'admin_reconciliation.confirmed', ctx, { case_key: caseKey, pool_id: detail.poolId, member_id: detail.memberId, reason_code: body.reason_code });
      void reply.status(201);
      return actionResponse(caseKey, 'confirm', body.reason_code, ctx.actorDisplay, now, eventId, 'confirmed');
    },

    /** POST reject (AC4) — a NEW reconciliation.* event; member stays red, case closes; member notified. */
    async postReject(request: FastifyRequest, reply: FastifyReply): Promise<ReconciliationActionResponse> {
      const ctx = await contextOf(request);
      const { caseKey } = request.params as { caseKey: string };
      const body = request.body as ReconciliationRejectRequest;
      const detail = await loadCase(request, ctx, caseKey);
      if (!reconciliation.isReasonCodeValidForOutcome('reject', body.reason_code)) {
        auditedReject(
          request,
          ctx,
          caseKey,
          'reject',
          body.reason_code,
          new BadRequestError('Reason code is not valid for reject', 'reconciliation_review.invalid_reason_code'),
        );
      }
      if (detail.memberCaseExists === false) auditedReject(request, ctx, caseKey, 'reject', body.reason_code, noOpenCase());
      if (detail.status !== 'open') {
        auditedReject(
          request,
          ctx,
          caseKey,
          'reject',
          body.reason_code,
          new ConflictError('This case is already resolved', 'reconciliation_review.already_resolved'),
        );
      }
      if (detail.memberId === null || detail.alertId === null) {
        auditedReject(
          request,
          ctx,
          caseKey,
          'reject',
          body.reason_code,
          new BadRequestError('This case has no member/alert to reject', 'reconciliation_review.not_rejectable'),
        );
      }

      const now = deps.clock();
      const scopeTx = await openScopeTx(deps, ctx.pariwarId);
      let ok = false;
      let eventId: string;
      try {
        await assertStillOpen(scopeTx, ctx, caseKey, ids.alertId(detail.alertId));
        eventId = await reconciliation.appendReconciliationReject(scopeTx.client, {
          pariwarId: ctx.pariwarId,
          alertId: ids.alertId(detail.alertId),
          actorId: ctx.actorId,
          payload: {
            poolId: detail.poolId,
            memberId: detail.memberId,
            alertId: detail.alertId,
            reasonCode: body.reason_code,
            attestedByActorIds: [ctx.actorId],
            rejectedAt: now.toISOString(),
          },
        });
        ok = true;
      } catch (err) {
        audit(request, 'admin_reconciliation.action_rejected', ctx, { case_key: caseKey, outcome: 'reject', reason_code: body.reason_code });
        await closeScopeTx(scopeTx, false);
        throw translateWriteError(err);
      }
      await closeScopeTx(scopeTx, ok);

      audit(request, 'admin_reconciliation.rejected', ctx, { case_key: caseKey, pool_id: detail.poolId, member_id: detail.memberId, reason_code: body.reason_code });
      // Best-effort member notification (D9) — never fails the committed verdict.
      enqueueReconciliationMemberNotify(deps, request, { kind: 'rejected', pariwarId: ctx.pariwarId, memberId: detail.memberId, poolId: detail.poolId, alertId: detail.alertId });
      void reply.status(201);
      return actionResponse(caseKey, 'reject', body.reason_code, ctx.actorDisplay, now, eventId, 'rejected');
    },

    /** POST facilitate-recovery (AC5) — audited action ONLY, NO outcome event (D7). Case stays OPEN. */
    async postRecover(request: FastifyRequest, reply: FastifyReply): Promise<ReconciliationActionResponse> {
      const ctx = await contextOf(request);
      const { caseKey } = request.params as { caseKey: string };
      const body = request.body as ReconciliationRecoverRequest;
      const detail = await loadCase(request, ctx, caseKey);
      if (!reconciliation.isReasonCodeValidForOutcome('recover', body.reason_code)) {
        auditedReject(
          request,
          ctx,
          caseKey,
          'recover',
          body.reason_code,
          new BadRequestError('Reason code is not valid for recover', 'reconciliation_review.invalid_reason_code'),
        );
      }
      if (detail.memberCaseExists === false) auditedReject(request, ctx, caseKey, 'recover', body.reason_code, noOpenCase());
      if (detail.status !== 'open') {
        auditedReject(
          request,
          ctx,
          caseKey,
          'recover',
          body.reason_code,
          new ConflictError('This case is already resolved', 'reconciliation_review.already_resolved'),
        );
      }

      // OUTCOME-INERT (AC5, Story 7.6): this path writes NO event — only an attributed audit line + the
      // reserved Epic-10 helpdesk-routing seam. It reassigns no pool, moves no funds, edits no record.
      const now = deps.clock();
      audit(request, 'admin_reconciliation.recovery_facilitated', ctx, {
        case_key: caseKey,
        pool_id: detail.poolId,
        member_id: detail.memberId,
        reason_code: body.reason_code,
      });
      void reply.status(201);
      return actionResponse(caseKey, 'recover', body.reason_code, ctx.actorDisplay, now, null, 'open');
    },

    /** POST review-and-reverse (AC6/D3) — walk a confirmed contribution back to `held`. */
    async postReverse(request: FastifyRequest, reply: FastifyReply): Promise<ReconciliationActionResponse> {
      const ctx = await contextOf(request);
      const { caseKey } = request.params as { caseKey: string };
      const body = request.body as ReconciliationReverseRequest;
      const detail = await loadCase(request, ctx, caseKey);
      if (!reconciliation.isReasonCodeValidForOutcome('reverse', body.reason_code)) {
        auditedReject(
          request,
          ctx,
          caseKey,
          'reverse',
          body.reason_code,
          new BadRequestError('Reason code is not valid for reverse', 'reconciliation_review.invalid_reason_code'),
        );
      }
      if (detail.status !== 'confirmed') {
        auditedReject(
          request,
          ctx,
          caseKey,
          'reverse',
          body.reason_code,
          new ConflictError('This case has no live confirmation to reverse', 'reconciliation_review.not_reversible'),
        );
      }
      if (detail.memberId === null || detail.alertId === null) {
        auditedReject(
          request,
          ctx,
          caseKey,
          'reverse',
          body.reason_code,
          new BadRequestError('This case has no member/alert to reverse', 'reconciliation_review.not_reversible'),
        );
      }
      if (detail.confirmedEventId === null || detail.confirmedEventId !== body.reversed_confirmed_event_id) {
        auditedReject(
          request,
          ctx,
          caseKey,
          'reverse',
          body.reason_code,
          new BadRequestError(
            "The confirmed event id does not match this case's live confirmation",
            'reconciliation_review.invalid_reversal_target',
          ),
        );
      }

      const now = deps.clock();
      const scopeTx = await openScopeTx(deps, ctx.pariwarId);
      let ok = false;
      let eventId: string;
      try {
        await assertStillConfirmed(scopeTx, ctx, caseKey, ids.alertId(detail.alertId), body.reversed_confirmed_event_id);
        eventId = await reconciliation.appendConfirmationReversed(scopeTx.client, {
          pariwarId: ctx.pariwarId,
          alertId: ids.alertId(detail.alertId),
          actorId: ctx.actorId,
          payload: {
            poolId: detail.poolId,
            memberId: detail.memberId,
            alertId: detail.alertId,
            reversedConfirmedEventId: body.reversed_confirmed_event_id,
            reasonCode: body.reason_code,
            attestedByActorIds: [ctx.actorId],
            reversedAt: now.toISOString(),
          },
        });
        ok = true;
      } catch (err) {
        audit(request, 'admin_reconciliation.action_rejected', ctx, { case_key: caseKey, outcome: 'reverse', reason_code: body.reason_code });
        await closeScopeTx(scopeTx, false);
        throw translateWriteError(err);
      }
      await closeScopeTx(scopeTx, ok);

      audit(request, 'admin_reconciliation.confirmation_reversed', ctx, { case_key: caseKey, pool_id: detail.poolId, member_id: detail.memberId, reason_code: body.reason_code });
      enqueueReconciliationMemberNotify(deps, request, { kind: 'reversed', pariwarId: ctx.pariwarId, memberId: detail.memberId, poolId: detail.poolId, alertId: detail.alertId });
      void reply.status(201);
      return actionResponse(caseKey, 'reverse', body.reason_code, ctx.actorDisplay, now, eventId, 'open');
    },
  };

  /** Load the case detail for a write (inside the read scope-tx), or fail closed. */
  async function loadCase(
    request: FastifyRequest,
    ctx: ActorContext,
    caseKey: string,
  ): Promise<reconciliation.ReconciliationCaseDetail> {
    if (!request.scopeTx) throw new UnauthorizedError('Authentication required', 'auth.session_required');
    return readCase(request.scopeTx, ctx, caseKey);
  }

  async function readCase(scopeTx: ScopeTx, ctx: ActorContext, caseKey: string): Promise<reconciliation.ReconciliationCaseDetail> {
    const holidayWindows = await cycleCalendar.listHolidayWindows(scopeTx.tx, ctx.pariwarId, {});
    const detail = await reconciliation.getReconciliationCaseDetail(scopeTx.tx, {
      pariwarId: ctx.pariwarId,
      caseKey,
      now: deps.clock(),
      holidayWindows,
    });
    if (detail === null) throw new BadRequestError('Unknown or malformed case', 'reconciliation_review.unknown_case');
    return detail;
  }

  /**
   * Story 7.12 (W1) — the case AGAIN, in the decision's own transaction and under the payment-decision lock: another trustee or the matcher
   * may have decided it since it was loaded. Whoever comes second is told, ⛔ recorded on top.
   */
  async function assertStillOpen(scopeTx: ScopeTx, ctx: ActorContext, caseKey: string, alertId: ids.AlertId): Promise<void> {
    await reconciliation.lockPaymentDecisions(scopeTx.client, alertId);
    const fresh = await readCase(scopeTx, ctx, caseKey);
    if (fresh.memberCaseExists !== true) throw noOpenCase();
    if (fresh.status !== 'open') throw new ConflictError('This case is already resolved', 'reconciliation_review.already_resolved');
  }

  /** The same for a reversal: the confirmation it names must still be the live one. */
  async function assertStillConfirmed(
    scopeTx: ScopeTx,
    ctx: ActorContext,
    caseKey: string,
    alertId: ids.AlertId,
    confirmedEventId: string,
  ): Promise<void> {
    await reconciliation.lockPaymentDecisions(scopeTx.client, alertId);
    if ((await readCase(scopeTx, ctx, caseKey)).confirmedEventId !== confirmedEventId) {
      throw new ConflictError('This case has no live confirmation to reverse', 'reconciliation_review.not_reversible');
    }
  }
}

/** Story 7.12 (W1) — the key names a member who has no case in this drive. */
function noOpenCase(): ConflictError {
  return new ConflictError('There is no open case for this member in this drive', 'reconciliation_review.no_open_case');
}

/** Story 7.16 (AC7) — the same answer for a press after the withdrawal and for one that ran beside it. */
function depositWithdrawn(): ConflictError {
  return new ConflictError('That deposit is in a statement that has been withdrawn. Reload and choose again.', 'reconciliation_review.statement_withdrawn');
}

function actionResponse(
  caseKey: string,
  outcome: ReconciliationActionResponse['outcome'],
  reasonCode: ReconciliationActionResponse['reason_code'],
  actorDisplay: string,
  decidedAt: Date,
  eventId: string | null,
  status: ReconciliationActionResponse['status'],
): ReconciliationActionResponse {
  return {
    case_key: caseKey,
    outcome,
    reason_code: reasonCode,
    actor_display: actorDisplay,
    decided_at: decidedAt.toISOString(),
    event_id: eventId,
    status,
  };
}

/** Map a domain write error (a busy stream, a deposit already used or withdrawn) to a dignified 409; rethrow the rest. */
function translateWriteError(err: unknown): never {
  if (err instanceof reconciliation.ReconciliationReviewAppendRetryExhaustedError) {
    throw new ConflictError('This case is busy — reload and try again', 'reconciliation_review.stream_busy');
  }
  if (err instanceof reconciliation.DepositWithdrawnError) throw depositWithdrawn();
  // Story 7.12 (DL11) — one deposit confirms one member in a cycle, for a trustee too. If the other one is the mistake, it is reversed first.
  if (err instanceof reconciliation.PaymentAlreadyConfirmedError) {
    throw new ConflictError(
      'This deposit is already confirmed for another member. If that is the mistake, reverse it first.',
      'reconciliation_review.payment_already_confirmed',
    );
  }
  throw err;
}

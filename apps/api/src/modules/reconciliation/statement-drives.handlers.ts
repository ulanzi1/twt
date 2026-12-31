// The Bank statements page — Story 7.14 (AC1, AC4), Story 7.16 (AC2, AC3). The list of drives with their statements, setting one aside, and withdrawing one.
//
// Both acts follow the 6.11 attributed-decision template: the actor's display name FIRST (none ⇒ 409, nothing written), its own
// transaction, and the audit line after the commit; every refusal is audited too. ⛔ In an audit line: a name, a file's key.

import {
  CYCLE_WINDOW_DAYS,
  type StatementDrivesQuery,
  type StatementDrivesResponse,
  type StatementSetAsideRequest,
  type StatementSetAsideResponse,
  type StatementWithdrawRequest,
  type StatementWithdrawResponse,
  type StatementWithdrawalCount,
} from '@twt/contracts';
import { ids, pool as poolDomain, reconciliation, schema } from '@twt/domain';
import type { FastifyReply, FastifyRequest } from 'fastify';

import type { AppDeps } from '../../context.js';
import { AdminDisplayNameMissingError, ConflictError, NotFoundError, UnauthorizedError } from '../../http-errors.js';
import { getDisplayName } from '../auth/admin/admin-auth.repo.js';
import { emitAuthAudit } from '../auth/shared/audit.js';
import { decryptKycField } from '../kyc/kyc-crypto.js';
import { closeScopeTx, openScopeTx } from '../multi-tenant/scope-tx.js';
import { holdsPermission } from '../rbac/index.js';
import { accountView, staffLabels } from './account-labels.js';
import { LIST_ADD_KEY, LIST_CHECK_KEY } from './statement-list.policy.js';
import type { MatchTarget } from './statement-lists.handlers.js';

/** What each refusal says to the person. The code is `reconciliation.statement_<reason>`. */
const REFUSALS: Readonly<Record<reconciliation.StatementSetAsideRefusal, string>> = {
  already_set_aside: 'This statement has already been set aside',
  withdrawn: 'This statement has been withdrawn, so it cannot be set aside',
  already_read: 'This statement has been read, so it cannot be set aside',
  drive_settled: 'This drive has been verified, so its statements can no longer change',
  rows_saved: 'The payments in this statement are already saved, so it cannot be set aside',
  not_failed: 'This statement has not failed on two different days, so it cannot be set aside yet',
};

/** … and to the person who would withdraw it (Story 7.16). */
const WITHDRAW_REFUSALS: Readonly<Record<reconciliation.StatementWithdrawRefusal, string>> = {
  already_withdrawn: 'This statement has already been withdrawn',
  no_longer_counts: 'This statement no longer counts already, so there is nothing to withdraw',
  drive_settled: REFUSALS.drive_settled,
  list_waits: 'A list for this file waits for a second person. Send it back first',
  not_from_list: 'This statement was not read from a list',
  not_two_accounts: 'This family has only one account on its claim',
};

export function createStatementDrivesHandlers(deps: AppDeps) {
  const mayUpload = holdsPermission('claim.file', { dimension: 'pariwar' });
  /** To set a statement aside and to withdraw one: the same office does both (Story 7.16, DL1). */
  const mayReview = holdsPermission('reconciliation.review', { dimension: 'pariwar' });
  const mayAddList = holdsPermission(LIST_ADD_KEY, { dimension: 'pariwar' });
  const mayCheck = holdsPermission(LIST_CHECK_KEY, { dimension: 'pariwar' });

  function actorOf(request: FastifyRequest): { actorId: string; pariwarId: ids.PariwarId } {
    const actorId = request.requestContext.actorId;
    if (!request.scopeTx || !actorId) throw new UnauthorizedError('Authentication required', 'auth.session_required');
    return { actorId, pariwarId: ids.pariwarId(request.scopeTx.pariwarId) };
  }

  return {
    async getDrives(request: FastifyRequest, reply: FastifyReply): Promise<StatementDrivesResponse> {
      const { actorId, pariwarId } = actorOf(request);
      const { limit } = request.query as StatementDrivesQuery;
      const { drives, truncated } = await reconciliation.listStatementDrives(request.scopeTx!.tx, {
        pariwarId, ...(limit === undefined ? {} : { limit }),
      });
      // Once per different person, ⛔ once per statement.
      //
      // DELIBERATE (`2026-12-26-667` item 3; checklist families 8 and 9): the name is looked up HERE, when shown, and ⛔ saved with the
      // set-aside event, though the set-aside has no undo. The event keeps the account id, so who did it is not lost; a renamed account
      // shows its new name, and a name no longer found shows as "a member of staff". Re-examine if a set-aside or a withdrawal is ever
      // disputed, or a staff account can be renamed or removed.
      // The same for a withdrawal (Story 7.16, `2026-12-30-729`), which has no undo either, and for a request closed without a list (Story 7.17). ⭐ Who sent or checked a list IS saved with it: that name decides who may check.
      const people = [...new Set(drives.flatMap((d) => d.statements.flatMap((s) => s.withdrawn?.actorId ?? s.setAside?.actorId ?? s.closedByStaff?.actorId ?? [])))];
      const nameOf = new Map(await Promise.all(people.map(async (id) => [id, await getDisplayName(deps.pool, id)] as const)));
      const [canUpload, canReview, canAddList, canCheck] = [await mayUpload(request), await mayReview(request), await mayAddList(request), await mayCheck(request)];

      // The days of the drives with a file that waits for a list: asked once for each cycle, and a Pariwar has a handful.
      const cycles = [...new Set(drives.flatMap((d) => (d.alertId !== null && d.statements.some((s) => s.handReading !== null) ? [d.alertId] : [])))];
      const daysOf = new Map<string, reconciliation.AlertLiveWindow>();
      for (const alertId of cycles) daysOf.set(alertId, await reconciliation.resolveAlertLiveWindow(request.scopeTx!.tx, { pariwarId, alertId, windowDays: CYCLE_WINDOW_DAYS }));

      // The two accounts of each claim, by the label staff read (Story 7.18). ⛔ A number is read only where both accounts are at one bank.
      const numbers = await reconciliation.listFamilyAccountNumbers(request.scopeTx!.tx, { pariwarId, claimCaseIds: drives.map((d) => d.claimCaseId), only: 'at_one_bank' });
      const how = { pariwarId, encryption: deps.encryption, log: (failed: object) => request.log.warn({ ...failed, what: 'nominee_bank.account_number' }, 'statement-drives: field decrypt failed') };
      const labelsOf = new Map(await Promise.all(drives.map(async (d) => [d.poolId, d.familyBanks.length < 2 ? new Map<number, string>() : await staffLabels(d.familyBanks, numbers.get(d.claimCaseId), how)] as const)));
      void reply.header('cache-control', 'no-store');

      const response: StatementDrivesResponse = {
        drives: await Promise.all(
          drives.map(async (d) => ({
            pool_id: d.poolId,
            claim_case_id: d.claimCaseId,
            pool_canonical_identifier: d.poolCanonicalIdentifier,
            deceased_name: d.deceasedNameCiphertext === null ? null : await nameOrNull(d.deceasedNameCiphertext, pariwarId, request),
            state: d.state,
            closed_at: d.closedAt?.toISOString() ?? null,
            family_banks: d.familyBanks.map((b) => ({ bank_name: b.bankName, branch: b.branch })),
            banks: reconciliation.differentBanks(d.familyBanks),
            accounts: [...labelsOf.get(d.poolId)!].map(([rank, label]) => accountView(rank, label, d.coverage, d.lastDay)),
            both_accounts_needed: d.coverage?.bothNeeded ?? false,
            missing_statement: d.missing,
            statements: d.statements.map((s) => ({
              statement_event_id: s.statementEventId,
              uploaded_at: s.uploadedAt.toISOString(),
              uploaded_by: s.uploadedByRole === 'staff' ? ('staff' as const) : ('family' as const),
              bank_code: s.bankCode,
              account_label: s.accountRank === null ? null : (labelsOf.get(d.poolId)!.get(s.accountRank) ?? null),
              covers: s.covers && { from: s.covers.from, to: s.covers.to, printed: s.covers.printed },
              rows_read: s.rowsRead,
              status: s.status,
              failures: s.failures && { first_at: s.failures.firstAt.toISOString(), last_at: s.failures.lastAt.toISOString() },
              set_aside: s.setAside && {
                reason_code: reconciliation.StatementSetAsideReasonCode.parse(s.setAside.reasonCode),
                at: s.setAside.at.toISOString(),
                by: s.setAside.actorId === null ? null : (nameOf.get(s.setAside.actorId) ?? null),
              },
              hand_reading: s.handReading && {
                state: s.handReading.state,
                days: { from: daysOf.get(d.alertId ?? '')?.startInclusive ?? null, to: daysOf.get(d.alertId ?? '')?.endInclusive ?? null },
                due_at: s.handReading.answered ? null : (s.handReading.dueAt?.toISOString() ?? null),
                answered: s.handReading.answered,
                sent:
                  s.handReading.sent && s.handReading.sent.waitsFor !== null
                    ? {
                        at: s.handReading.sent.at.toISOString(),
                        by: s.handReading.sent.byName,
                        // ⛔ Said here, it would be the count that the second person must make first (DL6).
                        line_count: schema.needsBlindCount(s.handReading.sent.waitsFor) ? null : s.handReading.sent.lineCount,
                        waits_for: s.handReading.sent.waitsFor,
                      }
                    : null,
                send_back_reason: s.handReading.sendBackReason,
              },
              from_list: s.fromList && { from: s.fromList.coversFrom, to: s.fromList.coversTo },
              closed_by_staff: s.closedByStaff && {
                reason_code: reconciliation.TranscriptionCloseReasonCode.parse(s.closedByStaff.reasonCode),
                at: s.closedByStaff.at.toISOString(),
                by: s.closedByStaff.actorId === null ? null : (nameOf.get(s.closedByStaff.actorId) ?? null),
              },
              withdrawn: s.withdrawn && {
                reason_code: reconciliation.StatementWithdrawReasonCode.parse(s.withdrawn.reasonCode),
                at: s.withdrawn.at.toISOString(),
                by: s.withdrawn.actorId === null ? null : (nameOf.get(s.withdrawn.actorId) ?? null),
              },
            })),
          })),
        ),
        truncated,
        can_upload: canUpload,
        can_set_aside: canReview,
        can_add_list: canAddList,
        can_check: canCheck,
        can_withdraw: canReview,
      };
      emitAuthAudit(deps, request, 'admin_reconciliation.statements_read', { actorId, pariwarId, context: { row_count: drives.length } });
      return response;
    },

    async postSetAside(request: FastifyRequest, reply: FastifyReply): Promise<StatementSetAsideResponse> {
      const { actorId, pariwarId } = actorOf(request);
      // Lower case from here on: the answer and the audit lines must carry the id as it is stored.
      const statementEventId = (request.params as { statementEventId: string }).statementEventId.toLowerCase();
      const { reason_code: reasonCode } = request.body as StatementSetAsideRequest;
      const refuse = (reason: string, err: Error): never => {
        emitAuthAudit(deps, request, 'admin_reconciliation.statement_set_aside_rejected', {
          actorId, pariwarId, context: { statement_event_id: statementEventId, reason_code: reasonCode, reason },
        });
        throw err;
      };
      const actorDisplay = await getDisplayName(deps.pool, actorId);
      if (actorDisplay === null) return refuse('display_name_missing', new AdminDisplayNameMissingError(actorId));

      const now = deps.clock();
      const scopeTx = await openScopeTx(deps, pariwarId);
      let result: reconciliation.StatementSetAsideResult;
      try {
        result = await reconciliation.setStatementAside(scopeTx.client, { pariwarId, statementEventId, reasonCode, actorId, now });
      } catch (err) {
        await closeScopeTx(scopeTx, false);
        if (err instanceof poolDomain.PoolLifecycleAppendRetryExhaustedError) {
          return refuse('stream_busy', new ConflictError('This drive is busy — reload and try again', 'reconciliation.statement_busy'));
        }
        throw err;
      }
      await closeScopeTx(scopeTx, result.outcome === 'set_aside');
      if (result.outcome === 'not_found') {
        return refuse('not_found', new NotFoundError('No such statement', 'reconciliation.statement_not_found'));
      }
      if (result.outcome === 'refused') {
        return refuse(result.reason, new ConflictError(REFUSALS[result.reason], `reconciliation.statement_${result.reason}`));
      }
      emitAuthAudit(deps, request, 'admin_reconciliation.statement_set_aside', {
        actorId, pariwarId, context: { statement_event_id: statementEventId, pool_id: result.poolId, reason_code: reasonCode },
      });
      void reply.status(201);
      return {
        statement_event_id: statementEventId, pool_id: result.poolId, reason_code: reasonCode, set_aside_at: now.toISOString(), actor_display: actorDisplay,
      };
    },

    /** Story 7.16 (AC2) — ⛔ no confirmation is taken back here: one that rested on the statement goes to a person. */
    async postWithdraw(request: FastifyRequest, reply: FastifyReply): Promise<{ readonly body: StatementWithdrawResponse } & MatchTarget> {
      const { actorId, pariwarId } = actorOf(request);
      const statementEventId = (request.params as { statementEventId: string }).statementEventId.toLowerCase();
      const { reason_code: reasonCode } = request.body as StatementWithdrawRequest;
      const refuse = (reason: string, err: Error): never => {
        emitAuthAudit(deps, request, 'admin_reconciliation.statement_withdraw_rejected', {
          actorId, pariwarId, context: { statement_event_id: statementEventId, reason_code: reasonCode, reason },
        });
        throw err;
      };
      const actorDisplay = await getDisplayName(deps.pool, actorId);
      if (actorDisplay === null) return refuse('display_name_missing', new AdminDisplayNameMissingError(actorId));

      const now = deps.clock();
      const scopeTx = await openScopeTx(deps, pariwarId);
      let result: reconciliation.StatementWithdrawResult;
      try {
        result = await reconciliation.withdrawStatement(scopeTx.client, { pariwarId, statementEventId, reasonCode, actorId, now });
      } catch (err) {
        await closeScopeTx(scopeTx, false);
        if (err instanceof poolDomain.PoolLifecycleAppendRetryExhaustedError) {
          return refuse('stream_busy', new ConflictError('This drive is busy — reload and try again', 'reconciliation.statement_busy'));
        }
        throw err;
      }
      await closeScopeTx(scopeTx, result.outcome === 'withdrawn');
      if (result.outcome === 'not_found') {
        return refuse('not_found', new NotFoundError('No such statement', 'reconciliation.statement_not_found'));
      }
      if (result.outcome === 'refused') {
        return refuse(result.reason, new ConflictError(WITHDRAW_REFUSALS[result.reason], `reconciliation.statement_${result.reason}`));
      }
      emitAuthAudit(deps, request, 'admin_reconciliation.statement_withdrawn', {
        actorId, pariwarId, context: { statement_event_id: statementEventId, pool_id: result.poolId, reason_code: reasonCode },
      });
      void reply.status(201);
      return {
        body: { statement_event_id: statementEventId, pool_id: result.poolId, reason_code: reasonCode, withdrawn_at: now.toISOString(), actor_display: actorDisplay },
        cycleId: result.cycleId,
      };
    },

    /** Story 7.16 (AC3) — how many confirmed payments it would leave without a statement. ⛔ Which members. */
    async getWithdrawal(request: FastifyRequest): Promise<StatementWithdrawalCount> {
      const { actorId, pariwarId } = actorOf(request);
      const { tx } = request.scopeTx!;
      const statementEventId = (request.params as { statementEventId: string }).statementEventId.toLowerCase();
      const statement = await reconciliation.findStoredStatement(tx, { pariwarId, statementEventId });
      if (statement === null) throw new NotFoundError('No such statement', 'reconciliation.statement_not_found');
      const { alertId, poolId } = statement;
      const confirmed = await reconciliation.countConfirmationsLosingStatement(tx, { pariwarId, alertId, poolId, statementEventId, now: deps.clock() });
      emitAuthAudit(deps, request, 'admin_reconciliation.statement_withdrawal_read', {
        actorId, pariwarId, context: { statement_event_id: statementEventId, pool_id: poolId, confirmed_payments: confirmed },
      });
      return { confirmed_payments: confirmed };
    },
  };

  /** A name that cannot be decrypted is `null` on its own row, ⛔ a 500 for the page. */
  async function nameOrNull(ciphertext: string, pariwarId: ids.PariwarId, request: FastifyRequest): Promise<string | null> {
    try {
      return await decryptKycField(ciphertext, pariwarId, deps.encryption);
    } catch (err) {
      request.log.warn({ err, what: 'kyc.name' }, 'statement-drives: field decrypt failed; returning null');
      return null;
    }
  }
}

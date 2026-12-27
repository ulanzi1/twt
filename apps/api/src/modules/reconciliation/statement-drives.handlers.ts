// The Bank statements page — Story 7.14 (AC1, AC4). The list of drives with their statements, and setting one aside.
//
// The set-aside follows the 6.11 attributed-decision template: the actor's display name FIRST (none ⇒ 409, nothing written), its own
// transaction, and the audit line after the commit; every refusal is audited too. ⛔ In an audit line: a name, a file's key.

import type { StatementDrivesQuery, StatementDrivesResponse, StatementSetAsideRequest, StatementSetAsideResponse } from '@twt/contracts';
import { ids, pool as poolDomain, reconciliation } from '@twt/domain';
import type { FastifyReply, FastifyRequest } from 'fastify';

import type { AppDeps } from '../../context.js';
import { AdminDisplayNameMissingError, ConflictError, NotFoundError, UnauthorizedError } from '../../http-errors.js';
import { getDisplayName } from '../auth/admin/admin-auth.repo.js';
import { emitAuthAudit } from '../auth/shared/audit.js';
import { decryptKycField } from '../kyc/kyc-crypto.js';
import { closeScopeTx, openScopeTx } from '../multi-tenant/scope-tx.js';
import { holdsPermission } from '../rbac/index.js';

/** What each refusal says to the person. The code is `reconciliation.statement_<reason>`. */
const REFUSALS: Readonly<Record<reconciliation.StatementSetAsideRefusal, string>> = {
  already_set_aside: 'This statement has already been set aside',
  already_read: 'This statement has been read, so it cannot be set aside',
  drive_settled: 'This drive has been verified, so its statements can no longer change',
  rows_saved: 'The payments in this statement are already saved, so it cannot be set aside',
  not_failed: 'This statement has not failed on two different days, so it cannot be set aside yet',
};

export function createStatementDrivesHandlers(deps: AppDeps) {
  const mayUpload = holdsPermission('claim.file', { dimension: 'pariwar' });
  const maySetAside = holdsPermission('reconciliation.review', { dimension: 'pariwar' });

  function actorOf(request: FastifyRequest): { actorId: string; pariwarId: ids.PariwarId } {
    const actorId = request.requestContext.actorId;
    if (!request.scopeTx || !actorId) throw new UnauthorizedError('Authentication required', 'auth.session_required');
    return { actorId, pariwarId: ids.pariwarId(request.scopeTx.pariwarId) };
  }

  return {
    async getDrives(request: FastifyRequest): Promise<StatementDrivesResponse> {
      const { actorId, pariwarId } = actorOf(request);
      const { limit } = request.query as StatementDrivesQuery;
      const { drives, truncated } = await reconciliation.listStatementDrives(request.scopeTx!.tx, {
        pariwarId, ...(limit === undefined ? {} : { limit }),
      });
      // Once per different person, ⛔ once per statement.
      //
      // DELIBERATE (`2026-12-26-667` item 3; checklist families 8 and 9): the name is looked up HERE, when shown, and ⛔ saved with the
      // set-aside event, though the set-aside has no undo. The event keeps the account id, so who did it is not lost; a renamed account
      // shows its new name, and a name no longer found shows as "a member of staff". Re-examine if a set-aside is ever disputed, or a staff
      // account can be renamed or removed.
      const people = [...new Set(drives.flatMap((d) => d.statements.flatMap((s) => s.setAside?.actorId ?? [])))];
      const nameOf = new Map(await Promise.all(people.map(async (id) => [id, await getDisplayName(deps.pool, id)] as const)));
      const [canUpload, canSetAside] = [await mayUpload(request), await maySetAside(request)];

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
            missing_statement: d.missing,
            statements: d.statements.map((s) => ({
              statement_event_id: s.statementEventId,
              uploaded_at: s.uploadedAt.toISOString(),
              uploaded_by: s.uploadedByRole === 'staff' ? ('staff' as const) : ('family' as const),
              bank_code: s.bankCode,
              rows_read: s.rowsRead,
              status: s.status,
              failures: s.failures && { first_at: s.failures.firstAt.toISOString(), last_at: s.failures.lastAt.toISOString() },
              set_aside: s.setAside && {
                reason_code: reconciliation.StatementSetAsideReasonCode.parse(s.setAside.reasonCode),
                at: s.setAside.at.toISOString(),
                by: s.setAside.actorId === null ? null : (nameOf.get(s.setAside.actorId) ?? null),
              },
            })),
          })),
        ),
        truncated,
        can_upload: canUpload,
        can_set_aside: canSetAside,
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

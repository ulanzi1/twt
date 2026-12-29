// Story 6.39d (Task 5; `2026-12-29-718` DL7 A, DL9; AC5) — staff enter the payment reference the family gives for a yearly fee, while a lapse holds the claim.
// The rules live in `@twt/domain` `claim/renewal-reference-persist.ts`.
//
// ⭐ The key ADMITS; WHO may is the domain's, by the claim's state: in the review window the key at the deceased's district is enough, and while the family's
// appeal waits the actor must also be a trustee with no part in the refusal, on a live appeal flow.
// ⛔ In an audit line, a log or an error: the reference (its last four only, in the audit) or a date. The ONE date that goes out is `already_counted`'s, in the
// answer's `details` (AC5): staff need it to talk to the family.

import type { RenewalReferenceRequest, RenewalReferenceResponse } from '@twt/contracts';
import { claim, ids } from '@twt/domain';
import type { FastifyReply, FastifyRequest } from 'fastify';

import type { AppDeps } from '../../context.js';
import { ConflictError, ForbiddenError, NotFoundError, ServiceUnavailableError } from '../../http-errors.js';
import { emitAuthAudit } from '../auth/shared/audit.js';
import { closeScopeTx, openScopeTx } from '../multi-tenant/scope-tx.js';
import { isAppealFlowLive } from './appeal-flow-live.js';
import { adminScope } from './claims.nominee-investigation.handlers.js';

/** DL9 — `district_admin` and `trustee_panel`; ⛔ `finance_officer`. */
export const RENEWAL_REFERENCE_KEY = 'claim.enter_renewal_reference';

/** `renewal_reference.<reason>`. T10's words where it has them (`2026-12-29-718` item 4). Exhaustive: a new refusal must be given its answer here. */
function translate(err: unknown): never {
  if (!(err instanceof claim.RenewalReferenceRefusedError)) throw err;
  const code = `renewal_reference.${err.reason}`;
  switch (err.reason) {
    case 'not_found':
      throw new NotFoundError('Claim not found', code);
    case 'not_held':
      throw new ConflictError('This claim is no longer held on a lapse. Reload the page.', code);
    case 'check_changed':
      throw new ConflictError('The membership check on this claim changed since you opened it — open it again.', code);
    case 'not_trustee':
    case 'had_a_part':
      throw new ForbiddenError('You cannot decide this case', code);
    case 'appeal_not_live':
      throw new ServiceUnavailableError('The appeal flow is pending legal review for this Pariwar and is not yet live', code);
    case 'id_conflict':
      throw new ConflictError('This form was already used for another reference. Reload the page and enter it again.', code);
    case 'already_counted':
      // The day goes in `details`; the page puts it into T10's sentence.
      throw new ConflictError(
        'This payment reference was already entered for this member before the lapse, so it is already counted. Check the reference with the family.',
        code,
        { entered_on: err.enteredOn },
      );
    case 'used_by_another_member':
      throw new ConflictError('This payment reference is already on record for another member. Check it with the family.', code);
    case 'concurrent':
      throw new ConflictError('The claim changed while this was being recorded — please try again', code);
    default: {
      const unreachable: never = err.reason;
      throw new ConflictError('The payment reference was refused', `renewal_reference.${String(unreachable)}`);
    }
  }
}

/** Options a live-DB spec passes to force a failure or a race; production passes none. */
export interface RenewalReferenceTestHooks {
  readonly beforeAppend?: (attempt: number) => Promise<void>;
}

export function createRenewalReferenceHandlers(deps: AppDeps, hooks: RenewalReferenceTestHooks = {}) {
  return {
    /** POST …/renewal-reference — AC5. 201 for a new entry, 200 when it was on record already. */
    async postReference(request: FastifyRequest, reply: FastifyReply): Promise<RenewalReferenceResponse> {
      const { actorId, pariwarId } = adminScope(request);
      const claimCaseId = ids.claimId((request.params as { claimCaseId: string }).claimCaseId);
      const body = request.body as RenewalReferenceRequest;
      const audited = (context: Record<string, unknown>) => ({
        actorId,
        pariwarId,
        resourceLocator: `claim:${claimCaseId.toLowerCase()}`,
        context: { claim_case_id: claimCaseId.toLowerCase(), reference_last4: body.payment_reference.slice(-4), ...context },
      });

      let result: claim.EnterRenewalReferenceResult;
      try {
        const scopeTx = await openScopeTx(deps, pariwarId);
        let ok = false;
        try {
          result = await claim.enterRenewalReference(scopeTx.client, {
            claimCaseId,
            pariwarId,
            requestId: body.request_id,
            paymentReference: body.payment_reference,
            expectedLiveCheckId: body.expected_live_check_id,
            amountInr: deps.config.vyawasthaShulkAmountInr,
            appealFlowLive: await isAppealFlowLive(scopeTx, pariwarId),
            actorId,
            now: deps.clock(),
            ...(hooks.beforeAppend ? { beforeAppend: hooks.beforeAppend } : {}),
          });
          ok = true;
        } finally {
          await closeScopeTx(scopeTx, ok);
        }
      } catch (err) {
        const reason = err instanceof claim.RenewalReferenceRefusedError ? err.reason : err instanceof Error ? err.name : 'unknown';
        emitAuthAudit(deps, request, 'admin_claim.renewal_reference_rejected', audited({ reason }));
        return translate(err);
      }
      emitAuthAudit(deps, request, 'admin_claim.renewal_reference_entered', audited({ fee_receipt_id: result.receiptId, new_entry: result.newEntry }));
      void reply.status(result.newEntry ? 201 : 200);
      return { claim_case_id: claimCaseId, entered_on: result.enteredOn, new_entry: result.newEntry, next: result.next };
    },
  };
}

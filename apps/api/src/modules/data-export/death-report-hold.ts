// Story 12.4b — the download HOLD at the API boundary (`2026-12-03-549` Q2 B, Trustee-ratified; `2026-12-03-550` QE12–QE15).
//
// ⭐ ONE PRE-STEP, CALLED BY EVERY ROUTE THAT HANDS OVER, AUTHORISES OR REPORTS A DOWNLOAD (QE12): the app's request, status and
// download; the staff request and active-export read; issuing a member-direct or staff-mediated grant; redeeming a member-direct
// grant. It runs BEFORE the route's own transaction, in a short transaction of its OWN that COMMITS (QE13), so:
//   · the route's EXISTING code then sees the held download as `expired` and answers as it already does for an expired one —
//     the app's 410 `data_export.expired` (the app shows `dataExport.expired`), the redeem's 404, a grant's 409 "not ready" —
//     ⛔ new words, ⛔ a reason (`-549` Q2 B's cost, as put);
//   · a new request no longer finds it as the ACTIVE download, so a new one is prepared at once (QE14);
//   · ⛔ cancel-then-throw INSIDE a route's transaction: the routes roll back on a throw (the cancellation would be undone), and the
//     grant routes hold an idempotency key that a committed-then-refused act must not keep.
// ⚠ A claim filed between this pre-step and the route's own read is not seen by that request, and a `pending` export that turns
// `ready` in that gap is not cancelled by it — ACCEPTED by `2026-12-03-551` item 5 (⛔ `-548` QE6, which accepted the BUILD side only);
// the next request cancels it. `markExportConsumed` requires `status = 'ready'`, so a cancellation that commits inside the window is
// never overwritten.
//
// Audit intent is durable BEFORE cancellation commits (ADR-0030). The actual COMMIT is inside
// withCompensatingAudit's mutate callback, so both a statement failure and a COMMIT failure
// produce a compensating line. An audit failure rolls cancellation back and fails the request;
// retry can then cancel and audit it. A crash cannot leave a committed cancellation with no intent.
// System attribution keeps these lines out of the member's audit_history.json.

import { createHash } from 'node:crypto';

import { audit, dataExport, ids } from '@twt/domain';

import type { AppDeps } from '../../context.js';
import { closeScopeTx, openScopeTx } from '../multi-tenant/scope-tx.js';

/** The audit action for one cancelled download (QE15). NON-PII; never member-facing. */
export const HELD_AFTER_REPORT_AUDIT_ACTION = 'member_data_export.held_after_report';

/**
 * Cancel the member's downloads that are HELD by a standing death report (built before a still-standing claim was filed), COMMIT,
 * with one durable system audit intent per cancellation. Returns the cancelled ids. Cheap when the member has no `ready` download.
 */
export async function cancelHeldExports(
  deps: AppDeps,
  input: { readonly pariwarId: string; readonly memberId: string; readonly traceId: string | null },
): Promise<string[]> {
  const scopeTx = await openScopeTx(deps, input.pariwarId);
  try {
    const cancelled = await dataExport.cancelHeldExportsForMember(scopeTx.tx, {
      pariwarId: ids.pariwarId(input.pariwarId),
      memberId: ids.memberId(input.memberId),
    });

    // The conditional UPDATE serializes cancellation winners. Record every winner's intent
    // before the ONE commit; nest the protocol so a failure compensates all earlier intents.
    async function commitAudited(index: number): Promise<void> {
      const exportId = cancelled[index];
      if (exportId === undefined) {
        await closeScopeTx(scopeTx, true);
        return;
      }
      await audit.withCompensatingAudit(deps.servicePool, {
        auditIntent: {
          pariwarId: input.pariwarId,
          actorId: null,
          actorRole: null,
          action: HELD_AFTER_REPORT_AUDIT_ACTION,
          resourceLocator: `data-export/${exportId.toLowerCase()}`,
          requestPayloadHash: createHash('sha256').update(JSON.stringify({ export_id: exportId })).digest('hex'),
          traceId: input.traceId,
        },
        mutate: () => commitAudited(index + 1),
      });
    }
    await commitAudited(0);
    return cancelled;
  } finally {
    // A committed scope is already closed. Every audit/mutation failure rolls the pending
    // cancellation back, retaining the artifact for a later audited cancellation, never delivery.
    await closeScopeTx(scopeTx, false);
  }
}

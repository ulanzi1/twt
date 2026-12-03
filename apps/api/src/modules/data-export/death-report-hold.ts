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
// ⚠ A claim filed between this pre-step and the route's own read is not seen by that request (the QE6 class — accepted); the next
// request cancels it.
//
// ⭐ ONE AUDIT LINE PER CANCELLATION (QE15), actor the SYSTEM (`actorId: null`) — ⛔ the member: `audit_history.json` reads only
// lines whose actor is the member, so this line never reaches a family's download. ⛔ `emitAuthAudit` (a null actor there falls back
// to the request's actor — the member). The `writeAppealReversalDisclosureAudit` shape: a failed audit write is logged loudly and
// ⛔ breaks the request (the cancellation is already committed and is the thing that matters).

import { createHash } from 'node:crypto';

import { audit, dataExport, ids } from '@twt/domain';

import type { AppDeps } from '../../context.js';
import { closeScopeTx, openScopeTx } from '../multi-tenant/scope-tx.js';

/** The audit action for one cancelled download (QE15). NON-PII; never member-facing. */
export const HELD_AFTER_REPORT_AUDIT_ACTION = 'member_data_export.held_after_report';

/**
 * Cancel the member's downloads that are HELD by a standing death report (built before a still-standing claim was filed), COMMIT,
 * then write one system audit line per cancellation. Returns the cancelled ids. Cheap when the member has no `ready` download.
 */
export async function cancelHeldExports(
  deps: AppDeps,
  input: { readonly pariwarId: string; readonly memberId: string; readonly traceId: string | null },
): Promise<string[]> {
  const scopeTx = await openScopeTx(deps, input.pariwarId);
  let ok = false;
  let cancelled: string[] = [];
  try {
    cancelled = await dataExport.cancelHeldExportsForMember(scopeTx.tx, {
      pariwarId: ids.pariwarId(input.pariwarId),
      memberId: ids.memberId(input.memberId),
    });
    ok = true;
  } finally {
    await closeScopeTx(scopeTx, ok);
  }

  for (const exportId of cancelled) {
    try {
      await audit.writeAuditEntry(deps.servicePool, {
        pariwarId: input.pariwarId,
        actorId: null, // the SYSTEM — ⛔ the member (QE15)
        actorRole: null,
        action: HELD_AFTER_REPORT_AUDIT_ACTION,
        resourceLocator: `data-export/${exportId.toLowerCase()}`,
        requestPayloadHash: createHash('sha256').update(JSON.stringify({ export_id: exportId })).digest('hex'),
        responseStatus: 200,
        traceId: input.traceId,
      });
    } catch (err) {
      console.error('[data-export] hold: the download was cancelled, but its audit line FAILED', { exportId }, err);
    }
  }
  return cancelled;
}

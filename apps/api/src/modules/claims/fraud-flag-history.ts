// Story 6.22f (DL4) — the approvers' view of a claim's fraud flag, read ONCE for all five approval surfaces: the verifier console, the
// cycle-freeze cards, the R9 case panel, the Pariwar Admin's closure queue and the Super Admin's escalation detail. ONE bulk statement
// under a raw SAVEPOINT. A failed read is `{ available: false }` — Approve is disabled and the surface says it could not be loaded —
// ⛔ "not flagged", ⛔ a 500 of the list. The BINDING check is the approval gate's own (`assertNoOpenFraudFlagForApproval`).

import type { FraudFlagHistory } from '@twt/contracts';
import { claim, ids } from '@twt/domain';

import { underSavepoint } from './later-approval-warnings.js';

const UNAVAILABLE: FraudFlagHistory = { available: false };

/** The domain's five statuses in the approvers' four: `reopened` is a claim that WAITS again — `flagged`, with its `reopened_at`. */
const STATUS_OF = {
  none: 'none',
  flagged: 'flagged',
  reopened: 'flagged',
  closed: 'closed_death_confirmed',
  found: 'found',
} as const satisfies Record<claim.FraudInvestigationStatus, string>;

export function toFraudFlagHistoryDto(h: claim.FraudFlagHistory): FraudFlagHistory {
  return {
    available: true,
    status: STATUS_OF[h.status],
    flagged_at: h.flaggedAt?.toISOString() ?? null,
    reopened_at: h.reopenedAt?.toISOString() ?? null,
    closed_at: h.closedAt?.toISOString() ?? null,
    closed_by_display: h.closedByDisplay,
    waits_on: h.waitsOn,
  };
}

/** One lookup per claim asked for. An id the read did not answer for is `available: false` too (⛔ "not flagged"). */
export async function readFraudFlagHistoryDtos(
  client: { query(text: string): Promise<unknown> },
  db: Parameters<typeof claim.readFraudFlagHistoryBulk>[0],
  log: { warn(obj: object, msg: string): void } | undefined,
  pariwarId: ids.PariwarId,
  claimCaseIds: readonly string[],
): Promise<(claimCaseId: string) => FraudFlagHistory> {
  const byClaim = await underSavepoint(client, 'approval_fraud_flag_history', () =>
    claim.readFraudFlagHistoryBulk(db, pariwarId, claimCaseIds.map((id) => ids.claimId(id))),
  ).catch((err: unknown) => {
    log?.warn({ err: err instanceof Error ? err.name : 'unknown' }, 'fraud-flag history unavailable; failing closed to cannot-approve');
    return null;
  });
  return (claimCaseId) => {
    const h = byClaim?.get(claimCaseId.toLowerCase());
    return h === undefined ? UNAVAILABLE : toFraudFlagHistoryDto(h);
  };
}

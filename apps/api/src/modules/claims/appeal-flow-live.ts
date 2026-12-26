// The appeal flow's GO-LIVE gate (Story 6.16 D-G, AC8) — fail-closed until counsel clears the Pariwar's appeal flow. ⭐ Story 6.39c moved it here from the appeal
// handlers for its second caller, the trustee's decision about a lapsed membership (F13). ⛔ On FILING an appeal: a family's right to ask is not blocked by it.

import { claim, type ids } from '@twt/domain';

import { ServiceUnavailableError } from '../../http-errors.js';

type AppealTx = { readonly tx: Parameters<typeof claim.getAppealConfig>[0] };

export async function isAppealFlowLive(tx: AppealTx, pariwarId: ids.PariwarId): Promise<boolean> {
  return (await claim.getAppealConfig(tx.tx, pariwarId)).legalReviewStatus === 'cleared';
}

/** Called INSIDE each deciding write's scope transaction (it reads `pariwar_appeal_config` under the scope). Absent config ⇒ fail-closed. */
export async function assertAppealFlowLive(tx: AppealTx, pariwarId: ids.PariwarId): Promise<void> {
  if (await isAppealFlowLive(tx, pariwarId)) return;
  throw new ServiceUnavailableError('The appeal flow is pending legal review for this Pariwar and is not yet live', 'appeal.pending_legal_review');
}

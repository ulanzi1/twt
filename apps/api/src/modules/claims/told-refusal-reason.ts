// The reason a family is told for a refusal, as the closed wire value — ONE mapping for the app's appeal card and the helpline's answer after a code
// (Story 6.41, Task 3.2). ⛔ The reason code never leaves the server.

import type { ToldRefusalReason } from '@twt/contracts';
import { claim, type Db, type ids } from '@twt/domain';

function toldReasonOf(standing: claim.StandingMembershipRefusal): ToldRefusalReason {
  switch (standing.reason) {
    case 'fee_paid_after_death':
      return 'not_a_member_when_died';
    case 'died_within_joining_wait':
      return 'not_through_joining_wait';
    case 'lapsed_before_death':
      return standing.lapsedWithin90Days ? 'membership_had_lapsed_within_90' : 'membership_had_lapsed';
  }
}

/** `null` — no refusal stands (now or under appeal), or its reason is one a family is ⛔ told. */
export async function readToldRefusalReason(db: Db, pariwarId: ids.PariwarId, claimCaseId: ids.ClaimId): Promise<ToldRefusalReason | null> {
  const standing = await claim.readStandingMembershipRefusal(db, pariwarId, claimCaseId, { whileUnderAppeal: true });
  return standing === null ? null : toldReasonOf(standing);
}

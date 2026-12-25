// Story 6.22f (DL4) — ONE line for every approval surface (the verifier console, the cycle-freeze card, the R9 panel, the "no
// correction needed" item, the Super Admin's escalation): the claim's fraud flag. While the flag is open the claim WAITS and the
// surface disables its approve; a flag that could ⛔ not be read disables it too (⛔ "not flagged"). Decision SUPPORT: the approval
// gate is the control (a forced request still meets the 409). ⛔ A note, ⛔ who flagged, ⛔ a finding's outcome.

import type { FraudFlagHistory } from '@twt/contracts';
import type { ReactElement } from 'react';

import { formatIstDate } from '../identity-checks/format.js';
import { fraudInvestigationEn } from './i18n-en.js';

const t = fraudInvestigationEn.approver;

/** Why an approve waits for the fraud flag, in words — or `null` when it does not. */
export function fraudFlagBlockedReason(flag: FraudFlagHistory): string | null {
  if (!flag.available) return t.unavailable;
  if (flag.status !== 'flagged') return null;
  return flag.reopened_at !== null ? t.waitingReopened(formatIstDate(flag.reopened_at)) : t.waiting;
}

/** The id of the line, for the `aria-describedby` of a control it disables. */
export const fraudFlagLineId = (claimCaseId: string): string => `fraud-flag-${claimCaseId}`;

function historyWords(flag: FraudFlagHistory): string | null {
  const blocked = fraudFlagBlockedReason(flag);
  if (blocked !== null || !flag.available) return blocked;
  if (flag.status === 'found') return t.found;
  if (flag.status !== 'closed_death_confirmed' || flag.flagged_at === null || flag.closed_at === null || flag.closed_by_display === null) return null;
  const flagged = formatIstDate(flag.flagged_at);
  const closed = formatIstDate(flag.closed_at);
  return flag.reopened_at !== null
    ? t.closedAgain(flagged, formatIstDate(flag.reopened_at), flag.closed_by_display, closed)
    : t.closed(flagged, flag.closed_by_display, closed);
}

export function FraudFlagLine({ flag, claimCaseId }: { readonly flag: FraudFlagHistory; readonly claimCaseId: string }): ReactElement | null {
  const words = historyWords(flag);
  if (words === null) return null;
  const waits = fraudFlagBlockedReason(flag) !== null;
  return (
    <p
      role="note"
      id={fraudFlagLineId(claimCaseId)}
      data-testid={fraudFlagLineId(claimCaseId)}
      className={waits ? 'rounded border border-status-warn-fg bg-status-warn-bg p-2 text-sm text-status-warn-fg' : 'text-sm'}
    >
      {words}
    </p>
  );
}

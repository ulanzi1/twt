// Story 6.22f (DL4) — ONE line for every approval surface (the verifier console, the cycle-freeze card, the R9 panel, the "no
// correction needed" item, the Super Admin's escalation): the claim's fraud flag. While the flag is open the claim WAITS and the
// surface disables its approve; a flag that could ⛔ not be read disables it too (⛔ "not flagged"). Decision SUPPORT: the approval
// gate is the control (a forced request still meets the 409). ⛔ A note, ⛔ a name, ⛔ a finding's outcome. (Two of the lines say
// that the district's ONLY District Admin raised the doubt, or cannot confirm the death — approved as worded, `2026-12-25-635`,
// dated line, its lines 59–60; they name ⛔ person.)

import type { FraudFlagHistory } from '@twt/contracts';
import type { ReactElement } from 'react';

import { formatIstDate } from '../identity-checks/format.js';
import { fraudInvestigationEn } from './i18n-en.js';

const t = fraudInvestigationEn.approver;

/**
 * What an OPEN flag waits on, in words (review round 2, CR2-D1 — `waits_on` is the server's):
 *   · `district_admin`               — the approved lines of DL4;
 *   · `pariwar_admin_or_super_admin` — the district's only District Admin raised the doubt (or re-opened it): they cannot confirm;
 *   · `super_admin`                  — the district has ⛔ active District Admin at all;
 *   · `nothing`                      — the claim is ⛔ awaiting approval, so nothing waits (`-637` Q1 A).
 */
function openFlagWords(flag: Extract<FraudFlagHistory, { available: true }>): string {
  const reopened = flag.reopened_at === null ? null : formatIstDate(flag.reopened_at);
  if (flag.waits_on === 'nothing' && flag.flagged_at !== null) return t.notAwaiting(formatIstDate(flag.flagged_at));
  if (flag.waits_on === 'pariwar_admin_or_super_admin') return reopened === null ? t.waitingNoDistrictAdmin : t.waitingReopenedNoDistrictAdmin(reopened);
  if (flag.waits_on === 'super_admin') return reopened === null ? t.waitingSuperAdminOnly : t.waitingReopenedSuperAdminOnly(reopened);
  return reopened === null ? t.waiting : t.waitingReopened(reopened);
}

/**
 * Why an approve is ⛔ offered because of the fraud flag, in words — or `null` when the flag does not stand in its way. An OPEN flag
 * always does (the approval gate refuses it in every claim state), so a claim that is ⛔ awaiting approval answers too.
 */
export function fraudFlagBlockedReason(flag: FraudFlagHistory): string | null {
  if (!flag.available) return t.unavailable;
  if (flag.status !== 'flagged') return null;
  return openFlagWords(flag);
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
  // The warning colours say "this claim WAITS" — ⛔ on a claim that is not awaiting approval.
  const waits = fraudFlagBlockedReason(flag) !== null && !(flag.available && flag.waits_on === 'nothing');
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

// Story 6.22c (AC9; copy 9a–9c) — the final-vote surfaces' ONE line about a finding against a nominee: who is paid. Read ONCE for all of them, in
// one statement, under a SAVEPOINT. A failed read is `unavailable`, ⛔ "no finding"; the BINDING check is the approval gate's own.

import type { NomineeFindingLine } from '@twt/contracts';
import { claim, type ids } from '@twt/domain';

import { underSavepoint } from './later-approval-warnings.js';

export function toNomineeFindingLine(d: Pick<claim.EffectiveNomineeDeclaration, 'status' | 'liveFindingIds' | 'entries'>): NomineeFindingLine {
  if (d.liveFindingIds.length === 0) return 'none';
  switch (claim.payeeOfDeclaration(d.status)) {
    case 'nominees':
      // ⛔ "The other receives the whole amount" when TWO stand (the entry that replaced the person found was a different person): each has their share.
      return d.entries.length === 1 ? 'other_nominee_paid' : 'found_two_paid';
    case 'authorised_person':
      return 'successor_paid';
    case 'nobody':
      return d.status === 'empty' ? 'nobody_left' : 'not_settled';
  }
}

export async function readNomineeFindingLines(
  client: { query(text: string): Promise<unknown> },
  db: Parameters<typeof claim.getEffectiveNomineeDeclarationBulk>[0],
  log: { warn(obj: object, msg: string): void } | undefined,
  pariwarId: ids.PariwarId,
  claimCaseIds: readonly string[],
): Promise<(claimCaseId: string) => NomineeFindingLine> {
  const byClaim = await underSavepoint(client, 'approval_nominee_finding_line', () =>
    claim.getEffectiveNomineeDeclarationBulk(db, pariwarId, claimCaseIds.map((id) => id.toLowerCase() as ids.ClaimId)),
  ).catch((err: unknown) => {
    log?.warn({ err: err instanceof Error ? err.name : 'unknown' }, 'nominee-finding line unavailable');
    return null;
  });
  return (claimCaseId) => {
    const d = byClaim?.get(claimCaseId.toLowerCase());
    return d === undefined ? 'unavailable' : toNomineeFindingLine(d);
  };
}

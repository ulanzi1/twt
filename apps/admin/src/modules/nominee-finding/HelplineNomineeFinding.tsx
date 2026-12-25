// Story 6.22c (AC9) — the HELPLINE's own way in: every claim naming the member the operator selected, each with its panel (raise a doubt, the calls, a
// review asked for, a person who proves succession). ⛔ `claim.verify`: an operator does ⛔ hold it. The list is the fraud section's own audited read
// (one key, one fetch), behind the same read-back.

import type { ReactElement } from 'react';

import { useMemberFraudClaims } from '../../api/hooks.js';
import { formatIst } from '../claim-verification/NomineeDeclarationPanel.js';
import { verifierConsoleEn } from '../claim-verification/i18n-en.js';
import { NomineeFindingPanel } from './NomineeFindingPanel.js';
import { nomineeFindingEn as t } from './i18n-en.js';

export function HelplineNomineeFinding({ pariwarId, memberId, identityConfirmed }: { readonly pariwarId: string; readonly memberId: string | null; readonly identityConfirmed: boolean }): ReactElement {
  const ready = memberId !== null && identityConfirmed;
  const list = useMemberFraudClaims(pariwarId, memberId, ready);
  const labels: Record<string, string> = verifierConsoleEn.nomineeDeclaration.refusals.claimStateLabels;
  const claims = ready ? (list.data?.claims ?? []) : [];
  return (
    <section aria-label={t.helpline.heading} className="flex flex-col gap-2 rounded border p-4 text-sm" data-testid="helpline-nominee-finding">
      <h2 className="font-semibold">{t.helpline.heading}</h2>
      <p className="text-xs">{t.helpline.intro}</p>
      {!ready ? (
        <p>{t.helpline.needMember}</p>
      ) : list.isLoading ? (
        <p role="status">{t.loading}</p>
      ) : list.isError ? (
        <p role="alert">{t.loadError}</p>
      ) : claims.length === 0 ? (
        <p>{t.helpline.none}</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {claims.map((c) => {
            const label = `${labels[c.claim_state] ?? '—'}, ${formatIst(c.filed_at)}`;
            return (
              <li key={c.claim_case_id}>
                <p className="font-medium">{label}</p>
                <NomineeFindingPanel pariwarId={pariwarId} claimCaseId={c.claim_case_id} audience="helpline" rowLabel={label} />
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

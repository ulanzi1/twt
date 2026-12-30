// Three small lines, each used on more than one page (Story 6.43): the mark, the way to both sides after a won review, and the visit.

import type { InspectorVisit } from '@twt/contracts';
import type { ReactElement } from 'react';

import { appealFamilyEn as t } from './i18n-en.js';
import { day } from './words.js';

/** S24. `null` ⇒ nothing was sent, or the reader refused the claim: the page can ⛔ tell which, and says nothing. */
export function FamilySentMark({ at, testId }: { at: string | null; testId: string }): ReactElement | null {
  if (at === null) return null;
  return (
    <p className="text-xs font-medium" data-testid={testId}>
      {t.sentOn(day(at))}
    </p>
  );
}

/** S28 — in a NEW tab: what is typed on the vote stays. */
export function AfterWonAppeal({ pariwarId, claimCaseId }: { pariwarId: string; claimCaseId: string }): ReactElement {
  return (
    <p className="text-sm" data-testid="after-won-appeal">
      {t.afterWonAppeal}{' '}
      <a
        className="underline"
        href={`/p/${encodeURIComponent(pariwarId)}/claim-appeals?claim=${encodeURIComponent(claimCaseId)}`}
        target="_blank"
        rel="noopener noreferrer"
        data-testid="after-won-appeal-link"
      >
        {t.seeBoth}
      </a>
    </p>
  );
}

/** S29, S30. `null` ⇒ it was not asked or could not be read: ⛔ "no inspector". */
export function VisitLine({ visit }: { visit: InspectorVisit | null }): ReactElement | null {
  if (visit === null || (visit.visited && visit.at === null)) return null;
  return (
    <p className="text-sm" data-testid="inspector-visit">
      {visit.visited ? t.visit.on(day(visit.at!)) : t.visit.none}
    </p>
  );
}

// Story 6.22c (AC9; copy 9a–9c) — the final-vote surfaces' one line: who is paid after a finding against a nominee. ⛔ A name, ⛔ a note.

import type { NomineeFindingLine as Line } from '@twt/contracts';
import type { ReactElement } from 'react';

import { nomineeFindingEn as t } from './i18n-en.js';

export function NomineeFindingLine({ line, claimCaseId }: { readonly line: Line; readonly claimCaseId: string }): ReactElement | null {
  const words = t.finalVote[line];
  return words === null ? null : (
    <p role="note" className="text-sm" data-testid={`nominee-finding-line-${claimCaseId}`}>
      {words}
    </p>
  );
}

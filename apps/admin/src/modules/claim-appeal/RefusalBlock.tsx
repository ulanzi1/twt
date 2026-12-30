// `<RefusalBlock>` — why a claim was refused: who, when, the reason and the notes. Its own file since Story 6.43 (Task 5.7; DL22): the appeal page and the trustees' page
// about lapsed memberships show the SAME refusal, ⛔ a copy of this.

import type { AppealRefusal, NoteWithheldReason } from '@twt/contracts';
import type { ReactElement } from 'react';

import { WithheldNote } from '../claim-verification/WithheldNote.js';
import { when } from '../lapse-exceptions/when.js';
import { appealEn as t } from './i18n-en.js';
import { refusalReasonWords } from './words.js';

export function NoteText({ note, withheld }: { note: string | null; withheld: NoteWithheldReason | null }): ReactElement {
  if (withheld !== null) return <WithheldNote reason={withheld} />;
  return <span className="whitespace-pre-wrap">{note ?? t.case.noNote}</span>;
}

export function RefusalBlock({ refusal: r }: { refusal: AppealRefusal | null }): ReactElement {
  return (
    <section aria-labelledby="appeal-refusal-heading" className="text-sm" data-testid="appeal-refusal">
      <h3 id="appeal-refusal-heading" className="font-semibold">
        {t.case.refusalHeading}
      </h3>
      {r === null ? (
        <p>{t.case.noRefusal}</p>
      ) : r.kind === 'one_person' ? (
        <>
          <p>{t.case.refusedBy(r.by_display, when(r.at))}</p>
          <dl className="mt-1 grid grid-cols-[auto_1fr] gap-x-3">
            <dt>{t.case.reason}</dt>
            <dd data-testid="appeal-refusal-reason">{refusalReasonWords(r)}</dd>
            <dt>{t.case.note}</dt>
            <dd data-testid="appeal-refusal-note">
              <NoteText note={r.note} withheld={r.note_withheld} />
            </dd>
          </dl>
        </>
      ) : (
        <>
          <p>{t.case.refusedByPanel(when(r.at), r.approve_count, r.deny_count)}</p>
          <ul className="mt-1 flex flex-col gap-1">
            {r.denials.map((d, i) => (
              <li key={i} className="rounded bg-black/5 p-2" data-testid="appeal-refusal-denial">
                <p className="text-xs">{t.case.votedToRefuse(d.by_display)}</p>
                <NoteText note={d.note} withheld={d.note_withheld} />
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}

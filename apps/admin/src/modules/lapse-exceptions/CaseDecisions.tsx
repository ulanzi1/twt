// `<CaseDecisions>` — every decision trustees made on a lapsed claim, whole. Its own file since Story 6.43 (Task 5.7): the lapse page shows them all, and the appeal page
// the ONE that decided a review, to whoever votes on the claim next (DL22). ⛔ A copy of it.
//
// On the appeal page the two texts can be WITHHELD (a reader whose own ground visit is pending): said in the one component every page says it with.

import type { AppealTrusteeAnswer } from '@twt/contracts';
import type { ReactElement } from 'react';

import { WithheldNote } from '../claim-verification/WithheldNote.js';
import { lapseExceptionsEn as t } from './i18n-en.js';
import { when } from './when.js';

type Text = AppealTrusteeAnswer['reasons'];

function Words({ v }: { v: Text }): ReactElement {
  if (v.state === 'withheld') return <WithheldNote reason={v.reason} />;
  return <>{v.state === 'readable' ? v.value : v.state === 'anonymized' ? t.case.erased : t.case.unreadable}</>;
}

export function CaseDecisions({ decisions }: { decisions: readonly AppealTrusteeAnswer[] }): ReactElement | null {
  if (decisions.length === 0) return null;
  return (
    <section aria-labelledby="lapse-case-decisions-heading">
      <h3 id="lapse-case-decisions-heading" className="text-sm font-semibold">
        {t.case.decisionsHeading}
      </h3>
      <ol className="mt-1 flex flex-col gap-2">
        {decisions.map((d) => (
          <li key={d.exception_id} className="rounded bg-black/5 p-2 text-sm" data-testid={`lapse-decision-${d.exception_id}`}>
            <p className="font-medium">{t.decision[d.decision]}</p>
            <p className="text-xs">{t.decided.by(d.decided_by_display, when(d.decided_at))}</p>
            <dl className="mt-1 grid grid-cols-[auto_1fr] gap-x-3 text-xs">
              {d.reason_code !== null ? (
                <>
                  <dt>{t.case.reason}</dt>
                  <dd>{t.form.reasonCode[d.reason_code]}</dd>
                </>
              ) : null}
              <dt>{t.case.reasons}</dt>
              <dd className="whitespace-pre-wrap">
                <Words v={d.reasons} />
              </dd>
              {d.proof !== null ? (
                <>
                  <dt>{t.case.proof}</dt>
                  <dd className="whitespace-pre-wrap">
                    <Words v={d.proof} />
                  </dd>
                </>
              ) : null}
              {d.family_contact !== null ? (
                <>
                  <dt>{t.case.contact}</dt>
                  <dd>{t.form.contact[d.family_contact]}</dd>
                </>
              ) : null}
            </dl>
          </li>
        ))}
      </ol>
    </section>
  );
}

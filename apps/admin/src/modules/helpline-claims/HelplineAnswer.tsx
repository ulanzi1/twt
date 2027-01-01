// `<HelplineAnswer>` — what the operator reads out when the answer is ⛔ a refusal (Story 6.46, Task 4; AC1, AC3 to AC5, AC8; `2026-12-30-728` item 2,
// `2026-12-31-767`): approved, the collection open or closed, a won review, a closed request. A refusal is `<HelplineAppeal>`'s, the next card.
//
//   | the server's list says              | any caller       | after the claimant's code         |
//   | a code is needed                    | the short line   | the answer's own line (`LINE`)    |
//   | ⛔ code: a won review looked at again | the review line  | ⛔ code offered                    |
//
// ⭐ DL3 — before the code the card ⛔ knows which answer it is: the server ⛔ sends it, so nothing here can show it.
// ⭐ What was told is kept in its own row only, and lives as long as that row does (AC8): a refresh that drops the request, or says it needs ⛔ code any more, takes
// the line away; a refresh that FAILS ⛔ does (the operator may be reading it out). The page mounts the card afresh for each member.
// ⚠ DELIBERATE — the read-back gate is CLIENT-SIDE ONLY, as on the cards beside it.

import type { HelplineToldAnswer } from '@twt/contracts';
import { useEffect, useRef, useState, type ReactElement } from 'react';

import { useHelplineAnswers, useRequestAnswerCode } from '../../api/hooks.js';
import { formatIst } from '../claim-verification/NomineeDeclarationPanel.js';
import { CallerCode, ReadAloud } from './CallerCode.js';
import { familyLine, resolveEn } from './i18n-en.js';

/** The approved line of each answer — a new answer fails to compile until it has one. `named` — the line says whose family it is. */
const LINE: Readonly<Record<HelplineToldAnswer, { readonly key: string; readonly named: boolean }>> = {
  approved: { key: 'status_line.approved', named: false },
  collection_open: { key: 'status_line.collection_open', named: false },
  // ⭐ Story 6.44 (`2026-12-31-770` Q3 A; `2027-01-01-785`): the app's own line, while the payments are checked.
  collection_closed: { key: 'status_line.collection_closed', named: false },
  closed_paid_elsewhere: { key: 'answer_helpline.closed_paid_elsewhere', named: true },
  closed_other_goes_ahead: { key: 'answer_helpline.closed_other_goes_ahead', named: true },
  closed_can_file_again: { key: 'answer_helpline.closed_can_file_again', named: false },
  review_won: { key: 'appeal.reversed', named: false },
};

/** DL7 — the line needs a name and ⛔ name is on record: said to the operator, with the focus a told line would get. */
function NoNameOnRecord({ testId }: { testId: string }): ReactElement {
  const ref = useRef<HTMLParagraphElement>(null);
  useEffect(() => ref.current?.focus(), []);
  return (
    <p ref={ref} tabIndex={-1} data-testid={testId}>
      {resolveEn('helpline.answer.noName')}
    </p>
  );
}

/** One request whose answer needs a code. */
function CodedAnswer({
  pariwarId,
  memberId,
  memberName,
  claimCaseId,
  onChanged,
}: {
  pariwarId: string;
  memberId: string;
  memberName: string | null;
  claimCaseId: string;
  /** The server said there is nothing for a code to open: the card says why the box went (this row may go too). */
  onChanged: () => void;
}): ReactElement {
  const calls = useRequestAnswerCode(pariwarId, memberId, claimCaseId);
  const [told, setTold] = useState<HelplineToldAnswer | null>(null);
  const lines = `helpline-answer-lines-${claimCaseId}`;
  if (told !== null) {
    const { key, named } = LINE[told];
    if (named && memberName === null) return <NoNameOnRecord testId={`helpline-answer-no-name-${claimCaseId}`} />;
    // A new element: the focus moves to it (AC3).
    return <ReadAloud key="told" lines={[familyLine(key, named && memberName !== null ? { member: memberName } : undefined)]} testId={lines} focus />;
  }
  return (
    <>
      <ReadAloud key="before" lines={[familyLine('answer_helpline.short_line')]} testId={lines} />
      <CallerCode
        purpose="refusal"
        intro={resolveEn('helpline.answer.toTell')}
        testId={`helpline-answer-code-${claimCaseId}`}
        send={calls.send}
        verify={async (code) => {
          const answer = await calls.verify(code);
          if (answer.verified) setTold(answer.answer);
          return answer.verified;
        }}
        onStale={() => {
          onChanged();
          calls.stale();
        }}
      />
    </>
  );
}

export function HelplineAnswer({
  pariwarId,
  memberId,
  memberName,
  identityConfirmed,
}: {
  pariwarId: string;
  /** The deceased member the operator SELECTED on this page, or `null`. */
  memberId: string | null;
  /** Their name as on record, or `null`: ⛔ a stand-in. */
  memberName: string | null;
  /** The caller's identity was read back and confirmed for THAT member (the page's script). */
  identityConfirmed: boolean;
}): ReactElement {
  const ready = memberId !== null && identityConfirmed;
  const listQ = useHelplineAnswers(pariwarId, memberId, ready);
  const requests = listQ.data?.member_id === memberId ? listQ.data.requests : [];
  // Counts the times a code found nothing to open any more. Said on the CARD, ⛔ on the request's row: the re-read can take the row away.
  const [changes, setChanges] = useState(0);
  const changedRef = useRef<HTMLParagraphElement>(null);
  useEffect(() => setChanges(0), [memberId, ready]);
  useEffect(() => {
    if (changes > 0) changedRef.current?.focus();
  }, [changes]);

  const readError = (
    <div role="alert" className="text-sm" data-testid="helpline-answer-error">
      <p>{resolveEn('helpline.answer.error')}</p>
      <button type="button" className="underline" disabled={listQ.isFetching} onClick={() => void listQ.refetch()}>
        {resolveEn('helpline.appeal.retry')}
      </button>
    </div>
  );
  let body: ReactElement;
  if (memberId === null || !ready) {
    body = (
      <p className="text-sm" data-testid="helpline-answer-need-member">
        {resolveEn('helpline.answer.needMember')}
      </p>
    );
  } else if (listQ.isLoading) {
    body = (
      <p role="status" className="text-sm" data-testid="helpline-answer-loading">
        {resolveEn('helpline.answer.loading')}
      </p>
    );
  } else if (listQ.data === undefined) {
    body = readError;
  } else if (requests.length === 0) {
    body = (
      <p className="text-sm" data-testid="helpline-answer-none">
        {resolveEn('helpline.answer.none')}
      </p>
    );
  } else {
    body = (
      <ul className="flex flex-col gap-3">
        {requests.map((r) => (
          <li key={r.claim_case_id} className="flex flex-col gap-1 text-sm" data-testid={`helpline-answer-request-${r.claim_case_id}`}>
            <span className="font-medium">{resolveEn('helpline.answer.filed', { date: formatIst(r.created_at) })}</span>
            {r.needs_code ? (
              <CodedAnswer pariwarId={pariwarId} memberId={memberId} memberName={memberName} claimCaseId={r.claim_case_id} onChanged={() => setChanges((n) => n + 1)} />
            ) : (
              <ReadAloud lines={[familyLine('appeal.status_stage1')]} testId={`helpline-answer-lines-${r.claim_case_id}`} />
            )}
          </li>
        ))}
      </ul>
    );
  }

  return (
    <section aria-label={resolveEn('helpline.answer.heading')} className="flex flex-col gap-2 rounded border p-4" data-testid="helpline-answer">
      <h2 className="text-sm font-semibold">{resolveEn('helpline.answer.heading')}</h2>
      {/* A failed REFRESH keeps the list: the operator may be reading an answer out, and it would need another code. */}
      {ready && listQ.isError && listQ.data !== undefined ? readError : null}
      {/* Always in the page, so it is spoken. */}
      <p ref={changedRef} tabIndex={-1} role="status" className={changes > 0 ? 'text-sm' : 'sr-only'}>
        {changes > 0 ? resolveEn('helpline.code.changed') : null}
      </p>
      {body}
    </section>
  );
}

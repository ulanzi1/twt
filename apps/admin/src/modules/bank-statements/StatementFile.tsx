// The page of ONE statement that the system could not read — Story 7.17 (DL1). Its parts: the bank's file (`OpenFile`), the list (`AddList`), the second person
// (`CheckList`), closing it without a list (`CloseRequest`). Who sees which part comes from the server; each route checks its own key.
//
//   · ONE outcome line for the page, focused. It stays when the parts go: any answer reloads the page, and a finished file has none.
//   · While a write is in flight or held, the page is FROZEN as it is: a reload in that time could take away the part and the write's answer with it.

import { Link } from '@tanstack/react-router';
import type { DriveStatement, StatementDrive } from '@twt/contracts';
import { useCallback, useEffect, useRef, useState, type ReactElement } from 'react';

import { AddList } from './AddList.js';
import { CheckList } from './CheckList.js';
import { CloseRequest } from './CloseRequest.js';
import { bankStatementsEn, fill } from './i18n-en.js';
import { OpenFile } from './OpenFile.js';
import { bankOf, fmt, nameOf } from './words.js';

const t = bankStatementsEn.handReading;

export interface StatementFileProps {
  readonly pariwarId: string;
  readonly drive: StatementDrive;
  readonly statement: DriveStatement;
  readonly canAddList: boolean;
  readonly canCheck: boolean;
}
type Part = 'file' | 'list' | 'check' | 'close';

/** Where a waiting file stands, in words: also on the Bank statements list. */
export function handReadingWords(s: DriveStatement): string[] {
  const h = s.hand_reading;
  if (h === null) return [];
  return [
    t.state[h.state],
    ...(h.state === 'sent_back' && h.send_back_reason !== null ? [fill(t.sentBackBecause, { reason: t.check.reasons[h.send_back_reason] })] : []),
    ...(h.sent === null
      ? []
      : [
          fill(h.sent.line_count === null ? t.sent : h.sent.line_count === 1 ? t.sentWithOne : t.sentWith, { who: h.sent.by, date: fmt(h.sent.at), count: String(h.sent.line_count) }),
          ...(h.state === 'to_check' ? [t.waits[h.sent.waits_for]] : []),
        ]),
    // ⛔ A family is told a date when THEY add a file; nobody told them one for a file that staff added.
    ...(h.answered ? [t.answered] : h.due_at !== null ? [fill(s.uploaded_by === 'staff' ? t.dueStaff : t.due, { date: fmt(h.due_at) })] : []),
  ];
}

export function StatementFile(props: StatementFileProps): ReactElement {
  const [busyPart, setBusyPart] = useState<Part | null>(null);
  const [frozen, setFrozen] = useState<StatementFileProps | null>(null);
  const [notice, setNotice] = useState<{ readonly kind: 'done' | 'refused'; readonly text: string; readonly seq: number } | null>(null);
  const noticeRef = useRef<HTMLParagraphElement>(null);
  const busy = busyPart !== null;
  useEffect(() => {
    setFrozen((prev) => (busy ? (prev ?? props) : null));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the snapshot is taken when `busy` turns on, not on each reload
  }, [busy]);
  useEffect(() => {
    if (notice !== null) noticeRef.current?.focus();
  }, [notice]);
  const { pariwarId, drive, statement, canAddList, canCheck } = frozen ?? props;
  const id = statement.statement_event_id;
  const h = statement.hand_reading;

  const onBusy = useCallback((part: Part) => (isBusy: boolean) => setBusyPart((now) => (isBusy ? part : now === part ? null : now)), []);
  const [onFile, onList, onCheck, onClose] = [useBusy(onBusy, 'file'), useBusy(onBusy, 'list'), useBusy(onBusy, 'check'), useBusy(onBusy, 'close')];
  const say = (kind: 'done' | 'refused', text: string): void => setNotice((prev) => ({ kind, text, seq: (prev?.seq ?? 0) + 1 }));
  const section = (part: Part, onBusyChange: (busy: boolean) => void) => ({ pariwarId, statementId: id, disabled: busy && busyPart !== part, onBusyChange });
  const others = drive.statements.filter((s) => s.statement_event_id !== id && s.status === 'read' && s.rows_read > 0);

  return (
    <div className="flex flex-col gap-4" data-testid="statement-file">
      <p className="text-sm">
        <Link to="/p/$pariwarId/bank-statements" params={{ pariwarId }} className="underline">
          {t.backToList}
        </Link>
      </p>
      <div className="text-sm">
        <p className="font-medium">{fill(bankStatementsEn.drive, { name: nameOf(drive), drive: drive.pool_canonical_identifier })}</p>
        <p>{fill(bankStatementsEn.statement, { bank: bankOf(statement.bank_code), date: fmt(statement.uploaded_at), who: statement.uploaded_by === 'staff' ? bankStatementsEn.byStaff : bankStatementsEn.byFamily })}</p>
        {handReadingWords(statement).map((words) => (
          <p key={words}>{words}</p>
        ))}
      </div>
      {notice !== null ? (
        <p key={notice.seq} ref={noticeRef} tabIndex={-1} role={notice.kind === 'done' ? 'status' : 'alert'} className="font-medium" data-testid="statement-file-notice">
          {notice.text}
        </p>
      ) : null}
      {h === null ? (
        <p data-testid="statement-file-not-waiting">{t.notWaiting}</p>
      ) : (
        <>
          <p className="text-sm" data-testid="statement-file-easier">
            {t.easier}
          </p>
          <OpenFile {...section('file', onFile)} />
          {h.state !== 'to_add' ? <CheckList key={h.sent?.at ?? ''} {...section('check', onCheck)} onOutcome={say} /> : null}
          {canAddList && h.state !== 'to_check' ? <AddList {...section('list', onList)} days={h.days} onOutcome={say} onSending={() => setNotice(null)} /> : null}
          {canCheck && h.state !== 'to_check' ? <CloseRequest {...section('close', onClose)} others={others} onOutcome={say} /> : null}
        </>
      )}
    </div>
  );
}

/** One stable function for each part: a new one at each draw would run the parts' effects again. */
function useBusy(onBusy: (part: Part) => (busy: boolean) => void, part: Part): (busy: boolean) => void {
  const [fn] = useState(() => onBusy(part));
  return fn;
}

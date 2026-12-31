// Withdrawing a statement that should not have been in the drive — Story 7.16 (AC8; `2026-12-30-729`, the words W2 to W8). A reviewer's: one fixed reason, how
// many confirmed payments would be left without a statement, and what it means, in words. ⛔ Undo: the file is added again.
//
// ⛔ Not setting aside, which is for a file that cannot be read: a statement that FAILED shows both buttons.
// The number is the only guard against taking back the RIGHT statement (DL10), so nothing can be sent until it is there.

import { useNavigate } from '@tanstack/react-router';
import { STATEMENT_WITHDRAW_REASON_CODES, type DriveStatement, type StatementWithdrawReasonCode } from '@twt/contracts';
import { useEffect, useRef, useState, type ReactElement } from 'react';

import { ApiError } from '../../api/client.js';
import { useStatementWithdrawal, useWithdrawStatement } from '../../api/hooks.js';
import { needsStepUp } from '../workplaces/StepUpPanel.js';
import { isAlreadyWithdrawn, withdrawOutcome } from './errors.js';
import { bankStatementsEn, fill } from './i18n-en.js';
import { nameOf } from './words.js';
import { Held, useWrite, type FormProps } from './write-state.js';

const t = bankStatementsEn.withdraw;

/** Every statement but one that counts for nothing already (DL5). A list that waits for a second person is refused by the server, with its own words. */
export const isWithdrawable = (s: DriveStatement): boolean => s.status !== 'withdrawn' && s.status !== 'set_aside' && s.status !== 'closed_by_staff';

/** Bumped per opening, so that a number from an earlier opening is never shown in this one. */
let openings = 0;

/** W5: how many confirmed payments rest on it alone; what that means depends on the reason, once one is chosen. */
function countWords(count: number, reason: StatementWithdrawReasonCode | null): string {
  if (count === 0) return t.count.none;
  const words = count === 1 ? t.count.one : fill(t.count.more, { count: String(count) });
  if (reason === 'list_line_wrong') return `${words} ${t.count.correctList}`;
  // ⛔ Not "if this number is large": the right file under the wrong account leaves many payments, and they come back when it is added again (Story 7.18).
  if (reason === 'wrong_account') return `${words} ${t.count.rightAccount}`;
  return reason !== null && count > 1 ? `${words} ${t.count.large}` : words;
}

export function WithdrawForm({ pariwarId, drive, statement, onClose, onOutcome, onBusyChange }: FormProps & { readonly statement: DriveStatement }): ReactElement {
  const id = statement.statement_event_id;
  const act = useWithdrawStatement(pariwarId);
  const [opening] = useState(() => (openings += 1));
  const count = useStatementWithdrawal(pariwarId, id, opening);
  const navigate = useNavigate();
  const write = useWrite(onBusyChange);
  const [reason, setReason] = useState<StatementWithdrawReasonCode | null>(null);
  const [prompted, setPrompted] = useState(false);
  const firstRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    firstRef.current?.focus();
  }, []);

  const send = (chosen: StatementWithdrawReasonCode): void => {
    write.setSending(true);
    act.mutate(
      { statementEventId: id, reasonCode: chosen },
      {
        onSuccess: () => {
          write.setSending(false);
          onOutcome('done', t.done);
        },
        onError: (err) => {
          write.setSending(false);
          if (needsStepUp(err)) {
            write.setPending({ owner: 'withdraw', target: id, id: Date.now(), label: t.open, retry: () => send(chosen) });
            return;
          }
          if (err instanceof ApiError && err.status === 401) void navigate({ to: '/login' });
          if (isAlreadyWithdrawn(err)) onOutcome('done', t.done);
          else onOutcome('refused', withdrawOutcome(err).text);
        },
      },
    );
  };

  const known = count.isError ? undefined : count.data?.confirmed_payments;
  const reasons = STATEMENT_WITHDRAW_REASON_CODES.filter((code) => (code === 'list_line_wrong' ? statement.from_list !== null : code !== 'wrong_account' || drive.accounts.length > 1));
  const promptId = `withdraw-prompt-${id}`;
  const consequenceId = `withdraw-consequence-${id}`;
  return (
    <div className="flex flex-col gap-2 rounded border p-3" role="group" aria-labelledby={`statement-${id}`} data-testid="withdraw-form">
      <fieldset disabled={write.busy} aria-busy={write.sending || undefined} className="flex flex-col gap-2">
        <fieldset className="flex flex-col gap-1" role="radiogroup" {...(prompted ? { 'aria-invalid': true, 'aria-describedby': promptId } : {})}>
          <legend className="text-sm">{t.legend}</legend>
          {reasons.map((code, i) => (
            <label key={code} className="flex items-center gap-2 text-sm">
              <input
                ref={i === 0 ? firstRef : undefined}
                type="radio"
                name={`withdraw-${id}`}
                checked={reason === code}
                onChange={() => {
                  setPrompted(false);
                  setReason(code);
                }}
                data-testid={`withdraw-reason-${code}`}
              />
              {t.reasons[code]}
            </label>
          ))}
        </fieldset>
        <div id={consequenceId} className="flex flex-col gap-1 text-sm font-medium" aria-live="polite">
          <p data-testid="withdraw-count">{count.isError ? t.count.failed : known === undefined ? bankStatementsEn.loading : countWords(known, reason)}</p>
          <p data-testid="withdraw-consequence">
            {t.confirm}
            {reason === null ? '' : ` ${reason === 'list_line_wrong' ? t.confirmList : reason === 'wrong_account' ? t.confirmAccount : t.confirmDrive}`}
          </p>
        </div>
        {prompted ? (
          <p id={promptId} role="alert" className="text-sm">
            {bankStatementsEn.setAside.prompt}
          </p>
        ) : null}
        <div className="flex gap-3">
          <button
            ref={write.submitRef}
            type="button"
            className="rounded bg-accent px-3 py-1 text-sm font-semibold text-white disabled:opacity-50"
            disabled={known === undefined}
            aria-describedby={consequenceId}
            onClick={() => (reason === null ? setPrompted(true) : send(reason))}
            data-testid="withdraw-submit"
          >
            {t.open}
          </button>
          <button type="button" className="text-sm underline" onClick={onClose}>
            {bankStatementsEn.close}
          </button>
        </div>
      </fieldset>
      <Held write={write} context="statement_withdraw" />
      <span className="sr-only">{fill(bankStatementsEn.drive, { name: nameOf(drive), drive: drive.pool_canonical_identifier })}</span>
    </div>
  );
}
